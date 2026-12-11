import { create } from 'zustand';
import { playSfx, type SfxKind } from '@/audio/sfx';
import { chooseMove, DIFFICULTY_PROFILES, skipMatch } from '@/ai/monteCarlo';
import type { AiWorkerRequest, AiWorkerResponse } from '@/ai/workerProtocol';
import { getCampaignMissionById } from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import { deriveAiSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type {
  AiDifficulty,
  BattleAction,
  BattleEvent,
  BattleMode,
  BattleReplayPayload,
  BattleState,
  DeckDefinition,
  PlayerSide,
} from '@/engine/types';
import { getCardName, getSkillName, getStatusName, translate, type SupportedLocale } from '@/i18n';
import type { MatchRewardSummary } from './saveSchema';
import { usePlayerStore } from './usePlayerStore';

export type BattlePlaybackPhase =
  | 'idle'
  | 'awaiting_player_input'
  | 'ai_thinking'
  | 'playing_events'
  | 'skipping'
  | 'match_over';

export type PlaybackSpeed = 1 | 2 | 0;

export interface MatchSetup {
  playerDeckId: string;
  enemyDeckId: string;
  difficulty: AiDifficulty;
  mode: BattleMode;
  matchType?: 'quick_battle' | 'campaign';
  missionId?: string | null;
}

export interface ActiveMatchSnapshot {
  schemaVersion: 1;
  matchType?: 'quick_battle' | 'campaign';
  missionId?: string | null;
  replay: BattleReplayPayload;
  difficulty: AiDifficulty;
  savedAt: string;
}

export interface Popup {
  id: number;
  targetId: string;
  text: string;
  kind: 'damage' | 'heal' | 'poison' | 'status';
}

export const ACTIVE_MATCH_KEY = 'beastfront.activeMatch.v1';
const registry = createRegistry();

interface BattleStore {
  phase: BattlePlaybackPhase;
  state: BattleState | null;
  seed: number;
  setup: MatchSetup;
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  actions: BattleAction[];
  log: string[];
  popups: Popup[];
  currentEvent: BattleEvent | null;
  eventQueue: BattleEvent[];
  speed: PlaybackSpeed;
  auto: boolean;
  names: Record<string, string>;
  defIds: Record<string, string>;
  savedMatch: ActiveMatchSnapshot | null;
  lastReward: MatchRewardSummary | null;
  rewardClaimed: boolean;
  startMatch(setup: MatchSetup, playerDeck: DeckDefinition, enemyDeck: DeckDefinition): void;
  playCard(handIndex: number): void;
  setSpeed(speed: PlaybackSpeed): void;
  toggleAuto(): void;
  skip(): void;
  surrender(): void;
  resumeSaved(): void;
  discardSaved(): void;
  backToSetup(): void;
}

// ---- module-level runtime (timers, worker, request bookkeeping) ----
let worker: Worker | null = null;
let nextRequestId = 1;
let pendingAiRequestId: number | null = null;
let watchdog: ReturnType<typeof setTimeout> | null = null;
let playbackTimer: ReturnType<typeof setTimeout> | null = null;
let popupId = 1;
const handlers = new Map<number, (res: AiWorkerResponse) => void>();

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL('../ai/ai.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<AiWorkerResponse>) => handlers.get(e.data.requestId)?.(e.data);
    worker.onerror = () => {
      worker = null;
    };
  } catch {
    worker = null;
  }
  return worker;
}

function clearTimers(): void {
  if (watchdog) clearTimeout(watchdog);
  if (playbackTimer) clearTimeout(playbackTimer);
  watchdog = null;
  playbackTimer = null;
}

