import { useState } from 'react';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import {
  AUTO_SALVAGE_CAP,
  COMMANDER_MAX_LEVEL,
  getCommanderUpgradeCost,
  getSalvageValue,
  getTotalBaseCopiesOwned,
  getUpgradeCost,
  MAX_LEVEL_BY_RARITY,
} from '@/data/economy';
import { FACTIONS } from '@/data/factions';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import { createRegistry } from '@/engine/skills/registry';
import type { FusionTier } from '@/engine/types';
import { canCraftCard, canFuseCard, canSalvageCard, getInventoryCount } from '@/store/saveSchema';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useI18n } from '@/i18n/useI18n';
import { CardFrame } from './CardFrame';
import { diffSkills, type SkillDiffEntry } from './skillDiff';
import { skillLabel } from './skillLabel';

type ActionTab = 'level' | 'fuse' | 'salvage' | 'craft';

const registry = createRegistry();

interface Props {
  definitionId: string;
  fusionTier?: FusionTier;
  initialLevel: number;
  allowFusion: boolean;
  allowQuadFusion?: boolean | undefined;
  allowSalvageAndCraft?: boolean | undefined;
  highlightUpgrade?: boolean | undefined;
  initialTab?: ActionTab;
  onClose: () => void;
}

export function CollectionCardModal({
  definitionId,
  fusionTier = 'single',
  initialLevel,
  allowFusion,
  allowQuadFusion = true,
  allowSalvageAndCraft = true,
  highlightUpgrade = false,
  initialTab,
  onClose,
}: Props) {
  const { locale, t, cardName, factionName, skillDescription } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const upgradeCard = usePlayerStore((s) => s.upgradeCard);
  const upgradeCommander = usePlayerStore((s) => s.upgradeCommander);
  const fuseCard = usePlayerStore((s) => s.fuseCard);
  const salvageCard = usePlayerStore((s) => s.salvageCard);
  const craftCard = usePlayerStore((s) => s.craftCard);
  const toggleFavoriteCard = usePlayerStore((s) => s.toggleFavoriteCard);

  const def = CARD_CATALOG_BY_ID[definitionId];
  const [tier, setTier] = useState<FusionTier>(fusionTier);
  const [level, setLevel] = useState(initialLevel);
  const [confirmSalvage, setConfirmSalvage] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isCommander = def?.type === 'commander';
  const initialOwned = def
    ? isCommander
      ? Boolean(save.commanders[definitionId])
      : getInventoryCount(save.inventory, definitionId, fusionTier, initialLevel) > 0
    : true;

  const [tab, setTab] = useState<ActionTab>(
    initialTab ?? (initialOwned ? 'level' : 'craft')
  );

  if (!def) return null;

  const isFavorite = save.favoriteCardIds.includes(def.id);

  const effectiveLevel = isCommander ? (save.commanders[definitionId]?.level ?? level) : level;
  const maxLevel = isCommander ? COMMANDER_MAX_LEVEL : MAX_LEVEL_BY_RARITY[def.rarity];
  const currentStats = resolveCardStats(def, isCommander ? null : tier, effectiveLevel);
  const nextStats =
    effectiveLevel < maxLevel
      ? resolveCardStats(def, isCommander ? null : tier, effectiveLevel + 1)
      : null;
  const upgradeCost = isCommander
    ? getCommanderUpgradeCost(effectiveLevel)
    : getUpgradeCost(def.rarity, effectiveLevel);

  const ownedCount = isCommander
    ? save.commanders[definitionId]
      ? 1
      : 0
    : getInventoryCount(save.inventory, definitionId, tier, effectiveLevel);

  const canUpgrade = upgradeCost !== null && ownedCount > 0 && save.sp >= upgradeCost;

  const fuseCheck =
    !isCommander && tier !== 'quad'
      ? canFuseCard(save, definitionId, tier, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)
      : null;

  const salvageCheck = !isCommander
    ? canSalvageCard(
        save,
        definitionId,
        tier,
        effectiveLevel,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      )
    : null;

  const craftCheck = canCraftCard(
    save,
    definitionId,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const faction = FACTIONS[def.faction];
  const displayName = cardName(def.id, def.name);
  const totalBaseCopies = isCommander ? 0 : getTotalBaseCopiesOwned(definitionId, save.inventory);
  const baseCap = AUTO_SALVAGE_CAP[def.rarity];

  const handleUpgrade = (): void => {
    const res = isCommander
      ? upgradeCommander(definitionId)
      : upgradeCard(definitionId, tier, effectiveLevel);
    if (res.ok) {
      if (!isCommander) setLevel(effectiveLevel + 1);
      setFeedback(t('collection.upgradedToast', { level: effectiveLevel + 1, cost: res.cost }));
    } else {
      setFeedback(res.reason);
    }
  };

  const handleFuse = (): void => {
    if (!allowFusion || tier === 'quad' || (tier === 'dual' && !allowQuadFusion)) return;
    const res = fuseCard(definitionId, tier);
    if (res.ok) {
      setTier(res.nextTier);
      setLevel(1);
      setTab('level');
      setFeedback(t('collection.fusedToast', { tier: res.nextTier.toUpperCase() }));
    } else {
      setFeedback(res.reason);
    }
  };

  const handleSalvage = (): void => {
    if (salvageCheck?.ok && salvageCheck.requiresConfirm && !confirmSalvage) {
      setConfirmSalvage(true);
      return;
    }
    const remainingAfterSalvage = ownedCount - 1;
    const res = salvageCard(definitionId, tier, effectiveLevel);
    if (res.ok) {
      setConfirmSalvage(false);
      if (remainingAfterSalvage <= 0) {
        onClose();
        return;
      }
      setFeedback(t('collection.salvagedToast', { sp: res.spGain }));
    } else {
      setFeedback(res.reason);
    }
  };

  const handleCraft = (): void => {
    const res = craftCard(definitionId);
    if (res.ok) {
      setFeedback(
        isCommander
          ? t('collection.unlockedToast', { name: displayName, cost: res.cost })
          : t('collection.craftedToast', { name: displayName, cost: res.cost })
      );
      if (!isCommander) {
        setTier('single');
        setLevel(1);
      }
    } else {
      setFeedback(res.reason);
    }
  };

  const tabBtn = (id: ActionTab, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => {
        setTab(id);
        setConfirmSalvage(false);
        setFeedback(null);
      }}
      className={
        'min-h-[38px] flex-1 rounded-md border px-2 text-xs font-semibold ' +
        (tab === id
          ? 'border-[#D97706] bg-[#D97706] text-[#1C1917]'
          : 'border-[#44403C] bg-[#1C1917] text-[#D6D3D1]')
      }
    >
      {label}
    </button>
  );

  const visibleTabs: ActionTab[] = isCommander
    ? allowSalvageAndCraft
      ? ['level', 'craft']
      : ['level']
    : [
        'level',
        ...(allowFusion ? (['fuse'] as const) : []),
        ...(allowSalvageAndCraft ? (['salvage', 'craft'] as const) : []),
      ];

  const quadLockedHere = tier === 'dual' && !allowQuadFusion;

  const nextFusionTier = tier === 'single' ? 'dual' : tier === 'dual' ? 'quad' : null;
  const fusedPreviewStats =
    !isCommander && nextFusionTier ? resolveCardStats(def, nextFusionTier, 1) : null;

  const renderSkillDiffRows = (entries: readonly SkillDiffEntry[]) => {
    if (entries.length === 0) {
      return <div className="text-[#78716C]">{t('common.noSkills')}</div>;
    }
    return entries.map((entry, idx) => {
      if (entry.kind === 'changed') {
        return (
          <div
            key={idx}
            className="flex flex-wrap items-center justify-between gap-1 rounded border border-[#22C55E]/40 bg-[#292524] px-2 py-1"
          >
            <span>
              <span className="text-[#D6D3D1]">{skillLabel(entry.previous, locale)}</span>{' '}
              <span className="text-[#A8A29E]">→</span>{' '}
              <strong className="text-[#86EFAC]">{skillLabel(entry.next, locale)}</strong>
            </span>
            <span className="rounded bg-[#14532D] px-1.5 py-0.5 text-[10px] font-bold text-[#86EFAC]">
              ↑
            </span>
          </div>
        );
      }
      if (entry.kind === 'added') {
        return (
          <div
            key={idx}
            className="flex flex-wrap items-center justify-between gap-1 rounded border border-[#22C55E]/40 bg-[#292524] px-2 py-1"
          >
            <strong className="text-[#86EFAC]">{skillLabel(entry.next, locale)}</strong>
            <span className="rounded bg-[#14532D] px-1.5 py-0.5 text-[10px] font-bold text-[#86EFAC]">
              + {t('collection.skillNewBadge')}
            </span>
          </div>
        );
      }
      return (
        <div key={idx} className="rounded bg-[#292524] px-2 py-1 text-[#A8A29E]">
          {skillLabel(entry.next, locale)}
        </div>
      );
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
      onClick={onClose}
    >
      <div
        className="adventure-panel flex max-h-[92dvh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-2xl border-2 p-3 text-sm text-[#F5F5F4] shadow-2xl sm:flex-row sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Card preview */}
        <div
          className="flex flex-1 flex-col justify-between rounded-lg border bg-[#1C1917] p-3"
          style={{ borderColor: faction.primaryColor }}
        >
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            <CardFrame
              definitionId={def.id}
              name={def.name}
              faction={def.faction}
              type={def.type}
              rarity={def.rarity}
              attack={currentStats.attack}
              hp={currentStats.hp}
              maxHp={currentStats.hp}
              delay={def.type === 'commander' ? 0 : def.delay}
              level={effectiveLevel}
              fusionTier={isCommander ? null : tier}
              skills={currentStats.skills}
              size="detail"
            />
            <div className="w-full flex-1 space-y-2 text-xs">
              <div>
                <p className="font-semibold text-[#F5F5F4]">{displayName}</p>
                <p className="text-[#A8A29E]">
                  {factionName(def.faction)} · {t(`cardType.${def.type}`)}
                </p>
                {!isCommander && (
                  <>
                    <p className="mt-0.5 text-[#D6D3D1]">
                      {t('collection.ownedThisTier')} <strong>{ownedCount}×</strong>
                    </p>
                    <p className="text-[#A8A29E]">
                      {t('collection.baseCopies', { count: totalBaseCopies, cap: baseCap })}
                    </p>
                  </>
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#A8A29E]">
                  {t('common.skills')}
                </p>
                <ul className="mt-1 space-y-1 text-[#E7E5E4]">
                  {currentStats.skills.length === 0 ? (
                    <li className="text-[#78716C]">{t('common.noSkills')}</li>
                  ) : (
                    currentStats.skills.map((s, idx) => (
                      <li key={idx} className="rounded bg-[#292524] px-2 py-1">
                        <p className="font-semibold text-[#F5F5F4]">{skillLabel(s, locale)}</p>
                        <p className="text-[11px] leading-snug text-[#A8A29E]">
                          {skillDescription(s.id)}
                        </p>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Action Tabs */}
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#A8A29E]">
                {t('collection.balance')} <strong className="text-[#DDD6FE]">{save.sp} SP</strong>
              </p>
              <div className="flex items-center gap-1.5">
                {!isCommander && allowSalvageAndCraft && (
                  <button
                    type="button"
                    onClick={() => toggleFavoriteCard(def.id)}
                    className={
                      'min-h-[36px] rounded-lg border px-2.5 text-xs font-bold transition ' +
                      (isFavorite
                        ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE047]'
                        : 'border-[#7C5832] bg-[#1C1410] text-[#D6D3D1]')
                    }
                  >
                    {isFavorite ? `★ ${t('collection.favoritedBtn')}` : `☆ ${t('collection.favoriteBtn')}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] text-sm text-[#FDE68A]"
                  aria-label={t('common.close')}
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex gap-1">
              {visibleTabs.map((actionTab) =>
                tabBtn(
                  actionTab,
                  actionTab === 'level'
                    ? t('collection.tabLevel')
                    : actionTab === 'fuse'
                      ? t('collection.tabFuse')
                      : actionTab === 'salvage'
                        ? t('collection.tabSalvage')
                        : isCommander
                          ? t('collection.tabUnlock')
                          : t('collection.tabCraft')
                )
              )}
            </div>

            {/* TAB: LEVEL */}
            {tab === 'level' && (
              <div className="space-y-2">
                {nextStats && upgradeCost !== null ? (
                  <div className="space-y-2 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
                    <div className="font-semibold text-[#F5F5F4]">
                      {t('collection.upgradeHeading', {
                        from: effectiveLevel,
                        to: effectiveLevel + 1,
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {def.type !== 'structure' && (
                        <div className="rounded bg-[#292524] p-2">
                          <span className="text-[#A8A29E]">{t('common.attack')}: </span>
                          <strong>{currentStats.attack}</strong> →{' '}
                          <strong className="text-[#FBBF24]">{nextStats.attack}</strong>
                        </div>
                      )}
                      <div className="rounded bg-[#292524] p-2">
                        <span className="text-[#A8A29E]">{t('common.hp')}: </span>
                        <strong>{currentStats.hp}</strong> →{' '}
                        <strong className="text-[#86EFAC]">{nextStats.hp}</strong>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[#A8A29E]">
                        {t('collection.skillsAtLevel', { level: effectiveLevel + 1 })}
                      </div>
                      {renderSkillDiffRows(diffSkills(currentStats.skills, nextStats.skills))}
                    </div>
                    <div>
                      {t('collection.cost')}{' '}
                      <strong className="text-[#D97706]">{upgradeCost} SP</strong>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs text-[#86EFAC]">
                    {t('collection.maxLevelReached', { max: maxLevel })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: FUSE */}
            {tab === 'fuse' && !isCommander && (
              <div className="space-y-2 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
                {tier === 'quad' ? (
                  <p className="text-[#86EFAC]">{t('collection.maxFusionReached')}</p>
                ) : (
                  <>
                    <p className="font-semibold text-[#F5F5F4]">
                      {t('collection.fusionFormula', {
                        fromTier: tier.toUpperCase(),
                        maxLevel,
                        toTier: nextFusionTier?.toUpperCase() ?? '',
                      })}
                    </p>
                    {fusedPreviewStats && (
                      <>
                        <div className="grid grid-cols-2 gap-2 rounded bg-[#292524] p-2">
                          {def.type !== 'structure' && (
                            <span>
                              <span className="text-[#A8A29E]">{t('common.attack')}: </span>
                              <strong>{currentStats.attack}</strong> →{' '}
                              <strong className="text-[#FBBF24]">{fusedPreviewStats.attack}</strong>
                            </span>
                          )}
                          <span>
                            <span className="text-[#A8A29E]">{t('common.hp')}: </span>
                            <strong>{currentStats.hp}</strong> →{' '}
                            <strong className="text-[#86EFAC]">{fusedPreviewStats.hp}</strong>
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[#A8A29E]">
                            {t('collection.skillsAtLevel', { level: 1 })}
                          </div>
                          {renderSkillDiffRows(
                            diffSkills(currentStats.skills, fusedPreviewStats.skills)
                          )}
                        </div>
                      </>
                    )}
                    {quadLockedHere ? (
                      <p className="text-[#FDE68A]">{t('collection.quadLockedNote')}</p>
                    ) : fuseCheck?.ok ? (
                      <>
                        {fuseCheck.affectedDecks.some((d) => d.dropsBelowTen) && (
                          <div className="rounded border border-[#F59E0B]/60 bg-[#451A03]/50 p-2 text-[#FDE68A]">
                            {t('collection.fusionDeckDropWarn', {
                              decks: fuseCheck.affectedDecks
                                .filter((d) => d.dropsBelowTen)
                                .map((d) => d.deckName)
                                .join(', '),
                            })}
                          </div>
                        )}
                        <p className="text-[#86EFAC]">{t('collection.fusionReady')}</p>
                      </>
                    ) : (
                      <p className="text-[#FCA5A5]">{fuseCheck?.reason}</p>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB: SALVAGE */}
            {tab === 'salvage' && !isCommander && (
              <div className="space-y-2 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
                <p className="font-semibold text-[#F5F5F4]">
                  {t('collection.salvageHeading', {
                    name: displayName,
                    tier,
                    level: effectiveLevel,
                  })}
                </p>
                <p>
                  {t('collection.salvageYield')}{' '}
                  <strong className="text-[#DDD6FE]">
                    +{getSalvageValue(def.rarity, tier, effectiveLevel)} SP
                  </strong>
                </p>
                {salvageCheck?.ok ? (
                  <p className="text-[#D6D3D1]">
                    {confirmSalvage
                      ? t('collection.salvageConfirmNote')
                      : t('collection.salvageSafeNote')}
                  </p>
                ) : (
                  <p className="text-[#FCA5A5]">{salvageCheck?.reason}</p>
                )}
              </div>
            )}

            {/* TAB: CRAFT */}
            {tab === 'craft' && (
              <div className="space-y-2 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
                <p className="font-semibold text-[#F5F5F4]">
                  {isCommander ? t('collection.craftUnlockCmd') : t('collection.craftSingle')}
                </p>
                {!isCommander && (
                  <p className="text-[#A8A29E]">
                    {t('collection.craftBaseCopies', { count: totalBaseCopies, cap: baseCap })}
                  </p>
                )}
                {craftCheck.ok ? (
                  <p>
                    {t('collection.cost')}{' '}
                    <strong className="text-[#DDD6FE]">{craftCheck.cost} SP</strong>
                  </p>
                ) : (
                  <p className="text-[#FCA5A5]">{craftCheck.reason}</p>
                )}
              </div>
            )}

            {feedback && (
              <p className="rounded bg-[#1C1917] px-2.5 py-1.5 text-xs text-[#FDE68A]">
                {feedback}
              </p>
            )}
          </div>

          {/* Primary Action Button per Tab */}
          <div className="flex gap-2">
            {tab === 'level' && (
              <button
                type="button"
                disabled={!canUpgrade}
                onClick={handleUpgrade}
                className={
                  'min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-4 font-bold text-[#1C1917] disabled:cursor-not-allowed disabled:bg-[#44403C] disabled:text-[#A8A29E] ' +
                  (highlightUpgrade && canUpgrade ? 'ring-2 ring-[#FDE047] animate-pulse' : '')
                }
              >
                {upgradeCost === null
                  ? t('collection.btnMaxLevel')
                  : ownedCount === 0
                    ? t('collection.btnNoCopy')
                    : save.sp < upgradeCost
                      ? t('collection.btnNotEnoughSp', { cost: upgradeCost })
                      : t('collection.btnUpgrade', { cost: upgradeCost })}
              </button>
            )}

            {tab === 'fuse' && !isCommander && (
              <button
                type="button"
                disabled={quadLockedHere || !fuseCheck?.ok}
                onClick={handleFuse}
                className="min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-4 font-bold text-[#1C1917] disabled:cursor-not-allowed disabled:bg-[#44403C] disabled:text-[#A8A29E]"
              >
                {!quadLockedHere && fuseCheck?.ok
                  ? t('collection.btnFuse', { tier: fuseCheck.nextTier.toUpperCase() })
                  : t('collection.btnFuseUnavailable')}
              </button>
            )}

            {tab === 'salvage' && !isCommander && (
              <button
                type="button"
                disabled={!salvageCheck?.ok}
                onClick={handleSalvage}
                className={
                  'min-h-[44px] flex-1 rounded-lg px-4 font-bold disabled:cursor-not-allowed disabled:bg-[#44403C] disabled:text-[#A8A29E] ' +
                  (confirmSalvage
                    ? 'bg-[#DC2626] text-[#FEF2F2]'
                    : 'bg-[#D97706] text-[#1C1917]')
                }
              >
                {salvageCheck?.ok
                  ? confirmSalvage
                    ? t('collection.btnSalvageConfirm', { sp: salvageCheck.spGain })
                    : t('collection.btnSalvage', { sp: salvageCheck.spGain })
                  : t('collection.btnSalvageBlocked')}
              </button>
            )}

            {tab === 'craft' && (
              <button
                type="button"
                disabled={!craftCheck.ok}
                onClick={handleCraft}
                className="min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-4 font-bold text-[#1C1917] disabled:cursor-not-allowed disabled:bg-[#44403C] disabled:text-[#A8A29E]"
              >
                {craftCheck.ok
                  ? isCommander
                    ? t('collection.btnUnlock', { cost: craftCheck.cost })
                    : t('collection.btnCraft', { cost: craftCheck.cost })
                  : t('collection.btnCraftUnavailable')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
