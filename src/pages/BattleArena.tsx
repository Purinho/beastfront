import { useState } from 'react';
import { BattleCard } from '@/components/BattleCard';
import { CardDetailModal } from '@/components/CardDetailModal';
import { CombatLogDrawer } from '@/components/CombatLogDrawer';
import { RotateOverlay } from '@/components/RotateOverlay';
import { getNextCampaignMission } from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { AI_REFERENCE_DECKS } from '@/data/starterDecks';
import { createRegistry } from '@/engine/skills/registry';
import type { AiDifficulty, BattleCardInstance, BattleMode, DeckDefinition, PlayerSide } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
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
    'min-h-[44px] rounded-md border px-3 text-xs sm:text-sm ' +
    (active
      ? 'border-[#D97706] bg-[#D97706] font-semibold text-[#1C1917]'
      : 'border-[#57534E] bg-[#1C1917] text-[#F5F5F4]')
  );
}

interface NavProps {
  onNavigate(view: AppView): void;
}

export function QuickBattleSetup({ onNavigate }: NavProps) {
  const { locale, t, deckName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const setActiveDeck = usePlayerStore((s) => s.setActiveDeck);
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
    startMatch(setup, playerDeck, enemyDeck);
    onNavigate('arena');
  };

  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:p-4">
      <div className="space-y-3 rounded-xl border border-[#44403C] bg-[#292524] p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-[#D97706]">{t('battle.setupTitle')}</h1>
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className="min-h-[44px] rounded-lg border border-[#57534E] px-3 text-xs"
          >
            {t('battle.backToHub')}
          </button>
        </div>

        {savedMatch && (
          <div className="rounded-lg border border-[#D97706] bg-[#1C1917] p-3 text-xs">
            <p className="mb-2 font-semibold text-[#FDE68A]">{t('battle.savedMatchBanner')}</p>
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

        <fieldset className="space-y-1">
          <legend className="text-xs text-[#A8A29E]">{t('battle.yourDeck')}</legend>
          <div className="flex flex-wrap gap-2">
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
                className="underline text-[#D97706]"
              >
                {t('nav.deckbuilder')}
              </button>
              {t('battle.invalidDeckFixEnd')}
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-1">
          <legend className="text-xs text-[#A8A29E]">{t('battle.enemyDeck')}</legend>
          <div className="flex flex-wrap gap-2">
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

        <div className="grid gap-3 sm:grid-cols-2">
          <fieldset className="space-y-1">
            <legend className="text-xs text-[#A8A29E]">{t('battle.aiDifficulty')}</legend>
            <div className="flex gap-2">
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
            <legend className="text-xs text-[#A8A29E]">{t('battle.modeLabel')}</legend>
            <div className="flex flex-wrap gap-2">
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

        <button
          type="button"
          disabled={!playerValidation.valid}
          className="min-h-[48px] w-full rounded-lg bg-[#D97706] text-base font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
          onClick={handleStart}
        >
          {t('battle.startMatch')}
        </button>
      </div>
    </div>
  );
}

export function BattleArena({ onNavigate }: NavProps) {
  const { t, cardName } = useI18n();
  const store = useBattleStore();
  const showLogDefault = usePlayerStore((s) => s.save.settings.showCombatLog);
  const audioMuted = usePlayerStore((s) => s.save.settings.audioMuted);
  const updateSettings = usePlayerStore((s) => s.updateSettings);
  const { state, phase, popups, currentEvent, log, speed, auto, lastReward } = store;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspect, setInspect] = useState<BattleCardInstance | null>(null);
  const [logOpen, setLogOpen] = useState(showLogDefault);
  const [dragStartY, setDragStartY] = useState<number | null>(null);
  const [confirmSurrender, setConfirmSurrender] = useState(false);

  if (!state) return <QuickBattleSetup onNavigate={onNavigate} />;

  const me = state.sides.player;
  const foe = state.sides.enemy;
  const canAct = phase === 'awaiting_player_input';
  const selected = me.hand.find((c) => c.instanceId === selectedId) ?? null;

  const play = (card: BattleCardInstance): void => {
    const idx = me.hand.findIndex((c) => c.instanceId === card.instanceId);
    if (idx < 0 || !canAct) return;
    setSelectedId(null);
    setInspect(null);
    store.playCard(idx);
  };

  const field = (c: BattleCardInstance, size: 'field' | 'commander' = 'field') => (
    <BattleCard
      key={c.instanceId}
      card={c}
      size={size}
      popups={popups.filter((p) => p.targetId === c.instanceId)}
      attacking={currentEvent?.type === 'ATTACK_DECLARED' && currentEvent.attackerId === c.instanceId}
      hit={currentEvent?.type === 'DAMAGE_DEALT' && currentEvent.targetId === c.instanceId}
      onClick={() => {
        setSelectedId(null);
        setInspect(c);
      }}
    />
  );

  const row = (cards: BattleCardInstance[], label: string) => (
    <div className="relative flex min-h-0 flex-1 items-center gap-2 rounded-lg border border-[#44403C]/35 bg-[#292524]/25 px-2.5 py-1.5 md:gap-3 md:px-4 md:py-2">
      {cards.length === 0 && (
        <span className="pointer-events-none text-xs uppercase tracking-wider text-[#57534E] md:text-sm">
          {label}
        </span>
      )}
      {cards.map((c) => field(c))}
    </div>
  );

  const speeds: ReadonlyArray<{ v: PlaybackSpeed; label: string }> = [
    { v: 1, label: '1x' },
    { v: 2, label: '2x' },
    { v: 0, label: '⚡' },
  ];
  const sideLabel = (s: PlayerSide): string => (s === 'player' ? t('common.you') : t('common.enemy'));
  const busy = phase === 'playing_events' || phase === 'ai_thinking' || phase === 'skipping';

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-[#1C1917] text-[#F5F5F4]">
      <header className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#44403C] bg-[#292524] px-3 py-1.5 text-xs md:min-h-[52px] md:px-5 md:text-sm">
        <span className="font-medium text-[#E7E5E4]">
          {t('battle.turnHeader')}{' '}
          <strong className="text-[#F5F5F4]">{state.turnNumber}/{state.config.maxTurns}</strong> ·{' '}
          <strong className={state.activeSide === 'player' ? 'text-[#D97706]' : 'text-[#FCA5A5]'}>
            {sideLabel(state.activeSide)}
          </strong>
          {phase === 'ai_thinking' ? t('battle.thinking') : ''} ·{' '}
          {t('battle.enemyHandDeck', { hand: foe.hand.length, deck: foe.deck.length })}
        </span>
        <span className="flex items-center gap-1.5">
          {speeds.map((sp) => (
            <button
              key={sp.v}
              type="button"
              onClick={() => store.setSpeed(sp.v)}
              className={
                'min-h-[34px] min-w-[38px] rounded-md border px-2.5 text-xs font-semibold md:min-h-[38px] md:px-3 md:text-sm ' +
                (speed === sp.v
                  ? 'border-[#D97706] bg-[#D97706]/15 text-[#D97706]'
                  : 'border-[#57534E] bg-[#1C1917]')
              }
            >
              {sp.label}
            </button>
          ))}
          <button
            type="button"
            onClick={store.toggleAuto}
            className={
              'min-h-[34px] rounded-md border px-3 text-xs font-semibold md:min-h-[38px] md:px-3.5 md:text-sm ' +
              (auto
                ? 'border-[#D97706] bg-[#D97706]/15 text-[#D97706]'
                : 'border-[#57534E] bg-[#1C1917]')
            }
          >
            {t('battle.auto')}
          </button>
          <button
            type="button"
            onClick={store.skip}
            disabled={phase === 'match_over' || phase === 'skipping'}
            className="min-h-[34px] rounded-md border border-[#57534E] bg-[#1C1917] px-3 text-xs font-semibold md:min-h-[38px] md:px-3.5 md:text-sm"
          >
            {t('battle.skip')}
          </button>
          <button
            type="button"
            onClick={() => setLogOpen((o) => !o)}
            className={
              'min-h-[34px] rounded-md border px-3 text-xs font-semibold md:min-h-[38px] md:px-3.5 md:text-sm ' +
              (logOpen
                ? 'border-[#D97706] bg-[#D97706]/15 text-[#D97706]'
                : 'border-[#57534E] bg-[#1C1917]')
            }
          >
            {t('battle.log')}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ audioMuted: !audioMuted })}
            className="min-h-[34px] rounded-md border border-[#57534E] bg-[#1C1917] px-2.5 text-xs font-semibold md:min-h-[38px] md:px-3 md:text-sm"
            aria-label={audioMuted ? t('battle.unmuteAria') : t('battle.muteAria')}
            title={audioMuted ? t('battle.unmuteAria') : t('battle.muteAria')}
          >
            {audioMuted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmSurrender(true)}
            disabled={phase === 'match_over'}
            className="min-h-[34px] rounded-md border border-[#7F1D1D] bg-[#450A0A]/40 px-3 text-xs font-semibold text-[#FCA5A5] md:min-h-[38px] md:px-3.5 md:text-sm"
          >
            {t('battle.surrender')}
          </button>
        </span>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 gap-3 px-3 py-2 md:gap-5 md:px-5 md:py-3">
        <div className="flex w-[92px] shrink-0 flex-col justify-between gap-3 py-1 sm:w-[116px] md:w-[144px] lg:w-[164px]">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            {field(foe.commander, 'commander')}
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            {field(me.commander, 'commander')}
          </div>
        </div>
        <div className="no-scrollbar flex min-w-0 flex-1 flex-col gap-1.5 overflow-x-auto md:gap-2">
          {row(foe.structures, t('battle.enemyStructures'))}
          {row(foe.assaults, t('battle.enemyFront'))}
          <div className="my-0.5 h-px shrink-0 bg-gradient-to-r from-[#D97706]/40 via-[#57534E] to-transparent" />
          {row(me.assaults, t('battle.yourFront'))}
          {row(me.structures, t('battle.yourStructures'))}
        </div>
      </div>

      <div className="relative flex h-[104px] shrink-0 items-center justify-center gap-3 border-t border-[#44403C] bg-[#292524]/70 px-3 py-2 sm:h-[124px] md:h-[146px] md:gap-4 lg:h-[164px]">
        {me.hand.map((c) => (
          <div
            key={c.instanceId}
            className="h-full touch-none"
            onPointerDown={(e) => {
              if (canAct) setDragStartY(e.clientY);
            }}
            onPointerUp={(e) => {
              if (canAct && dragStartY !== null && dragStartY - e.clientY > 48) {
                play(c);
              }
              setDragStartY(null);
            }}
            onPointerCancel={() => setDragStartY(null)}
          >
            <BattleCard
              card={c}
              size="hand"
              selected={selectedId === c.instanceId}
              dimmed={!canAct}
              onClick={() => {
                if (!canAct) return;
                setInspect(null);
                if (selectedId === c.instanceId) play(c);
                else setSelectedId(c.instanceId);
              }}
            />
          </div>
        ))}
        {me.hand.length === 0 && (
          <span className="self-center text-sm text-[#A8A29E]">{t('battle.emptyHand')}</span>
        )}
        {busy && (
          <span className="absolute right-4 top-2 text-xs text-[#A8A29E] md:text-sm">
            {t('battle.playingEvents')}
          </span>
        )}
      </div>

      <CombatLogDrawer open={logOpen} lines={log} onClose={() => setLogOpen(false)} />

      {(selected ?? inspect) && (
        <CardDetailModal
          card={(selected ?? inspect) as BattleCardInstance}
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
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-[#7F1D1D] bg-[#292524] p-4 text-center text-sm">
            <h3 className="text-base font-bold text-[#FCA5A5]">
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
                className="min-h-[44px] flex-1 rounded-lg border border-[#57534E]"
              >
                {t('battle.keepPlaying')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSurrender(false);
                  store.surrender();
                }}
                className="min-h-[44px] flex-1 rounded-lg bg-[#991B1B] font-bold text-[#FEE2E2]"
              >
                {t('battle.surrender')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Result Modal */}
      {phase === 'match_over' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-[#D97706] bg-[#292524] p-5 text-center">
            <h2 className="text-3xl font-bold text-[#D97706]">
              {state.winner === 'player'
                ? t('battle.resultWin')
                : state.winner === 'enemy'
                  ? t('battle.resultLoss')
                  : t('battle.resultDraw')}
            </h2>
            <p className="text-xs text-[#A8A29E]">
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
            <p className="text-xs text-[#D6D3D1]">
              {t('battle.remainingHp', {
                playerHp: Math.max(0, me.commander.currentHp),
                enemyHp: Math.max(0, foe.commander.currentHp),
              })}
            </p>
            {lastReward && (
              <div className="space-y-1 rounded-lg border border-[#44403C] bg-[#1C1917] px-3 py-2 text-sm">
                {lastReward.isFirstClear && (
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#4ADE80]">
                    {t('battle.campaignFirstClear')}
                  </p>
                )}
                {lastReward.gold === 0 && lastReward.sp === 0 ? (
                  <span className="text-xs text-[#FCA5A5]">
                    {t('battle.zeroRewardEarlySurrender')}
                  </span>
                ) : (
                  <span className="font-bold text-[#FDE68A]">
                    {t('battle.rewardLine', { gold: lastReward.gold, sp: lastReward.sp })}
                  </span>
                )}
                {lastReward.cardDropId && (
                  <p className="text-xs text-[#86EFAC]">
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
                  <p className="text-xs font-bold text-[#FBBF24]">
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
                  <p className="text-xs text-[#DDD6FE]">
                    {t('battle.commanderDuplicateRefund', {
                      sp: lastReward.commanderDuplicateSp,
                    })}
                  </p>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {store.setup.matchType === 'campaign' &&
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
                      className="min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-3 text-xs font-bold text-[#1C1917]"
                      onClick={() =>
                        store.startMatch(
                          {
                            playerDeckId: store.playerDeck.id,
                            enemyDeckId: nextMission.enemyDeck.id,
                            difficulty: nextMission.difficulty,
                            mode: nextMission.mode,
                            matchType: 'campaign',
                            missionId: nextMission.id,
                          },
                          store.playerDeck,
                          nextMission.enemyDeck
                        )
                      }
                    >
                      {t('battle.nextMission')}
                    </button>
                  );
                })()}
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-3 text-xs font-bold text-[#1C1917]"
                onClick={() => store.startMatch(store.setup, store.playerDeck, store.enemyDeck)}
              >
                {t('battle.rematch')}
              </button>
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-lg border border-[#57534E] px-3 text-xs"
                onClick={() => {
                  store.backToSetup();
                  onNavigate('deckbuilder');
                }}
              >
                {t('battle.editDeck')}
              </button>
              <button
                type="button"
                className="min-h-[44px] flex-1 rounded-lg border border-[#57534E] px-3 text-xs"
                onClick={() => {
                  store.backToSetup();
                  onNavigate(store.setup.matchType === 'campaign' ? 'campaign' : 'hub');
                }}
              >
                {store.setup.matchType === 'campaign'
                  ? t('battle.toCampaign')
                  : t('battle.backToHub')}
              </button>
            </div>
          </div>
        </div>
      )}
      <RotateOverlay />
    </div>
  );
}
