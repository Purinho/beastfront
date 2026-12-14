import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { playSfx } from '@/audio/sfx';
import { CardFrame } from '@/components/CardFrame';
import { FactionEmblem } from '@/components/FactionEmblem';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { BOOSTER_COST_GOLD, PITY_THRESHOLDS } from '@/data/economy';
import { FACTIONS } from '@/data/factions';
import { getProgressionUnlocks } from '@/data/progression';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import type { FactionId, Rarity } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import { usePlayerStore, type BoosterPullItem } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

interface Props {
  onNavigate(view: AppView): void;
}

const RARITY_GLOW: Readonly<Record<Rarity, string>> = {
  common: 'shadow-md',
  rare: 'shadow-[0_0_22px_rgba(59,130,246,0.55)]',
  epic: 'shadow-[0_0_28px_rgba(168,85,247,0.75)] ring-2 ring-[#C084FC]/80',
  legendary: 'shadow-[0_0_36px_rgba(251,191,36,0.9)] ring-2 ring-[#FDE047]',
};

function BoosterPackSvg({ faction }: { faction?: FactionId | undefined }) {
  const meta = faction ? FACTIONS[faction] : null;
  const c1 = meta ? meta.primaryColor : '#D97706';
  const c2 = meta ? meta.accentColor : '#FDE68A';

  return (
    <svg viewBox="0 0 120 156" className="h-[118px] w-auto tall-landscape:h-[164px] drop-shadow-2xl" aria-hidden>
      <defs>
        <linearGradient id={`pack_${faction ?? 'std'}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor="#1C1410" />
        </linearGradient>
      </defs>
      {/* Crimped Top & Bottom Foil Edges */}
      <path d="M16 6 L104 6 L100 18 L20 18 Z" fill={c2} opacity="0.85" />
      <path d="M20 138 L100 138 L104 150 L16 150 Z" fill={c2} opacity="0.85" />
      {/* Main Foil Body */}
      <rect
        x="16"
        y="16"
        width="88"
        height="124"
        rx="8"
        fill={`url(#pack_${faction ?? 'std'})`}
        stroke={c2}
        strokeWidth="3"
      />
      {/* Diagonal Highlight */}
      <path d="M22 24 L98 24 L36 132 L22 132 Z" fill="#FFFFFF" opacity="0.09" />
      {/* Center Emblem Crest */}
      <circle cx="60" cy="76" r="24" fill="#1C1410" stroke={c2} strokeWidth="2.5" />
      <polygon points="60,58 66,70 79,72 69,81 72,94 60,87 48,94 51,81 41,72 54,70" fill={c2} />
      {/* Tear Strip */}
      <line x1="16" y1="26" x2="104" y2="26" stroke="#FEF08A" strokeWidth="1.5" strokeDasharray="4 3" />
    </svg>
  );
}

export function ShopPage({ onNavigate }: Props) {
  const { t, factionName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const openBooster = usePlayerStore((s) => s.openBooster);
  const completeTutorialStep = usePlayerStore((s) => s.completeTutorialStep);
  const markHintSeen = usePlayerStore((s) => s.markHintSeen);
  const salvageSurplus = usePlayerStore((s) => s.salvageSurplus);

  const [pulls, setPulls] = useState<BoosterPullItem[] | null>(null);
  const [lastFaction, setLastFaction] = useState<FactionId | undefined>(undefined);
  const [packTorn, setPackTorn] = useState(false);
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [surplusMsg, setSurplusMsg] = useState<string | null>(null);

  const stdCost = BOOSTER_COST_GOLD.standard;
  const facCost = BOOSTER_COST_GOLD.faction;
  const activeFactionBoosters = [...ACTIVE_RELEASE_CONFIG.enabledFactions].filter(
    (fid) => !FACTIONS[fid].isWildcard
  );
  const unlocks = getProgressionUnlocks(save);
  const factionBoostersUnlocked = unlocks.factionBoosters;
  const isTutorialFreePack = !save.tutorial.skipped && save.tutorial.completedStep === 1;
  const isTutorialPostPack = !save.tutorial.skipped && save.tutorial.completedStep === 2;
  const showFactionHint =
    !save.tutorial.skipped &&
    factionBoostersUnlocked &&
    save.tutorial.completedStep >= 4 &&
    !save.tutorial.seenHints.includes('hint_faction_boosters');

  const epicIn = Math.max(1, PITY_THRESHOLDS.epicOrHigherPack - save.pity.packsSinceEpicOrHigher);
  const legIn = Math.max(1, PITY_THRESHOLDS.legendaryPack - save.pity.packsSinceLegendary);
  const allRevealed = pulls !== null && packTorn && revealed.every(Boolean);

  const handleBuy = (faction?: FactionId): void => {
    if (!faction && isTutorialFreePack) {
      const freePulls = completeTutorialStep(2);
      if (!freePulls) return;
      setErrorMsg(null);
      setSurplusMsg(null);
      setLastFaction(undefined);
      setPulls(freePulls);
      setPackTorn(false);
      setRevealed([false, false, false]);
      return;
    }
    const res = openBooster(faction ? { faction } : {});
    if (!res.ok) {
      setErrorMsg(res.reason);
      return;
    }
    setErrorMsg(null);
    setSurplusMsg(null);
    setLastFaction(faction);
    setPulls(res.pulls);
    setPackTorn(false);
    setRevealed([false, false, false]);
  };

  const handleTearPack = (): void => {
    playSfx('reveal', save.settings.audioMuted);
    setPackTorn(true);
  };

  const handleSurplusSalvage = (): void => {
    const res = salvageSurplus();
    if (res.salvagedCount === 0) {
      setSurplusMsg(t('shop.surplusNone'));
    } else {
      setSurplusMsg(
        t('shop.surplusDone', { count: res.salvagedCount, sp: res.totalSpGain })
      );
    }
  };

  const revealIndex = (idx: number): void => {
    if (!revealed[idx]) playSfx('reveal', save.settings.audioMuted);
    setRevealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const revealAll = (): void => {
    if (!revealed.every(Boolean)) playSfx('reveal', save.settings.audioMuted);
    setRevealed([true, true, true]);
  };

  const activeCost = lastFaction ? facCost : stdCost;

  return (
    <div className="safe-frame mx-auto flex h-full w-full max-w-6xl flex-col gap-2 overflow-hidden p-2 tall-landscape:gap-3 tall-landscape:p-4">
      {isTutorialFreePack && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 2, total: 4 })}
          message={t('tutorial.shopOpenFreePack')}
          actionLabel={pulls === null ? t('tutorial.shopFreePackBtn') : undefined}
          onAction={pulls === null ? () => handleBuy() : undefined}
        />
      )}
      {isTutorialPostPack && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 2, total: 4 })}
          message={allRevealed ? t('tutorial.shopGoForgeHint') : t('tutorial.shopRevealCardsHint')}
          actionLabel={t('tutorial.shopGoForgeBtn')}
          onAction={() => onNavigate('deckbuilder')}
        />
      )}
      {showFactionHint && (
        <TutorialBanner
          stepLabel={t('tutorial.tipLabel')}
          message={t('tutorial.coachFactionBoosters')}
          onDismiss={() => markHintSeen('hint_faction_boosters')}
        />
      )}

      {/* Compact Shop Header Bar */}
      <div className="adventure-panel flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 tall-landscape:py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="rounded-md bg-[#1C1410] px-2 py-1 font-bold text-[#FDE68A]">
            {t('shop.pityEpic', { count: epicIn })}
          </span>
          <span className="rounded-md bg-[#1C1410] px-2 py-1 font-bold text-[#F59E0B]">
            {t('shop.pityLegendary', { count: legIn })}
          </span>
        </div>
        {unlocks.salvageAndCraft && (
          <button
            type="button"
            onClick={handleSurplusSalvage}
            className="min-h-[34px] rounded-lg border border-[#F59E0B]/60 bg-[#1C1410] px-3 text-xs font-bold text-[#FDE68A]"
          >
            {t('deckbuilder.salvageSurplus')}
          </button>
        )}
      </div>

      {surplusMsg && (
        <div className="shrink-0 rounded-lg border border-[#D97706]/60 bg-[#231812] px-3 py-1 text-xs text-[#FDE68A]">
          {surplusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="shrink-0 rounded-lg border border-[#7F1D1D] bg-[#450A0A]/50 px-3 py-1 text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      {/* Selection vs. Pack Opening Stage */}
      {pulls === null ? (
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 tall-landscape:gap-4">
          {/* Standard Booster */}
          <div className="adventure-panel flex min-h-0 flex-col justify-between gap-2 rounded-2xl border p-3 tall-landscape:p-4">
            <div className="flex min-h-0 items-center gap-3">
              <div className="shrink-0">
                <BoosterPackSvg />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
                  {t('shop.standardBooster')}
                </h2>
                <p className="mt-1 line-clamp-3 text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
                  {t('shop.standardBoosterDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!isTutorialFreePack && save.gold < stdCost}
              onClick={() => handleBuy()}
              className={
                'min-h-[42px] w-full shrink-0 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-xs font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:from-[#44403C] disabled:to-[#44403C] disabled:text-[#A8A29E] tall-landscape:text-sm ' +
                (isTutorialFreePack ? 'ring-2 ring-[#FDE047] animate-pulse' : '')
              }
            >
              {isTutorialFreePack
                ? t('tutorial.shopFreePackBtn')
                : save.gold >= stdCost
                  ? t('shop.openStandardBtn', { cost: stdCost })
                  : t('shop.notEnoughGoldBtn', { cost: stdCost })}
            </button>
          </div>

          {/* Faction Boosters */}
          <div className="adventure-panel flex min-h-0 flex-col justify-between gap-2 rounded-2xl border p-3 tall-landscape:p-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
                {t('shop.factionBooster')}
              </h2>
              <p className="mt-0.5 text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
                {t('shop.factionBoosterDesc', { cost: facCost })}
              </p>
            </div>
            {factionBoostersUnlocked ? (
              <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5 sm:grid-cols-3">
                {activeFactionBoosters.map((fid) => (
                  <button
                    key={fid}
                    type="button"
                    disabled={save.gold < facCost}
                    onClick={() => handleBuy(fid)}
                    className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border border-[#7C5832] bg-[#1C1410]/90 px-2 py-1 text-xs font-bold transition hover:border-[#F59E0B] disabled:opacity-45"
                  >
                    <span className="flex items-center gap-1 truncate">
                      <FactionEmblem faction={fid} size={14} /> {factionName(fid)}
                    </span>
                    <span className="text-[10px] text-[#FDE68A]">🪙 {facCost}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="flex flex-1 items-center justify-center rounded-xl border border-[#44403C] bg-[#1C1410]/60 p-3 text-center text-xs text-[#A8A29E]">
                {t('shop.factionLocked')}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="adventure-panel flex min-h-0 flex-1 flex-col justify-between gap-2 rounded-2xl border p-2.5 tall-landscape:p-4">
          {/* Header + Actions */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-[#FDE68A] tall-landscape:text-base">
              {lastFaction
                ? t('shop.factionBoosterTitle', { faction: factionName(lastFaction) })
                : t('shop.standardBooster')}{' '}
              · {!packTorn ? t('shop.tearPackPrompt') : allRevealed ? t('shop.opened') : t('shop.tapToReveal')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {packTorn && !allRevealed && (
                <button
                  type="button"
                  onClick={revealAll}
                  className="min-h-[34px] rounded-lg border border-[#F59E0B] px-3 text-xs font-extrabold text-[#FDE68A]"
                >
                  {t('shop.revealAll')}
                </button>
              )}
              <button
                type="button"
                disabled={save.gold < activeCost}
                onClick={() => handleBuy(lastFaction)}
                className="min-h-[34px] rounded-lg bg-[#D97706] px-3 text-xs font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
              >
                {t('shop.anotherPack', { cost: activeCost })}
              </button>
              <button
                type="button"
                onClick={() => setPulls(null)}
                className="min-h-[34px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-semibold"
              >
                {t('shop.backToSelection')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deckbuilder')}
                className={
                  'min-h-[34px] rounded-lg px-3 text-xs font-semibold ' +
                  (isTutorialPostPack
                    ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] font-extrabold text-[#1C1917] ring-2 ring-[#FDE047]'
                    : 'border border-[#7C5832] bg-[#1C1410]')
                }
              >
                {isTutorialPostPack ? t('tutorial.shopGoForgeBtn') : t('shop.toCollection')}
              </button>
            </div>
          </div>

          {/* Tear Pack Stage vs 3 Cards Stage */}
          <AnimatePresence mode="wait">
            {!packTorn ? (
              <motion.div
                key="closed-pack"
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.18, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2"
              >
                <motion.button
                  type="button"
                  onClick={handleTearPack}
                  animate={{ rotate: [0, -2.5, 2.5, -1.5, 0] }}
                  transition={{ repeat: Infinity, duration: 2.2 }}
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.94 }}
                  className="flex flex-col items-center gap-2 rounded-2xl bg-transparent p-2"
                >
                  <BoosterPackSvg faction={lastFaction} />
                  <span className="rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-4 py-1 text-xs font-extrabold text-[#1C1917] shadow-lg">
                    ✨ {t('shop.tearPackBtn')}
                  </span>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="cards-stage"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.24 }}
                className="mx-auto grid min-h-0 w-full max-w-3xl flex-1 grid-cols-3 items-center gap-2.5 tall-landscape:gap-4"
              >
                {pulls.map((item, idx) => {
                  const { card, autoSalvagedSp } = item;
                  const isOpen = revealed[idx] === true;
                  const stats = resolveCardStats(card, 'single', 1);
                  const isHighRarity = card.rarity === 'epic' || card.rarity === 'legendary';
                  return (
                    <div key={`${card.id}_${idx}`} className="flex h-full min-h-0 flex-col items-center justify-center gap-1">
                      <motion.button
                        type="button"
                        onClick={() => revealIndex(idx)}
                        animate={isOpen ? { rotateY: 0, scale: 1 } : { scale: 0.96 }}
                        whileTap={{ scale: 0.94 }}
                        className={
                          'relative flex h-[48dvh] tall-landscape:h-[240px] max-h-full aspect-[5/6] items-center justify-center rounded-xl bg-transparent p-0 text-left ' +
                          (isOpen ? RARITY_GLOW[card.rarity] : '')
                        }
                      >
                        {!isOpen ? (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#7C5832] bg-gradient-to-br from-[#3A261A] to-[#1C1410] p-2 text-center transition hover:border-[#F59E0B]">
                            <span className="text-2xl text-[#F59E0B]">✦</span>
                            <span className="text-[11px] font-bold text-[#FDE68A]">
                              {t('shop.revealCard')}
                            </span>
                          </div>
                        ) : (
                          <>
                            <CardFrame
                              definitionId={card.id}
                              name={card.name}
                              faction={card.faction}
                              type={card.type}
                              rarity={card.rarity}
                              attack={stats.attack}
                              hp={stats.hp}
                              maxHp={stats.hp}
                              delay={card.delay}
                              level={1}
                              fusionTier="single"
                              skills={stats.skills}
                              size="hand"
                            />
                            {isHighRarity && (
                              <motion.span
                                initial={{ opacity: 0.9, scale: 0.6 }}
                                animate={{ opacity: 0, scale: 1.5 }}
                                transition={{ duration: 0.7 }}
                                className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#FDE047]"
                              />
                            )}
                          </>
                        )}
                      </motion.button>
                      {isOpen && autoSalvagedSp !== null && (
                        <div className="shrink-0 rounded bg-[#4C1D95]/65 px-2 py-0.5 text-center text-[10px] font-bold text-[#DDD6FE]">
                          {t('shop.autoSalvageBadge', { sp: autoSalvagedSp })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
