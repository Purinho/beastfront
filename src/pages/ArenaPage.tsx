import { useState } from 'react';
import { FactionEmblem } from '@/components/FactionEmblem';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_PVP_SEASON, type ArenaDefender } from '@/data/pvpSeason';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import {
  calculateEloDelta,
  getLeagueForRating,
  PVP_DAILY_BONUS_MAX_WINS,
  PVP_SEASON_REWARDS,
} from '@/engine/pvp';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { formatValidationError } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { getMatchedOpponents, useArenaStore } from '@/store/useArenaStore';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

export function ArenaPage({ onNavigate }: Props) {
  const { locale, t, cardName, deckName, bgeText } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const markHintSeen = usePlayerStore((s) => s.markHintSeen);
  const arena = useArenaStore((s) => s.arena);
  const setDefenseDeck = useArenaStore((s) => s.setDefenseDeck);
  const startMatch = useBattleStore((s) => s.startMatch);

  const [feedback, setFeedback] = useState<string | null>(null);

  const activeDeck =
    save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
  const deckValidation = validateDeck(
    activeDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const currentLeague = getLeagueForRating(arena.rating);
  const peakLeague = getLeagueForRating(arena.peakRating);
  const seasonReward = PVP_SEASON_REWARDS[peakLeague];
  const today = new Date().toISOString().slice(0, 10);
  const dailyWinsDone = Math.min(
    PVP_DAILY_BONUS_MAX_WINS,
    arena.dailyWinsDate === today ? arena.dailyWinsCount : 0
  );
  const opponents = getMatchedOpponents(arena);
  const seasonBge = ACTIVE_PVP_SEASON.bges[0];
  const seasonBgeText = seasonBge ? bgeText(seasonBge.id, seasonBge.name) : null;

  const handleSaveDefense = (): void => {
    const res = setDefenseDeck(activeDeck);
    if (res.ok) {
      setFeedback(t('arena.defenseUpdated'));
    } else {
      setFeedback(res.reason);
    }
  };

  const handleChallenge = (defender: ArenaDefender): void => {
    if (!deckValidation.valid) return;
    startMatch(
      {
        playerDeckId: activeDeck.id,
        enemyDeckId: defender.deck.id,
        difficulty: 'hard',
        mode: ACTIVE_PVP_SEASON.mode,
        bgeId: seasonBge?.id ?? null,
        matchType: 'pvp',
        pvpDefenderId: defender.id,
      },
      activeDeck,
      defender.deck
    );
    onNavigate('arena');
  };

  const showArenaCoachmark =
    !save.tutorial.skipped &&
    save.tutorial.completedStep >= 4 &&
    !save.tutorial.seenHints.includes('hint_pvp_arena');

  return (
    <div className="safe-frame mx-auto flex w-full max-w-6xl flex-col gap-2 p-2 tall-landscape:gap-3 tall-landscape:p-4">
      {showArenaCoachmark && (
        <TutorialBanner
          stepLabel={t('tutorial.tipLabel')}
          message={t('tutorial.coachPvpArena')}
          onDismiss={() => markHintSeen('hint_pvp_arena')}
        />
      )}
      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
        <div>
          <h1 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">{t('arena.title')}</h1>
          <p className="text-[11px] text-[#D6D3D1] tall-landscape:text-xs">{t('arena.subtitle')}</p>
          <p className="mt-0.5 text-[10px] text-[#FDE68A]/80 tall-landscape:text-[11px]">{t('arena.offlineNote')}</p>
        </div>
      </div>

      {/* Rating, Season & Defense Deck */}
      <div className="grid gap-2 sm:grid-cols-3 tall-landscape:gap-3">
        <div className="adventure-panel space-y-1 rounded-2xl border p-3 text-xs">
          <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
            {t('arena.ratingTitle')}
          </p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#F5F5F4]">{arena.rating} Elo</span>
            <span className="rounded bg-[#D97706]/20 px-2 py-0.5 font-bold text-[#FDE68A]">
              {t('arena.currentLeague')}: {t(`league.${currentLeague}`)}
            </span>
          </div>
          <p className="text-[#D6D3D1]">
            {t('arena.peakLeague', {
              rating: arena.peakRating,
              league: t(`league.${peakLeague}`),
            })}
          </p>
          <p className="text-[#86EFAC]">
            {t('arena.seasonReward', { gold: seasonReward.gold, sp: seasonReward.sp })}
          </p>
          <p className="text-[#FDE68A]">{t('arena.dailyBonus', { done: dailyWinsDone })}</p>
        </div>

        <div className="adventure-panel space-y-1 rounded-2xl border p-3 text-xs">
          <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
            {t('arena.seasonTitle')}
          </p>
          <p className="text-base font-bold text-[#F5F5F4]">
            {locale === 'en' ? ACTIVE_PVP_SEASON.nameEn : ACTIVE_PVP_SEASON.nameDe}
          </p>
          {seasonBgeText && (
            <p className="font-semibold text-[#FDE68A]">
              {t('arena.seasonBge', { name: seasonBgeText.name })} ·{' '}
              <span className="font-normal text-[#D6D3D1]">{seasonBgeText.desc}</span>
            </p>
          )}
          <p className="text-[#A8A29E]">{t('arena.seasonRules')}</p>
        </div>

        <div className="adventure-panel flex flex-col justify-between gap-2 rounded-2xl border p-3 text-xs">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
              {t('arena.defenseTitle')}
            </p>
            {arena.defenseDeck ? (
              <p className="font-semibold text-[#F5F5F4]">
                {t('arena.defenseSaved', {
                  name: deckName(arena.defenseDeck),
                  level: arena.defenseDeck.commanderLevel,
                })}
              </p>
            ) : (
              <p className="text-[#A8A29E]">{t('arena.defenseMissing')}</p>
            )}
            <p className="text-[11px] text-[#A8A29E]">
              {t('campaign.activeDeckLabel')} <strong>{deckName(activeDeck)}</strong>
            </p>
          </div>
          <div className="space-y-1">
            <button
              type="button"
              disabled={!deckValidation.valid}
              onClick={handleSaveDefense}
              className="min-h-[40px] w-full rounded-lg border border-[#D97706] bg-[#1C1917] px-3 font-semibold text-[#FDE68A] disabled:opacity-45"
            >
              {t('arena.defenseSaveBtn')}
            </button>
            {feedback && <p className="text-[11px] text-[#86EFAC]">{feedback}</p>}
          </div>
        </div>
      </div>

      {!deckValidation.valid && deckValidation.errors[0] && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7F1D1D] bg-[#450A0A]/40 p-3 text-xs text-[#FCA5A5]">
          <span>
            {t('campaign.deckInvalidNote', {
              detail: formatValidationError(deckValidation.errors[0], locale),
            })}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('deckbuilder')}
            className="underline text-[#D97706]"
          >
            {t('campaign.changeDeck')}
          </button>
        </div>
      )}

      {/* Matched Opponents */}
      <section className="adventure-panel space-y-2 rounded-2xl border p-3">
        <h2 className="text-sm font-bold text-[#FDE68A]">{t('arena.opponentsTitle')}</h2>
        <div className="grid gap-2 sm:grid-cols-3 tall-landscape:gap-3">
          {opponents.map((def) => {
            const cmd = CARD_CATALOG_BY_ID[def.deck.commanderId];
            const artUrl = cmd ? getCardArtworkUrl(cmd.id) : null;
            const winElo = calculateEloDelta(arena.rating, def.rating, 'win').attackerDelta;
            const lossElo = calculateEloDelta(arena.rating, def.rating, 'loss').attackerDelta;
            const defLeague = getLeagueForRating(def.rating);
            const displayName = locale === 'en' ? def.nameEn : def.nameDe;
            return (
              <div
                key={def.id}
                className="flex flex-col justify-between gap-2.5 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  {artUrl && cmd ? (
                    <img
                      src={artUrl}
                      alt={cardName(cmd.id, cmd.name)}
                      className="h-16 w-12 shrink-0 rounded border border-[#D97706]/50 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded border border-[#44403C] bg-[#292524]">
                      {cmd && <FactionEmblem faction={cmd.faction} size={24} />}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#F5F5F4]">{displayName}</p>
                    <p className="text-[#FDE68A]">
                      {def.rating} Elo · {t(`league.${defLeague}`)}
                    </p>
                    {cmd && (
                      <p className="truncate text-[11px] text-[#A8A29E]">
                        {cardName(cmd.id, cmd.name)} ({t('common.levelShort', { level: def.deck.commanderLevel })})
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#44403C]/60 pt-2">
                  <span className="text-[11px] text-[#A8A29E]">
                    {t('arena.eloPreview', { win: winElo, loss: lossElo })}
                  </span>
                  <button
                    type="button"
                    disabled={!deckValidation.valid}
                    onClick={() => handleChallenge(def)}
                    className="min-h-[40px] rounded-lg bg-[#D97706] px-3 font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
                  >
                    {t('arena.challengeBtn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Match History */}
      <section className="adventure-panel space-y-2 rounded-2xl border p-3 text-xs">
        <h2 className="text-sm font-bold text-[#F5F5F4]">{t('arena.historyTitle')}</h2>
        {arena.history.length === 0 ? (
          <p className="text-[#A8A29E]">{t('arena.historyEmpty')}</p>
        ) : (
          <div className="space-y-1.5">
            {arena.history.slice(0, 8).map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#44403C]/70 bg-[#1C1917] px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={
                      'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ' +
                      (m.outcome === 'win'
                        ? 'bg-[#14532D]/70 text-[#86EFAC]'
                        : 'bg-[#7F1D1D]/70 text-[#FCA5A5]')
                    }
                  >
                    {m.outcome === 'win' ? t('battle.resultWin') : t('battle.resultLoss')}
                  </span>
                  <span className="font-semibold text-[#F5F5F4]">{m.defenderName}</span>
                  <span className="text-[#A8A29E]">({m.defenderRating} Elo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      'font-bold ' + (m.eloDelta >= 0 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]')
                    }
                  >
                    {m.eloDelta >= 0 ? `+${m.eloDelta}` : m.eloDelta} Elo → {m.newRating}
                  </span>
                  <span className="text-[11px] text-[#86EFAC]">
                    {m.verified ? t('arena.verifiedBadge') : t('arena.unverifiedBadge')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
