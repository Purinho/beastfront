import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BattleCard } from '@/components/BattleCard';
import { getCardTargetFx } from '@/components/BattleFxOverlay';
import { BiomeArenaBackdrop } from '@/components/BiomeArenaBackdrop';
import { CardDetailModal } from '@/components/CardDetailModal';
import { CombatLogDrawer } from '@/components/CombatLogDrawer';
import { RotateOverlay } from '@/components/RotateOverlay';
import { StoryDialogueModal } from '@/components/StoryDialogueModal';
import { SkillIntroModal, TutorialBanner } from '@/components/TutorialOverlay';
import { CURATED_BGES } from '@/data/bges';
import {
  getCampaignMissionById,
  getNextCampaignMission,
  type CampaignMission,
} from '@/data/campaign';
import { STORY_SPEAKERS } from '@/data/campaignStory';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { AI_REFERENCE_DECKS } from '@/data/starterDecks';
import { calculateDeckPower } from '@/engine/deckPower';
import {
  LIVE_EMOTE_COOLDOWN_MS,
  LIVE_EMOTES,
  LIVE_FUSE_WARNING_SECONDS,
  LIVE_TURN_BUDGET_SECONDS,
} from '@/engine/livePvp';
import { getLeagueForRating } from '@/engine/pvp';
import { createRegistry } from '@/engine/skills/registry';
import type { AiDifficulty, BattleCardInstance, BattleMode, DeckDefinition, PlayerSide } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { useCompactLandscape } from '@/hooks/useCompactLandscape';
import { formatValidationError } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore, type MatchSetup, type PlaybackSpeed } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

const DIFFICULTY_IDS: readonly AiDifficulty[] = ['easy', 'medium', 'hard'];
const MODE_IDS: readonly BattleMode[] = ['standard', 'surge'];

function chip(active: boolean): string {
  return (
    'min-h-[38px] tall-landscape:min-h-[42px] rounded-lg border px-2.5 text-xs sm:text-sm ' +
    (active
      ? 'border-[#F59E0B] bg-[#D97706] font-bold text-[#1C1917]'
      : 'border-[#7C5832] bg-[#1C1410]/90 text-[#F5F5F4]')
  );
}

interface NavProps {
  onNavigate(view: AppView): void;
}

