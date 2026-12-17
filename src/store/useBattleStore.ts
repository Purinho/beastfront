import { create } from 'zustand';
import { playSfx, type SfxKind } from '@/audio/sfx';
import { chooseMove, DIFFICULTY_PROFILES, skipMatch } from '@/ai/monteCarlo';
import type { AiWorkerRequest, AiWorkerResponse } from '@/ai/workerProtocol';
import { getBgeById } from '@/data/bges';
import {
  getCampaignMissionById,
  type BossEncounterConfig,
  type CampaignMission,
  type PuzzleMissionConfig,
} from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_PVP_SEASON, getArenaDefenderById } from '@/data/pvpSeason';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import {
  areAllEnabledSkillsSeen,
  MAX_IN_BATTLE_SKILL_INTROS,
  TUTORIAL_DEMO_SEED,
  TUTORIAL_ENEMY_DECK,
  TUTORIAL_PLAYER_DECK,
} from '@/data/tutorial';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import {
  evaluateTimeoutConsequence,
  LIVE_EMOTE_COOLDOWN_MS,
  LIVE_EMOTES,
  LIVE_FUSE_WARNING_SECONDS,
  LIVE_RECONNECT_WINDOW_SECONDS,
  LIVE_TURN_BUDGET_SECONDS,
  type LiveEmoteId,
} from '@/engine/livePvp';
import { PVP_FIXED_ENEMY_ROLLOUTS } from '@/engine/pvp';
import { deriveAiSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type {
  AiDifficulty,
  BattleAction,
  BattleEvent,
  BattlegroundEffect,
  BattleInitOptions,
  BattleMode,
  BattleReplayPayload,
  BattleState,
  DeckCardRef,
  DeckDefinition,
  PlayerSide,
  SkillId,
} from '@/engine/types';
import { getBgeText, getCardName, getSkillName, getStatusName, translate, type SupportedLocale } from '@/i18n';
import {
  submitLiveTurn,
  subscribeToRoomChannel,
  type RoomChannelSubscription,
} from '@/services/livePvpClient';
import type { MatchRewardSummary, TowerFloorOutcomeSummary } from './saveSchema';
import { useArenaStore, type PvpOutcomeSummary } from './useArenaStore';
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
  bgeId?: string | null;
  matchType?:
    | 'quick_battle'
    | 'campaign'
    | 'puzzle'
    | 'tower'
    | 'pvp'
    | 'tutorial_demo'
    | 'live_friend'
    | 'live_ranked';
  missionId?: string | null;
  towerFloor?: number | null;
  puzzleConfig?: PuzzleMissionConfig | null;
  bossConfig?: BossEncounterConfig | null;
  startingPlayerCommanderHp?: number | null;
  pvpDefenderId?: string | null;
  isPvpRematch?: boolean;
}

export interface LiveBattleSession {
  mode: 'friend' | 'ranked';
  roomId: string | null;
  roomCode: string | null;
  isBotFallback: boolean;
  opponentName: string;
  opponentAvatarId: string;
  opponentRating: number;
  turnTimerEnabled: boolean;
  turnSecondsLeft: number;
  consecutiveTimeouts: number;
  opponentDisconnectedSeconds: number | null;
  emotesMuted: boolean;
  lastEmoteSentAt: number;
  activePlayerEmote: { emoteId: LiveEmoteId; seq: number } | null;
  activeEnemyEmote: { emoteId: LiveEmoteId; seq: number } | null;
}

export interface StartLiveMatchParams {
  mode: 'friend' | 'ranked';
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  seed: number;
  battleMode?: BattleMode;
  bgeId?: string | null;
  difficulty?: AiDifficulty;
  roomId?: string | null;
  roomCode?: string | null;
  isBotFallback: boolean;
  opponentName: string;
  opponentAvatarId: string;
  opponentRating: number;
}

export interface ActiveMatchSnapshot {
  schemaVersion: 1;
  matchType?: 'quick_battle' | 'campaign' | 'puzzle' | 'tower' | 'pvp' | 'tutorial_demo';
  missionId?: string | null;
  towerFloor?: number | null;
  pvpDefenderId?: string | null;
  isPvpRematch?: boolean;
  replay: BattleReplayPayload;
  difficulty: AiDifficulty;
  savedAt: string;
}

export interface ActiveBattleBark {
  speakerId: string;
  textKey: string;
  mood?: string;
  seq: number;
}

export interface PendingSkillIntro {
  skillId: SkillId;
  cardDefId: string;
}

export interface Popup {
  id: number;
  targetId: string;
  text: string;
  kind: 'damage' | 'heal' | 'poison' | 'status';
}

interface PlaybackStep {
  event: BattleEvent;
  snapshot: BattleState;
}

export const ACTIVE_MATCH_KEY = 'beastfront.activeMatch.v1';
const registry = createRegistry();

interface BattleStore {
  phase: BattlePlaybackPhase;
  state: BattleState | null;
  displayState: BattleState | null;
  seed: number;
  setup: MatchSetup;
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  actions: BattleAction[];
  log: string[];
  popups: Popup[];
  currentEvent: BattleEvent | null;
  activatingCardId: string | null;
  eventQueue: PlaybackStep[];
  speed: PlaybackSpeed;
  auto: boolean;
  names: Record<string, string>;
  defIds: Record<string, string>;
  savedMatch: ActiveMatchSnapshot | null;
  lastReward: MatchRewardSummary | null;
  lastTowerOutcome: TowerFloorOutcomeSummary | null;
  lastPvpOutcome: PvpOutcomeSummary | null;
  rewardClaimed: boolean;
  pendingSkillIntro: PendingSkillIntro | null;
  matchSkillIntroCount: number;
  playerUnitsLost: number;
  defeatedPlayerCards: DeckCardRef[];
  activeBark: ActiveBattleBark | null;
  triggeredBarkTriggers: string[];
  liveSession: LiveBattleSession | null;
  startMatch(setup: MatchSetup, playerDeck: DeckDefinition, enemyDeck: DeckDefinition): void;
  startLiveMatch(params: StartLiveMatchParams): void;
  startTutorialDemoMatch(): void;
  dismissSkillIntro(): void;
  playCard(handIndex: number): void;
  tickLiveTurnTimer(): void;
  sendLiveEmote(emoteId: LiveEmoteId): void;
  receiveEnemyEmote(emoteId: LiveEmoteId): void;
  toggleLiveEmotesMuted(): void;
  setOpponentDisconnectedSeconds(sec: number | null): void;
  applyRemoteAction(action: BattleAction): void;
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
let liveBotThinkTimer: ReturnType<typeof setTimeout> | null = null;
let liveChannel: RoomChannelSubscription | null = null;
let liveEmoteSeq = 1;
let barkSeq = 1;
let barkTimer: ReturnType<typeof setTimeout> | null = null;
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
  if (liveBotThinkTimer) clearTimeout(liveBotThinkTimer);
  watchdog = null;
  playbackTimer = null;
  liveBotThinkTimer = null;
}

