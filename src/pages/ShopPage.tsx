import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { playSfx, type SfxKind } from '@/audio/sfx';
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

type PackStage = 'closed' | 'tearing' | 'cards';

const RARITY_ORDER: Readonly<Record<Rarity, number>> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
};

const RARITY_GLOW: Readonly<Record<Rarity, string>> = {
  common: 'shadow-md',
  rare: 'shadow-[0_0_22px_rgba(59,130,246,0.55)]',
  epic: 'shadow-[0_0_28px_rgba(168,85,247,0.75)] ring-2 ring-[#C084FC]/80',
  legendary: 'shadow-[0_0_36px_rgba(251,191,36,0.9)] ring-2 ring-[#FDE047]',
};

const PACK_TEASE_GLOW: Readonly<Record<Rarity, string>> = {
  common: 'drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]',
  rare: 'drop-shadow-[0_0_18px_rgba(59,130,246,0.55)]',
  epic: 'drop-shadow-[0_0_26px_rgba(168,85,247,0.8)]',
  legendary: 'drop-shadow-[0_0_34px_rgba(251,191,36,0.95)]',
};

const HIDDEN_RARITY_HINT: Readonly<Record<Rarity, string>> = {
  common: 'border-[#7C5832] hover:border-[#F59E0B]',
  rare: 'border-[#3B82F6]/80 shadow-[0_0_10px_rgba(59,130,246,0.3)]',
  epic: 'border-[#C084FC] shadow-[0_0_16px_rgba(168,85,247,0.55)] animate-pulse',
  legendary: 'border-[#FDE047] shadow-[0_0_22px_rgba(251,191,36,0.75)] animate-pulse',
};

function getHighestRarity(pulls: readonly BoosterPullItem[] | null): Rarity {
  if (!pulls || pulls.length === 0) return 'common';
  let best: Rarity = 'common';
  for (const item of pulls) {
    if (RARITY_ORDER[item.card.rarity] > RARITY_ORDER[best]) {
      best = item.card.rarity;
    }
  }
  return best;
}

function sfxForRarity(rarity: Rarity): SfxKind {
  if (rarity === 'legendary') return 'legendaryFanfare';
  if (rarity === 'epic') return 'epicReveal';
  return 'reveal';
}

