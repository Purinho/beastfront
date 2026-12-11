import { useState } from 'react';
import { motion } from 'framer-motion';
import { playSfx } from '@/audio/sfx';
import { CardFrame } from '@/components/CardFrame';
import { FactionEmblem } from '@/components/FactionEmblem';
import { BOOSTER_COST_GOLD, PITY_THRESHOLDS } from '@/data/economy';
import { FACTIONS } from '@/data/factions';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import type { FactionId } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import { usePlayerStore, type BoosterPullItem } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

interface Props {
  onNavigate(view: AppView): void;
}

export function ShopPage({ onNavigate }: Props) {
  const { t, factionName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const openBooster = usePlayerStore((s) => s.openBooster);
  const salvageSurplus = usePlayerStore((s) => s.salvageSurplus);

  const [pulls, setPulls] = useState<BoosterPullItem[] | null>(null);
  const [lastFaction, setLastFaction] = useState<FactionId | undefined>(undefined);
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [surplusMsg, setSurplusMsg] = useState<string | null>(null);

  const stdCost = BOOSTER_COST_GOLD.standard;
  const facCost = BOOSTER_COST_GOLD.faction;
  const activeFactionBoosters = [...ACTIVE_RELEASE_CONFIG.enabledFactions].filter(
    (fid) => !FACTIONS[fid].isWildcard
  );

  const epicIn = Math.max(1, PITY_THRESHOLDS.epicOrHigherPack - save.pity.packsSinceEpicOrHigher);
  const legIn = Math.max(1, PITY_THRESHOLDS.legendaryPack - save.pity.packsSinceLegendary);
  const allRevealed = pulls !== null && revealed.every(Boolean);

  const handleBuy = (faction?: FactionId): void => {
    const res = openBooster(faction ? { faction } : {});
    if (!res.ok) {
      setErrorMsg(res.reason);
      return;
    }
    setErrorMsg(null);
    setSurplusMsg(null);
    setLastFaction(faction);
    setPulls(res.pulls);
    setRevealed([false, false, false]);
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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#44403C] bg-[#292524] p-4">
        <div>
          <h1 className="text-xl font-bold text-[#D97706]">{t('shop.title')}</h1>
          <p className="text-xs text-[#A8A29E]">{t('shop.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSurplusSalvage}
            className="min-h-[44px] rounded-lg border border-[#D97706]/60 bg-[#1C1917] px-3 text-xs font-semibold text-[#FDE68A]"
          >
            {t('deckbuilder.salvageSurplus')}
          </button>
          <div className="rounded-lg border border-[#44403C] bg-[#1C1917] px-3 py-2 text-xs">
            <p className="text-[#FDE68A]">{t('shop.pityEpic', { count: epicIn })}</p>
            <p className="text-[#F59E0B]">{t('shop.pityLegendary', { count: legIn })}</p>
          </div>
        </div>
      </div>

      {surplusMsg && (
        <div className="rounded-lg border border-[#D97706]/50 bg-[#292524] px-3 py-2 text-xs text-[#FDE68A]">
          {surplusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-[#7F1D1D] bg-[#450A0A]/40 px-3 py-2 text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      {pulls === null ? (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#D97706]/60 bg-[#292524] p-4">
            <div>
              <h2 className="text-lg font-bold text-[#F5F5F4]">{t('shop.standardBooster')}</h2>
              <p className="mt-1 text-xs text-[#D6D3D1]">{t('shop.standardBoosterDesc')}</p>
            </div>
            <button
              type="button"
              disabled={save.gold < stdCost}
              onClick={() => handleBuy()}
              className="min-h-[48px] w-full rounded-lg bg-[#D97706] font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
            >
              {save.gold >= stdCost
                ? t('shop.openStandardBtn', { cost: stdCost })
                : t('shop.notEnoughGoldBtn', { cost: stdCost })}
            </button>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#44403C] bg-[#292524] p-4">
            <div>
              <h2 className="text-lg font-bold text-[#F5F5F4]">{t('shop.factionBooster')}</h2>
              <p className="mt-1 text-xs text-[#D6D3D1]">
                {t('shop.factionBoosterDesc', { cost: facCost })}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeFactionBoosters.map((fid) => {
                return (
                  <button
                    key={fid}
                    type="button"
                    disabled={save.gold < facCost}
                    onClick={() => handleBuy(fid)}
                    className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#57534E] bg-[#1C1917] px-2 py-1.5 text-xs font-semibold hover:border-[#D97706] disabled:opacity-45"
                  >
                    <span className="flex items-center gap-1">
                      <FactionEmblem faction={fid} size={14} /> {factionName(fid)}
                    </span>
                    <span className="text-[11px] text-[#FDE68A]">
                      {t('common.gold', { amount: facCost })}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-[#44403C] bg-[#292524] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#F5F5F4]">
              {lastFaction
                ? t('shop.factionBoosterTitle', { faction: factionName(lastFaction) })
                : t('shop.standardBooster')}{' '}
              · {allRevealed ? t('shop.opened') : t('shop.tapToReveal')}
            </h2>
            <div className="flex flex-wrap gap-2">
              {!allRevealed && (
                <button
                  type="button"
                  onClick={revealAll}
                  className="min-h-[44px] rounded-lg border border-[#D97706] px-4 text-xs font-bold text-[#D97706]"
                >
                  {t('shop.revealAll')}
                </button>
              )}
              <button
                type="button"
                disabled={save.gold < activeCost}
                onClick={() => handleBuy(lastFaction)}
                className="min-h-[44px] rounded-lg bg-[#D97706] px-4 text-xs font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
              >
                {t('shop.anotherPack', { cost: activeCost })}
              </button>
              <button
                type="button"
                onClick={() => setPulls(null)}
                className="min-h-[44px] rounded-lg border border-[#57534E] px-4 text-xs"
              >
                {t('shop.backToSelection')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deckbuilder')}
                className="min-h-[44px] rounded-lg border border-[#57534E] px-4 text-xs"
              >
                {t('shop.toCollection')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {pulls.map((item, idx) => {
              const { card, autoSalvagedSp } = item;
              const isOpen = revealed[idx] === true;
              const stats = resolveCardStats(card, 'single', 1);
              return (
                <div key={`${card.id}_${idx}`} className="flex flex-col gap-1.5">
                  <motion.button
                    type="button"
                    onClick={() => revealIndex(idx)}
                    initial={{ scale: 0.94 }}
                    animate={{ scale: isOpen ? 1 : 0.97 }}
                    className="w-full rounded-xl bg-transparent p-0 text-left"
                  >
                    {!isOpen ? (
                      <div className="flex h-[220px] sm:h-[250px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-[#57534E] bg-gradient-to-br from-[#292524] to-[#1C1917] p-3 text-center transition hover:border-[#D97706]">
                        <span className="text-3xl text-[#D97706]">✦</span>
                        <span className="text-xs font-semibold text-[#A8A29E]">
                          {t('shop.revealCard')}
                        </span>
                      </div>
                    ) : (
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
                        size="shop"
                      />
                    )}
                  </motion.button>
                  {isOpen && autoSalvagedSp !== null && (
                    <div className="rounded-md border border-[#8B5CF6]/60 bg-[#4C1D95]/30 px-2 py-1 text-center text-xs font-bold text-[#DDD6FE]">
                      {t('shop.autoSalvageBadge', { sp: autoSalvagedSp })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