function closeLiveChannel(): void {
  if (liveChannel) {
    liveChannel.close();
    liveChannel = null;
  }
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
    case 'BGE_TRIGGERED':
      return translate(locale, 'log.bgeTriggered', {
        bge: getBgeText(e.bgeId, e.bgeId, locale).name,
        skill: getSkillName(e.skillId, locale),
      });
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
    case 'SKILL_NEGATED':
      return translate(locale, 'log.skillNegated', {
        target: nameOf(e.targetId),
        skill: getSkillName(e.skillId, locale),
        reason: translate(locale, e.reason === 'evade' ? 'negateReason.evade' : 'negateReason.silence'),
      });
    case 'SKILL_REFLECTED':
      return translate(locale, 'log.skillReflected', {
        reflector: nameOf(e.reflectorId),
        skill: getSkillName(e.skillId, locale),
        target: nameOf(e.newTargetId),
      });
    case 'STAT_CHANGED': {
      const signed = (n: number): string => (n >= 0 ? `+${n}` : String(n));
      return translate(locale, 'log.statChanged', {
        target: nameOf(e.targetId),
        atk: signed(e.attackDelta),
        hp: signed(e.currentHpDelta),
      });
    }
    case 'ATTACK_DECLARED':
      return translate(locale, 'log.attackDeclared', {
        attacker: nameOf(e.attackerId),
        target: nameOf(e.actualTargetId),
        wallNote: e.redirectedByWall ? translate(locale, 'log.wallRedirectNote') : '',
      });
    case 'DAMAGE_DEALT': {
      const blocked = e.blockedByArmor + e.blockedByWard + e.blockedByAbsorb;
      if (e.finalAmount === 0 && blocked > 0) {
        return translate(locale, 'log.damageBlocked', {
          target: nameOf(e.targetId),
          blocked,
          hp: e.remainingHp,
        });
      }
      if (e.blockedByAbsorb > 0) {
        return translate(locale, 'log.damageDealtAbsorbed', {
          target: nameOf(e.targetId),
          amount: e.finalAmount,
          absorbed: e.blockedByAbsorb,
          hp: e.remainingHp,
        });
      }
      return translate(locale, 'log.damageDealt', {
        target: nameOf(e.targetId),
        amount: e.finalAmount,
        hp: e.remainingHp,
      });
    }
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

function delayFor(e: BattleEvent, nextEvent?: BattleEvent): number {
  switch (e.type) {
    case 'CARD_ACTIVATION_STARTED':
      return nextEvent?.type === 'SKILL_ACTIVATED' || nextEvent?.type === 'ATTACK_DECLARED'
        ? 160
        : 0;
    case 'ATTACK_DECLARED':
      return 380;
    case 'DAMAGE_DEALT':
      return 420;
    case 'POISON_TICKED':
      return 400;
    case 'CARD_PLAYED':
    case 'SKILL_ACTIVATED':
      return 320;
    case 'CARD_SUMMONED':
    case 'SKILL_REFLECTED':
    case 'SKILL_NEGATED':
    case 'STAT_CHANGED':
    case 'HEAL_APPLIED':
      return 300;
    case 'STATUS_APPLIED':
      return 280;
    case 'CARD_DESTROYED':
      return 350;
    case 'FIELD_COMPACTED':
      return 220;
    case 'BGE_TRIGGERED':
      return 200;
    case 'MATCH_ENDED':
      return 250;
    default:
      return 0;
  }
}

function popupFor(e: BattleEvent, locale: SupportedLocale): Omit<Popup, 'id'> | null {
  if (e.type === 'DAMAGE_DEALT') {
    const blocked = e.blockedByArmor + e.blockedByWard + e.blockedByAbsorb;
    if (e.finalAmount === 0 && blocked > 0) {
      return { targetId: e.targetId, text: translate(locale, 'battle.popupBlock'), kind: 'status' };
    }
    return { targetId: e.targetId, text: `-${e.finalAmount}`, kind: 'damage' };
  }
  if (e.type === 'POISON_TICKED') return { targetId: e.targetId, text: `-${e.damage}`, kind: 'poison' };
  if (e.type === 'HEAL_APPLIED' && e.amount > 0) return { targetId: e.targetId, text: `+${e.amount}`, kind: 'heal' };
  if (e.type === 'STAT_CHANGED') {
    const parts: string[] = [];
    if (e.attackDelta !== 0) parts.push(`${e.attackDelta > 0 ? '+' : ''}${e.attackDelta}⚔`);
    if (e.currentHpDelta !== 0) parts.push(`${e.currentHpDelta > 0 ? '+' : ''}${e.currentHpDelta}♥`);
    if (parts.length > 0) {
      return {
        targetId: e.targetId,
        text: parts.join(' '),
        kind: e.attackDelta >= 0 && e.currentHpDelta >= 0 ? 'heal' : 'damage',
      };
    }
  }
  if (e.type === 'SKILL_NEGATED') {
    return {
      targetId: e.targetId,
      text: getSkillName(e.reason === 'evade' ? 'Evade' : 'Silence', locale),
      kind: 'status',
    };
  }
  if (e.type === 'SKILL_REFLECTED') {
    return {
      targetId: e.reflectorId,
      text: getSkillName('Reflect', locale),
      kind: 'status',
    };
  }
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
    case 'SKILL_REFLECTED':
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

function buildInitOptionsFromSetup(setup: MatchSetup): BattleInitOptions | undefined {
  const opts: BattleInitOptions = {};
  let hasAny = false;
  if (setup.startingPlayerCommanderHp !== undefined && setup.startingPlayerCommanderHp !== null) {
    opts.startingPlayerCommanderHp = setup.startingPlayerCommanderHp;
    hasAny = true;
  }
  if (setup.puzzleConfig) {
    opts.startingEnemyCommanderHp = setup.puzzleConfig.startingEnemyCommanderHp;
    if (setup.puzzleConfig.startingEnemyField) {
      opts.startingEnemyField = setup.puzzleConfig.startingEnemyField;
    }
    if (setup.puzzleConfig.startingPlayerField) {
      opts.startingPlayerField = setup.puzzleConfig.startingPlayerField;
    }
    opts.fixedPlayerDeckOrder = true;
    opts.fixedEnemyDeckOrder = true;
    hasAny = true;
  } else if (setup.bossConfig) {
    if (setup.bossConfig.bonusCommanderHp) {
      opts.bonusEnemyCommanderHp = setup.bossConfig.bonusCommanderHp;
      hasAny = true;
    }
    if (setup.bossConfig.startingEnemyField) {
      opts.startingEnemyField = setup.bossConfig.startingEnemyField;
      hasAny = true;
    }
  }
  return hasAny ? opts : undefined;
}

function diffDefeatedPlayerCards(
  originalDeckCards: readonly DeckCardRef[],
  finalState: BattleState
): DeckCardRef[] {
  const remaining = new Map<string, number>();
  const s = finalState.sides.player;
  for (const c of [...s.deck, ...s.hand, ...s.assaults, ...s.structures]) {
    if (c.type === 'commander') continue;
    const def = CARD_CATALOG_BY_ID[c.definitionId];
    if (def && def.type !== 'commander' && def.tokenOnly === true) continue;
    const key = `${c.definitionId}:${c.fusionTier ?? 'single'}:${c.level}`;
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  const defeated: DeckCardRef[] = [];
  for (const ref of originalDeckCards) {
    const key = `${ref.definitionId}:${ref.fusionTier}:${ref.level}`;
    const count = remaining.get(key) ?? 0;
    if (count > 0) {
      remaining.set(key, count - 1);
    } else {
      defeated.push(ref);
    }
  }
  return defeated;
}

export const useBattleStore = create<BattleStore>((set, get) => {
  const triggerMissionBark = (
    trigger: 'battle_start' | 'low_hp' | 'boss_phase' | 'victory',
    missionOverride?: CampaignMission
  ): void => {
    const { setup, triggeredBarkTriggers } = get();
    if (triggeredBarkTriggers.includes(trigger)) return;
    const mission =
      missionOverride ??
      (setup.missionId ? getCampaignMissionById(setup.missionId) : undefined);
    const barks = mission?.story.inBattleBarks;
    if (!barks || barks.length === 0) return;
    const match = barks.find((b) => b.trigger === trigger);
    if (!match) return;
    if (barkTimer) clearTimeout(barkTimer);
    const seq = barkSeq++;
    set({
      triggeredBarkTriggers: [...triggeredBarkTriggers, trigger],
      activeBark: {
        speakerId: match.speakerId,
        textKey: match.textKey,
        ...(match.mood ? { mood: match.mood } : {}),
        seq,
      },
    });
    barkTimer = setTimeout(() => {
      barkTimer = null;
      set((s) => (s.activeBark?.seq === seq ? { activeBark: null } : s));
    }, 3800);
  };

  const buildReplay = (overrideActions?: BattleAction[]): BattleReplayPayload => {
    const { seed, setup, playerDeck, enemyDeck, actions, state } = get();
    const isPvp = setup.matchType === 'pvp';
    const isPuzzle = setup.matchType === 'puzzle' && Boolean(setup.puzzleConfig);
    const isCampaignLike = setup.matchType === 'campaign' || isPuzzle || setup.matchType === 'tower';
    const bge = setup.bgeId ? getBgeById(setup.bgeId) : undefined;
    const bges = state?.config.bges ?? (isPvp ? ACTIVE_PVP_SEASON.bges : bge ? [bge] : []);
    const initOptions = buildInitOptionsFromSetup(setup);
    return {
      schemaVersion: 1,
      seed,
      config: {
        ...DEFAULT_BATTLE_CONFIG,
        mode: isPvp ? ACTIVE_PVP_SEASON.mode : setup.mode,
        stalemateRule: isPvp || isCampaignLike ? 'attacker_loss' : 'draw',
        maxTurns: isPuzzle && setup.puzzleConfig ? setup.puzzleConfig.maxTurnsToWin * 2 : DEFAULT_BATTLE_CONFIG.maxTurns,
        bges,
      },
      ...(initOptions ? { initOptions } : {}),
      aiMode: isPvp ? 'deterministic_fixed_rollouts' : 'local_timed',
      fixedEnemyRollouts: isPvp ? PVP_FIXED_ENEMY_ROLLOUTS : null,
      playerDeck,
      enemyDeck,
      actions: overrideActions ?? actions,
    };
  };

  const finalizeMatch = (
    finalState: BattleState,
    overrideActions?: BattleAction[]
  ): MatchRewardSummary | null => {
    clearSnapshot();
    if (get().rewardClaimed || finalState.winner === null) {
      return get().lastReward;
    }
    const { setup, enemyDeck } = get();
    const outcome: 'win' | 'loss' | 'draw' =
      finalState.winner === 'player' ? 'win' : finalState.winner === 'enemy' ? 'loss' : 'draw';
    const endReason = finalState.endReason ?? 'commander_defeated';
    const playerPlayedTurns = finalState.sides.player.playedTurns;

    if (setup.matchType === 'tutorial_demo') {
      const completed =
        outcome === 'win' ? usePlayerStore.getState().completeTutorialStep(1) : null;
      const reward: MatchRewardSummary = {
        gold: completed !== null ? 50 : 0,
        sp: completed !== null ? 20 : 0,
        isFirstClear: outcome === 'win' && completed !== null,
        cardDropId: null,
        cardDropAutoSalvagedSp: null,
        unlockedCommanderId: null,
        commanderDuplicateSp: 0,
      };
      set({ rewardClaimed: true, lastReward: reward, lastPvpOutcome: null });
      return reward;
    }

    if (setup.matchType === 'live_ranked') {
      const live = get().liveSession;
      const arenaRes = useArenaStore.getState().recordLiveRankedResult({
        opponentName: live?.opponentName ?? enemyDeck.name,
        opponentRating: live?.opponentRating ?? 1000,
        outcome,
        endReason,
        playerPlayedTurns,
      });
      set({
        rewardClaimed: true,
        lastReward: arenaRes.reward,
        lastPvpOutcome: arenaRes.pvp,
      });
      return arenaRes.reward;
    }

    if (setup.matchType === 'live_friend') {
      const reward = useArenaStore.getState().recordLiveFriendResult({
        outcome,
        endReason,
        playerPlayedTurns,
      });
      set({ rewardClaimed: true, lastReward: reward, lastPvpOutcome: null });
      return reward;
    }

    if (setup.matchType === 'pvp') {
      const def = setup.pvpDefenderId ? getArenaDefenderById(setup.pvpDefenderId) : undefined;
      const loc = usePlayerStore.getState().save.settings.locale;
      const arenaRes = useArenaStore.getState().recordArenaMatchResult({
        defenderId: def?.id ?? setup.enemyDeckId,
        defenderName: def ? (loc === 'en' ? def.nameEn : def.nameDe) : enemyDeck.name,
        defenderRating: def?.rating ?? 1000,
        replay: buildReplay(overrideActions),
        outcome,
        endReason,
        playerPlayedTurns,
        isRematch: setup.isPvpRematch === true,
      });
      set({
        rewardClaimed: true,
        lastReward: arenaRes.reward,
        lastPvpOutcome: arenaRes.pvp,
      });
      return arenaRes.reward;
    }

    if (setup.matchType === 'tower') {
      const defeated =
        get().defeatedPlayerCards.length > 0
          ? get().defeatedPlayerCards
          : diffDefeatedPlayerCards(get().playerDeck.cards, finalState);
      const towerSummary = usePlayerStore.getState().recordTowerFloorResult({
        outcome,
        remainingCommanderHp: finalState.sides.player.commander.currentHp,
        defeatedPlayerCards: defeated,
      });
      const reward: MatchRewardSummary = {
        gold: towerSummary.gold + towerSummary.milestoneGold,
        sp: towerSummary.sp + towerSummary.milestoneSp,
        isFirstClear: towerSummary.milestoneGold > 0,
        cardDropId: null,
        cardDropAutoSalvagedSp: null,
        unlockedCommanderId: null,
        commanderDuplicateSp: 0,
      };
      set({
        rewardClaimed: true,
        lastReward: reward,
        lastTowerOutcome: towerSummary,
        lastPvpOutcome: null,
      });
      return reward;
    }

    const mission =
      (setup.matchType === 'campaign' || setup.matchType === 'puzzle') && setup.missionId
        ? getCampaignMissionById(setup.missionId)
        : undefined;

    if (mission && outcome === 'win') {
      triggerMissionBark('victory', mission);
    }

    const reward = mission
      ? usePlayerStore.getState().recordCampaignResult({
          mission,
          outcome,
          endReason,
          playerPlayedTurns,
          playerCommanderHp: finalState.sides.player.commander.currentHp,
          playerCommanderMaxHp: finalState.sides.player.commander.maxHp,
          playerUnitsLost: get().playerUnitsLost,
        })
      : usePlayerStore.getState().recordMatchResult({
          outcome,
          endReason,
          playerPlayedTurns,
          suppressReward: true,
          zeroRewardReason: 'training_mode',
        });

    set({
      rewardClaimed: true,
      lastReward: reward,
      lastTowerOutcome: null,
      lastPvpOutcome: null,
    });
    return reward;
  };

  const persist = (): void => {
    try {
      const setup = get().setup;
      if (
        setup.matchType === 'tutorial_demo' ||
        setup.matchType === 'live_friend' ||
        setup.matchType === 'live_ranked'
      ) {
        return;
      }
      const snap: ActiveMatchSnapshot = {
        schemaVersion: 1,
        matchType: setup.matchType ?? 'quick_battle',
        missionId: setup.missionId ?? null,
        towerFloor: setup.towerFloor ?? null,
        pvpDefenderId: setup.pvpDefenderId ?? null,
        isPvpRematch: setup.isPvpRematch === true,
        replay: buildReplay(),
        difficulty: setup.difficulty,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(snap));
    } catch {
      /* ignore quota errors */
    }
  };

  const appendLog = (ev: BattleEvent, snapshot?: BattleState): void => {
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
    const p = popupFor(ev, loc);
    set((s) => {
      const nextActivatingCardId =
        ev.type === 'CARD_ACTIVATION_STARTED'
          ? ev.instanceId
          : ev.type === 'TURN_ENDED' || ev.type === 'MATCH_ENDED' || ev.type === 'POISON_TICKED'
            ? null
            : s.activatingCardId;
      return {
        displayState: snapshot ?? s.displayState,
        activatingCardId: nextActivatingCardId,
        log: line ? [...s.log, line] : s.log,
        popups: p ? [...s.popups, { ...p, id: popupId++ }] : s.popups,
        currentEvent: ev,
      };
    });
    if (p) {
      const id = popupId - 1;
      setTimeout(() => set((s) => ({ popups: s.popups.filter((x) => x.id !== id) })), 1000);
    }
  };

  const nextActor = (): void => {
    const { state, auto, liveSession, seed } = get();
    if (!state) return;
    if (state.winner !== null) {
      finalizeMatch(state);
      set({ phase: 'match_over', displayState: state, activatingCardId: null, currentEvent: null });
      return;
    }
    const side = state.activeSide;
    if (side === 'player' && state.sides.player.hand.length === 0) {
      applyAction({ type: 'PASS_EMPTY_HAND', side: 'player' });
      return;
    }
    if (side === 'player' && (!auto || liveSession !== null)) {
      set((s) => ({
        phase: 'awaiting_player_input',
        displayState: state,
        activatingCardId: null,
        currentEvent: null,
        liveSession: s.liveSession
          ? { ...s.liveSession, turnSecondsLeft: LIVE_TURN_BUDGET_SECONDS }
          : null,
      }));
      return;
    }
    if (side === 'enemy' && liveSession) {
      if (!liveSession.isBotFallback) {
        set({
          phase: 'ai_thinking',
          displayState: state,
          activatingCardId: null,
          currentEvent: null,
        });
        return;
      }
      set({
        phase: 'ai_thinking',
        displayState: state,
        activatingCardId: null,
        currentEvent: null,
      });
      if ((state.turnNumber + seed) % 4 === 0 && LIVE_EMOTES.length > 0) {
        const idx = (state.turnNumber + seed) % LIVE_EMOTES.length;
        const emote = LIVE_EMOTES[idx];
        if (emote) get().receiveEnemyEmote(emote.id);
      }
      liveBotThinkTimer = setTimeout(() => {
        liveBotThinkTimer = null;
        requestAi('enemy');
      }, 450);
      return;
    }
    set({ displayState: state, activatingCardId: null });
    requestAi(side);
  };

  const findUnseenSkillIntro = (
    ev: BattleEvent,
    snapshot?: BattleState
  ): PendingSkillIntro | null => {
    const { setup, state, speed, matchSkillIntroCount, defIds } = get();
    const lookupState = snapshot ?? state;
    if (setup.matchType !== 'campaign' && setup.matchType !== 'puzzle') return null;
    if (speed === 0 || !lookupState) return null;
    if (matchSkillIntroCount >= MAX_IN_BATTLE_SKILL_INTROS) return null;
    const { tutorial } = usePlayerStore.getState().save;
    if (tutorial.skipped || areAllEnabledSkillsSeen(tutorial.seenSkillIds, ACTIVE_RELEASE_CONFIG)) {
      return null;
    }
    const seen = tutorial.seenSkillIds;
    if (ev.type === 'SKILL_ACTIVATED') {
      if (ACTIVE_RELEASE_CONFIG.enabledSkills.has(ev.skillId) && !seen.includes(ev.skillId)) {
        return { skillId: ev.skillId, cardDefId: defIds[ev.sourceId] ?? '' };
      }
      return null;
    }
    if (ev.type === 'CARD_PLAYED' || ev.type === 'CARD_SUMMONED') {
      const allField = [
        lookupState.sides.player.commander,
        ...lookupState.sides.player.structures,
        ...lookupState.sides.player.assaults,
        lookupState.sides.enemy.commander,
        ...lookupState.sides.enemy.structures,
        ...lookupState.sides.enemy.assaults,
      ];
      const card = allField.find((c) => c.instanceId === ev.instanceId);
      if (!card) return null;
      for (const s of card.skills) {
        if (!ACTIVE_RELEASE_CONFIG.enabledSkills.has(s.id) || seen.includes(s.id)) continue;
        const handler = registry.get(s.id);
        const effTrigger = s.trigger ?? handler?.defaultTrigger;
        if (handler && effTrigger !== 'onActivate') {
          return { skillId: s.id, cardDefId: card.definitionId };
        }
      }
    }
    return null;
  };

  const pump = (): void => {
    const { eventQueue, speed, pendingSkillIntro, state } = get();
    if (pendingSkillIntro !== null) return;
    if (eventQueue.length === 0) {
      set({ displayState: state, activatingCardId: null });
      nextActor();
      return;
    }
    if (speed === 0) {
      eventQueue.forEach((step) => appendLog(step.event));
      set({ eventQueue: [], displayState: state, activatingCardId: null, currentEvent: null });
      nextActor();
      return;
    }
    let queue = eventQueue;
    while (queue.length > 0) {
      const [step, ...rest] = queue;
      if (!step) break;
      queue = rest;
      appendLog(step.event, step.snapshot);
      const intro = findUnseenSkillIntro(step.event, step.snapshot);
      if (intro) {
        usePlayerStore.getState().markSkillsSeen([intro.skillId]);
        set((s) => ({
          eventQueue: queue,
          pendingSkillIntro: intro,
          matchSkillIntroCount: s.matchSkillIntroCount + 1,
        }));
        return;
      }
      const d = delayFor(step.event, queue[0]?.event);
      if (d > 0) {
        set({ eventQueue: queue });
        playbackTimer = setTimeout(pump, d / speed);
        return;
      }
    }
    set({ eventQueue: [], displayState: state, activatingCardId: null });
    if (state) {
      const enemyCmd = state.sides.enemy.commander;
      if (enemyCmd.currentHp > 0 && enemyCmd.currentHp < enemyCmd.maxHp * 0.3) {
        triggerMissionBark('low_hp');
      } else if (
        state.turnNumber >= 4 ||
        (enemyCmd.currentHp > 0 && enemyCmd.currentHp < enemyCmd.maxHp * 0.65)
      ) {
        triggerMissionBark('boss_phase');
      }
    }
    nextActor();
  };

  const applyAction = (action: BattleAction): void => {
    const { state, actions } = get();
    if (!state || state.winner !== null) return;
    if (playbackTimer) {
      clearTimeout(playbackTimer);
      playbackTimer = null;
    }
    const prevState = state;
    const result = playTurn(state, action, registry, CARD_CATALOG_BY_ID, {
      recordSnapshots: true,
    });
    const newlyDestroyedPlayerCards: DeckCardRef[] = [];
    for (const ev of result.events) {
      if (ev.type === 'CARD_DESTROYED' && ev.side === 'player' && ev.zone !== 'commander') {
        const allPrev = [
          ...prevState.sides.player.assaults,
          ...prevState.sides.player.structures,
        ];
        const card = allPrev.find((c) => c.instanceId === ev.instanceId);
        if (card) {
          const def = CARD_CATALOG_BY_ID[card.definitionId];
          if (!def || def.type === 'commander' || def.tokenOnly !== true) {
            newlyDestroyedPlayerCards.push({
              definitionId: card.definitionId,
              fusionTier: card.fusionTier ?? 'single',
              level: card.level,
            });
          }
        }
      }
    }
    const queue: PlaybackStep[] = result.events.map((event, idx) => ({
      event,
      snapshot: result.eventSnapshots?.[idx] ?? result.nextState,
    }));
    set((s) => ({
      state: result.nextState,
      displayState: prevState,
      actions: [...actions, action],
      eventQueue: queue,
      activatingCardId: null,
      phase: 'playing_events',
      playerUnitsLost: s.playerUnitsLost + newlyDestroyedPlayerCards.length,
      defeatedPlayerCards:
        newlyDestroyedPlayerCards.length > 0
          ? [...s.defeatedPlayerCards, ...newlyDestroyedPlayerCards]
          : s.defeatedPlayerCards,
      names: collectNames(result.nextState, s.names),
      defIds: collectDefIds(result.nextState, s.defIds),
    }));
    persist();
    pump();
  };

  const requestAi = (side: PlayerSide): void => {
    const { state, setup, seed, auto } = get();
    if (!state) return;
    if (setup.matchType === 'puzzle' && side === 'enemy' && setup.puzzleConfig?.fixedEnemyActions) {
      const enemyHand = state.sides.enemy.hand;
      const turnIdx = state.sides.enemy.playedTurns;
      const rawIdx = setup.puzzleConfig.fixedEnemyActions[turnIdx] ?? 0;
      const fixedAction: BattleAction =
        enemyHand.length > 0
          ? { type: 'PLAY_CARD', side: 'enemy', handIndex: Math.min(rawIdx, enemyHand.length - 1) }
          : { type: 'PASS_EMPTY_HAND', side: 'enemy' };
      set({ phase: 'ai_thinking' });
      setTimeout(() => applyAction(fixedAction), 150);
      return;
    }
    const isDeterministicPvpEnemy = setup.matchType === 'pvp' && side === 'enemy';
    const difficulty: AiDifficulty =
      side === 'player' || isDeterministicPvpEnemy ? 'hard' : setup.difficulty;
    const profile = DIFFICULTY_PROFILES[difficulty];
    const timeBudgetMs = isDeterministicPvpEnemy ? 60_000 : profile.timeBudgetMs;
    const maxRollouts = isDeterministicPvpEnemy ? PVP_FIXED_ENEMY_ROLLOUTS : profile.maxRollouts;
    const requestId = nextRequestId++;
    pendingAiRequestId = requestId;
    set({ phase: 'ai_thinking' });
    const aiSeed = deriveAiSeed(seed, state.turnNumber);

    const fallback = (): void => {
      if (pendingAiRequestId !== requestId) return;
      pendingAiRequestId = null;
      handlers.delete(requestId);
      const r = chooseMove(state, side, { registry, catalogById: CARD_CATALOG_BY_ID }, {
        timeBudgetMs: isDeterministicPvpEnemy ? 60_000 : 100,
        maxRollouts: isDeterministicPvpEnemy ? PVP_FIXED_ENEMY_ROLLOUTS : 15,
        seed: aiSeed,
        epsilon: isDeterministicPvpEnemy ? 0 : profile.epsilon,
      });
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
    }, timeBudgetMs + 1500);
    const req: AiWorkerRequest = {
      type: 'CHOOSE_MOVE',
      requestId,
      state,
      side,
      difficulty,
      timeBudgetMs,
      maxRollouts,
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
    replayActions: BattleAction[],
    explicitBges?: readonly BattlegroundEffect[],
    liveSession: LiveBattleSession | null = null,
    explicitInitOptions?: BattleInitOptions
  ): void => {
    clearTimers();
    if (barkTimer) {
      clearTimeout(barkTimer);
      barkTimer = null;
    }
    pendingAiRequestId = null;
    if (!liveSession) closeLiveChannel();
    const isPvp = setup.matchType === 'pvp' || setup.matchType === 'live_ranked';
    const isPuzzle = setup.matchType === 'puzzle' && Boolean(setup.puzzleConfig);
    const isCampaignLike = setup.matchType === 'campaign' || isPuzzle || setup.matchType === 'tower';
    const bge = setup.bgeId ? getBgeById(setup.bgeId) : undefined;
    const config = {
      ...DEFAULT_BATTLE_CONFIG,
      mode: isPvp ? ACTIVE_PVP_SEASON.mode : setup.mode,
      stalemateRule: isPvp || isCampaignLike ? ('attacker_loss' as const) : ('draw' as const),
      maxTurns: isPuzzle && setup.puzzleConfig ? setup.puzzleConfig.maxTurnsToWin * 2 : DEFAULT_BATTLE_CONFIG.maxTurns,
      bges: explicitBges ?? (isPvp ? ACTIVE_PVP_SEASON.bges : bge ? [bge] : []),
    };
    const initOpts = explicitInitOptions ?? buildInitOptionsFromSetup(setup);
    let { state } = initBattle(playerDeck, enemyDeck, seed, config, CARD_CATALOG_BY_ID, initOpts);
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
      displayState: state,
      actions: replayActions,
      log:
        replayActions.length > 0
          ? [translate(loc, 'log.matchRestored')]
          : [translate(loc, 'log.matchStarted')],
      popups: [],
      eventQueue: [],
      currentEvent: null,
      activatingCardId: null,
      names: collectNames(state, {}),
      defIds: collectDefIds(state, {}),
      speed: setup.matchType === 'tutorial_demo' ? 1 : preferredSpeed,
      auto: false,
      savedMatch: null,
      lastReward: null,
      lastTowerOutcome: null,
      lastPvpOutcome: null,
      rewardClaimed: false,
      pendingSkillIntro: null,
      matchSkillIntroCount: 0,
      playerUnitsLost: 0,
      defeatedPlayerCards: [],
      activeBark: null,
      triggeredBarkTriggers: [],
      liveSession,
      phase: 'playing_events',
    });
    if (
      replayActions.length === 0 &&
      setup.matchType !== 'tutorial_demo' &&
      setup.matchType !== 'live_friend' &&
      setup.matchType !== 'live_ranked'
    ) {
      persist();
    }
    if (replayActions.length === 0 && (setup.matchType === 'campaign' || setup.matchType === 'puzzle')) {
      triggerMissionBark('battle_start');
    }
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
    displayState: null,
    seed: 1,
    setup: initialSetup,
    playerDeck: initialDecks.playerDeck,
    enemyDeck: initialDecks.enemyDeck,
    actions: [],
    log: [],
    popups: [],
    currentEvent: null,
    activatingCardId: null,
    eventQueue: [],
    speed: initialSave.settings.playbackSpeed,
    auto: false,
    names: {},
    defIds: {},
    savedMatch: loadSnapshot(),
    lastReward: null,
    lastTowerOutcome: null,
    lastPvpOutcome: null,
    rewardClaimed: false,
    pendingSkillIntro: null,
    matchSkillIntroCount: 0,
    playerUnitsLost: 0,
    defeatedPlayerCards: [],
    activeBark: null,
    triggeredBarkTriggers: [],
    liveSession: null,

    startMatch(setup, playerDeck, enemyDeck) {
      clearSnapshot();
      begin(setup, playerDeck, enemyDeck, Math.floor(Math.random() * 0x7fffffff) + 1, []);
    },
    startLiveMatch(params) {
      clearSnapshot();
      closeLiveChannel();
      const session: LiveBattleSession = {
        mode: params.mode,
        roomId: params.roomId ?? null,
        roomCode: params.roomCode ?? null,
        isBotFallback: params.isBotFallback,
        opponentName: params.opponentName,
        opponentAvatarId: params.opponentAvatarId,
        opponentRating: params.opponentRating,
        turnTimerEnabled: params.mode === 'ranked',
        turnSecondsLeft: LIVE_TURN_BUDGET_SECONDS,
        consecutiveTimeouts: 0,
        opponentDisconnectedSeconds: null,
        emotesMuted: false,
        lastEmoteSentAt: 0,
        activePlayerEmote: null,
        activeEnemyEmote: null,
      };
      if (!params.isBotFallback && params.roomId) {
        liveChannel = subscribeToRoomChannel(params.roomId, {
          onTurnCommitted(payload) {
            if (payload.action.side === 'enemy') {
              get().applyRemoteAction(payload.action);
            }
          },
          onEmote(payload) {
            get().receiveEnemyEmote(payload.emoteId);
          },
          onPresenceChange(onlineCount) {
            get().setOpponentDisconnectedSeconds(
              onlineCount < 2 ? LIVE_RECONNECT_WINDOW_SECONDS : null
            );
          },
        });
      }
      begin(
        {
          playerDeckId: params.playerDeck.id,
          enemyDeckId: params.enemyDeck.id,
          difficulty: params.difficulty ?? 'hard',
          mode: params.battleMode ?? (params.mode === 'ranked' ? ACTIVE_PVP_SEASON.mode : 'standard'),
          bgeId: params.bgeId ?? null,
          matchType: params.mode === 'ranked' ? 'live_ranked' : 'live_friend',
        },
        params.playerDeck,
        params.enemyDeck,
        params.seed,
        [],
        undefined,
        session
      );
    },
    startTutorialDemoMatch() {
      clearSnapshot();
      begin(
        {
          playerDeckId: TUTORIAL_PLAYER_DECK.id,
          enemyDeckId: TUTORIAL_ENEMY_DECK.id,
          difficulty: 'easy',
          mode: 'standard',
          matchType: 'tutorial_demo',
        },
        TUTORIAL_PLAYER_DECK,
        TUTORIAL_ENEMY_DECK,
        TUTORIAL_DEMO_SEED,
        []
      );
    },
    dismissSkillIntro() {
      if (get().pendingSkillIntro === null) return;
      set({ pendingSkillIntro: null });
      pump();
    },
    playCard(handIndex) {
      const { phase, state, liveSession, actions } = get();
      if (phase !== 'awaiting_player_input' || !state || state.activeSide !== 'player') return;
      if (liveSession) {
        set({
          liveSession: {
            ...liveSession,
            turnSecondsLeft: LIVE_TURN_BUDGET_SECONDS,
            consecutiveTimeouts: 0,
          },
        });
        if (!liveSession.isBotFallback && liveSession.roomId) {
          void submitLiveTurn({
            roomId: liveSession.roomId,
            turnIndex: actions.length,
            cardIndex: handIndex,
          });
        }
      }
      applyAction({ type: 'PLAY_CARD', side: 'player', handIndex });
    },
    tickLiveTurnTimer() {
      const { liveSession, phase, state, actions } = get();
      if (!liveSession || !state || state.winner !== null) return;

      if (liveSession.opponentDisconnectedSeconds !== null) {
        const nextDisconnect = liveSession.opponentDisconnectedSeconds - 1;
        if (nextDisconnect <= 0) {
          set({
            liveSession: { ...liveSession, opponentDisconnectedSeconds: 0 },
          });
          applyAction({ type: 'SURRENDER', side: 'enemy' });
          return;
        }
        set({
          liveSession: { ...liveSession, opponentDisconnectedSeconds: nextDisconnect },
        });
      }

      if (!liveSession.turnTimerEnabled || phase !== 'awaiting_player_input') return;
      const nextSec = liveSession.turnSecondsLeft - 1;
      if (nextSec > 0) {
        if (nextSec <= LIVE_FUSE_WARNING_SECONDS) {
          playSfx('tick', usePlayerStore.getState().save.settings.audioMuted);
        }
        set((s) => ({
          liveSession: s.liveSession ? { ...s.liveSession, turnSecondsLeft: nextSec } : null,
        }));
        return;
      }

      const { nextCount, forfeitByAfk } = evaluateTimeoutConsequence(
        liveSession.consecutiveTimeouts
      );
      if (forfeitByAfk) {
        set((s) => ({
          liveSession: s.liveSession
            ? { ...s.liveSession, turnSecondsLeft: 0, consecutiveTimeouts: nextCount }
            : null,
        }));
        if (!liveSession.isBotFallback && liveSession.roomId) {
          void submitLiveTurn({
            roomId: liveSession.roomId,
            turnIndex: actions.length,
            surrender: true,
            timedOut: true,
          });
        }
        applyAction({ type: 'SURRENDER', side: 'player' });
        return;
      }

      set((s) => ({
        liveSession: s.liveSession
          ? {
              ...s.liveSession,
              turnSecondsLeft: LIVE_TURN_BUDGET_SECONDS,
              consecutiveTimeouts: nextCount,
            }
          : null,
      }));
      const fallbackAction: BattleAction =
        state.sides.player.hand.length > 0
          ? { type: 'PLAY_CARD', side: 'player', handIndex: 0 }
          : { type: 'PASS_EMPTY_HAND', side: 'player' };
      if (!liveSession.isBotFallback && liveSession.roomId) {
        void submitLiveTurn({
          roomId: liveSession.roomId,
          turnIndex: actions.length,
          cardIndex: 0,
          timedOut: true,
        });
      }
      applyAction(fallbackAction);
    },
    sendLiveEmote(emoteId) {
      const { liveSession } = get();
      if (!liveSession) return;
      const now = Date.now();
      if (now - liveSession.lastEmoteSentAt < LIVE_EMOTE_COOLDOWN_MS) return;
      const seq = liveEmoteSeq++;
      if (!liveSession.emotesMuted) {
        playSfx('emote', usePlayerStore.getState().save.settings.audioMuted);
      }
      liveChannel?.sendEmote(emoteId);
      set((s) => ({
        liveSession: s.liveSession
          ? {
              ...s.liveSession,
              lastEmoteSentAt: now,
              activePlayerEmote: { emoteId, seq },
            }
          : null,
      }));
      setTimeout(() => {
        set((s) => ({
          liveSession:
            s.liveSession && s.liveSession.activePlayerEmote?.seq === seq
              ? { ...s.liveSession, activePlayerEmote: null }
              : s.liveSession,
        }));
      }, 2400);
    },
    receiveEnemyEmote(emoteId) {
      const { liveSession } = get();
      if (!liveSession || liveSession.emotesMuted) return;
      const seq = liveEmoteSeq++;
      playSfx('emote', usePlayerStore.getState().save.settings.audioMuted);
      set((s) => ({
        liveSession: s.liveSession
          ? { ...s.liveSession, activeEnemyEmote: { emoteId, seq } }
          : null,
      }));
      setTimeout(() => {
        set((s) => ({
          liveSession:
            s.liveSession && s.liveSession.activeEnemyEmote?.seq === seq
              ? { ...s.liveSession, activeEnemyEmote: null }
              : s.liveSession,
        }));
      }, 2400);
    },
    toggleLiveEmotesMuted() {
      set((s) => ({
        liveSession: s.liveSession
          ? {
              ...s.liveSession,
              emotesMuted: !s.liveSession.emotesMuted,
              activeEnemyEmote: !s.liveSession.emotesMuted ? null : s.liveSession.activeEnemyEmote,
            }
          : null,
      }));
    },
    setOpponentDisconnectedSeconds(sec) {
      set((s) => ({
        liveSession: s.liveSession
          ? { ...s.liveSession, opponentDisconnectedSeconds: sec }
          : null,
      }));
    },
    applyRemoteAction(action) {
      const { state, liveSession } = get();
      if (!state || state.winner !== null || !liveSession) return;
      applyAction(action);
    },
    setSpeed(speed) {
      set({ speed });
      if (speed === 0 && get().phase === 'playing_events' && get().pendingSkillIntro === null) {
        if (playbackTimer) {
          clearTimeout(playbackTimer);
          playbackTimer = null;
        }
        pump();
      }
    },
    toggleAuto() {
      if (get().liveSession !== null) return;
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
      if (get().liveSession !== null) return;
      const { state, setup, seed, eventQueue, phase } = get();
      if (!state) return;
      if (state.winner !== null) {
        if (phase === 'playing_events') {
          clearTimers();
          eventQueue.forEach((step) => appendLog(step.event));
          set({ eventQueue: [], displayState: state, activatingCardId: null, currentEvent: null });
          nextActor();
        }
        return;
      }
      clearTimers();
      pendingAiRequestId = null;
      eventQueue.forEach((step) => appendLog(step.event));
      set({ phase: 'skipping', eventQueue: [], displayState: state, activatingCardId: null });
      const finish = (finalState: BattleState, taken: BattleAction[]): void => {
        const allActions = [...get().actions, ...taken];
        const defeated = diffDefeatedPlayerCards(get().playerDeck.cards, finalState);
        set({
          defeatedPlayerCards: defeated,
          playerUnitsLost: Math.max(get().playerUnitsLost, defeated.length),
        });
        finalizeMatch(finalState, allActions);
        const loc = usePlayerStore.getState().save.settings.locale;
        set((s) => ({
          state: finalState,
          displayState: finalState,
          activatingCardId: null,
          actions: allActions,
          log: [...s.log, translate(loc, 'log.matchSkipped')],
          names: collectNames(finalState, s.names),
          defIds: collectDefIds(finalState, s.defIds),
          phase: 'match_over',
          currentEvent: null,
        }));
      };
      const isPvp = setup.matchType === 'pvp';
      const params = {
        playerDifficulty: 'hard' as const,
        enemyDifficulty: isPvp ? ('hard' as const) : setup.difficulty,
        skipBudgetMsPerTurn: 40,
        skipMaxRolloutsPerTurn: 24,
        fixedEnemyRollouts: isPvp ? PVP_FIXED_ENEMY_ROLLOUTS : null,
        seed: deriveAiSeed(seed, state.turnNumber),
        ...(isPvp ? { matchSeed: seed } : {}),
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
      const { state, liveSession, actions } = get();
      if (!state || state.winner !== null) return;
      clearTimers();
      pendingAiRequestId = null;
      if (liveSession && !liveSession.isBotFallback && liveSession.roomId) {
        void submitLiveTurn({
          roomId: liveSession.roomId,
          turnIndex: actions.length,
          surrender: true,
        });
      }
      applyAction({ type: 'SURRENDER', side: 'player' });
    },
    resumeSaved() {
      const snap = get().savedMatch ?? loadSnapshot();
      if (!snap) return;
      const mission = snap.missionId ? getCampaignMissionById(snap.missionId) : undefined;
      begin(
        {
          playerDeckId: snap.replay.playerDeck.id,
          enemyDeckId: snap.replay.enemyDeck.id,
          difficulty: snap.difficulty,
          mode: snap.replay.config.mode,
          bgeId: snap.replay.config.bges[0]?.id ?? null,
          matchType: snap.matchType ?? 'quick_battle',
          missionId: snap.missionId ?? null,
          towerFloor: snap.towerFloor ?? null,
          puzzleConfig: mission?.puzzle ?? null,
          bossConfig: mission?.boss ?? null,
          pvpDefenderId: snap.pvpDefenderId ?? null,
          isPvpRematch: snap.isPvpRematch === true,
        },
        snap.replay.playerDeck,
        snap.replay.enemyDeck,
        snap.replay.seed,
        snap.replay.actions,
        snap.replay.config.bges,
        null,
        snap.replay.initOptions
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
          CARD_CATALOG_BY_ID,
          snap.replay.initOptions
        );
        for (const a of snap.replay.actions) {
          state = playTurn(state, a, registry, CARD_CATALOG_BY_ID).nextState;
        }
        const mission =
          (snap.matchType === 'campaign' || snap.matchType === 'puzzle') && snap.missionId
            ? getCampaignMissionById(snap.missionId)
            : undefined;
        if (snap.matchType === 'tower') {
          usePlayerStore.getState().recordTowerFloorResult({
            outcome: 'loss',
            remainingCommanderHp: 0,
            defeatedPlayerCards: [],
          });
        } else if (mission) {
          usePlayerStore.getState().recordCampaignResult({
            mission,
            outcome: 'loss',
            endReason: 'surrender',
            playerPlayedTurns: state.sides.player.playedTurns,
          });
        } else if (snap.matchType === 'pvp') {
          const def = snap.pvpDefenderId ? getArenaDefenderById(snap.pvpDefenderId) : undefined;
          const loc = usePlayerStore.getState().save.settings.locale;
          useArenaStore.getState().recordArenaMatchResult({
            defenderId: def?.id ?? snap.replay.enemyDeck.id,
            defenderName: def ? (loc === 'en' ? def.nameEn : def.nameDe) : snap.replay.enemyDeck.name,
            defenderRating: def?.rating ?? 1000,
            replay: snap.replay,
            outcome: 'loss',
            endReason: 'surrender',
            playerPlayedTurns: state.sides.player.playedTurns,
            isRematch: snap.isPvpRematch === true,
          });
        } else {
          usePlayerStore.getState().recordMatchResult({
            outcome: 'loss',
            endReason: 'surrender',
            playerPlayedTurns: state.sides.player.playedTurns,
            suppressReward: true,
            zeroRewardReason: 'training_mode',
          });
        }
      }
      clearSnapshot();
      set({ savedMatch: null });
    },
    backToSetup() {
      clearTimers();
      closeLiveChannel();
      pendingAiRequestId = null;
      clearSnapshot();
      set({
        phase: 'idle',
        state: null,
        displayState: null,
        log: [],
        popups: [],
        eventQueue: [],
        currentEvent: null,
        activatingCardId: null,
        auto: false,
        pendingSkillIntro: null,
        matchSkillIntroCount: 0,
        playerUnitsLost: 0,
        defeatedPlayerCards: [],
        activeBark: null,
        triggeredBarkTriggers: [],
        lastTowerOutcome: null,
        liveSession: null,
      });
    },
  };
});