export function QuickBattleSetup({ onNavigate }: NavProps) {
  const { locale, t, deckName, bgeText } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const setActiveDeck = usePlayerStore((s) => s.setActiveDeck);
  const markHintSeen = usePlayerStore((s) => s.markHintSeen);
  const savedMatch = useBattleStore((s) => s.savedMatch);
  const initial = useBattleStore((s) => s.setup);
  const startMatch = useBattleStore((s) => s.startMatch);
  const resumeSaved = useBattleStore((s) => s.resumeSaved);
  const discardSaved = useBattleStore((s) => s.discardSaved);

  const [setup, setSetup] = useState<MatchSetup>({
    ...initial,
    playerDeckId: save.decks.some((d) => d.id === initial.playerDeckId)
      ? initial.playerDeckId
      : save.activeDeckId,
    mode: save.settings.preferredMode,
  });

  const playerDeck =
    save.decks.find((d) => d.id === setup.playerDeckId) ?? save.decks[0]!;
  const playerValidation = validateDeck(
    playerDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const validOwnMirrorDecks = save.decks.filter(
    (d) =>
      validateDeck(
        d,
        save.inventory,
        save.commanders,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      ).valid
  );
  const enemyOptions: ReadonlyArray<{ deck: DeckDefinition; tag: string }> = [
    ...AI_REFERENCE_DECKS.map((deck) => ({ deck, tag: t('battle.tagAi') })),
    ...validOwnMirrorDecks.map((deck) => ({ deck, tag: t('battle.tagMirror') })),
  ];
  const enemyDeck =
    enemyOptions.find((o) => o.deck.id === setup.enemyDeckId)?.deck ??
    AI_REFERENCE_DECKS[0]!;

  const handleStart = (): void => {
    if (!playerValidation.valid) return;
    setActiveDeck(playerDeck.id);
    startMatch(
      {
        ...setup,
        matchType: 'quick_battle',
        missionId: null,
        pvpDefenderId: null,
        isPvpRematch: false,
      },
      playerDeck,
      enemyDeck
    );
    onNavigate('arena');
  };

  const showQuickBattleCoachmark =
    !save.tutorial.skipped &&
    save.tutorial.completedStep >= 4 &&
    !save.tutorial.seenHints.includes('hint_quick_battle');

  return (
    <div className="safe-frame mx-auto w-full max-w-5xl p-2 tall-landscape:p-4">
      {showQuickBattleCoachmark && (
        <div className="mb-2">
          <TutorialBanner
            stepLabel={t('tutorial.tipLabel')}
            message={t('tutorial.coachQuickBattle')}
            onDismiss={() => markHintSeen('hint_quick_battle')}
          />
        </div>
      )}
      <div className="adventure-panel space-y-2.5 rounded-2xl border p-3 tall-landscape:space-y-3 tall-landscape:p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base font-extrabold text-[#FDE68A] tall-landscape:text-xl">
            {t('battle.setupTitle')}
          </h1>
          <span className="text-xs font-bold text-[#D6D3D1]">
            ⚔ {calculateDeckPower(playerDeck, CARD_CATALOG_BY_ID).total}
          </span>
        </div>

        {savedMatch && (
          <div className="rounded-xl border border-[#F59E0B] bg-[#1C1410]/90 p-2.5 text-xs">
            <p className="mb-1.5 font-semibold text-[#FDE68A]">{t('battle.savedMatchBanner')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={chip(true)}
                onClick={() => {
                  resumeSaved();
                  onNavigate('arena');
                }}
              >
                {t('hub.resumeMatch')}
              </button>
              <button type="button" className={chip(false)} onClick={discardSaved}>
                {t('battle.giveUp')}
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2">
          <fieldset className="space-y-1">
            <legend className="text-xs font-semibold text-[#D6D3D1]">{t('battle.yourDeck')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {save.decks.map((d) => {
                const v = validateDeck(
                  d,
                  save.inventory,
                  save.commanders,
                  CARD_CATALOG_BY_ID,
                  ACTIVE_RELEASE_CONFIG,
                  registry
                );
                return (
                  <button
                    key={d.id}
                    type="button"
                    className={chip(playerDeck.id === d.id)}
                    onClick={() => setSetup({ ...setup, playerDeckId: d.id })}
                  >
                    {deckName(d)} ({d.cards.length}/10{!v.valid ? ' ⚠' : ''})
                  </button>
                );
              })}
            </div>
            {!playerValidation.valid && playerValidation.errors[0] && (
              <p className="text-xs text-[#FCA5A5]">
                {t('battle.invalidDeckFix', {
                  detail: formatValidationError(playerValidation.errors[0], locale),
                })}{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('deckbuilder')}
                  className="text-[#F59E0B] underline"
                >
                  {t('nav.deckbuilder')}
                </button>
                {t('battle.invalidDeckFixEnd')}
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-1">
            <legend className="text-xs font-semibold text-[#D6D3D1]">{t('battle.enemyDeck')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {enemyOptions.map(({ deck, tag }) => (
                <button
                  key={`${tag}_${deck.id}`}
                  type="button"
                  className={chip(enemyDeck.id === deck.id)}
                  onClick={() => setSetup({ ...setup, enemyDeckId: deck.id })}
                >
                  [{tag}] {deckName(deck)}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <fieldset className="space-y-1">
            <legend className="text-xs font-semibold text-[#D6D3D1]">{t('battle.aiDifficulty')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {DIFFICULTY_IDS.map((diffId) => (
                <button
                  key={diffId}
                  type="button"
                  className={chip(setup.difficulty === diffId)}
                  onClick={() => setSetup({ ...setup, difficulty: diffId })}
                >
                  {t(`difficulty.${diffId}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-1">
            <legend className="text-xs font-semibold text-[#D6D3D1]">{t('battle.modeLabel')}</legend>
            <div className="flex flex-wrap gap-1.5">
              {MODE_IDS.map((modeId) => (
                <button
                  key={modeId}
                  type="button"
                  className={chip(setup.mode === modeId)}
                  onClick={() => setSetup({ ...setup, mode: modeId })}
                >
                  {t(modeId === 'standard' ? 'mode.standardDesc' : 'mode.surgeDesc')}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold text-[#D6D3D1]">{t('battle.bgeLabel')}</legend>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className={chip(!setup.bgeId)}
              onClick={() => setSetup({ ...setup, bgeId: null })}
            >
              {t('battle.bgeNone')}
            </button>
            {CURATED_BGES.map((bge) => {
              const txt = bgeText(bge.id, bge.name);
              return (
                <button
                  key={bge.id}
                  type="button"
                  title={txt.desc}
                  className={chip(setup.bgeId === bge.id)}
                  onClick={() => setSetup({ ...setup, bgeId: bge.id })}
                >
                  {txt.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <button
          type="button"
          disabled={!playerValidation.valid}
          className="min-h-[44px] w-full rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-sm font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:from-[#44403C] disabled:to-[#44403C] disabled:text-[#A8A29E]"
          onClick={handleStart}
        >
          {t('battle.startMatch')}
        </button>
      </div>
    </div>
  );
}

export function BattleArena({ onNavigate }: NavProps) {
  const { t, cardName, bgeText, storyText, speakerName, codexText, missionText } = useI18n();
  const store = useBattleStore();
  const compact = useCompactLandscape();
  const showLogDefault = usePlayerStore((s) => s.save.settings.showCombatLog);
  const audioMuted = usePlayerStore((s) => s.save.settings.audioMuted);
  const tutorial = usePlayerStore((s) => s.save.tutorial);
  const updateSettings = usePlayerStore((s) => s.updateSettings);
  const {
    displayState,
    phase,
    popups,
    currentEvent,
    activatingCardId,
    log,
    speed,
    auto,
    lastReward,
    lastTowerOutcome,
    lastPvpOutcome,
    activeBark,
    liveSession,
  } = store;
  const state = displayState ?? store.state;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspect, setInspect] = useState<BattleCardInstance | null>(null);
  const [logOpen, setLogOpen] = useState(showLogDefault);
  const [menuOpen, setMenuOpen] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [emoteCooldownLeft, setEmoteCooldownLeft] = useState(0);
  const [dragStartY, setDragStartY] = useState<number | null>(null);
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [confirmSurrender, setConfirmSurrender] = useState(false);
  const [turnBannerVisible, setTurnBannerVisible] = useState(false);
  const [postDialogueMissionId, setPostDialogueMissionId] = useState<string | null>(null);
  const [pendingNextMission, setPendingNextMission] = useState<CampaignMission | null>(null);

  const activeMission =
    (store.setup.matchType === 'campaign' || store.setup.matchType === 'puzzle') &&
    store.setup.missionId
      ? getCampaignMissionById(store.setup.missionId)
      : undefined;
  const isPuzzleMatch = store.setup.matchType === 'puzzle' && Boolean(store.setup.puzzleConfig);
  const isTowerMatch = store.setup.matchType === 'tower';

  const launchCampaignMission = (m: CampaignMission): void => {
    const isPuz = m.nodeKind === 'puzzle' && Boolean(m.puzzle);
    const pDeck = isPuz && m.puzzle ? m.puzzle.playerDeck : store.playerDeck;
    store.startMatch(
      {
        playerDeckId: pDeck.id,
        enemyDeckId: m.enemyDeck.id,
        difficulty: m.difficulty,
        mode: m.mode,
        bgeId: m.bgeId ?? null,
        matchType: isPuz ? 'puzzle' : 'campaign',
        missionId: m.id,
        puzzleConfig: m.puzzle ?? null,
        bossConfig: m.boss ?? null,
      },
      pDeck,
      m.enemyDeck
    );
  };

  const canAct = phase === 'awaiting_player_input';
  const isLiveMatch = liveSession !== null;
  const tickLiveTurnTimer = store.tickLiveTurnTimer;

  useEffect(() => {
    if (!isLiveMatch || phase === 'match_over') return;
    const timer = setInterval(() => {
      tickLiveTurnTimer();
    }, 1000);
    return () => clearInterval(timer);
  }, [isLiveMatch, phase, tickLiveTurnTimer]);

  useEffect(() => {
    if (!liveSession) {
      setEmoteCooldownLeft(0);
      return;
    }
    const updateCooldown = (): void => {
      const rem = Math.max(
        0,
        LIVE_EMOTE_COOLDOWN_MS - (Date.now() - liveSession.lastEmoteSentAt)
      );
      setEmoteCooldownLeft(rem);
    };
    updateCooldown();
    if (liveSession.lastEmoteSentAt === 0) return;
    const id = setInterval(updateCooldown, 250);
    return () => clearInterval(id);
  }, [liveSession]);

  useEffect(() => {
    if (!canAct || auto) {
      setTurnBannerVisible(false);
      return;
    }
    setTurnBannerVisible(true);
    const timer = setTimeout(() => setTurnBannerVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [canAct, auto, state?.turnNumber]);

  if (!state) return <QuickBattleSetup onNavigate={onNavigate} />;

  const me = state.sides.player;
  const foe = state.sides.enemy;
  const selected = me.hand.find((c) => c.instanceId === selectedId) ?? null;
  const busy = phase === 'playing_events' || phase === 'ai_thinking' || phase === 'skipping';
  const isTutorialDemo = store.setup.matchType === 'tutorial_demo' && !tutorial.skipped;
  const guidedDefId =
    isTutorialDemo && canAct
      ? me.playedTurns === 0
        ? 'ib_01'
        : me.playedTurns === 1
          ? 'ib_03'
          : me.playedTurns === 2
            ? 'sw_02'
            : null
      : null;
  const hasGuidedCard =
    guidedDefId !== null && me.hand.some((c) => c.definitionId === guidedDefId);
  const tutorialDemoMessage = !isTutorialDemo
    ? null
    : phase === 'match_over'
      ? t('tutorial.demoOverHint')
      : me.playedTurns === 0
        ? t('tutorial.demoTurn1')
        : me.playedTurns === 1
          ? t('tutorial.demoTurn2')
          : me.playedTurns === 2
            ? t('tutorial.demoTurn3')
            : t('tutorial.demoFinish');

  const heavyHit =
    currentEvent?.type === 'DAMAGE_DEALT' &&
    (currentEvent.finalAmount >= 5 ||
      currentEvent.targetId === me.commander.instanceId ||
      currentEvent.targetId === foe.commander.instanceId);

  const play = (card: BattleCardInstance): void => {
    const idx = me.hand.findIndex((c) => c.instanceId === card.instanceId);
    if (idx < 0 || !canAct) return;
    setSelectedId(null);
    setInspect(null);
    store.playCard(idx);
  };

  const toggleFullscreen = async (): Promise<void> => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      /* ignore */
    }
  };

  const field = (
    c: BattleCardInstance,
    size: 'field' | 'commander' = 'field',
    overlapLeft = false
  ) => (
    <BattleCard
      key={c.instanceId}
      card={c}
      turnNumber={state.turnNumber}
      size={size}
      overlapLeft={overlapLeft}
      popups={popups.filter((p) => p.targetId === c.instanceId)}
      targetFx={getCardTargetFx(currentEvent, c.instanceId)}
      attacking={currentEvent?.type === 'ATTACK_DECLARED' && currentEvent.attackerId === c.instanceId}
      activating={
        activatingCardId === c.instanceId ||
        (currentEvent?.type === 'SKILL_ACTIVATED' && currentEvent.sourceId === c.instanceId)
      }
      hit={
        (currentEvent?.type === 'DAMAGE_DEALT' &&
          currentEvent.targetId === c.instanceId &&
          currentEvent.finalAmount > 0) ||
        (currentEvent?.type === 'POISON_TICKED' && currentEvent.targetId === c.instanceId)
      }
      blocked={
        currentEvent?.type === 'DAMAGE_DEALT' &&
        currentEvent.targetId === c.instanceId &&
        currentEvent.finalAmount === 0 &&
        currentEvent.blockedByArmor + currentEvent.blockedByWard + currentEvent.blockedByAbsorb > 0
      }
      dimmed={c.currentHp <= 0}
      onClick={() => {
        setSelectedId(null);
        setInspect(c);
      }}
    />
  );

  const row = (cards: BattleCardInstance[], label: string, isStructureRow: boolean) => {
    const collapseEmpty = compact && isStructureRow && cards.length === 0;
    const flexCls = collapseEmpty
      ? 'h-[20px] shrink-0'
      : isStructureRow
        ? 'min-h-0 flex-[0.82]'
        : 'min-h-0 flex-[1.18]';
    const fanOverlap = cards.length > 4;

    return (
      <div
        className={
          'relative flex items-center overflow-hidden rounded-lg border border-[#F59E0B]/20 bg-[#1C1410]/45 px-2 py-1 backdrop-blur-[1px] ' +
          flexCls +
          (fanOverlap ? ' gap-0' : ' gap-1.5 tall-landscape:gap-2.5')
        }
      >
        {cards.length === 0 && (
          <span className="pointer-events-none truncate text-[10px] font-semibold uppercase tracking-wider text-[#D6D3D1]/45 tall-landscape:text-xs">
            {label}
          </span>
        )}
        {cards.map((c, idx) => field(c, 'field', fanOverlap && idx > 0))}
      </div>
    );
  };

  const speeds: ReadonlyArray<{ v: PlaybackSpeed; label: string }> = [
    { v: 1, label: '1x' },
    { v: 2, label: '2x' },
    { v: 0, label: '⚡' },
  ];
  const nextSpeed = (): void => {
    const idx = speeds.findIndex((s) => s.v === speed);
    const next = speeds[(idx + 1) % speeds.length] ?? speeds[0]!;
    store.setSpeed(next.v);
  };
  const speedLabel = speeds.find((s) => s.v === speed)?.label ?? '1x';
  const sideLabel = (s: PlayerSide): string => (s === 'player' ? t('common.you') : t('common.enemy'));

  return (
    <div className="safe-frame relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#1C1410] text-[#F5F5F4]">
      <BiomeArenaBackdrop faction={foe.commander.faction} />

      {/* Your Turn Banner */}
      <AnimatePresence>
        {turnBannerVisible && !isTutorialDemo && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 rounded-full border-2 border-[#FDE68A] bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#B45309] px-4 py-1 text-xs font-extrabold tracking-wide text-[#1C1917] shadow-xl tall-landscape:top-14 tall-landscape:text-sm"
          >
            ⚔ {t('battle.yourTurnBanner')}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tall Landscape Header (Tablets & Desktop >= 521px height) */}
      {!compact && (
        <header className="relative z-10 flex h-[44px] shrink-0 items-center justify-between gap-2 border-b border-[#7C5832]/80 bg-[#231812]/90 px-4 text-xs backdrop-blur-sm">
          <span className="truncate font-semibold text-[#F5EBD6]">
            {isPuzzleMatch && store.setup.puzzleConfig ? (
              <span className="mr-2 rounded border border-[#38BDF8]/70 bg-[#0C4A6E]/60 px-2 py-0.5 text-[11px] font-extrabold text-[#BAE6FD]">
                🧩 {t('campaign.puzzleMovesLabel', { current: me.playedTurns, max: store.setup.puzzleConfig.maxTurnsToWin })}
              </span>
            ) : isTowerMatch && store.setup.towerFloor ? (
              <span className="mr-2 rounded border border-[#A855F7]/70 bg-[#3B0764]/60 px-2 py-0.5 text-[11px] font-extrabold text-[#E9D5FF]">
                🗼 {t('tower.floorLabel', { floor: store.setup.towerFloor })}
              </span>
            ) : null}
            {t('battle.turnHeader')}{' '}
            <strong className="text-[#FDE68A]">{state.turnNumber}/{state.config.maxTurns}</strong> ·{' '}
            <strong className={state.activeSide === 'player' ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}>
              {sideLabel(state.activeSide)}
            </strong>
            {phase === 'ai_thinking' ? t('battle.thinking') : ''} ·{' '}
            {t('battle.enemyHandDeck', { hand: foe.hand.length, deck: foe.deck.length })}
            {state.config.bges.map((b) => {
              const bt = bgeText(b.id, b.name);
              return (
                <span
                  key={b.id}
                  title={bt.desc}
                  className="ml-2 inline-block rounded border border-[#F59E0B]/60 bg-[#D97706]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#FDE68A]"
                >
                  {t('battle.bgeActiveBadge', { name: bt.name })}
                </span>
              );
            })}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {speeds.map((sp) => (
              <button
                key={sp.v}
                type="button"
                onClick={() => store.setSpeed(sp.v)}
                className={
                  'min-h-[34px] min-w-[36px] rounded-lg border px-2.5 text-xs font-bold ' +
                  (speed === sp.v
                    ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                    : 'border-[#7C5832] bg-[#1C1410]')
                }
              >
                {sp.label}
              </button>
            ))}
            {!isTutorialDemo && !isLiveMatch && (
              <>
                <button
                  type="button"
                  onClick={store.toggleAuto}
                  className={
                    'min-h-[34px] rounded-lg border px-3 text-xs font-bold ' +
                    (auto ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]' : 'border-[#7C5832] bg-[#1C1410]')
                  }
                >
                  {t('battle.auto')}
                </button>
                <button
                  type="button"
                  onClick={store.skip}
                  disabled={phase === 'match_over' || phase === 'skipping'}
                  className="min-h-[34px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-bold"
                >
                  {t('battle.skip')}
                </button>
              </>
            )}
            {liveSession && (
              <>
                <button
                  type="button"
                  onClick={() => setEmoteOpen((o) => !o)}
                  className={
                    'min-h-[34px] rounded-lg border px-2.5 text-xs font-bold ' +
                    (emoteOpen ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]' : 'border-[#7C5832] bg-[#1C1410]')
                  }
                >
                  💬 {t('live.emotesBtn')}
                </button>
                <button
                  type="button"
                  onClick={store.toggleLiveEmotesMuted}
                  className={
                    'min-h-[34px] rounded-lg border px-2.5 text-xs font-bold ' +
                    (liveSession.emotesMuted
                      ? 'border-[#DC2626]/70 bg-[#450A0A]/75 text-[#FCA5A5]'
                      : 'border-[#7C5832] bg-[#1C1410] text-[#D6D3D1]')
                  }
                >
                  {liveSession.emotesMuted ? t('live.emotesMutedBtn') : t('live.emotesMuteBtn')}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setLogOpen((o) => !o)}
              className={
                'min-h-[34px] rounded-lg border px-3 text-xs font-bold ' +
                (logOpen ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]' : 'border-[#7C5832] bg-[#1C1410]')
              }
            >
              {t('battle.log')}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ audioMuted: !audioMuted })}
              className="min-h-[34px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-2.5 text-xs"
              aria-label={audioMuted ? t('battle.unmuteAria') : t('battle.muteAria')}
            >
              {audioMuted ? '🔇' : '🔊'}
            </button>
            {!isTutorialDemo && (
              <button
                type="button"
                onClick={() => setConfirmSurrender(true)}
                disabled={phase === 'match_over'}
                className="min-h-[34px] rounded-lg border border-[#7F1D1D] bg-[#450A0A]/65 px-3 text-xs font-bold text-[#FCA5A5]"
              >
                {t('battle.surrender')}
              </button>
            )}
          </span>
        </header>
      )}

      {tutorialDemoMessage && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 1, total: 4 })}
          message={tutorialDemoMessage}
          onEnded={() => {
            store.backToSetup();
            onNavigate('hub');
          }}
        />
      )}

      {/* Live PvP Fuse Timer, Opponent Info & Reconnect Banner */}
      {liveSession && (
        <div className="relative z-20 mx-auto flex w-full max-w-[1440px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#7C5832]/60 bg-[#1B120C]/90 px-2.5 py-1 text-[11px] sm:px-4">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#D97706]/25 px-2 py-0.5 font-extrabold text-[#FDE68A]">
              {liveSession.mode === 'ranked' ? t('live.modeRankedBadge') : t('live.modeFriendBadge')}
            </span>
            <span className="font-semibold text-[#F5EBD6]">
              vs. <strong>{liveSession.opponentName}</strong>
              {liveSession.mode === 'ranked' ? ` (${liveSession.opponentRating} Elo)` : ''}
            </span>
            {liveSession.roomCode && (
              <span className="rounded border border-[#7C5832] bg-[#231812] px-1.5 py-0.5 font-mono text-[10px] text-[#FDE68A]">
                {liveSession.roomCode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {liveSession.opponentDisconnectedSeconds !== null && (
              <span className="animate-pulse rounded bg-[#7F1D1D]/80 px-2 py-0.5 font-bold text-[#FCA5A5]">
                {t('live.opponentReconnecting', { sec: liveSession.opponentDisconnectedSeconds })}
              </span>
            )}
            {liveSession.turnTimerEnabled ? (
              <div className="flex items-center gap-1.5">
                <span
                  className={
                    'font-extrabold ' +
                    (canAct && liveSession.turnSecondsLeft <= LIVE_FUSE_WARNING_SECONDS
                      ? 'animate-pulse text-[#F87171]'
                      : 'text-[#FDE68A]')
                  }
                >
                  {canAct && liveSession.turnSecondsLeft <= LIVE_FUSE_WARNING_SECONDS ? '🔥 ' : '⏱ '}
                  {canAct ? `${liveSession.turnSecondsLeft}s` : t('live.waitingTurn')}
                </span>
                {canAct && (
                  <div className="h-2 w-20 overflow-hidden rounded-full bg-[#292524] sm:w-28">
                    <div
                      className={
                        'h-full transition-all duration-300 ' +
                        (liveSession.turnSecondsLeft <= LIVE_FUSE_WARNING_SECONDS
                          ? 'bg-gradient-to-r from-[#EF4444] to-[#F97316]'
                          : 'bg-[#F59E0B]')
                      }
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (liveSession.turnSecondsLeft / LIVE_TURN_BUDGET_SECONDS) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <span className="font-semibold text-[#86EFAC]">{t('live.noTimerBadge')}</span>
            )}
          </div>
        </div>
      )}

      {/* Main Board Stage (with Board Shake on heavy hits + FX Overlay) */}
      <motion.div
        animate={heavyHit ? { x: [0, -5, 5, -3, 0], y: [0, 3, -3, 0] } : { x: 0, y: 0 }}
        transition={{ duration: 0.24 }}
        className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 gap-2 p-1.5 tall-landscape:gap-4 tall-landscape:p-3"
      >
        {/* Left Column: Commanders (+ Compact Control Cluster in compact-landscape) */}
        <div
          className={
            'flex shrink-0 flex-col justify-between gap-1.5 ' +
            (compact ? 'w-[100px] sm:w-[112px]' : 'w-[128px] lg:w-[156px] gap-3')
          }
        >
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {field(foe.commander, 'commander')}
            <AnimatePresence>
              {activeBark && (
                <motion.div
                  key={activeBark.seq}
                  initial={{ opacity: 0, x: -8, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -6 }}
                  className="pointer-events-none absolute left-full top-1 z-30 ml-2 w-48 rounded-xl border-2 border-[#F59E0B]/85 bg-[#231812]/95 px-2.5 py-1.5 text-[11px] shadow-2xl sm:w-60"
                >
                  <p className="font-extrabold text-[#FBBF24]">
                    {STORY_SPEAKERS[activeBark.speakerId]?.fallbackEmoji ?? '💬'}{' '}
                    {speakerName(activeBark.speakerId)}
                  </p>
                  <p className="leading-snug text-[#F5F5F4]">{storyText(activeBark.textKey)}</p>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {liveSession?.activeEnemyEmote && !liveSession.emotesMuted && (
                <motion.div
                  key={liveSession.activeEnemyEmote.seq}
                  initial={{ opacity: 0, scale: 0.8, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: -4 }}
                  className="pointer-events-none absolute left-full top-1 z-30 ml-1.5 whitespace-nowrap rounded-xl border-2 border-[#F59E0B] bg-[#231812]/95 px-2.5 py-1 text-xs font-extrabold text-[#FDE68A] shadow-xl"
                >
                  {LIVE_EMOTES.find((e) => e.id === liveSession.activeEnemyEmote?.emoteId)?.emoji}{' '}
                  {t(`live.emote.${liveSession.activeEnemyEmote.emoteId}`)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {compact && (
            <div className="relative flex shrink-0 flex-col gap-1 rounded-xl border border-[#7C5832]/80 bg-[#231812]/90 p-1 text-[10px]">
              <div className="flex items-center justify-between px-1 font-extrabold">
                <span className="text-[#FDE68A]">Z{state.turnNumber}</span>
                <span className={state.activeSide === 'player' ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}>
                  {sideLabel(state.activeSide)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={nextSpeed}
                  className="min-h-[30px] rounded border border-[#7C5832] bg-[#1C1410] font-bold text-[#FDE68A]"
                >
                  {speedLabel}
                </button>
                {liveSession ? (
                  <button
                    type="button"
                    onClick={() => setEmoteOpen((o) => !o)}
                    className={
                      'min-h-[30px] rounded border font-bold ' +
                      (emoteOpen
                        ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                        : 'border-[#7C5832] bg-[#1C1410] text-[#FDE68A]')
                    }
                  >
                    💬
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={store.toggleAuto}
                    disabled={isTutorialDemo}
                    className={
                      'min-h-[30px] rounded border font-bold disabled:opacity-40 ' +
                      (auto
                        ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                        : 'border-[#7C5832] bg-[#1C1410] text-[#E7E5E4]')
                    }
                  >
                    {t('battle.auto')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLogOpen((o) => !o)}
                  className="min-h-[30px] rounded border border-[#7C5832] bg-[#1C1410] font-bold text-[#E7E5E4]"
                >
                  {t('battle.log')}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="min-h-[30px] rounded border border-[#F59E0B]/70 bg-[#3A261A] font-extrabold text-[#FDE68A]"
                >
                  {t('battle.menuBtn')}
                </button>
              </div>

              {menuOpen && (
                <div className="adventure-panel absolute left-full top-1/2 z-40 ml-2 flex w-40 -translate-y-1/2 flex-col gap-1.5 rounded-xl border p-2 text-xs shadow-2xl">
                  {state.config.bges.map((b) => (
                    <div key={b.id} className="rounded bg-[#1C1410] px-2 py-1 text-[10px] text-[#FDE68A]">
                      {bgeText(b.id, b.name).name}
                    </div>
                  ))}
                  {!isTutorialDemo && !isLiveMatch && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        store.skip();
                      }}
                      disabled={phase === 'match_over' || phase === 'skipping'}
                      className="min-h-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] font-bold text-[#F5F5F4]"
                    >
                      {t('battle.skip')}
                    </button>
                  )}
                  {liveSession && (
                    <button
                      type="button"
                      onClick={() => {
                        store.toggleLiveEmotesMuted();
                        setMenuOpen(false);
                      }}
                      className="min-h-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] font-bold text-[#FDE68A]"
                    >
                      {liveSession.emotesMuted ? t('live.emotesMutedBtn') : t('live.emotesMuteBtn')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateSettings({ audioMuted: !audioMuted })}
                    className="min-h-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] font-bold text-[#F5F5F4]"
                  >
                    {audioMuted ? `🔇 ${t('settings.audioMuted')}` : `🔊 ${t('settings.audioOn')}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void toggleFullscreen();
                    }}
                    className="min-h-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] font-bold text-[#FDE68A]"
                  >
                    ⛶ {t('shell.enterFullscreen')}
                  </button>
                  {!isTutorialDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmSurrender(true);
                      }}
                      disabled={phase === 'match_over'}
                      className="min-h-[36px] rounded-lg border border-[#7F1D1D] bg-[#450A0A]/80 font-bold text-[#FCA5A5]"
                    >
                      {t('battle.surrender')}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {field(me.commander, 'commander')}
            <AnimatePresence>
              {liveSession?.activePlayerEmote && !liveSession.emotesMuted && (
                <motion.div
                  key={liveSession.activePlayerEmote.seq}
                  initial={{ opacity: 0, scale: 0.8, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: -4 }}
                  className="pointer-events-none absolute left-full bottom-1 z-30 ml-1.5 whitespace-nowrap rounded-xl border-2 border-[#4ADE80] bg-[#231812]/95 px-2.5 py-1 text-xs font-extrabold text-[#FDE68A] shadow-xl"
                >
                  {LIVE_EMOTES.find((e) => e.id === liveSession.activePlayerEmote?.emoteId)?.emoji}{' '}
                  {t(`live.emote.${liveSession.activePlayerEmote.emoteId}`)}
                </motion.div>
              )}
            </AnimatePresence>
            {liveSession && emoteOpen && (
              <div className="adventure-panel absolute bottom-1 left-full z-40 ml-2 grid w-52 grid-cols-2 gap-1.5 rounded-xl border-2 border-[#F59E0B] p-2 text-[11px] shadow-2xl">
                {LIVE_EMOTES.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    disabled={emoteCooldownLeft > 0}
                    onClick={() => {
                      store.sendLiveEmote(em.id);
                      setEmoteOpen(false);
                    }}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border border-[#7C5832] bg-[#1C1410] px-2 text-left font-bold text-[#FDE68A] hover:border-[#F59E0B] disabled:opacity-45"
                  >
                    <span>{em.emoji}</span>
                    <span className="truncate">{t(`live.emote.${em.id}`)}</span>
                  </button>
                ))}
                {emoteCooldownLeft > 0 && (
                  <p className="col-span-2 text-center text-[10px] text-[#A8A29E]">
                    {t('live.emoteCooldown', { sec: Math.ceil(emoteCooldownLeft / 1000) })}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center Column: 4 Battlefield Rows (no horizontal scrolling) */}
        <div className="flex min-w-0 flex-1 flex-col gap-1 tall-landscape:gap-2">
          {row(foe.structures, t('battle.enemyStructures'), true)}
          {row(foe.assaults, t('battle.enemyFront'), false)}
          <div className="my-0.5 h-px shrink-0 bg-gradient-to-r from-[#F59E0B]/55 via-[#7C5832]/50 to-transparent" />
          {row(me.assaults, t('battle.yourFront'), false)}
          {row(me.structures, t('battle.yourStructures'), true)}
        </div>

        {/* Right Thumb Zone (compact-landscape <= 520px height): 3 Hand Cards Stacked Vertically */}
        {compact && (
          <div className="flex w-[114px] shrink-0 flex-col justify-between gap-1 rounded-xl border border-[#7C5832]/70 bg-[#231812]/80 p-1.5 sm:w-[128px]">
            <div
              className={
                'shrink-0 rounded-md px-1.5 py-0.5 text-center text-[10px] font-extrabold ' +
                (canAct
                  ? 'bg-[#D97706] text-[#1C1917]'
                  : 'bg-[#1C1410] text-[#D6D3D1]')
              }
            >
              {canAct
                ? t('battle.yourTurnShort')
                : busy
                  ? t('battle.playingEvents')
                  : t('battle.enemyTurnShort')}
            </div>

            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1">
              {me.hand.map((c) => {
                const guidedCard = isTutorialDemo && hasGuidedCard && c.definitionId === guidedDefId;
                const lockedInTutorial = isTutorialDemo && hasGuidedCard && !guidedCard;
                return (
                  <div
                    key={c.instanceId}
                    className={
                      'flex min-h-0 w-full flex-1 touch-none items-center justify-center rounded-xl ' +
                      (guidedCard ? 'ring-2 ring-[#FDE047] animate-pulse' : '')
                    }
                    onPointerDown={(e) => {
                      if (canAct && !lockedInTutorial) setDragStartX(e.clientX);
                    }}
                    onPointerUp={(e) => {
                      if (canAct && !lockedInTutorial && dragStartX !== null && dragStartX - e.clientX > 44) {
                        play(c);
                      }
                      setDragStartX(null);
                    }}
                    onPointerCancel={() => setDragStartX(null)}
                  >
                    <BattleCard
                      card={c}
                      turnNumber={state.turnNumber}
                      size="hand"
                      selected={selectedId === c.instanceId}
                      dimmed={!canAct || lockedInTutorial}
                      onClick={() => {
                        if (!canAct || lockedInTutorial) return;
                        setInspect(null);
                        if (selectedId === c.instanceId) play(c);
                        else setSelectedId(c.instanceId);
                      }}
                    />
                  </div>
                );
              })}
              {me.hand.length === 0 && (
                <span className="text-center text-[10px] text-[#A8A29E]">{t('battle.emptyHand')}</span>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {/* Bottom Hand Tray (tall-landscape: Tablets & Desktop >= 521px height) */}
      {!compact && (
        <div className="relative z-10 flex h-[126px] shrink-0 items-center justify-center gap-3 border-t border-[#7C5832]/80 bg-[#231812]/85 px-4 py-2 backdrop-blur-sm lg:h-[144px] lg:gap-4">
          {me.hand.map((c) => {
            const guidedCard = isTutorialDemo && hasGuidedCard && c.definitionId === guidedDefId;
            const lockedInTutorial = isTutorialDemo && hasGuidedCard && !guidedCard;
            return (
              <div
                key={c.instanceId}
                className={
                  'h-full touch-none rounded-xl ' +
                  (guidedCard ? 'ring-2 ring-[#FDE047] animate-pulse' : '')
                }
                onPointerDown={(e) => {
                  if (canAct && !lockedInTutorial) setDragStartY(e.clientY);
                }}
                onPointerUp={(e) => {
                  if (canAct && !lockedInTutorial && dragStartY !== null && dragStartY - e.clientY > 48) {
                    play(c);
                  }
                  setDragStartY(null);
                }}
                onPointerCancel={() => setDragStartY(null)}
              >
                <BattleCard
                  card={c}
                  turnNumber={state.turnNumber}
                  size="hand"
                  selected={selectedId === c.instanceId}
                  dimmed={!canAct || lockedInTutorial}
                  onClick={() => {
                    if (!canAct || lockedInTutorial) return;
                    setInspect(null);
                    if (selectedId === c.instanceId) play(c);
                    else setSelectedId(c.instanceId);
                  }}
                />
              </div>
            );
          })}
          {me.hand.length === 0 && (
            <span className="self-center text-sm text-[#A8A29E]">{t('battle.emptyHand')}</span>
          )}
          {busy && (
            <span className="absolute right-4 top-2 text-xs text-[#FDE68A]">
              {t('battle.playingEvents')}
            </span>
          )}
        </div>
      )}

      <CombatLogDrawer open={logOpen} lines={log} onClose={() => setLogOpen(false)} />

      {(selected ?? inspect) && (
        <CardDetailModal
          card={(selected ?? inspect) as BattleCardInstance}
          turnNumber={state.turnNumber}
          canPlay={selected !== null && canAct}
          onPlay={() => selected && play(selected)}
          onClose={() => {
            setSelectedId(null);
            setInspect(null);
          }}
        />
      )}

      {/* Surrender Confirmation + Anti-Insta-Surrender Warning */}
      {confirmSurrender && phase !== 'match_over' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
          <div className="adventure-panel max-h-[92dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border-2 border-[#7F1D1D] p-4 text-center text-sm">
            <h3 className="text-base font-extrabold text-[#FCA5A5]">
              {t('battle.surrenderConfirmTitle')}
            </h3>
            <p className="text-xs text-[#D6D3D1]">
              {me.playedTurns < 3
                ? t('battle.surrenderEarlyWarn', { turns: me.playedTurns })
                : t('battle.surrenderNormalWarn')}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmSurrender(false)}
                className="min-h-[40px] flex-1 rounded-xl border border-[#7C5832] bg-[#1C1410]"
              >
                {t('battle.keepPlaying')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSurrender(false);
                  store.surrender();
                }}
                className="min-h-[40px] flex-1 rounded-xl bg-[#991B1B] font-bold text-[#FEE2E2]"
              >
                {t('battle.surrender')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Result Modal (2-column compact landscape friendly) */}
      {phase === 'match_over' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
          <div className="adventure-panel max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border-2 border-[#F59E0B] p-4 text-center">
            <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-[#FDE68A] tall-landscape:text-3xl">
                  {state.winner === 'player'
                    ? `🏆 ${t('battle.resultWin')}`
                    : state.winner === 'enemy'
                      ? t('battle.resultLoss')
                      : t('battle.resultDraw')}
                </h2>
                <p className="text-xs text-[#D6D3D1]">
                  {t('battle.resultMeta', {
                    reason:
                      state.endReason === 'surrender'
                        ? t('battle.endSurrender')
                        : state.endReason === 'stalemate_limit'
                          ? t('battle.endStalemate')
                          : t('battle.endCommander'),
                    turn: state.turnNumber,
                    playedTurns: me.playedTurns,
                  })}
                </p>
                <p className="text-xs text-[#F5EBD6]">
                  {t('battle.remainingHp', {
                    playerHp: Math.max(0, me.commander.currentHp),
                    enemyHp: Math.max(0, foe.commander.currentHp),
                  })}
                </p>
                {lastReward?.starsEarned && (
                  <p className="text-lg tracking-widest text-[#FACC15]" aria-label={`${lastReward.starsEarned}/3`}>
                    {'★'.repeat(lastReward.starsEarned)}
                    <span className="text-[#57534E]">{'★'.repeat(3 - lastReward.starsEarned)}</span>
                  </p>
                )}
              </div>

              {lastReward && (
                <div className="space-y-1 rounded-xl border border-[#7C5832] bg-[#1C1410]/90 px-3 py-2 text-xs">
                  {lastReward.isFirstClear && (
                    <p className="font-extrabold uppercase tracking-wide text-[#4ADE80]">
                      {t('battle.campaignFirstClear')}
                    </p>
                  )}
                  {lastTowerOutcome ? (
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-[#FDE68A]">
                        {t('battle.rewardLine', { gold: lastReward.gold, sp: lastReward.sp })}
                      </p>
                      {lastTowerOutcome.checkpointReached && (
                        <p className="font-bold text-[#4ADE80]">{t('tower.checkpointCleared')}</p>
                      )}
                      {lastTowerOutcome.milestoneBoosterCards.length > 0 && (
                        <p className="text-[#DDD6FE]">
                          {t('tower.milestoneBooster', {
                            count: lastTowerOutcome.milestoneBoosterCards.length,
                          })}
                        </p>
                      )}
                      {lastTowerOutcome.exhaustedCountAdded > 0 && (
                        <p className="text-[#FCA5A5]">
                          {t('tower.exhaustedAdded', { count: lastTowerOutcome.exhaustedCountAdded })}
                        </p>
                      )}
                      {lastTowerOutcome.runEndReason === 'insufficient_cards' && (
                        <p className="font-bold text-[#FCA5A5]">{t('tower.runEndedNoCards')}</p>
                      )}
                    </div>
                  ) : lastReward.gold === 0 && lastReward.sp === 0 ? (
                    <span className="text-[#FCA5A5]">
                      {lastReward.zeroRewardReason === 'training_mode'
                        ? t('battle.zeroRewardTraining')
                        : lastReward.zeroRewardReason === 'campaign_repeat_limit'
                          ? t('battle.zeroRewardCampaignRepeatLimit')
                          : lastReward.zeroRewardReason === 'pvp_rematch_loss'
                            ? t('battle.zeroRewardPvpRematchLoss')
                            : t('battle.zeroRewardEarlySurrender')}
                    </span>
                  ) : (
                    <span className="text-sm font-extrabold text-[#FDE68A]">
                      {t('battle.rewardLine', { gold: lastReward.gold, sp: lastReward.sp })}
                    </span>
                  )}
                  {lastReward.newlyUnlockedCodexIds && lastReward.newlyUnlockedCodexIds.length > 0 && (
                    <p className="font-semibold text-[#93C5FD]">
                      📖 {t('story.codexUnlocked', {
                        title: codexText(lastReward.newlyUnlockedCodexIds[0]!).title,
                      })}
                    </p>
                  )}
                  {lastReward.cardDropId && (
                    <p className="text-[#86EFAC]">
                      {t('battle.cardDrop', {
                        name: cardName(
                          lastReward.cardDropId,
                          CARD_CATALOG_BY_ID[lastReward.cardDropId]?.name ?? lastReward.cardDropId
                        ),
                      })}
                      {lastReward.cardDropAutoSalvagedSp !== null
                        ? t('battle.autoSalvageSuffix', { sp: lastReward.cardDropAutoSalvagedSp })
                        : t('battle.singleL1Suffix')}
                    </p>
                  )}
                  {lastReward.unlockedCommanderId && (
                    <p className="font-bold text-[#FBBF24]">
                      {t('battle.commanderUnlocked', {
                        name: cardName(
                          lastReward.unlockedCommanderId,
                          CARD_CATALOG_BY_ID[lastReward.unlockedCommanderId]?.name ??
                            lastReward.unlockedCommanderId
                        ),
                      })}
                    </p>
                  )}
                  {lastReward.commanderDuplicateSp > 0 && (
                    <p className="text-[#DDD6FE]">
                      {t('battle.commanderDuplicateRefund', {
                        sp: lastReward.commanderDuplicateSp,
                      })}
                    </p>
                  )}
                  {store.setup.matchType === 'live_friend' && (
                    <p className="border-t border-[#44403C] pt-1 font-semibold text-[#86EFAC]">
                      {t('live.friendMatchSummary')}
                    </p>
                  )}
                  {lastPvpOutcome && (
                    <div className="space-y-0.5 border-t border-[#44403C] pt-1">
                      <p className="font-bold text-[#FDE68A]">
                        {t('battle.pvpEloLine', {
                          rating: lastPvpOutcome.newRating,
                          delta:
                            lastPvpOutcome.eloDelta >= 0
                              ? `+${lastPvpOutcome.eloDelta}`
                              : String(lastPvpOutcome.eloDelta),
                          league: t(`league.${getLeagueForRating(lastPvpOutcome.newRating)}`),
                        })}
                      </p>
                      {lastPvpOutcome.dailyBonus && (
                        <p className="text-[#86EFAC]">{t('battle.pvpDailyBonus')}</p>
                      )}
                      {lastPvpOutcome.verified && (
                        <p className="text-[#86EFAC]">{t('battle.pvpReplayVerified')}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            {isPuzzleMatch && state.winner !== 'player' && store.setup.puzzleConfig && (
              <div className="mt-2.5 rounded-xl border border-[#38BDF8]/60 bg-[#0C4A6E]/35 p-2.5 text-left text-xs text-[#E0F2FE]">
                <strong className="text-[#7DD3FC]">🦉 {t('campaign.puzzleHintLabel')}: </strong>
                {storyText(store.setup.puzzleConfig.hintTextKey)}
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {store.setup.matchType === 'tutorial_demo' ? (
                state.winner === 'player' ? (
                  <button
                    type="button"
                    className="min-h-[42px] flex-1 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-4 text-sm font-extrabold text-[#1C1917]"
                    onClick={() => {
                      store.backToSetup();
                      onNavigate('hub');
                    }}
                  >
                    {t('tutorial.demoContinueHub')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="min-h-[42px] flex-1 rounded-xl bg-[#D97706] px-4 text-sm font-extrabold text-[#1C1917]"
                    onClick={() => store.startTutorialDemoMatch()}
                  >
                    {t('tutorial.demoRetry')}
                  </button>
                )
              ) : (
                <>
                  {activeMission &&
                    activeMission.story.postDialogue &&
                    activeMission.story.postDialogue.length > 0 &&
                    state.winner === 'player' && (
                      <button
                        type="button"
                        className="min-h-[40px] flex-1 rounded-xl border border-[#38BDF8]/70 bg-[#0C4A6E]/60 px-3 text-xs font-extrabold text-[#E0F2FE]"
                        onClick={() => setPostDialogueMissionId(activeMission.id)}
                      >
                        💬 {t('story.viewPostDialogue')}
                      </button>
                    )}
                  {(store.setup.matchType === 'campaign' || isPuzzleMatch) &&
                    store.setup.missionId &&
                    state.winner === 'player' &&
                    (() => {
                      const nextMission = getNextCampaignMission(
                        store.setup.missionId,
                        ACTIVE_RELEASE_CONFIG
                      );
                      if (!nextMission) return null;
                      return (
                        <button
                          type="button"
                          className="min-h-[40px] flex-1 rounded-xl bg-[#D97706] px-3 text-xs font-extrabold text-[#1C1917]"
                          onClick={() => {
                            if (
                              nextMission.story.preDialogue &&
                              nextMission.story.preDialogue.length > 0
                            ) {
                              setPendingNextMission(nextMission);
                            } else {
                              launchCampaignMission(nextMission);
                            }
                          }}
                        >
                          {t('battle.nextMission')}
                        </button>
                      );
                    })()}
                  {!(store.setup.matchType === 'pvp' && state.winner === 'player') &&
                    !isLiveMatch &&
                    !isTowerMatch && (
                      <button
                        type="button"
                        className="min-h-[40px] flex-1 rounded-xl bg-[#D97706] px-3 text-xs font-extrabold text-[#1C1917]"
                        onClick={() =>
                          store.startMatch(
                            store.setup.matchType === 'pvp'
                              ? { ...store.setup, isPvpRematch: true }
                              : store.setup,
                            store.playerDeck,
                            store.enemyDeck
                          )
                        }
                      >
                        {isPuzzleMatch ? t('campaign.puzzleRetry') : t('battle.rematch')}
                      </button>
                    )}
                  <button
                    type="button"
                    className="min-h-[40px] flex-1 rounded-xl border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-semibold"
                    onClick={() => {
                      store.backToSetup();
                      onNavigate('hub');
                    }}
                  >
                    {t('battle.backToHub')}
                  </button>
                  {(store.setup.matchType === 'campaign' ||
                    isPuzzleMatch ||
                    isTowerMatch ||
                    store.setup.matchType === 'pvp' ||
                    isLiveMatch) && (
                    <button
                      type="button"
                      className="min-h-[40px] flex-1 rounded-xl border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-semibold"
                      onClick={() => {
                        store.backToSetup();
                        onNavigate(
                          isTowerMatch
                            ? 'tower'
                            : store.setup.matchType === 'campaign' || isPuzzleMatch
                              ? 'campaign'
                              : 'pvp_arena'
                        );
                      }}
                    >
                      {isTowerMatch
                        ? t('tower.backToTower')
                        : store.setup.matchType === 'campaign' || isPuzzleMatch
                          ? t('battle.toCampaign')
                          : t('battle.toArena')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {postDialogueMissionId && activeMission?.story.postDialogue && (
        <StoryDialogueModal
          title={missionText(activeMission).name}
          lines={activeMission.story.postDialogue}
          finishLabel={t('common.close')}
          onFinish={() => setPostDialogueMissionId(null)}
          onSkip={() => setPostDialogueMissionId(null)}
        />
      )}
      {pendingNextMission && pendingNextMission.story.preDialogue && (
        <StoryDialogueModal
          title={missionText(pendingNextMission).name}
          lines={pendingNextMission.story.preDialogue}
          finishLabel={t('campaign.startMission')}
          onFinish={() => {
            const next = pendingNextMission;
            setPendingNextMission(null);
            launchCampaignMission(next);
          }}
          onSkip={() => {
            const next = pendingNextMission;
            setPendingNextMission(null);
            launchCampaignMission(next);
          }}
        />
      )}
      <SkillIntroModal />
      <RotateOverlay />
    </div>
  );
}
