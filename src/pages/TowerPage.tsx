import { useState } from 'react';
import { FactionEmblem } from '@/components/FactionEmblem';
import { getCardArtworkUrl } from '@/data/artworks';
import { getBgeById } from '@/data/bges';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import {
  autoFillTowerDeck,
  generateTowerFloor,
  getAvailableTowerInventory,
  getCommanderMaxHp,
  getTotalAvailableTowerCards,
  getUnlockedTowerCheckpoints,
} from '@/data/tower';
import { createRegistry } from '@/engine/skills/registry';
import type { DeckCardRef, DeckDefinition } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

export function TowerPage({ onNavigate }: Props) {
  const { t, cardName, deckName, bgeText } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const startTowerRun = usePlayerStore((s) => s.startTowerRun);
  const updateTowerDeck = usePlayerStore((s) => s.updateTowerDeck);
  const abandonTowerRun = usePlayerStore((s) => s.abandonTowerRun);
  const startMatch = useBattleStore((s) => s.startMatch);

  const [selectedCheckpoint, setSelectedCheckpoint] = useState<number>(() => {
    const cps = getUnlockedTowerCheckpoints(save.towerProgress.highestFloor);
    return cps[cps.length - 1] ?? 1;
  });
  const [selectedDeckId, setSelectedDeckId] = useState<string>(save.activeDeckId);
  const [startError, setStartError] = useState<string | null>(null);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);

  const run = save.towerProgress.activeRun;
  const checkpoints = getUnlockedTowerCheckpoints(save.towerProgress.highestFloor);

  const handleStartRun = (): void => {
    const res = startTowerRun(selectedCheckpoint, selectedDeckId);
    if (!res.ok) {
      setStartError(res.reason);
      return;
    }
    setStartError(null);
  };

  if (!run) {
    return (
      <div className="safe-frame mx-auto flex w-full max-w-5xl flex-col gap-3 p-2.5 tall-landscape:p-4">
        <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3">
          <div>
            <h1 className="text-base font-extrabold text-[#FDE68A] tall-landscape:text-xl">
              🗼 {t('tower.title')}
            </h1>
            <p className="text-xs text-[#D6D3D1]">{t('tower.subtitle')}</p>
          </div>
          <div className="rounded-xl border border-[#A855F7]/70 bg-[#3B0764]/50 px-3 py-1.5 text-xs font-extrabold text-[#E9D5FF]">
            🏆 {t('tower.highestFloor', { floor: save.towerProgress.highestFloor })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* Checkpoint Selector */}
          <section className="adventure-panel space-y-2.5 rounded-2xl border p-3">
            <h2 className="text-sm font-extrabold text-[#FDE68A]">{t('tower.selectCheckpoint')}</h2>
            <p className="text-xs text-[#A8A29E]">{t('tower.checkpointHint')}</p>
            <div className="flex flex-wrap gap-2">
              {checkpoints.map((cp) => (
                <button
                  key={cp}
                  type="button"
                  onClick={() => setSelectedCheckpoint(cp)}
                  className={
                    'min-h-[42px] rounded-xl border px-3.5 text-xs font-extrabold ' +
                    (selectedCheckpoint === cp
                      ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                      : 'border-[#7C5832] bg-[#1C1410] text-[#F5F5F4]')
                  }
                >
                  {t('tower.floorLabel', { floor: cp })}
                </button>
              ))}
            </div>
          </section>

          {/* Deck Selector */}
          <section className="adventure-panel space-y-2.5 rounded-2xl border p-3">
            <h2 className="text-sm font-extrabold text-[#FDE68A]">{t('tower.selectDeck')}</h2>
            <div className="flex flex-wrap gap-1.5">
              {save.decks.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDeckId(d.id)}
                  className={
                    'min-h-[40px] rounded-xl border px-3 text-xs font-bold ' +
                    (selectedDeckId === d.id
                      ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                      : 'border-[#7C5832] bg-[#1C1410] text-[#F5F5F4]')
                  }
                >
                  {deckName(d)}
                </button>
              ))}
            </div>
            {startError && <p className="text-xs font-semibold text-[#FCA5A5]">{startError}</p>}
            <button
              type="button"
              onClick={handleStartRun}
              className="min-h-[46px] w-full rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-sm font-extrabold text-[#1C1917]"
            >
              {t('tower.startRunBtn', { floor: selectedCheckpoint })}
            </button>
          </section>
        </div>
      </div>
    );
  }

  // Active Run Screen
  const floorCfg = generateTowerFloor(run.currentFloor, ACTIVE_RELEASE_CONFIG);
  const availableInv = getAvailableTowerInventory(save.inventory, run.exhaustedCardInstanceIds);
  const totalAvailableCount = getTotalAvailableTowerCards(
    save.inventory,
    run.exhaustedCardInstanceIds,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG
  );
  const cmdLv = save.commanders[run.commanderId]?.level ?? 1;
  const cmdMaxHp = getCommanderMaxHp(run.commanderId, cmdLv, CARD_CATALOG_BY_ID);
  const cmdDef = CARD_CATALOG_BY_ID[run.commanderId];
  const enemyCmdDef = CARD_CATALOG_BY_ID[floorCfg.enemyDeck.commanderId];
  const floorBge = floorCfg.bgeId ? getBgeById(floorCfg.bgeId) : undefined;

  const towerDeck: DeckDefinition = {
    id: `tower_run_${run.checkpointFloor}`,
    name: t('tower.title'),
    commanderId: run.commanderId,
    commanderLevel: cmdLv,
    cards: run.activeDeckCards,
  };
  const deckValidation = validateDeck(
    towerDeck,
    availableInv,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const handleAutoFill = (): void => {
    const filled = autoFillTowerDeck(
      run.activeDeckCards,
      save.inventory,
      run.exhaustedCardInstanceIds,
      CARD_CATALOG_BY_ID,
      ACTIVE_RELEASE_CONFIG
    );
    updateTowerDeck(filled);
  };

  const handleSwapSlot = (slotIdx: number, replacement: DeckCardRef): void => {
    const next = run.activeDeckCards.map((c, idx) => (idx === slotIdx ? replacement : c));
    updateTowerDeck(next);
    setSwapSlotIndex(null);
  };

  const handleLaunchFloor = (): void => {
    if (!deckValidation.valid) return;
    startMatch(
      {
        playerDeckId: towerDeck.id,
        enemyDeckId: floorCfg.enemyDeck.id,
        difficulty: floorCfg.difficulty,
        mode: floorCfg.mode,
        bgeId: floorCfg.bgeId,
        matchType: 'tower',
        towerFloor: run.currentFloor,
        bossConfig: floorCfg.boss ?? null,
        startingPlayerCommanderHp: run.remainingCommanderHp,
      },
      towerDeck,
      floorCfg.enemyDeck
    );
    onNavigate('arena');
  };

  return (
    <div className="safe-frame mx-auto flex w-full max-w-6xl flex-col gap-2.5 p-2.5 tall-landscape:p-4">
      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2">
        <div>
          <h1 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
            🗼 {t('tower.title')} · {t('tower.floorLabel', { floor: run.currentFloor })}
            {floorCfg.isBoss && (
              <span className="ml-2 rounded bg-[#7F1D1D] px-2 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                {t('campaign.bossBadge')}
              </span>
            )}
          </h1>
          <p className="text-[11px] text-[#D6D3D1]">
            {t('tower.stageRange', {
              start: run.checkpointFloor,
              end: run.checkpointFloor + 4,
            })}{' '}
            · 🏆 {t('tower.highestFloor', { floor: save.towerProgress.highestFloor })}
          </p>
        </div>
        <button
          type="button"
          onClick={abandonTowerRun}
          className="min-h-[34px] rounded-lg border border-[#DC2626]/70 bg-[#450A0A]/75 px-3 text-xs font-bold text-[#FCA5A5]"
        >
          {t('tower.abandonRun')}
        </button>
      </div>

      <div className="grid gap-2.5 lg:grid-cols-12">
        {/* Run & Enemy Floor Status */}
        <section className="adventure-panel space-y-2.5 rounded-2xl border p-3 lg:col-span-5">
          {/* Commander HP Carryover */}
          <div className="rounded-xl border border-[#7C5832] bg-[#1C1410] p-2.5 text-xs">
            <div className="mb-1 flex items-center justify-between">
              <strong className="text-[#FDE68A]">
                {cmdDef ? cardName(cmdDef.id, cmdDef.name) : run.commanderId} (Lv {cmdLv})
              </strong>
              <span className="font-bold text-[#4ADE80]">
                ♥ {run.remainingCommanderHp} / {cmdMaxHp}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#292524]">
              <div
                className="h-full bg-gradient-to-r from-[#22C55E] to-[#4ADE80]"
                style={{ width: `${Math.round((run.remainingCommanderHp / cmdMaxHp) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#A8A29E]">
              {t('tower.exhaustedInfo', {
                exhausted: run.exhaustedCardInstanceIds.length,
                available: totalAvailableCount,
              })}
            </p>
          </div>

          {/* Floor Enemy Preview */}
          <div className="rounded-xl border border-[#7C5832] bg-[#1C1410] p-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              {enemyCmdDef && getCardArtworkUrl(enemyCmdDef.id) ? (
                <img
                  src={getCardArtworkUrl(enemyCmdDef.id)!}
                  alt={cardName(enemyCmdDef.id, enemyCmdDef.name)}
                  className="h-14 w-12 rounded-lg border border-[#D97706]/60 object-cover"
                />
              ) : (
                <div className="flex h-14 w-12 items-center justify-center rounded-lg border border-[#44403C]">
                  <FactionEmblem faction={enemyCmdDef?.faction ?? 'ironburrow'} size={24} />
                </div>
              )}
              <div>
                <p className="font-extrabold text-[#FDE68A]">
                  {enemyCmdDef ? cardName(enemyCmdDef.id, enemyCmdDef.name) : floorCfg.enemyDeck.commanderId}{' '}
                  (Lv {floorCfg.enemyDeck.commanderLevel})
                </p>
                <p className="text-[11px] text-[#D6D3D1]">
                  {floorCfg.mode === 'surge' ? t('mode.surge') : t('mode.standard')} ·{' '}
                  {t(`difficulty.${floorCfg.difficulty}`)}
                </p>
              </div>
            </div>
            {floorBge && (
              <p className="mt-2 rounded border border-[#38BDF8]/50 bg-[#0C4A6E]/30 px-2 py-1 text-[11px] text-[#E0F2FE]">
                🌪️ <strong>{bgeText(floorBge.id, floorBge.name).name}:</strong>{' '}
                {bgeText(floorBge.id, floorBge.name).desc}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded bg-[#292524] px-2 py-0.5 text-[#FDE68A]">
                🪙 +{floorCfg.floorReward.gold} Gold
              </span>
              <span className="rounded bg-[#292524] px-2 py-0.5 text-[#DDD6FE]">
                ✨ +{floorCfg.floorReward.sp} SP
              </span>
              {floorCfg.milestoneReward && (
                <span className="rounded bg-[#14532D]/70 px-2 py-0.5 font-bold text-[#86EFAC]">
                  🎁 +{floorCfg.milestoneReward.gold}G / +{floorCfg.milestoneReward.sp}SP + Booster
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!deckValidation.valid}
            onClick={handleLaunchFloor}
            className="min-h-[46px] w-full rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-sm font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:from-[#44403C] disabled:to-[#44403C] disabled:text-[#A8A29E]"
          >
            ⚔️ {t('tower.startFloorBtn', { floor: run.currentFloor })}
          </button>
        </section>

        {/* Active Tower 10-Card Deck & Reserve Swapper */}
        <section className="adventure-panel space-y-2 rounded-2xl border p-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#FDE68A]">
              {t('tower.activeDeckTitle', { count: run.activeDeckCards.length })}
            </h2>
            <button
              type="button"
              onClick={handleAutoFill}
              className="min-h-[34px] rounded-lg border border-[#F59E0B]/70 bg-[#1C1410] px-3 text-xs font-bold text-[#FDE68A]"
            >
              🪄 {t('tower.autoFillBtn')}
            </button>
          </div>
          {!deckValidation.valid && (
            <p className="rounded-lg border border-[#DC2626]/60 bg-[#450A0A]/60 px-2.5 py-1.5 text-xs text-[#FCA5A5]">
              {t('tower.deckNeedsRefill')}
            </p>
          )}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {run.activeDeckCards.map((ref, idx) => {
              const def = CARD_CATALOG_BY_ID[ref.definitionId];
              const isSelected = swapSlotIndex === idx;
              return (
                <button
                  key={`${ref.definitionId}_${idx}`}
                  type="button"
                  onClick={() => setSwapSlotIndex(isSelected ? null : idx)}
                  className={
                    'flex flex-col items-start rounded-lg border p-2 text-left text-[11px] ' +
                    (isSelected
                      ? 'border-[#FDE047] bg-[#78350F]/60'
                      : 'border-[#57534E] bg-[#1C1410]')
                  }
                >
                  <span className="w-full truncate font-bold text-[#FDE68A]">
                    {def ? cardName(def.id, def.name) : ref.definitionId}
                  </span>
                  <span className="text-[10px] text-[#A8A29E]">
                    {ref.fusionTier} · Lv {ref.level}
                  </span>
                </button>
              );
            })}
          </div>

          {swapSlotIndex !== null && (
            <div className="rounded-xl border border-[#7C5832] bg-[#140E0A] p-2.5">
              <p className="mb-1.5 text-xs font-bold text-[#FDE68A]">
                {t('tower.pickReplacement', { slot: swapSlotIndex + 1 })}
              </p>
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {availableInv
                  .filter((e) => {
                    const def = CARD_CATALOG_BY_ID[e.definitionId];
                    if (!def || def.type === 'commander') return false;
                    const curCount = run.activeDeckCards.filter(
                      (c, idx) =>
                        idx !== swapSlotIndex &&
                        c.definitionId === e.definitionId &&
                        c.fusionTier === e.fusionTier &&
                        c.level === e.level
                    ).length;
                    return curCount < e.count;
                  })
                  .map((e) => {
                    const def = CARD_CATALOG_BY_ID[e.definitionId]!;
                    return (
                      <button
                        key={`${e.definitionId}_${e.fusionTier}_${e.level}`}
                        type="button"
                        onClick={() =>
                          handleSwapSlot(swapSlotIndex, {
                            definitionId: e.definitionId,
                            fusionTier: e.fusionTier,
                            level: e.level,
                          })
                        }
                        className="rounded-lg border border-[#7C5832] bg-[#1C1410] px-2 py-1 text-[11px] font-semibold text-[#F5F5F4] hover:border-[#F59E0B]"
                      >
                        {cardName(def.id, def.name)} ({e.fusionTier} Lv{e.level}) ×{e.count}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