function loadSnapshot(): ActiveMatchSnapshot | null {
  try {
    const raw = localStorage.getItem(ACTIVE_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveMatchSnapshot;
    return parsed.schemaVersion === 1 ? parsed : null;
  } catch {
    return null;
  }
}

function clearSnapshot(): void {
  try {
    localStorage.removeItem(ACTIVE_MATCH_KEY);
  } catch {
    /* ignore */
  }
}

function resolveSetupDecks(setup: MatchSetup): { playerDeck: DeckDefinition; enemyDeck: DeckDefinition } {
  const playerDecks = usePlayerStore.getState().save.decks;
  const playerDeck = playerDecks.find((d) => d.id === setup.playerDeckId) ?? playerDecks[0] ?? STARTER_DECK;
  const enemyDeck =
    AI_REFERENCE_DECKS.find((d) => d.id === setup.enemyDeckId) ??
    playerDecks.find((d) => d.id === setup.enemyDeckId) ??
    AI_REFERENCE_DECKS[0]!;
  return { playerDeck, enemyDeck };
}

function collectNames(state: BattleState, into: Record<string, string>): Record<string, string> {
  const out = { ...into };
  for (const side of ['player', 'enemy'] as const) {
    const s = state.sides[side];
    for (const c of [s.commander, ...s.structures, ...s.assaults, ...s.hand, ...s.deck]) out[c.instanceId] = c.name;
  }
  return out;
}

function collectDefIds(state: BattleState, into: Record<string, string>): Record<string, string> {
  const out = { ...into };
  for (const side of ['player', 'enemy'] as const) {
    const s = state.sides[side];
    for (const c of [s.commander, ...s.structures, ...s.assaults, ...s.hand, ...s.deck]) out[c.instanceId] = c.definitionId;
  }
  return out;
}

export function formatEvent(
  e: BattleEvent,
  nameOf: (id: string) => string,
  locale: SupportedLocale = 'de'
): string | null {
  const who = (s: PlayerSide): string =>
    s === 'player' ? translate(locale, 'common.you') : translate(locale, 'common.enemy');
  switch (e.type) {
    case 'MATCH_STARTED':
      return e.mode === 'surge'
        ? translate(locale, 'log.matchStartedSurge')
        : translate(locale, 'log.matchStarted');
    case 'TURN_STARTED':
      return translate(locale, 'log.turnStarted', { side: who(e.side) });
    case 'CARD_PLAYED':
      return translate(locale, 'log.cardPlayed', { side: who(e.side), card: nameOf(e.instanceId) });
    case 'CARD_SUMMONED':
      return translate(locale, 'log.cardSummoned', { card: nameOf(e.instanceId) });
    case 'SKILL_ACTIVATED':
      return translate(locale, 'log.skillActivated', {
        card: nameOf(e.sourceId),
        skill: getSkillName(e.skillId, locale),
        value: e.value,
      });
    case 'ATTACK_DECLARED':
      return translate(locale, 'log.attackDeclared', {
        attacker: nameOf(e.attackerId),
        target: nameOf(e.actualTargetId),
        wallNote: e.redirectedByWall ? translate(locale, 'log.wallRedirectNote') : '',
      });
    case 'DAMAGE_DEALT':
      return translate(locale, 'log.damageDealt', {
        target: nameOf(e.targetId),
        amount: e.finalAmount,
        hp: e.remainingHp,
      });
    case 'HEAL_APPLIED':
      return e.amount > 0
        ? translate(locale, 'log.healApplied', { target: nameOf(e.targetId), amount: e.amount })
        : null;
    case 'STATUS_APPLIED':
      return translate(locale, 'log.statusApplied', {
        target: nameOf(e.targetId),
        status: getStatusName(e.status, locale),
        amount: e.amount,
      });
    case 'POISON_TICKED':
      return translate(locale, 'log.poisonTicked', {
        target: nameOf(e.targetId),
        damage: e.damage,
      });
    case 'CARD_DESTROYED':
      return translate(locale, 'log.cardDestroyed', { card: nameOf(e.instanceId) });
    case 'MATCH_ENDED':
      return e.winner === 'draw'
        ? translate(locale, 'log.matchDraw')
        : e.winner === 'player'
          ? translate(locale, 'log.matchWon')
          : translate(locale, 'log.matchLost');
    default:
      return null;
  }
}

function delayFor(e: BattleEvent): number {
  switch (e.type) {
    case 'ATTACK_DECLARED':
    case 'DAMAGE_DEALT':
    case 'POISON_TICKED':
      return 450;
    case 'CARD_PLAYED':
    case 'CARD_SUMMONED':
    case 'SKILL_ACTIVATED':
    case 'HEAL_APPLIED':
    case 'STATUS_APPLIED':
      return 300;
    case 'CARD_DESTROYED':
      return 350;
    case 'MATCH_ENDED':
      return 200;
    default:
      return 0;
  }
}

function popupFor(e: BattleEvent): Omit<Popup, 'id'> | null {
  if (e.type === 'DAMAGE_DEALT') return { targetId: e.targetId, text: `-${e.finalAmount}`, kind: 'damage' };
  if (e.type === 'POISON_TICKED') return { targetId: e.targetId, text: `-${e.damage}`, kind: 'poison' };
  if (e.type === 'HEAL_APPLIED' && e.amount > 0) return { targetId: e.targetId, text: `+${e.amount}`, kind: 'heal' };
  return null;
}

function sfxForEvent(e: BattleEvent): SfxKind | null {
  switch (e.type) {
    case 'CARD_PLAYED':
    case 'CARD_SUMMONED':
      return 'play';
    case 'ATTACK_DECLARED':
      return 'attack';
    case 'SKILL_ACTIVATED':
      return 'skill';
    case 'HEAL_APPLIED':
      return e.amount > 0 ? 'heal' : null;
    case 'POISON_TICKED':
      return 'poison';
    case 'CARD_DESTROYED':
      return 'destroy';
    case 'MATCH_ENDED':
      return e.winner === 'player' ? 'victory' : 'defeat';
    default:
      return null;
  }
}

export const useBattleStore = create<BattleStore>((set, get) => {
  const buildReplay = (): BattleReplayPayload => {
    const { seed, setup, playerDeck, enemyDeck, actions } = get();
    return {
      schemaVersion: 1,
      seed,
      config: {
        ...DEFAULT_BATTLE_CONFIG,
        mode: setup.mode,
        stalemateRule: setup.matchType === 'campaign' ? 'attacker_loss' : 'draw',
      },
      aiMode: 'local_timed',
      fixedEnemyRollouts: null,
      playerDeck,
      enemyDeck,
      actions,
    };
  };

  const finalizeMatch = (finalState: BattleState): MatchRewardSummary | null => {
    clearSnapshot();
    if (get().rewardClaimed || finalState.winner === null) {
      return get().lastReward;
    }
    const { setup } = get();
    const outcome: 'win' | 'loss' | 'draw' =
      finalState.winner === 'player' ? 'win' : finalState.winner === 'enemy' ? 'loss' : 'draw';
    const endReason = finalState.endReason ?? 'commander_defeated';
    const playerPlayedTurns = finalState.sides.player.playedTurns;

    const mission =
      setup.matchType === 'campaign' && setup.missionId
        ? getCampaignMissionById(setup.missionId)
        : undefined;

    const reward = mission
      ? usePlayerStore.getState().recordCampaignResult({
          mission,
          outcome,
          endReason,
          playerPlayedTurns,
        })
      : usePlayerStore.getState().recordMatchResult({
          outcome,
          endReason,
          playerPlayedTurns,
        });

    set({ rewardClaimed: true, lastReward: reward });
    return reward;
  };

  const persist = (): void => {
    try {
      const setup = get().setup;
      const snap: ActiveMatchSnapshot = {
        schemaVersion: 1,
        matchType: setup.matchType ?? 'quick_battle',
        missionId: setup.missionId ?? null,
        replay: buildReplay(),
        difficulty: setup.difficulty,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(snap));
    } catch {
      /* ignore quota errors */
    }
  };

  const appendLog = (ev: BattleEvent): void => {
    const { names, defIds, speed } = get();
    const playerSettings = usePlayerStore.getState().save.settings;
    const loc = playerSettings.locale;
    const line = formatEvent(
      ev,
      (id) => getCardName(defIds[id] ?? '', names[id] ?? id, loc),
      loc
    );
    const sfx = speed !== 0 ? sfxForEvent(ev) : null;
    if (sfx) playSfx(sfx, playerSettings.audioMuted);
    const p = popupFor(ev);
    set((s) => ({
      log: line ? [...s.log, line] : s.log,
      popups: p ? [...s.popups, { ...p, id: popupId++ }] : s.popups,
      currentEvent: ev,
    }));
    if (p) {
      const id = popupId - 1;
      setTimeout(() => set((s) => ({ popups: s.popups.filter((x) => x.id !== id) })), 1000);
    }
  };

  const nextActor = (): void => {
    const { state, auto } = get();
    if (!state) return;
    if (state.winner !== null) {
      finalizeMatch(state);
      set({ phase: 'match_over', currentEvent: null });
      return;
    }
    const side = state.activeSide;
    if (side === 'player' && state.sides.player.hand.length === 0) {
      applyAction({ type: 'PASS_EMPTY_HAND', side: 'player' });
      return;
    }
    if (side === 'player' && !auto) {
      set({ phase: 'awaiting_player_input', currentEvent: null });
      return;
    }
    requestAi(side);
  };

  const pump = (): void => {
    const { eventQueue, speed } = get();
    if (eventQueue.length === 0) {
      nextActor();
      return;
    }
    if (speed === 0) {
      eventQueue.forEach(appendLog);
      set({ eventQueue: [] });
      nextActor();
      return;
    }
    let queue = eventQueue;
    while (queue.length > 0) {
      const [ev, ...rest] = queue;
      if (!ev) break;
      queue = rest;
      appendLog(ev);
      const d = delayFor(ev);
      if (d > 0) {
        set({ eventQueue: queue });
        playbackTimer = setTimeout(pump, d / speed);
        return;
      }
    }
    set({ eventQueue: [] });
    nextActor();
  };

  const applyAction = (action: BattleAction): void => {
    const { state, actions } = get();
    if (!state || state.winner !== null) return;
    const result = playTurn(state, action, registry, CARD_CATALOG_BY_ID);
    set((s) => ({
      state: result.nextState,
      actions: [...actions, action],
      eventQueue: result.events,
      phase: 'playing_events',
      names: collectNames(result.nextState, s.names),
      defIds: collectDefIds(result.nextState, s.defIds),
    }));
    persist();
    pump();
  };

  const requestAi = (side: PlayerSide): void => {
    const { state, setup, seed, auto } = get();
    if (!state) return;
    const difficulty: AiDifficulty = side === 'player' ? 'hard' : setup.difficulty;
    const profile = DIFFICULTY_PROFILES[difficulty];
    const requestId = nextRequestId++;
    pendingAiRequestId = requestId;
    set({ phase: 'ai_thinking' });
    const aiSeed = deriveAiSeed(seed, state.turnNumber);

    const fallback = (): void => {
      if (pendingAiRequestId !== requestId) return;
      pendingAiRequestId = null;
      handlers.delete(requestId);
      const r = chooseMove(state, side, { registry, catalogById: CARD_CATALOG_BY_ID }, { timeBudgetMs: 100, maxRollouts: 15, seed: aiSeed });
      applyAction(r.action);
    };

    const w = getWorker();
    if (!w) {
      setTimeout(fallback, 0);
      return;
    }
    handlers.set(requestId, (res) => {
      if (res.requestId !== pendingAiRequestId) return; // stale response
      if (watchdog) clearTimeout(watchdog);
      pendingAiRequestId = null;
      handlers.delete(requestId);
      if (res.type === 'MOVE_CHOSEN') applyAction(res.chosenAction);
      else if (res.type === 'ERROR') {
        pendingAiRequestId = requestId;
        fallback();
      }
    });
    watchdog = setTimeout(() => {
      worker?.terminate();
      worker = null;
      fallback();
    }, profile.timeBudgetMs + 1500);
    const req: AiWorkerRequest = {
      type: 'CHOOSE_MOVE',
      requestId,
      state,
      side,
      difficulty,
      timeBudgetMs: profile.timeBudgetMs,
      maxRollouts: profile.maxRollouts,
      seed: aiSeed,
    };
    w.postMessage(req);
    void auto;
  };

  const begin = (
    setup: MatchSetup,
    playerDeck: DeckDefinition,
    enemyDeck: DeckDefinition,
    seed: number,
    replayActions: BattleAction[]
  ): void => {
    clearTimers();
    pendingAiRequestId = null;
    const config = {
      ...DEFAULT_BATTLE_CONFIG,
      mode: setup.mode,
      stalemateRule: setup.matchType === 'campaign' ? ('attacker_loss' as const) : ('draw' as const),
    };
    let { state } = initBattle(playerDeck, enemyDeck, seed, config, CARD_CATALOG_BY_ID);
    for (const a of replayActions) {
      state = playTurn({ ...state, config: { ...state.config, recordEvents: false } }, a, registry, CARD_CATALOG_BY_ID).nextState;
      state = { ...state, config };
    }
    const preferredSpeed = usePlayerStore.getState().save.settings.playbackSpeed;
    const loc = usePlayerStore.getState().save.settings.locale;
    set({
      setup,
      playerDeck,
      enemyDeck,
      seed,
      state,
      actions: replayActions,
      log:
        replayActions.length > 0
          ? [translate(loc, 'log.matchRestored')]
          : [translate(loc, 'log.matchStarted')],
      popups: [],
      eventQueue: [],
      currentEvent: null,
      names: collectNames(state, {}),
      defIds: collectDefIds(state, {}),
      speed: preferredSpeed,
      auto: false,
      savedMatch: null,
      lastReward: null,
      rewardClaimed: false,
      phase: 'playing_events',
    });
    if (replayActions.length === 0) persist();
    nextActor();
  };

  const initialSave = usePlayerStore.getState().save;
  const initialSetup: MatchSetup = {
    playerDeckId: initialSave.activeDeckId,
    enemyDeckId: AI_REFERENCE_DECKS[0]!.id,
    difficulty: 'medium',
    mode: initialSave.settings.preferredMode,
  };
  const initialDecks = resolveSetupDecks(initialSetup);

  return {
    phase: 'idle',
    state: null,
    seed: 1,
    setup: initialSetup,
    playerDeck: initialDecks.playerDeck,
    enemyDeck: initialDecks.enemyDeck,
    actions: [],
    log: [],
    popups: [],
    currentEvent: null,
    eventQueue: [],
    speed: initialSave.settings.playbackSpeed,
    auto: false,
    names: {},
    defIds: {},
    savedMatch: loadSnapshot(),
    lastReward: null,
    rewardClaimed: false,

    startMatch(setup, playerDeck, enemyDeck) {
      clearSnapshot();
      begin(setup, playerDeck, enemyDeck, Math.floor(Math.random() * 0x7fffffff) + 1, []);
    },
    playCard(handIndex) {
      const { phase, state } = get();
      if (phase !== 'awaiting_player_input' || !state || state.activeSide !== 'player') return;
      applyAction({ type: 'PLAY_CARD', side: 'player', handIndex });
    },
    setSpeed(speed) {
      set({ speed });
    },
    toggleAuto() {
      const { auto, phase } = get();
      set({ auto: !auto });
      if (!auto && phase === 'awaiting_player_input') requestAi('player');
      if (auto && phase === 'ai_thinking' && get().state?.activeSide === 'player') {
        const id = pendingAiRequestId;
        pendingAiRequestId = null;
        if (watchdog) clearTimeout(watchdog);
        if (id !== null) {
          handlers.delete(id);
          worker?.postMessage({ type: 'CANCEL', requestId: id } satisfies AiWorkerRequest);
        }
        set({ phase: 'awaiting_player_input' });
      }
    },
    skip() {
      const { state, setup, seed, eventQueue } = get();
      if (!state || state.winner !== null) return;
      clearTimers();
      pendingAiRequestId = null;
      eventQueue.forEach(appendLog);
      set({ phase: 'skipping', eventQueue: [] });
      const finish = (finalState: BattleState, taken: BattleAction[]): void => {
        finalizeMatch(finalState);
        const loc = usePlayerStore.getState().save.settings.locale;
        set((s) => ({
          state: finalState,
          actions: [...s.actions, ...taken],
          log: [...s.log, translate(loc, 'log.matchSkipped')],
          names: collectNames(finalState, s.names),
          defIds: collectDefIds(finalState, s.defIds),
          phase: 'match_over',
          currentEvent: null,
        }));
      };
      const params = {
        playerDifficulty: 'hard' as const,
        enemyDifficulty: setup.difficulty,
        skipBudgetMsPerTurn: 40,
        skipMaxRolloutsPerTurn: 24,
        fixedEnemyRollouts: null,
        seed: deriveAiSeed(seed, state.turnNumber),
      };
      const requestId = nextRequestId++;
      const w = getWorker();
      const sync = (): void => {
        const r = skipMatch(state, { registry, catalogById: CARD_CATALOG_BY_ID }, params);
        finish(r.finalState, r.actionsTaken);
      };
      if (!w) {
        setTimeout(sync, 0);
        return;
      }
      handlers.set(requestId, (res) => {
        handlers.delete(requestId);
        if (res.type === 'MATCH_SKIPPED') finish(res.finalState, res.actionsTaken);
        else sync();
      });
      w.postMessage({ type: 'SKIP_MATCH', requestId, state, ...params } satisfies AiWorkerRequest);
    },
    surrender() {
      const { state } = get();
      if (!state || state.winner !== null) return;
      clearTimers();
      pendingAiRequestId = null;
      applyAction({ type: 'SURRENDER', side: 'player' });
    },
    resumeSaved() {
      const snap = get().savedMatch ?? loadSnapshot();
      if (!snap) return;
      begin(
        {
          playerDeckId: snap.replay.playerDeck.id,
          enemyDeckId: snap.replay.enemyDeck.id,
          difficulty: snap.difficulty,
          mode: snap.replay.config.mode,
          matchType: snap.matchType ?? 'quick_battle',
          missionId: snap.missionId ?? null,
        },
        snap.replay.playerDeck,
        snap.replay.enemyDeck,
        snap.replay.seed,
        snap.replay.actions
      );
    },
    discardSaved() {
      const snap = get().savedMatch ?? loadSnapshot();
      if (snap) {
        const cfg = { ...snap.replay.config, recordEvents: false };
        let { state } = initBattle(
          snap.replay.playerDeck,
          snap.replay.enemyDeck,
          snap.replay.seed,
          cfg,
          CARD_CATALOG_BY_ID
        );
        for (const a of snap.replay.actions) {
          state = playTurn(state, a, registry, CARD_CATALOG_BY_ID).nextState;
        }
        const mission =
          snap.matchType === 'campaign' && snap.missionId
            ? getCampaignMissionById(snap.missionId)
            : undefined;
        if (mission) {
          usePlayerStore.getState().recordCampaignResult({
            mission,
            outcome: 'loss',
            endReason: 'surrender',
            playerPlayedTurns: state.sides.player.playedTurns,
          });
        } else {
          usePlayerStore.getState().recordMatchResult({
            outcome: 'loss',
            endReason: 'surrender',
            playerPlayedTurns: state.sides.player.playedTurns,
          });
        }
      }
      clearSnapshot();
      set({ savedMatch: null });
    },
    backToSetup() {
      clearTimers();
      pendingAiRequestId = null;
      clearSnapshot();
      set({ phase: 'idle', state: null, log: [], popups: [], eventQueue: [], currentEvent: null, auto: false });
    },
  };
});
