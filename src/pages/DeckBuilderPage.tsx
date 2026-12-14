import { useEffect, useMemo, useRef, useState } from 'react';
import { CardFrame, RARITY_FRAME, tierBadge } from '@/components/CardFrame';
import { CollectionCardModal } from '@/components/CollectionCardModal';
import { FactionEmblem } from '@/components/FactionEmblem';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { compactSkillBadge } from '@/components/skillIcons';
import { skillLabel } from '@/components/skillLabel';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import { COMMANDERS } from '@/data/commanders';
import { CRAFT_COSTS, getCommanderUpgradeCost } from '@/data/economy';
import { getProgressionUnlocks } from '@/data/progression';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import { buildFactionDeck, suggestDeckUpgrade } from '@/engine/deckAssistant';
import { calculateDeckPower } from '@/engine/deckPower';
import { createRegistry } from '@/engine/skills/registry';
import type {
  FactionId,
  FusionTier,
  Rarity,
} from '@/engine/types';
import { isCardUnlocked, validateDeck } from '@/engine/validation';
import { formatValidationError } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { exportDeckCode, MAX_DECK_SLOTS } from '@/store/saveSchema';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();
type SortKey = 'delay' | 'attack' | 'hp' | 'rarity' | 'level';
type CollectionTab = 'units' | 'commanders' | 'all';
type UnitTypeFilter = 'all' | 'assault' | 'structure';

type DragPayload =
  | { source: 'collection'; definitionId: string; fusionTier: FusionTier; level: number }
  | { source: 'deck'; deckIndex: number };

const RARITY_ORDER: Readonly<Record<Rarity, number>> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

interface Props {
  onNavigate(view: AppView): void;
}

function PowerMiniBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1 text-[10px]">
      <span className="w-11 shrink-0 truncate font-semibold text-[#D6D3D1]">{label}</span>
      <div className="flex flex-1 gap-0.5">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1.5 flex-1 rounded-full"
            style={{ backgroundColor: step <= value ? color : '#2E1F16' }}
          />
        ))}
      </div>
    </div>
  );
}