function BoosterPackSvg({
  faction,
  tearing = false,
  count = 1,
  teaseRarity = 'common',
}: {
  faction?: FactionId | undefined;
  tearing?: boolean;
  count?: 1 | 5;
  teaseRarity?: Rarity;
}) {
  const meta = faction ? FACTIONS[faction] : null;
  const c1 = meta ? meta.primaryColor : '#D97706';
  const c2 = meta ? meta.accentColor : '#FDE68A';
  const gradId = `pack_${faction ?? 'std'}_${count}`;

  return (
    <div className={`relative flex items-center justify-center ${PACK_TEASE_GLOW[teaseRarity]}`}>
      {count === 5 && !tearing && (
        <>
          <div className="pointer-events-none absolute -left-4 top-2 -rotate-12 opacity-65">
            <div className="h-[88px] w-[64px] rounded-lg border-2 border-[#D97706]/70 bg-[#2D1D13] tall-landscape:h-[118px] tall-landscape:w-[82px]" />
          </div>
          <div className="pointer-events-none absolute -right-4 top-2 rotate-12 opacity-65">
            <div className="h-[88px] w-[64px] rounded-lg border-2 border-[#D97706]/70 bg-[#2D1D13] tall-landscape:h-[118px] tall-landscape:w-[82px]" />
          </div>
          <div className="pointer-events-none absolute -left-2 top-1 -rotate-6 opacity-80">
            <div className="h-[92px] w-[66px] rounded-lg border-2 border-[#F59E0B]/80 bg-[#3A261A] tall-landscape:h-[124px] tall-landscape:w-[86px]" />
          </div>
          <div className="pointer-events-none absolute -right-2 top-1 rotate-6 opacity-80">
            <div className="h-[92px] w-[66px] rounded-lg border-2 border-[#F59E0B]/80 bg-[#3A261A] tall-landscape:h-[124px] tall-landscape:w-[86px]" />
          </div>
        </>
      )}

      <div className="relative">
        {/* Animated Foil Top Strip that rips off during tearing */}
        <motion.svg
          viewBox="0 0 120 34"
          animate={
            tearing
              ? { y: -44, x: 24, rotate: 18, opacity: 0 }
              : { y: 0, x: 0, rotate: 0, opacity: 1 }
          }
          transition={{ duration: 0.34, ease: 'easeOut' }}
          className="relative z-20 -mb-[14px] h-[24px] w-auto tall-landscape:-mb-[18px] tall-landscape:h-[34px]"
          aria-hidden
        >
          <path d="M16 6 L104 6 L100 18 L20 18 Z" fill={c2} opacity="0.9" />
          <path d="M16 16 L104 16 L104 28 L16 28 Z" fill={c1} stroke={c2} strokeWidth="2.5" />
          <line x1="16" y1="26" x2="104" y2="26" stroke="#FEF08A" strokeWidth="1.8" strokeDasharray="4 3" />
        </motion.svg>

        {/* Main Pack Body */}
        <motion.svg
          viewBox="0 24 120 132"
          animate={tearing ? { scale: [1, 1.07, 0.96], rotate: [0, -3, 3, 0] } : { scale: 1, rotate: 0 }}
          transition={{ duration: 0.34 }}
          className="relative z-10 h-[96px] w-auto tall-landscape:h-[136px]"
          aria-hidden
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={c1} />
              <stop offset="100%" stopColor="#1C1410" />
            </linearGradient>
          </defs>
          <path d="M20 138 L100 138 L104 150 L16 150 Z" fill={c2} opacity="0.85" />
          <rect
            x="16"
            y="24"
            width="88"
            height="116"
            rx="8"
            fill={`url(#${gradId})`}
            stroke={c2}
            strokeWidth="3"
          />
          <path d="M22 28 L98 28 L36 134 L22 134 Z" fill="#FFFFFF" opacity="0.09" />
          <circle cx="60" cy="82" r="24" fill="#1C1410" stroke={c2} strokeWidth="2.5" />
          <polygon points="60,64 66,76 79,78 69,87 72,100 60,93 48,100 51,87 41,78 54,76" fill={c2} />
        </motion.svg>

        {count === 5 && (
          <span className="absolute -right-2 -top-1 z-30 rounded-full border-2 border-[#1C1917] bg-[#FACC15] px-2 py-0.5 text-[11px] font-black text-[#1C1917] shadow-lg">
            5×
          </span>
        )}
      </div>
    </div>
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
  const [packCount, setPackCount] = useState<1 | 5>(1);
  const [lastFaction, setLastFaction] = useState<FactionId | undefined>(undefined);
  const [packStage, setPackStage] = useState<PackStage>('closed');
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [waveActive, setWaveActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [surplusMsg, setSurplusMsg] = useState<string | null>(null);
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);

  const animTimersRef = useRef<number[]>([]);
  const clearAnimTimers = (): void => {
    for (const id of animTimersRef.current) {
      window.clearTimeout(id);
    }
    animTimersRef.current = [];
  };

  useEffect(() => () => clearAnimTimers(), []);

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
  const allRevealed =
    pulls !== null && packStage === 'cards' && revealed.length === pulls.length && revealed.every(Boolean);
  const teaseRarity = getHighestRarity(pulls);

  const startOpening = (
    nextPulls: BoosterPullItem[],
    count: 1 | 5,
    faction?: FactionId
  ): void => {
    clearAnimTimers();
    setErrorMsg(null);
    setSurplusMsg(null);
    setLastFaction(faction);
    setPackCount(count);
    setPulls(nextPulls);
    setPackStage('closed');
    setWaveActive(false);
    setRevealed(nextPulls.map(() => false));
  };

  const handleBuy = (faction?: FactionId, count: 1 | 5 = 1): void => {
    if (!faction && count === 1 && isTutorialFreePack) {
      const freePulls = completeTutorialStep(2);
      if (!freePulls) return;
      startOpening(freePulls, 1, undefined);
      return;
    }
    const res = openBooster({ ...(faction ? { faction } : {}), count });
    if (!res.ok) {
      setErrorMsg(res.reason);
      return;
    }
    startOpening(res.pulls, count, faction);
  };

  const handleTearPack = (): void => {
    if (packStage !== 'closed') return;
    clearAnimTimers();
    playSfx('packRip', save.settings.audioMuted);
    setPackStage('tearing');
    const id = window.setTimeout(() => {
      setPackStage('cards');
    }, 380);
    animTimersRef.current.push(id);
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
    const item = pulls?.[idx];
    if (!item || revealed[idx]) return;
    playSfx(sfxForRarity(item.card.rarity), save.settings.audioMuted);
    setRevealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const revealAll = (): void => {
    if (!pulls) return;
    if (waveActive) {
      clearAnimTimers();
      setWaveActive(false);
      playSfx(sfxForRarity(teaseRarity), save.settings.audioMuted);
      setRevealed(pulls.map(() => true));
      return;
    }
    const hiddenIndices = pulls
      .map((_, idx) => idx)
      .filter((idx) => !revealed[idx]);
    if (hiddenIndices.length === 0) return;
    if (hiddenIndices.length <= 3) {
      playSfx(sfxForRarity(teaseRarity), save.settings.audioMuted);
      setRevealed(pulls.map(() => true));
      return;
    }

    clearAnimTimers();
    setWaveActive(true);
    hiddenIndices.forEach((targetIdx, step) => {
      const id = window.setTimeout(() => {
        const cardRarity = pulls[targetIdx]?.card.rarity ?? 'common';
        if (step % 2 === 0 || cardRarity === 'epic' || cardRarity === 'legendary') {
          playSfx(sfxForRarity(cardRarity), save.settings.audioMuted);
        }
        setRevealed((prev) => prev.map((v, i) => (i === targetIdx ? true : v)));
        if (step === hiddenIndices.length - 1) {
          setWaveActive(false);
        }
      }, step * 55);
      animTimersRef.current.push(id);
    });
  };

  const activeUnitCost = lastFaction ? facCost : stdCost;
  const activeBundleCost = activeUnitCost * packCount;
  const isBatch = (pulls?.length ?? 0) > 3;
  const autoSalvagedTotal =
    pulls?.reduce((sum, p) => sum + (p.autoSalvagedSp ?? 0), 0) ?? 0;
  const newCardsCount =
    pulls?.filter((p) => p.autoSalvagedSp === null).length ?? 0;

  return (
    <div className="safe-frame mx-auto flex h-full w-full max-w-6xl flex-col gap-2 overflow-hidden p-2 tall-landscape:gap-3 tall-landscape:p-4">
      {isTutorialFreePack && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 2, total: 4 })}
          message={t('tutorial.shopOpenFreePack')}
          actionLabel={pulls === null ? t('tutorial.shopFreePackBtn') : undefined}
          onAction={pulls === null ? () => handleBuy(undefined, 1) : undefined}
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
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 tall-landscape:mx-auto tall-landscape:my-auto tall-landscape:w-full tall-landscape:max-w-4xl tall-landscape:flex-none tall-landscape:items-stretch tall-landscape:gap-4">
          {/* Standard Booster (1x & 5x) */}
          <div className="adventure-panel flex min-h-0 flex-col justify-between gap-2 rounded-2xl border p-3 tall-landscape:justify-start tall-landscape:gap-4 tall-landscape:p-5">
            <div className="flex min-h-0 items-center gap-3">
              <button
                type="button"
                disabled={!isTutorialFreePack && save.gold < stdCost}
                onClick={() => handleBuy(undefined, 1)}
                aria-label={t('shop.standardBooster')}
                title={t('shop.standardBooster')}
                className="shrink-0 cursor-pointer rounded-xl bg-transparent p-1 transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <BoosterPackSvg />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
                  {t('shop.standardBooster')}
                </h2>
                <p className="mt-1 line-clamp-3 text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
                  {t('shop.standardBoosterDesc')}
                </p>
              </div>
            </div>
            {isTutorialFreePack ? (
              <button
                type="button"
                onClick={() => handleBuy(undefined, 1)}
                className="min-h-[42px] w-full shrink-0 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-xs font-extrabold text-[#1C1917] ring-2 ring-[#FDE047] animate-pulse tall-landscape:text-sm"
              >
                {t('tutorial.shopFreePackBtn')}
              </button>
            ) : (
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={save.gold < stdCost}
                  onClick={() => handleBuy(undefined, 1)}
                  className="min-h-[42px] flex-1 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-2 text-xs font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:from-[#44403C] disabled:to-[#44403C] disabled:text-[#A8A29E] tall-landscape:text-sm"
                >
                  {save.gold >= stdCost
                    ? t('shop.openStandardBtn', { cost: stdCost })
                    : t('shop.notEnoughGoldBtn', { cost: stdCost })}
                </button>
                <button
                  type="button"
                  disabled={save.gold < stdCost * 5}
                  onClick={() => handleBuy(undefined, 5)}
                  className="min-h-[42px] shrink-0 rounded-xl border-2 border-[#FDE047]/80 bg-[#3A261A] px-3 text-xs font-extrabold text-[#FDE68A] transition hover:bg-[#4F3220] disabled:border-[#44403C] disabled:bg-[#292524] disabled:text-[#78716C] tall-landscape:text-sm"
                >
                  {t('shop.openFiveBtn', { cost: stdCost * 5 })}
                </button>
              </div>
            )}
          </div>

          {/* Faction Boosters (1x & 5x per Faction) */}
          <div className="adventure-panel flex min-h-0 flex-col justify-between gap-2 rounded-2xl border p-3 tall-landscape:justify-start tall-landscape:gap-3 tall-landscape:p-5">
            <div>
              <h2 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
                {t('shop.factionBooster')}
              </h2>
              <p className="mt-0.5 text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
                {t('shop.factionBoosterDesc', { cost: facCost })}
              </p>
            </div>
            {factionBoostersUnlocked ? (
              <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5 sm:grid-cols-3 tall-landscape:flex-none tall-landscape:auto-rows-min">
                {activeFactionBoosters.map((fid) => (
                  <div
                    key={fid}
                    className="flex min-h-0 flex-col justify-between gap-1 rounded-xl border border-[#7C5832] bg-[#1C1410]/90 p-1.5 text-xs"
                  >
                    <button
                      type="button"
                      disabled={save.gold < facCost}
                      onClick={() => handleBuy(fid, 1)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1 truncate rounded-md px-1 py-0.5 font-bold text-[#F5EBD6] transition-colors hover:bg-[#3A261A]/80 hover:text-[#FDE68A] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <FactionEmblem faction={fid} size={13} /> {factionName(fid)}
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={save.gold < facCost}
                        onClick={() => handleBuy(fid, 1)}
                        className="min-h-[28px] flex-1 rounded-lg bg-[#D97706] px-1 text-[10px] font-extrabold text-[#1C1917] disabled:bg-[#3A261A] disabled:text-[#78716C]"
                      >
                        1× · {facCost}
                      </button>
                      <button
                        type="button"
                        disabled={save.gold < facCost * 5}
                        onClick={() => handleBuy(fid, 5)}
                        className="min-h-[28px] flex-1 rounded-lg border border-[#F59E0B]/80 bg-[#2E1F14] px-1 text-[10px] font-extrabold text-[#FDE68A] disabled:border-[#44403C] disabled:bg-[#1C1917] disabled:text-[#78716C]"
                      >
                        5× · {facCost * 5}
                      </button>
                    </div>
                  </div>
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
        <div className="adventure-panel flex min-h-0 flex-1 flex-col justify-between gap-1.5 rounded-2xl border p-2.5 tall-landscape:gap-2 tall-landscape:p-3.5">
          {/* Header + Actions */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5">
            <div className="min-w-0">
              <h2 className="truncate text-xs font-extrabold text-[#FDE68A] tall-landscape:text-base">
                {lastFaction
                  ? t('shop.factionBoosterTitle', { faction: factionName(lastFaction) })
                  : t('shop.standardBooster')}
                {isBatch ? ` · ${t('shop.bundleTitle', { count: packCount })}` : ''} ·{' '}
                {packStage !== 'cards'
                  ? t('shop.tearPackPrompt')
                  : allRevealed
                    ? t('shop.opened')
                    : t('shop.tapToReveal')}
              </h2>
              {packStage === 'cards' && allRevealed && isBatch && (
                <p className="text-[10px] font-bold text-[#86EFAC] tall-landscape:text-xs">
                  {t('shop.batchSummary', { newCount: newCardsCount, sp: autoSalvagedTotal })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {packStage === 'cards' && !allRevealed && (
                <button
                  type="button"
                  onClick={revealAll}
                  className="min-h-[32px] rounded-lg border border-[#F59E0B] bg-[#2D1D13] px-2.5 text-xs font-extrabold text-[#FDE68A] tall-landscape:min-h-[34px]"
                >
                  {waveActive
                    ? t('shop.skipRevealWave')
                    : isBatch
                      ? t('shop.revealAllCount', { count: pulls.length })
                      : t('shop.revealAll')}
                </button>
              )}
              <button
                type="button"
                disabled={save.gold < activeBundleCost}
                onClick={() => handleBuy(lastFaction, packCount)}
                className="min-h-[32px] rounded-lg bg-[#D97706] px-2.5 text-xs font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E] tall-landscape:min-h-[34px]"
              >
                {packCount === 5
                  ? t('shop.anotherFivePacks', { cost: activeBundleCost })
                  : t('shop.anotherPack', { cost: activeBundleCost })}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAnimTimers();
                  setPulls(null);
                }}
                className="min-h-[32px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-2.5 text-xs font-semibold tall-landscape:min-h-[34px]"
              >
                {t('shop.backToSelection')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deckbuilder')}
                className={
                  'min-h-[32px] rounded-lg px-2.5 text-xs font-semibold tall-landscape:min-h-[34px] ' +
                  (isTutorialPostPack
                    ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] font-extrabold text-[#1C1917] ring-2 ring-[#FDE047]'
                    : 'border border-[#7C5832] bg-[#1C1410]')
                }
              >
                {isTutorialPostPack ? t('tutorial.shopGoForgeBtn') : t('shop.toCollection')}
              </button>
            </div>
          </div>

          {/* Stage 1 & 2 (Closed / Tearing) vs Stage 3 (1x3 or 5x3 Cards Grid) */}
          <AnimatePresence mode="wait">
            {packStage !== 'cards' ? (
              <motion.div
                key="closed-pack"
                initial={{ scale: 0.88, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.24, opacity: 0 }}
                transition={{ duration: 0.24 }}
                className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2"
              >
                {packStage === 'tearing' && (
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0.9 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    className={
                      'pointer-events-none absolute h-32 w-32 rounded-full blur-md ' +
                      (teaseRarity === 'legendary'
                        ? 'bg-[#FACC15]/70'
                        : teaseRarity === 'epic'
                          ? 'bg-[#C084FC]/70'
                          : 'bg-[#FDE68A]/55')
                    }
                  />
                )}
                <motion.button
                  type="button"
                  onClick={handleTearPack}
                  onPointerDown={(e) => setSwipeStartX(e.clientX)}
                  onPointerUp={(e) => {
                    if (swipeStartX !== null && Math.abs(e.clientX - swipeStartX) > 36) {
                      handleTearPack();
                    }
                    setSwipeStartX(null);
                  }}
                  onPointerCancel={() => setSwipeStartX(null)}
                  className="relative flex min-h-0 w-full flex-1 cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-2xl bg-transparent p-2"
                >
                  <motion.div
                    animate={
                      packStage === 'tearing'
                        ? { scale: 1.06 }
                        : { rotate: [0, -2.5, 2.5, -1.5, 0] }
                    }
                    transition={
                      packStage === 'tearing'
                        ? { duration: 0.2 }
                        : { repeat: Infinity, duration: 2.2 }
                    }
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    className="flex flex-col items-center gap-2"
                  >
                    <BoosterPackSvg
                      faction={lastFaction}
                      tearing={packStage === 'tearing'}
                      count={packCount}
                      teaseRarity={teaseRarity}
                    />
                    <span className="rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-4 py-1 text-xs font-extrabold text-[#1C1917] shadow-lg">
                      ✨ {t('shop.tearPackBtn')}
                    </span>
                  </motion.div>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="cards-stage"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.24 }}
                className={
                  isBatch
                    ? 'mx-auto grid min-h-0 w-full max-w-5xl flex-1 grid-cols-5 grid-rows-3 gap-1.5 tall-landscape:gap-2.5'
                    : 'mx-auto grid min-h-0 w-full max-w-3xl flex-1 grid-cols-3 items-center gap-2.5 tall-landscape:gap-4'
                }
              >
                {pulls.map((item, idx) => {
                  const { card, autoSalvagedSp } = item;
                  const isOpen = revealed[idx] === true;
                  const stats = resolveCardStats(card, 'single', 1);
                  const isHighRarity = card.rarity === 'epic' || card.rarity === 'legendary';
                  return (
                    <motion.div
                      key={`${card.id}_${idx}`}
                      initial={{ opacity: 0, scale: 0.65, y: 18 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.36) }}
                      className="flex h-full min-h-0 flex-col items-center justify-center gap-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => revealIndex(idx)}
                        className={
                          'relative flex max-h-full items-center justify-center rounded-xl bg-transparent p-0 text-left transition-transform active:scale-95 ' +
                          (isBatch
                            ? 'h-full max-w-full aspect-[5/6] '
                            : 'h-[48dvh] tall-landscape:h-[240px] aspect-[5/6] ') +
                          (isOpen ? RARITY_GLOW[card.rarity] : '')
                        }
                      >
                        {!isOpen ? (
                          <div
                            className={
                              'flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border-2 bg-gradient-to-br from-[#3A261A] to-[#1C1410] p-1 text-center transition ' +
                              HIDDEN_RARITY_HINT[card.rarity]
                            }
                          >
                            <span className={isBatch ? 'text-base text-[#F59E0B]' : 'text-2xl text-[#F59E0B]'}>
                              ✦
                            </span>
                            {!isBatch && (
                              <span className="text-[11px] font-bold text-[#FDE68A]">
                                {t('shop.revealCard')}
                              </span>
                            )}
                          </div>
                        ) : (
                          <motion.div
                            key={`open_${idx}`}
                            initial={{ rotateY: -90, scale: 0.9 }}
                            animate={{ rotateY: 0, scale: 1 }}
                            transition={{ duration: 0.24, ease: 'easeOut' }}
                            className="relative h-full w-full"
                          >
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
                              size={isBatch ? 'collection' : 'hand'}
                            />
                            {isHighRarity && (
                              <motion.span
                                initial={{ opacity: 0.95, scale: 0.65 }}
                                animate={{ opacity: 0, scale: 1.38 }}
                                transition={{ duration: 0.65 }}
                                className={
                                  'pointer-events-none absolute inset-0 rounded-xl border-2 ' +
                                  (card.rarity === 'legendary'
                                    ? 'border-[#FDE047]'
                                    : 'border-[#C084FC]')
                                }
                              />
                            )}
                          </motion.div>
                        )}
                      </button>
                      {isOpen && autoSalvagedSp !== null && (
                        <div className="shrink-0 rounded bg-[#4C1D95]/75 px-1.5 py-0.5 text-center text-[9px] font-bold leading-none text-[#DDD6FE] tall-landscape:text-[10px]">
                          +{autoSalvagedSp} SP
                        </div>
                      )}
                    </motion.div>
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