export function DeckBuilderPage({ onNavigate }: Props) {
  const { locale, t, cardName, factionName, deckName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const progression = getProgressionUnlocks(save);
  const setActiveDeck = usePlayerStore((s) => s.setActiveDeck);
  const createDeck = usePlayerStore((s) => s.createDeck);
  const duplicateDeck = usePlayerStore((s) => s.duplicateDeck);
  const renameDeck = usePlayerStore((s) => s.renameDeck);
  const deleteDeck = usePlayerStore((s) => s.deleteDeck);
  const setDeckCommander = usePlayerStore((s) => s.setDeckCommander);
  const applyDeckDefinition = usePlayerStore((s) => s.applyDeckDefinition);
  const addCardToDeck = usePlayerStore((s) => s.addCardToDeck);
  const removeCardFromDeck = usePlayerStore((s) => s.removeCardFromDeck);
  const importDeck = usePlayerStore((s) => s.importDeck);
  const salvageSurplus = usePlayerStore((s) => s.salvageSurplus);
  const completeTutorialStep = usePlayerStore((s) => s.completeTutorialStep);
  const markHintSeen = usePlayerStore((s) => s.markHintSeen);

  const [selectedDeckId, setSelectedDeckId] = useState(save.activeDeckId);
  const [collectionTab, setCollectionTab] = useState<CollectionTab>('units');
  const [factionFilter, setFactionFilter] = useState<'all' | FactionId>('all');
  const [typeFilter, setTypeFilter] = useState<UnitTypeFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [delayFilter, setDelayFilter] = useState<'all' | number>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('delay');
  const [toast, setToast] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showDeckMenu, setShowDeckMenu] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showImportExport, setShowImportExport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropZone, setDropZone] = useState<'deck' | 'collection' | null>(null);
  const [modalTarget, setModalTarget] = useState<{
    definitionId: string;
    fusionTier?: FusionTier;
    level: number;
  } | null>(null);

  const stripRef = useRef<HTMLDivElement | null>(null);

  const deck = save.decks.find((d) => d.id === selectedDeckId) ?? save.decks[0]!;
  const commanderDef = CARD_CATALOG_BY_ID[deck.commanderId];
  const validation = validateDeck(
    deck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );
  const deckPower = useMemo(
    () => calculateDeckPower(deck, CARD_CATALOG_BY_ID),
    [deck]
  );

  const deckCountByExact = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of deck.cards) {
      const k = `${r.definitionId}|${r.fusionTier}|${r.level}`;
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  }, [deck.cards]);

  const deckCountByDef = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of deck.cards) {
      map.set(r.definitionId, (map.get(r.definitionId) ?? 0) + 1);
    }
    return map;
  }, [deck.cards]);

  const ownedCommanders = useMemo(() => {
    if (collectionTab !== 'commanders') return [];
    const needle = search.trim().toLowerCase();
    return COMMANDERS.filter((c) => {
      if (!save.commanders[c.id]) return false;
      if (factionFilter !== 'all' && c.faction !== factionFilter) return false;
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (needle && !cardName(c.id, c.name).toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [collectionTab, save.commanders, factionFilter, rarityFilter, search, cardName]);

  const collectionEntries = useMemo(() => {
    if (collectionTab === 'commanders') return [];
    const needle = search.trim().toLowerCase();
    const list = save.inventory
      .map((entry) => {
        const def = CARD_CATALOG_BY_ID[entry.definitionId];
        if (!def || def.type === 'commander') return null;
        const stats = resolveCardStats(def, entry.fusionTier, entry.level);
        return { entry, def, stats };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter(({ entry, def, stats }) => {
        if (factionFilter !== 'all' && def.faction !== factionFilter) return false;
        if (typeFilter !== 'all' && def.type !== typeFilter) return false;
        if (rarityFilter !== 'all' && def.rarity !== rarityFilter) return false;
        if (delayFilter !== 'all' && def.delay !== delayFilter) return false;
        if (needle) {
          const skillsTxt = stats.skills.map((s) => skillLabel(s, locale)).join(' ').toLowerCase();
          if (
            !cardName(def.id, def.name).toLowerCase().includes(needle) &&
            !skillsTxt.includes(needle)
          ) {
            return false;
          }
        }
        return entry.count > 0;
      });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'attack':
          return b.stats.attack - a.stats.attack || a.def.delay - b.def.delay;
        case 'hp':
          return b.stats.hp - a.stats.hp;
        case 'rarity':
          return RARITY_ORDER[b.def.rarity] - RARITY_ORDER[a.def.rarity];
        case 'level':
          return b.entry.level - a.entry.level;
        default:
          return (
            a.def.delay - b.def.delay ||
            cardName(a.def.id, a.def.name).localeCompare(cardName(b.def.id, b.def.name))
          );
      }
    });
    return list;
  }, [
    collectionTab,
    save.inventory,
    typeFilter,
    factionFilter,
    rarityFilter,
    delayFilter,
    search,
    sortBy,
    locale,
    cardName,
  ]);

  const unownedCraftableCards = useMemo(() => {
    if (collectionTab !== 'all' || !progression.salvageAndCraft) return [];
    const ownedIds = new Set(save.inventory.filter((e) => e.count > 0).map((e) => e.definitionId));
    const needle = search.trim().toLowerCase();
    return MAIN_CARDS.filter((def) => {
      if (ownedIds.has(def.id)) return false;
      if (!isCardUnlocked(def, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)) return false;
      if (factionFilter !== 'all' && def.faction !== factionFilter) return false;
      if (typeFilter !== 'all' && def.type !== typeFilter) return false;
      if (rarityFilter !== 'all' && def.rarity !== rarityFilter) return false;
      if (delayFilter !== 'all' && def.delay !== delayFilter) return false;
      if (needle) {
        const stats = resolveCardStats(def, 'single', 1);
        const skillsTxt = stats.skills.map((s) => skillLabel(s, locale)).join(' ').toLowerCase();
        if (
          !cardName(def.id, def.name).toLowerCase().includes(needle) &&
          !skillsTxt.includes(needle)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    collectionTab,
    progression.salvageAndCraft,
    typeFilter,
    save.inventory,
    factionFilter,
    rarityFilter,
    delayFilter,
    search,
    locale,
    cardName,
  ]);

  const hasUpgradedCard = useMemo(
    () =>
      save.inventory.some((e) => e.count > 0 && e.level >= 2) ||
      Object.values(save.commanders).some((c) => c.level >= 2),
    [save.inventory, save.commanders]
  );
  const hasEditedValidDeck =
    save.tutorial.deckEdited && validation.valid && deck.cards.length === 10;
  const isTutorialStep3 = !save.tutorial.skipped && save.tutorial.completedStep === 2;
  const isTutorialStep3Done = !save.tutorial.skipped && save.tutorial.completedStep === 3;
  const showDualFusionHint =
    !save.tutorial.skipped &&
    save.tutorial.completedStep >= 4 &&
    progression.fusion &&
    !save.tutorial.seenHints.includes('hint_dual_fusion');
  const showSalvageCraftHint =
    !save.tutorial.skipped &&
    save.tutorial.completedStep >= 4 &&
    progression.salvageAndCraft &&
    !showDualFusionHint &&
    !save.tutorial.seenHints.includes('hint_salvage_craft');

  useEffect(() => {
    if (isTutorialStep3 && hasUpgradedCard && hasEditedValidDeck) {
      completeTutorialStep(3);
    }
  }, [isTutorialStep3, hasUpgradedCard, hasEditedValidDeck, completeTutorialStep]);

  const activeFilterCount =
    (factionFilter !== 'all' ? 1 : 0) +
    (collectionTab !== 'commanders' && typeFilter !== 'all' ? 1 : 0) +
    (rarityFilter !== 'all' ? 1 : 0) +
    (collectionTab !== 'commanders' && delayFilter !== 'all' ? 1 : 0);

  const showToast = (msg: string): void => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  };

  const handleAddCard = (definitionId: string, fusionTier: FusionTier, level: number): void => {
    const res = addCardToDeck(deck.id, { definitionId, fusionTier, level });
    if (!res.ok) showToast(res.error);
  };

  const handleCreateDeck = (): void => {
    const res = createDeck();
    if (!res.ok) showToast(res.reason);
    else setSelectedDeckId(res.deckId);
  };

  const handleDuplicateDeck = (): void => {
    const res = duplicateDeck(deck.id);
    if (!res.ok) showToast(res.reason);
    else setSelectedDeckId(res.deckId);
  };

  const handleDeleteDeck = (): void => {
    if (save.decks.length <= 1) {
      showToast(t('deckbuilder.minOneDeck'));
      return;
    }
    deleteDeck(deck.id);
    const next = usePlayerStore.getState().save.decks[0];
    if (next) setSelectedDeckId(next.id);
  };

  const handleImportSubmit = (): void => {
    const res = importDeck(importText);
    if (!res.ok) {
      setImportErrors(res.errors);
      return;
    }
    setImportErrors([]);
    setSelectedDeckId(res.deckId);
    setImportText('');
    setShowImportExport(false);
    showToast(t('deckbuilder.importSuccess'));
  };

  const handleAssistantUpgrade = (): void => {
    const suggestion = suggestDeckUpgrade(
      deck,
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      ACTIVE_RELEASE_CONFIG,
      registry,
      3
    );
    setShowAssistant(false);
    if (suggestion.changesCount === 0) {
      showToast(t('deckbuilder.assistantAlreadyBest'));
      return;
    }
    applyDeckDefinition(deck.id, suggestion.suggestedDeck);
    showToast(
      t('deckbuilder.assistantApplied', {
        changes: suggestion.changesCount,
        power: suggestion.powerAfter,
      })
    );
  };

  const handleAssistantBuildFaction = (faction: FactionId | 'best'): void => {
    const built = buildFactionDeck(
      faction,
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      ACTIVE_RELEASE_CONFIG,
      registry,
      { id: deck.id, name: deck.name }
    );
    setShowAssistant(false);
    if (!built) {
      showToast(t('deckbuilder.assistantNoCards'));
      return;
    }
    applyDeckDefinition(deck.id, built);
    const pwr = calculateDeckPower(built, CARD_CATALOG_BY_ID).total;
    showToast(t('deckbuilder.assistantApplied', { changes: 10, power: pwr }));
  };

  const scrollStrip = (dir: -1 | 1): void => {
    stripRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const activeFactions = [...ACTIVE_RELEASE_CONFIG.enabledFactions];
  const compactSelectCls =
    'min-h-[28px] tall-landscape:min-h-[32px] rounded-md border border-[#7C5832] bg-[#1C1410] px-1.5 text-[11px] text-[#F5EBD6]';

  return (
    <div className="safe-frame relative mx-auto flex h-full w-full max-w-[1440px] flex-col gap-1 overflow-hidden p-1 tall-landscape:gap-2 tall-landscape:p-2.5">
      {isTutorialStep3 && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 3, total: 4 })}
          message={
            !hasUpgradedCard ? t('tutorial.forgeStep3Upgrade') : t('tutorial.forgeStep3Swap')
          }
        />
      )}
      {isTutorialStep3Done && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 3, total: 4 })}
          message={t('tutorial.forgeStep3Complete')}
          actionLabel={t('tutorial.hubGoCampaign')}
          onAction={() => {
            setActiveDeck(deck.id);
            onNavigate('campaign');
          }}
        />
      )}
      {showDualFusionHint && (
        <TutorialBanner
          stepLabel={t('tutorial.tipLabel')}
          message={t('tutorial.coachDualFusion')}
          onDismiss={() => markHintSeen('hint_dual_fusion')}
        />
      )}
      {showSalvageCraftHint && (
        <TutorialBanner
          stepLabel={t('tutorial.tipLabel')}
          message={t('tutorial.coachSalvageCraft')}
          onDismiss={() => markHintSeen('hint_salvage_craft')}
        />
      )}
      {toast && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[#F59E0B] bg-[#231812]/95 px-3 py-1 text-center text-xs font-semibold text-[#FDE68A] shadow-xl">
          {toast}
        </div>
      )}

      {/* TOP ZONE: Slim Deck Header + Full-Width 1-Row (10x1) Active Deck */}
      <section
        onDragOver={(e) => {
          if (dragPayload?.source === 'collection') {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (dropZone !== 'deck') setDropZone('deck');
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDropZone((cur) => (cur === 'deck' ? null : cur));
          }
        }}
        onDrop={(e) => {
          if (dragPayload?.source === 'collection') {
            e.preventDefault();
            handleAddCard(dragPayload.definitionId, dragPayload.fusionTier, dragPayload.level);
          }
          setDragPayload(null);
          setDropZone(null);
        }}
        className={
          'adventure-panel relative flex shrink-0 flex-col gap-1 rounded-xl border p-1.5 transition-shadow tall-landscape:gap-1.5 tall-landscape:rounded-2xl tall-landscape:p-2 ' +
          (dropZone === 'deck' ? 'ring-2 ring-[#F59E0B]' : '')
        }
      >
        {dropZone === 'deck' && (
          <div className="pointer-events-none absolute inset-x-0 top-1 z-30 flex justify-center">
            <span className="rounded-full border border-[#F59E0B] bg-[#1C1410]/95 px-2.5 py-0.5 text-[10px] font-bold text-[#FDE68A] shadow">
              {t('deckbuilder.dropToAdd')}
            </span>
          </div>
        )}

        {/* Row 1: Compact Deck Controls, Power & Play CTA */}
        <div className="relative flex shrink-0 items-center justify-between gap-1.5">
          {/* Left: Deck Selector / Rename + New + Overflow Menu */}
          <div className="relative flex min-w-0 items-center gap-1">
            {editingName ? (
              <form
                className="flex min-w-0 items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  renameDeck(deck.id, nameInput);
                  setEditingName(false);
                }}
              >
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={32}
                  className="min-h-[30px] w-32 rounded-lg border border-[#F59E0B] bg-[#1C1410] px-2 text-xs sm:w-44 tall-landscape:min-h-[34px]"
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-h-[30px] shrink-0 rounded-lg bg-[#D97706] px-2 text-xs font-bold text-[#1C1917] tall-landscape:min-h-[34px]"
                >
                  ✓
                </button>
              </form>
            ) : (
              <select
                value={deck.id}
                onChange={(e) => {
                  setSelectedDeckId(e.target.value);
                  setActiveDeck(e.target.value);
                }}
                className="min-h-[30px] min-w-0 max-w-[140px] truncate rounded-lg border border-[#F59E0B]/70 bg-[#1C1410] px-1.5 text-[11px] font-extrabold text-[#FDE68A] sm:max-w-[190px] tall-landscape:min-h-[34px] tall-landscape:max-w-[220px] tall-landscape:px-2 tall-landscape:text-xs"
                aria-label={t('battle.yourDeck')}
              >
                {save.decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {deckName(d)} ({d.cards.length}/10)
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleCreateDeck}
              disabled={save.decks.length >= MAX_DECK_SLOTS}
              className="min-h-[30px] shrink-0 rounded-lg border border-[#7C5832] bg-[#1C1410] px-2 text-[11px] font-bold text-[#FDE68A] disabled:opacity-40 tall-landscape:min-h-[34px] tall-landscape:text-xs"
            >
              {t('deckbuilder.newDeck')}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowDeckMenu((o) => !o);
                setShowAssistant(false);
                setShowFilters(false);
              }}
              aria-label={t('deckbuilder.moreActionsAria')}
              title={t('deckbuilder.moreActionsAria')}
              className="min-h-[30px] min-w-[30px] shrink-0 rounded-lg border border-[#7C5832] bg-[#1C1410] px-1.5 text-sm font-extrabold text-[#FDE68A] tall-landscape:min-h-[34px] tall-landscape:min-w-[34px]"
            >
              ⋯
            </button>

            {showDeckMenu && (
              <div className="adventure-panel absolute left-0 top-full z-40 mt-1 w-52 space-y-1 rounded-xl border-2 p-2 text-xs shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(deckName(deck));
                    setEditingName(true);
                    setShowDeckMenu(false);
                  }}
                  className="flex min-h-[32px] w-full items-center gap-2 rounded-lg px-2 text-left font-semibold hover:bg-[#3A261A]"
                >
                  <span>✎</span>
                  <span>{t('deckbuilder.rename')}</span>
                </button>
                <button
                  type="button"
                  disabled={save.decks.length >= MAX_DECK_SLOTS}
                  onClick={() => {
                    handleDuplicateDeck();
                    setShowDeckMenu(false);
                  }}
                  className="flex min-h-[32px] w-full items-center gap-2 rounded-lg px-2 text-left font-semibold hover:bg-[#3A261A] disabled:opacity-40"
                >
                  <span>⧉</span>
                  <span>{t('deckbuilder.duplicate')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeckMenu(false);
                    setShowImportExport(true);
                  }}
                  className="flex min-h-[32px] w-full items-center gap-2 rounded-lg px-2 text-left font-semibold hover:bg-[#3A261A]"
                >
                  <span>⇄</span>
                  <span>{t('deckbuilder.importExport')}</span>
                </button>
                {progression.salvageAndCraft && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = salvageSurplus();
                      setShowDeckMenu(false);
                      showToast(
                        res.salvagedCount === 0
                          ? t('deckbuilder.salvageSurplusNone')
                          : t('deckbuilder.salvageSurplusDone', {
                              count: res.salvagedCount,
                              sp: res.totalSpGain,
                            })
                      );
                    }}
                    className="flex min-h-[32px] w-full items-center gap-2 rounded-lg px-2 text-left font-semibold text-[#FDE68A] hover:bg-[#3A261A]"
                  >
                    <span>✨</span>
                    <span>{t('deckbuilder.salvageSurplus')}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={save.decks.length <= 1}
                  onClick={() => {
                    handleDeleteDeck();
                    setShowDeckMenu(false);
                  }}
                  className="flex min-h-[32px] w-full items-center gap-2 rounded-lg border-t border-[#7C5832]/40 px-2 pt-1 text-left font-semibold text-[#FCA5A5] hover:bg-[#450A0A]/50 disabled:opacity-40"
                >
                  <span>🗑</span>
                  <span>{t('deckbuilder.delete')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Center: Power Score + Inline Mini Bars (Tablet/Desktop) + Validation */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[#7C5832]/60 bg-[#1C1410]/85 px-2 py-1 text-[11px] font-extrabold tall-landscape:text-xs">
              <span className="text-[#FDE68A]">
                ⚔ {t('deckbuilder.powerLabel', { power: deckPower.total })}
              </span>
              <span className={deck.cards.length === 10 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'}>
                {deck.cards.length}/10
              </span>
            </div>
            <div className="hidden w-[230px] shrink-0 grid-cols-3 gap-2 rounded-lg border border-[#7C5832]/60 bg-[#1C1410]/85 px-2 py-1 lg:tall-landscape:grid xl:w-[280px]">
              <PowerMiniBar label={t('deckbuilder.barOffense')} value={deckPower.offense} color="#EF4444" />
              <PowerMiniBar label={t('deckbuilder.barDefense')} value={deckPower.defense} color="#3B82F6" />
              <PowerMiniBar label={t('deckbuilder.barTempo')} value={deckPower.tempo} color="#F59E0B" />
            </div>
            {!validation.valid && validation.errors[0] && (
              <p className="hidden max-w-[180px] truncate rounded bg-[#450A0A]/65 px-2 py-0.5 text-[10px] text-[#FCA5A5] sm:block">
                • {formatValidationError(validation.errors[0], locale)}
              </p>
            )}
          </div>

          {/* Right: Assistant + Primary Play CTA */}
          <div className="relative flex shrink-0 items-center gap-1.5">
            {progression.deckAssistant && (
              <button
                type="button"
                onClick={() => {
                  setShowAssistant((o) => !o);
                  setShowDeckMenu(false);
                  setShowFilters(false);
                }}
                className="min-h-[30px] shrink-0 rounded-lg border border-[#F59E0B] bg-gradient-to-r from-[#B45309] to-[#D97706] px-2.5 text-[11px] font-extrabold text-[#1C1917] tall-landscape:min-h-[34px] tall-landscape:rounded-xl tall-landscape:px-3 tall-landscape:text-xs"
              >
                ✨ {t('deckbuilder.assistantBtn')}
              </button>
            )}
            <button
              type="button"
              disabled={!validation.valid}
              onClick={() => {
                setActiveDeck(deck.id);
                onNavigate('quick_battle');
              }}
              className="min-h-[30px] shrink-0 truncate rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-2.5 text-[11px] font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:from-[#44403C] disabled:to-[#44403C] disabled:text-[#A8A29E] tall-landscape:min-h-[34px] tall-landscape:rounded-xl tall-landscape:px-3.5 tall-landscape:text-xs"
            >
              {validation.valid ? t('deckbuilder.playWithDeck') : t('deckbuilder.deckIncomplete')}
            </button>

            {progression.deckAssistant && showAssistant && (
              <div className="adventure-panel absolute right-0 top-full z-40 mt-1.5 w-64 space-y-2 rounded-xl border-2 p-2.5 text-xs shadow-2xl">
                <button
                  type="button"
                  onClick={handleAssistantUpgrade}
                  className="min-h-[36px] w-full rounded-lg bg-[#D97706] px-3 font-extrabold text-[#1C1917]"
                >
                  ⚡ {t('deckbuilder.assistantImprove')}
                </button>
                <div className="border-t border-[#7C5832]/50 pt-1.5">
                  <p className="mb-1 text-[10px] font-bold uppercase text-[#D6D3D1]">
                    {t('deckbuilder.assistantBuildFaction')}
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {activeFactions.map((fid) => (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => handleAssistantBuildFaction(fid)}
                        className="flex min-h-[32px] items-center gap-1 rounded-md border border-[#7C5832] bg-[#1C1410] px-2 text-[11px] font-semibold hover:border-[#F59E0B]"
                      >
                        <FactionEmblem faction={fid} size={12} />
                        <span className="truncate">{factionName(fid)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Full-Width Commander + 10x1 Deck Row */}
        <div className="flex items-stretch gap-1 tall-landscape:gap-1.5">
          {/* Commander Slot */}
          {commanderDef && (() => {
            const cmdStats = resolveCardStats(commanderDef, null, deck.commanderLevel);
            const cmdUpgradeCost = getCommanderUpgradeCost(deck.commanderLevel);
            const canUpgradeCmd = cmdUpgradeCost !== null && save.sp >= cmdUpgradeCost;
            const displayCmdName = cardName(commanderDef.id, commanderDef.name);
            return (
              <div className="relative h-[92px] w-[74px] shrink-0 sm:h-[98px] sm:w-[82px] tall-landscape:h-[118px] tall-landscape:w-[98px] lg:tall-landscape:h-[126px] lg:tall-landscape:w-[104px] xl:tall-landscape:h-[144px] xl:tall-landscape:w-[118px]">
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({ definitionId: commanderDef.id, level: deck.commanderLevel })
                  }
                  aria-label={displayCmdName}
                  title={displayCmdName}
                  className="h-full w-full overflow-hidden rounded-lg text-left"
                >
                  <CardFrame
                    definitionId={commanderDef.id}
                    name={commanderDef.name}
                    faction={commanderDef.faction}
                    type="commander"
                    rarity="legendary"
                    attack={0}
                    hp={cmdStats.hp}
                    maxHp={cmdStats.hp}
                    delay={0}
                    level={deck.commanderLevel}
                    skills={cmdStats.skills}
                    size="commander"
                  />
                </button>
                {canUpgradeCmd && (
                  <span
                    className="pointer-events-none absolute left-1 top-1 z-20 rounded bg-[#14532D]/95 px-1 text-[10px] font-extrabold text-[#4ADE80] shadow"
                    title={t('deckbuilder.upgradeReadyTitle')}
                  >
                    ↑
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCollectionTab('commanders');
                    setShowFilters(false);
                    setShowDeckMenu(false);
                    setShowAssistant(false);
                  }}
                  className="absolute right-0.5 top-5 z-20 flex h-5 w-5 items-center justify-center rounded-md border border-[#F59E0B]/80 bg-[#1C1410]/90 text-[10px] font-bold text-[#FDE68A] shadow tall-landscape:right-1 tall-landscape:top-6 tall-landscape:h-6 tall-landscape:w-6 tall-landscape:text-[11px]"
                  aria-label={t('deckbuilder.switchCommanderAria')}
                  title={t('deckbuilder.switchCommanderAria')}
                >
                  ⇄
                </button>
              </div>
            );
          })()}

          {/* 10x1 Non-Overlapping Deck Slots */}
          <div className="grid min-w-0 flex-1 grid-cols-10 gap-1 tall-landscape:gap-1.5">
            {Array.from({ length: 10 }, (_, idx) => {
              const ref = deck.cards[idx];
              const slotHeightCls =
                'h-[92px] sm:h-[98px] tall-landscape:h-[118px] lg:tall-landscape:h-[126px] xl:tall-landscape:h-[144px] min-w-0';
              if (!ref) {
                return (
                  <div
                    key={`empty_${idx}`}
                    className={
                      slotHeightCls +
                      ' flex items-center justify-center rounded-lg border border-dashed border-[#7C5832]/45 bg-[#1C1410]/45 text-[10px] font-bold text-[#78716C]'
                    }
                  >
                    #{idx + 1}
                  </div>
                );
              }
              const def = CARD_CATALOG_BY_ID[ref.definitionId];
              if (!def || def.type === 'commander') return null;
              const displayCardName = cardName(def.id, def.name);
              const artUrl = getCardArtworkUrl(def.id);
              const rarityStyle = RARITY_FRAME[def.rarity];
              const stats = resolveCardStats(def, ref.fusionTier, ref.level);
              const unlocked = isCardUnlocked(def, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry);
              return (
                <div
                  key={`${ref.definitionId}_${idx}`}
                  draggable
                  onDragStart={(e) => {
                    setDragPayload({ source: 'deck', deckIndex: idx });
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', `${ref.definitionId}:${idx}`);
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDropZone(null);
                  }}
                  className={
                    slotHeightCls +
                    ' group relative overflow-hidden rounded-lg border ' +
                    (unlocked
                      ? 'border-[#7C5832]/80 bg-[#1C1410]/90'
                      : 'border-[#7F1D1D] bg-[#450A0A]/50')
                  }
                  style={{ borderTopColor: rarityStyle.hex, borderTopWidth: 3 }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        definitionId: ref.definitionId,
                        fusionTier: ref.fusionTier,
                        level: ref.level,
                      })
                    }
                    aria-label={displayCardName}
                    title={displayCardName}
                    className="absolute inset-0 h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FDE68A]"
                  >
                    {artUrl ? (
                      <img
                        src={artUrl}
                        alt=""
                        loading="lazy"
                        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#231812]">
                        <FactionEmblem faction={def.faction} size={24} />
                      </span>
                    )}
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1C1410]/45 via-transparent to-[#1C1410]/90" />

                    {/* Top-Left: Delay + Tablet/Desktop Tier Badge */}
                    <div className="pointer-events-none absolute left-0.5 top-0.5 flex items-center gap-0.5">
                      <span className="rounded-full border border-[#1C1410] bg-[#F59E0B] px-1 text-[8px] font-extrabold leading-tight text-[#1C1410] tall-landscape:text-[10px]">
                        ⏳{def.delay}
                      </span>
                      <span className="hidden rounded bg-[#1C1410]/85 px-1 text-[8px] font-bold text-[#FDE68A] tall-landscape:inline">
                        {tierBadge(def.type, ref.level, ref.fusionTier)}
                      </span>
                    </div>

                    {/* Bottom: Optional 1-line Name (tall-landscape only) + Skill Icons + ATK / HP */}
                    <div className="pointer-events-none absolute inset-x-0.5 bottom-0.5 flex flex-col gap-0.5 tall-landscape:inset-x-1 tall-landscape:bottom-1">
                      <span className="hidden truncate text-[10px] font-extrabold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tall-landscape:block">
                        {displayCardName}
                      </span>
                      {stats.skills.length > 0 && (
                        <div className="flex flex-wrap gap-0.5">
                          {stats.skills.slice(0, 2).map((s, sIdx) => (
                            <span
                              key={sIdx}
                              className="rounded bg-[#1C1410]/85 px-0.5 text-[7px] font-extrabold leading-tight text-[#FDE68A] tall-landscape:px-1 tall-landscape:text-[9px]"
                            >
                              {compactSkillBadge(s)}
                            </span>
                          ))}
                          {stats.skills[2] && (
                            <span className="hidden rounded bg-[#1C1410]/85 px-1 text-[9px] font-extrabold leading-tight text-[#FDE68A] tall-landscape:inline">
                              {compactSkillBadge(stats.skills[2])}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-0.5 leading-none">
                        {def.type === 'assault' ? (
                          <span className="rounded bg-[#1C1410]/90 px-1 py-0.5 text-[8px] font-extrabold text-[#FCA5A5] tall-landscape:text-[10px]">
                            ⚔{stats.attack}
                          </span>
                        ) : (
                          <span className="rounded bg-[#1C1410]/85 px-1 py-0.5 text-[7px] font-bold uppercase text-[#D6D3D1] tall-landscape:text-[9px]">
                            STR
                          </span>
                        )}
                        <span className="rounded bg-[#1C1410]/90 px-1 py-0.5 text-[8px] font-extrabold text-[#86EFAC] tall-landscape:text-[10px]">
                          ♥{stats.hp}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeCardFromDeck(deck.id, idx);
                    }}
                    className="absolute right-0.5 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded border border-[#FCA5A5]/70 bg-[#450A0A]/90 text-[10px] font-extrabold text-white shadow sm:h-5 sm:w-5 sm:text-[11px] tall-landscape:h-5 tall-landscape:w-5"
                    aria-label={t('deckbuilder.removeCardAria', { name: displayCardName })}
                  >
                    −
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOTTOM ZONE: Full-Width Collection */}
      <section
        onDragOver={(e) => {
          if (dragPayload?.source === 'deck') {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dropZone !== 'collection') setDropZone('collection');
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDropZone((cur) => (cur === 'collection' ? null : cur));
          }
        }}
        onDrop={(e) => {
          if (dragPayload?.source === 'deck') {
            e.preventDefault();
            removeCardFromDeck(deck.id, dragPayload.deckIndex);
          }
          setDragPayload(null);
          setDropZone(null);
        }}
        className={
          'adventure-panel relative flex min-h-0 flex-1 flex-col gap-1 rounded-xl border p-1 transition-shadow tall-landscape:gap-2 tall-landscape:rounded-2xl tall-landscape:p-2 ' +
          (dropZone === 'collection' ? 'ring-2 ring-[#FCA5A5]' : '')
        }
      >
        {dropZone === 'collection' && (
          <div className="pointer-events-none absolute inset-x-0 top-1 z-30 flex justify-center">
            <span className="rounded-full border border-[#FCA5A5] bg-[#450A0A]/95 px-2.5 py-0.5 text-[10px] font-bold text-[#FCA5A5] shadow">
              {t('deckbuilder.dropToRemove')}
            </span>
          </div>
        )}

        {/* Single-Line Filter & Tab Bar */}
        <div className="relative flex shrink-0 items-center gap-1.5">
          {/* Segmented Collection Tabs */}
          <div className="flex shrink-0 items-center rounded-lg border border-[#7C5832]/80 bg-[#1C1410] p-0.5">
            {(
              [
                ['units', t('deckbuilder.tabUnits')],
                ['commanders', t('deckbuilder.tabCommanders')],
                ...(progression.salvageAndCraft
                  ? ([['all', t('deckbuilder.tabAll')]] as const)
                  : []),
              ] as const
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setCollectionTab(tabKey)}
                className={
                  'min-h-[26px] rounded-md px-2 text-[11px] font-bold transition-colors tall-landscape:min-h-[30px] tall-landscape:px-2.5 ' +
                  (collectionTab === tabKey
                    ? 'bg-[#D97706] text-[#1C1917]'
                    : 'text-[#D6D3D1] hover:text-white')
                }
              >
                {label}
              </button>
            ))}
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('deckbuilder.searchPlaceholder')}
            className="min-h-[30px] min-w-0 flex-1 rounded-lg border border-[#7C5832] bg-[#1C1410] px-2 text-xs tall-landscape:min-h-[34px]"
          />

          {/* Inline Compact Dropdowns on Tablet & Desktop (lg:tall-landscape) */}
          <div className="hidden shrink-0 items-center gap-1 lg:tall-landscape:flex">
            <select
              value={factionFilter}
              onChange={(e) => setFactionFilter(e.target.value as 'all' | FactionId)}
              aria-label={t('deckbuilder.allFactions')}
              className={compactSelectCls}
            >
              <option value="all">{t('deckbuilder.allFactions')}</option>
              {activeFactions.map((fid) => (
                <option key={fid} value={fid}>
                  {factionName(fid)}
                </option>
              ))}
            </select>

            {collectionTab !== 'commanders' && (
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as UnitTypeFilter)}
                aria-label={t('deckbuilder.allTypes')}
                className={compactSelectCls}
              >
                <option value="all">{t('deckbuilder.allTypes')}</option>
                <option value="assault">{t('cardType.assault')}</option>
                <option value="structure">{t('cardType.structure')}</option>
              </select>
            )}

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'all' | Rarity)}
              aria-label={t('deckbuilder.allRarities')}
              className={compactSelectCls}
            >
              <option value="all">{t('deckbuilder.allRarities')}</option>
              {(['common', 'rare', 'epic', 'legendary'] as const).map((r) => (
                <option key={r} value={r}>
                  {t(`rarity.${r}`)}
                </option>
              ))}
            </select>

            {collectionTab !== 'commanders' && (
              <>
                <select
                  value={delayFilter === 'all' ? 'all' : String(delayFilter)}
                  onChange={(e) =>
                    setDelayFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  aria-label={t('deckbuilder.allDelays')}
                  className={compactSelectCls}
                >
                  <option value="all">{t('deckbuilder.allDelays')}</option>
                  {[0, 1, 2, 3].map((d) => (
                    <option key={d} value={d}>
                      D{d}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  aria-label={t('deckbuilder.sortAria')}
                  className={compactSelectCls}
                >
                  <option value="delay">{t('deckbuilder.sortDelay')}</option>
                  <option value="attack">{t('deckbuilder.sortAttack')}</option>
                  <option value="hp">{t('deckbuilder.sortHp')}</option>
                  <option value="rarity">{t('deckbuilder.sortRarity')}</option>
                  <option value="level">{t('deckbuilder.sortLevel')}</option>
                </select>
              </>
            )}
          </div>

          {/* Mobile / Narrow Filter Popover Button */}
          <button
            type="button"
            onClick={() => {
              setShowFilters((o) => !o);
              setShowDeckMenu(false);
              setShowAssistant(false);
            }}
            className={
              'min-h-[30px] shrink-0 rounded-lg border px-2 text-xs font-bold tall-landscape:min-h-[34px] lg:tall-landscape:hidden ' +
              (showFilters || activeFilterCount > 0
                ? 'border-[#F59E0B] bg-[#D97706]/25 text-[#FDE68A]'
                : 'border-[#7C5832] bg-[#1C1410] text-[#F5EBD6]')
            }
          >
            ⚙ {t('deckbuilder.filterBtn')}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>

          {showFilters && (
            <div className="adventure-panel absolute right-0 top-full z-40 mt-1 grid w-72 grid-cols-2 gap-1.5 rounded-xl border-2 p-2.5 text-xs shadow-2xl">
              <select
                value={factionFilter}
                onChange={(e) => setFactionFilter(e.target.value as 'all' | FactionId)}
                aria-label={t('deckbuilder.allFactions')}
                className={compactSelectCls}
              >
                <option value="all">{t('deckbuilder.allFactions')}</option>
                {activeFactions.map((fid) => (
                  <option key={fid} value={fid}>
                    {factionName(fid)}
                  </option>
                ))}
              </select>

              {collectionTab !== 'commanders' && (
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as UnitTypeFilter)}
                  aria-label={t('deckbuilder.allTypes')}
                  className={compactSelectCls}
                >
                  <option value="all">{t('deckbuilder.allTypes')}</option>
                  <option value="assault">{t('cardType.assault')}</option>
                  <option value="structure">{t('cardType.structure')}</option>
                </select>
              )}

              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'all' | Rarity)}
                aria-label={t('deckbuilder.allRarities')}
                className={compactSelectCls}
              >
                <option value="all">{t('deckbuilder.allRarities')}</option>
                {(['common', 'rare', 'epic', 'legendary'] as const).map((r) => (
                  <option key={r} value={r}>
                    {t(`rarity.${r}`)}
                  </option>
                ))}
              </select>

              {collectionTab !== 'commanders' && (
                <>
                  <select
                    value={delayFilter === 'all' ? 'all' : String(delayFilter)}
                    onChange={(e) =>
                      setDelayFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    aria-label={t('deckbuilder.allDelays')}
                    className={compactSelectCls}
                  >
                    <option value="all">{t('deckbuilder.allDelays')}</option>
                    {[0, 1, 2, 3].map((d) => (
                      <option key={d} value={d}>
                        D{d}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    aria-label={t('deckbuilder.sortAria')}
                    className={compactSelectCls + ' col-span-2'}
                  >
                    <option value="delay">{t('deckbuilder.sortDelay')}</option>
                    <option value="attack">{t('deckbuilder.sortAttack')}</option>
                    <option value="hp">{t('deckbuilder.sortHp')}</option>
                    <option value="rarity">{t('deckbuilder.sortRarity')}</option>
                    <option value="level">{t('deckbuilder.sortLevel')}</option>
                  </select>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="col-span-2 min-h-[28px] rounded-md bg-[#D97706] font-bold text-[#1C1917]"
              >
                ✓
              </button>
            </div>
          )}
        </div>

        {/* Collection Cards: Horizontal Strip on Smartphone, Multi-Column Grid on Tablet/Desktop */}
        <div className="relative flex min-h-0 flex-1 items-stretch gap-1">
          <button
            type="button"
            onClick={() => scrollStrip(-1)}
            aria-label={t('deckbuilder.scrollLeftAria')}
            className="hidden w-6 shrink-0 items-center justify-center rounded-lg border border-[#7C5832]/70 bg-[#1C1410]/85 text-sm font-extrabold text-[#FDE68A] compact-landscape:flex"
          >
            ‹
          </button>

          <div
            ref={stripRef}
            className="no-scrollbar flex min-h-0 flex-1 items-stretch gap-1.5 overflow-x-auto overflow-y-hidden tall-landscape:grid tall-landscape:auto-rows-max tall-landscape:grid-cols-5 tall-landscape:content-start tall-landscape:items-start tall-landscape:gap-2 tall-landscape:overflow-y-auto tall-landscape:overflow-x-hidden tall-landscape:pr-1 lg:tall-landscape:grid-cols-6 xl:tall-landscape:grid-cols-7 2xl:tall-landscape:grid-cols-8"
          >
            {ownedCommanders.map((cmd) => {
              const lv = save.commanders[cmd.id]?.level ?? 1;
              const stats = resolveCardStats(cmd, null, lv);
              const isSelectedCmd = deck.commanderId === cmd.id;
              return (
                <div
                  key={cmd.id}
                  className="flex w-[86px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#7C5832]/80 bg-[#1C1410]/90 compact-landscape:h-full sm:w-[92px] tall-landscape:h-auto tall-landscape:w-auto"
                >
                  <button
                    type="button"
                    onClick={() => setModalTarget({ definitionId: cmd.id, level: lv })}
                    className="relative w-full bg-transparent p-0 text-left compact-landscape:min-h-0 compact-landscape:flex-1 tall-landscape:flex-none"
                  >
                    <div className="relative h-full w-full tall-landscape:aspect-[5/6] tall-landscape:h-auto">
                      <div className="h-full w-full tall-landscape:absolute tall-landscape:inset-0">
                        <CardFrame
                          definitionId={cmd.id}
                          name={cmd.name}
                          faction={cmd.faction}
                          type="commander"
                          rarity="legendary"
                          attack={0}
                          hp={stats.hp}
                          maxHp={stats.hp}
                          delay={0}
                          level={lv}
                          skills={stats.skills}
                          size="collection"
                        />
                      </div>
                    </div>
                  </button>
                  <div className="flex h-[22px] shrink-0 items-center border-t border-[#7C5832]/50 bg-[#16100C] px-1 tall-landscape:h-[28px]">
                    <button
                      type="button"
                      onClick={() => setDeckCommander(deck.id, cmd.id)}
                      className={
                        'h-[18px] w-full truncate rounded text-[10px] font-bold tall-landscape:h-[22px] tall-landscape:text-[11px] ' +
                        (isSelectedCmd
                          ? 'bg-[#14532D] text-[#86EFAC]'
                          : 'bg-[#D97706] text-[#1C1917]')
                      }
                    >
                      {isSelectedCmd
                        ? t('deckbuilder.activeCommander')
                        : t('deckbuilder.setAsCommander')}
                    </button>
                  </div>
                </div>
              );
            })}

            {collectionEntries.map(({ entry, def, stats }) => {
              const exactUsed =
                deckCountByExact.get(`${def.id}|${entry.fusionTier}|${entry.level}`) ?? 0;
              const defUsed = deckCountByDef.get(def.id) ?? 0;
              const limit = def.rarity === 'legendary' ? 1 : 2;
              const remaining = Math.max(0, entry.count - exactUsed);
              const isFav = save.favoriteCardIds.includes(def.id);
              const displayCardName = cardName(def.id, def.name);
              const canAdd =
                deck.cards.length < 10 &&
                remaining > 0 &&
                defUsed < limit &&
                isCardUnlocked(def, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry);

              return (
                <div
                  key={`${entry.definitionId}_${entry.fusionTier}_${entry.level}`}
                  draggable={canAdd}
                  onDragStart={(e) => {
                    if (!canAdd) return;
                    setDragPayload({
                      source: 'collection',
                      definitionId: def.id,
                      fusionTier: entry.fusionTier,
                      level: entry.level,
                    });
                    e.dataTransfer.effectAllowed = 'copyMove';
                    e.dataTransfer.setData('text/plain', def.id);
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDropZone(null);
                  }}
                  className="relative flex w-[86px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#7C5832]/75 bg-[#1C1410]/90 compact-landscape:h-full sm:w-[92px] tall-landscape:h-auto tall-landscape:w-auto"
                >
                  {isFav && (
                    <span
                      className="pointer-events-none absolute left-1.5 top-1.5 z-20 rounded bg-[#1C1410]/90 px-1 text-[10px] text-[#FDE047]"
                      title={t('collection.favoritedBtn')}
                    >
                      ★
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        definitionId: def.id,
                        fusionTier: entry.fusionTier,
                        level: entry.level,
                      })
                    }
                    className="relative w-full bg-transparent p-0 text-left compact-landscape:min-h-0 compact-landscape:flex-1 tall-landscape:flex-none"
                  >
                    <div className="relative h-full w-full tall-landscape:aspect-[5/6] tall-landscape:h-auto">
                      <div className="h-full w-full tall-landscape:absolute tall-landscape:inset-0">
                        <CardFrame
                          definitionId={def.id}
                          name={def.name}
                          faction={def.faction}
                          type={def.type}
                          rarity={def.rarity}
                          attack={stats.attack}
                          hp={stats.hp}
                          maxHp={stats.hp}
                          delay={def.delay}
                          level={entry.level}
                          fusionTier={entry.fusionTier}
                          skills={stats.skills}
                          size="collection"
                        />
                      </div>
                    </div>
                  </button>
                  <div className="flex h-[22px] shrink-0 items-center justify-between gap-1 border-t border-[#7C5832]/50 bg-[#16100C] px-1.5 text-[10px] tall-landscape:h-[28px] tall-landscape:text-[11px]">
                    <span className="truncate font-semibold text-[#D6D3D1]">
                      {entry.count}× ({remaining})
                    </span>
                    <button
                      type="button"
                      disabled={!canAdd}
                      onClick={() => handleAddCard(def.id, entry.fusionTier, entry.level)}
                      aria-label={t('deckbuilder.addCardAria', { name: displayCardName })}
                      title={t('deckbuilder.addCardAria', { name: displayCardName })}
                      className="flex h-[18px] min-w-[26px] shrink-0 items-center justify-center rounded bg-[#D97706] px-1.5 text-xs font-extrabold text-[#1C1917] disabled:bg-[#3A261A] disabled:text-[#78716C] tall-landscape:h-[22px] tall-landscape:min-w-[30px]"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}

            {unownedCraftableCards.map((def) => {
              const stats = resolveCardStats(def, 'single', 1);
              const cost = CRAFT_COSTS[def.rarity];
              return (
                <div
                  key={`craft_${def.id}`}
                  className="flex w-[86px] shrink-0 flex-col overflow-hidden rounded-xl border border-dashed border-[#7C5832]/80 bg-[#1C1410]/70 opacity-90 compact-landscape:h-full sm:w-[92px] tall-landscape:h-auto tall-landscape:w-auto"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        definitionId: def.id,
                        fusionTier: 'single',
                        level: 1,
                      })
                    }
                    className="relative w-full bg-transparent p-0 text-left compact-landscape:min-h-0 compact-landscape:flex-1 tall-landscape:flex-none"
                  >
                    <div className="relative h-full w-full tall-landscape:aspect-[5/6] tall-landscape:h-auto">
                      <div className="h-full w-full tall-landscape:absolute tall-landscape:inset-0">
                        <CardFrame
                          definitionId={def.id}
                          name={def.name}
                          faction={def.faction}
                          type={def.type}
                          rarity={def.rarity}
                          attack={stats.attack}
                          hp={stats.hp}
                          maxHp={stats.hp}
                          delay={def.delay}
                          level={1}
                          fusionTier="single"
                          skills={stats.skills}
                          size="collection"
                        />
                      </div>
                    </div>
                  </button>
                  <div className="flex h-[22px] shrink-0 items-center border-t border-[#7C5832]/50 bg-[#16100C] px-1 tall-landscape:h-[28px]">
                    <button
                      type="button"
                      onClick={() =>
                        setModalTarget({
                          definitionId: def.id,
                          fusionTier: 'single',
                          level: 1,
                        })
                      }
                      className="h-[18px] w-full truncate rounded border border-[#F59E0B]/70 bg-[#231812] px-1 text-[9px] font-bold text-[#FDE68A] tall-landscape:h-[22px] tall-landscape:text-[10px]"
                    >
                      {t('deckbuilder.craftButton', { cost })}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollStrip(1)}
            aria-label={t('deckbuilder.scrollRightAria')}
            className="hidden w-6 shrink-0 items-center justify-center rounded-lg border border-[#7C5832]/70 bg-[#1C1410]/85 text-sm font-extrabold text-[#FDE68A] compact-landscape:flex"
          >
            ›
          </button>
        </div>
      </section>

      {/* Import / Export Modal */}
      {showImportExport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
          onClick={() => setShowImportExport(false)}
        >
          <div
            className="adventure-panel max-h-[92dvh] w-full max-w-lg space-y-2.5 overflow-y-auto rounded-2xl border-2 p-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#FDE68A]">
                {t('deckbuilder.importModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowImportExport(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg border border-[#7C5832] bg-[#1C1410] text-[#FDE68A]"
                aria-label={t('common.close')}
              >
                ✕
              </button>
            </div>
            <div>
              <p className="mb-1 text-[#D6D3D1]">{t('deckbuilder.exportCodeLabel')}</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={exportDeckCode(deck)}
                  className="min-h-[36px] flex-1 rounded border border-[#7C5832] bg-[#1C1410] px-2 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(exportDeckCode(deck)).catch(() => {});
                    showToast(t('deckbuilder.codeCopied'));
                  }}
                  className="min-h-[36px] rounded-lg bg-[#D97706] px-3 font-bold text-[#1C1917]"
                >
                  {t('deckbuilder.copy')}
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-[#D6D3D1]">{t('deckbuilder.importCodeLabel')}</p>
              <textarea
                rows={3}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded border border-[#7C5832] bg-[#1C1410] p-2 font-mono text-[11px]"
                placeholder={t('deckbuilder.importPlaceholder')}
              />
              {importErrors.length > 0 && (
                <div className="mt-1 rounded border border-[#7F1D1D] bg-[#450A0A]/40 p-2 text-[#FCA5A5]">
                  {importErrors.map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={handleImportSubmit}
                className="mt-2 min-h-[40px] w-full rounded-xl bg-[#D97706] font-bold text-[#1C1917]"
              >
                {t('deckbuilder.importSubmit')}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalTarget && (
        <CollectionCardModal
          definitionId={modalTarget.definitionId}
          {...(modalTarget.fusionTier ? { fusionTier: modalTarget.fusionTier } : {})}
          initialLevel={modalTarget.level}
          allowFusion={progression.fusion}
          allowQuadFusion={progression.quadFusion}
          allowSalvageAndCraft={progression.salvageAndCraft}
          highlightUpgrade={isTutorialStep3 && !hasUpgradedCard}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}
