import { useMemo, useState } from 'react';
import { CardFrame } from '@/components/CardFrame';
import { CollectionCardModal } from '@/components/CollectionCardModal';
import { FactionEmblem } from '@/components/FactionEmblem';
import { skillLabel } from '@/components/skillLabel';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import { COMMANDERS } from '@/data/commanders';
import { CRAFT_COSTS } from '@/data/economy';
import { FACTIONS } from '@/data/factions';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import { createRegistry } from '@/engine/skills/registry';
import type {
  CardType,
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
const RARITY_ORDER: Readonly<Record<Rarity, number>> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

interface Props {
  onNavigate(view: AppView): void;
}

export function DeckBuilderPage({ onNavigate }: Props) {
  const { locale, t, cardName, factionName, deckName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const setActiveDeck = usePlayerStore((s) => s.setActiveDeck);
  const createDeck = usePlayerStore((s) => s.createDeck);
  const duplicateDeck = usePlayerStore((s) => s.duplicateDeck);
  const renameDeck = usePlayerStore((s) => s.renameDeck);
  const deleteDeck = usePlayerStore((s) => s.deleteDeck);
  const setDeckCommander = usePlayerStore((s) => s.setDeckCommander);
  const addCardToDeck = usePlayerStore((s) => s.addCardToDeck);
  const removeCardFromDeck = usePlayerStore((s) => s.removeCardFromDeck);
  const importDeck = usePlayerStore((s) => s.importDeck);
  const salvageSurplus = usePlayerStore((s) => s.salvageSurplus);

  const [selectedDeckId, setSelectedDeckId] = useState(save.activeDeckId);
  const [showAllUnlocked, setShowAllUnlocked] = useState(false);
  const [factionFilter, setFactionFilter] = useState<'all' | FactionId>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CardType>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [delayFilter, setDelayFilter] = useState<'all' | number>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('delay');
  const [toast, setToast] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [showImportExport, setShowImportExport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [modalTarget, setModalTarget] = useState<{
    definitionId: string;
    fusionTier?: FusionTier;
    level: number;
  } | null>(null);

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
    const needle = search.trim().toLowerCase();
    return COMMANDERS.filter((c) => {
      if (!save.commanders[c.id]) return false;
      if (typeFilter !== 'all' && typeFilter !== 'commander') return false;
      if (factionFilter !== 'all' && c.faction !== factionFilter) return false;
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (needle && !cardName(c.id, c.name).toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [save.commanders, typeFilter, factionFilter, rarityFilter, search, cardName]);

  const collectionEntries = useMemo(() => {
    if (typeFilter === 'commander') return [];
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
    if (!showAllUnlocked || typeFilter === 'commander') return [];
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
    showAllUnlocked,
    typeFilter,
    save.inventory,
    factionFilter,
    rarityFilter,
    delayFilter,
    search,
    locale,
    cardName,
  ]);

  const delayCurve = useMemo(() => {
    const counts = [0, 0, 0, 0];
    for (const r of deck.cards) {
      const def = CARD_CATALOG_BY_ID[r.definitionId];
      if (!def || def.type === 'commander') continue;
      const bucket = Math.min(3, def.delay);
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    return counts;
  }, [deck.cards]);

  const factionCounts = useMemo(() => {
    const counts = new Map<FactionId, number>();
    for (const r of deck.cards) {
      const def = CARD_CATALOG_BY_ID[r.definitionId];
      if (!def) continue;
      counts.set(def.faction, (counts.get(def.faction) ?? 0) + 1);
    }
    return [...counts.entries()];
  }, [deck.cards]);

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

  const chip = (active: boolean): string =>
    'min-h-[36px] rounded-md border px-2.5 text-xs ' +
    (active
      ? 'border-[#D97706] bg-[#D97706] font-bold text-[#1C1917]'
      : 'border-[#44403C] bg-[#1C1917] text-[#D6D3D1]');

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2.5 p-2 sm:p-4">
      {/* Deck Slot Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#44403C] bg-[#292524] p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {save.decks.map((d) => {
            const v = validateDeck(
              d,
              save.inventory,
              save.commanders,
              CARD_CATALOG_BY_ID,
              ACTIVE_RELEASE_CONFIG,
              registry
            );
            const active = d.id === deck.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedDeckId(d.id);
                  setActiveDeck(d.id);
                }}
                className={
                  'min-h-[44px] rounded-lg border px-3 text-xs font-semibold ' +
                  (active
                    ? 'border-[#D97706] bg-[#D97706] text-[#1C1917]'
                    : 'border-[#57534E] bg-[#1C1917] text-[#F5F5F4]')
                }
              >
                {deckName(d)} ({d.cards.length}/10{!v.valid ? ' ⚠' : ''})
              </button>
            );
          })}
          {save.decks.length < MAX_DECK_SLOTS && (
            <button
              type="button"
              onClick={handleCreateDeck}
              className="min-h-[44px] rounded-lg border border-dashed border-[#D97706]/60 px-3 text-xs text-[#D97706]"
            >
              {t('deckbuilder.newDeck')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setNameInput(deckName(deck));
              setEditingName((v) => !v);
            }}
            className="min-h-[44px] rounded-lg border border-[#57534E] bg-[#1C1917] px-2.5 text-xs"
          >
            {t('deckbuilder.rename')}
          </button>
          <button
            type="button"
            disabled={save.decks.length >= MAX_DECK_SLOTS}
            onClick={handleDuplicateDeck}
            className="min-h-[44px] rounded-lg border border-[#57534E] bg-[#1C1917] px-2.5 text-xs disabled:opacity-40"
          >
            {t('deckbuilder.duplicate')}
          </button>
          <button
            type="button"
            disabled={save.decks.length <= 1}
            onClick={handleDeleteDeck}
            className="min-h-[44px] rounded-lg border border-[#7F1D1D] bg-[#1C1917] px-2.5 text-xs text-[#FCA5A5] disabled:opacity-40"
          >
            {t('deckbuilder.delete')}
          </button>
          <button
            type="button"
            onClick={() => {
              setImportErrors([]);
              setShowImportExport(true);
            }}
            className="min-h-[44px] rounded-lg border border-[#D97706]/60 bg-[#1C1917] px-2.5 text-xs text-[#FDE68A]"
          >
            {t('deckbuilder.importExport')}
          </button>
        </div>
      </div>

      {editingName && (
        <div className="flex items-center gap-2 rounded-lg border border-[#D97706]/50 bg-[#292524] p-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={40}
            className="min-h-[44px] flex-1 rounded border border-[#57534E] bg-[#1C1917] px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              renameDeck(deck.id, nameInput);
              setEditingName(false);
            }}
            className="min-h-[44px] rounded bg-[#D97706] px-4 text-xs font-bold text-[#1C1917]"
          >
            {t('deckbuilder.saveName')}
          </button>
        </div>
      )}

      {toast && (
        <div className="rounded-lg border border-[#D97706] bg-[#292524] px-3 py-2 text-xs text-[#FDE68A]">
          {toast}
        </div>
      )}

      {/* Landscape Split: Left Collection (~60%) | Right Active Deck (~40%) */}
      <div className="grid gap-3 md:grid-cols-12">
        {/* Collection */}
        <section className="space-y-2 rounded-xl border border-[#44403C] bg-[#292524] p-3 md:col-span-7">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('deckbuilder.searchPlaceholder')}
              className="min-h-[40px] min-w-[160px] flex-1 rounded-md border border-[#44403C] bg-[#1C1917] px-2.5 text-xs"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[40px] rounded-md border border-[#44403C] bg-[#1C1917] px-2 text-xs"
              aria-label={t('deckbuilder.sortAria')}
            >
              <option value="delay">{t('deckbuilder.sortDelay')}</option>
              <option value="attack">{t('deckbuilder.sortAttack')}</option>
              <option value="hp">{t('deckbuilder.sortHp')}</option>
              <option value="rarity">{t('deckbuilder.sortRarity')}</option>
              <option value="level">{t('deckbuilder.sortLevel')}</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              className={chip(!showAllUnlocked)}
              onClick={() => setShowAllUnlocked(false)}
            >
              {t('deckbuilder.filterOwned')}
            </button>
            <button
              type="button"
              className={chip(showAllUnlocked)}
              onClick={() => setShowAllUnlocked(true)}
            >
              {t('deckbuilder.filterAllCraftable')}
            </button>
            <button
              type="button"
              className={chip(false)}
              onClick={() => {
                const res = salvageSurplus();
                showToast(
                  res.salvagedCount > 0
                    ? t('deckbuilder.salvageSurplusDone', {
                        count: res.salvagedCount,
                        sp: res.totalSpGain,
                      })
                    : t('deckbuilder.salvageSurplusNone')
                );
              }}
            >
              {t('deckbuilder.salvageSurplus')}
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', ...ACTIVE_RELEASE_CONFIG.enabledFactions] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={chip(factionFilter === f)}
                onClick={() => setFactionFilter(f)}
              >
                {f === 'all' ? t('deckbuilder.allFactions') : factionName(f)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', 'commander', 'assault', 'structure'] as const).map((cardType) => (
              <button
                key={cardType}
                type="button"
                className={chip(typeFilter === cardType)}
                onClick={() => setTypeFilter(cardType)}
              >
                {cardType === 'all' ? t('deckbuilder.allTypes') : t(`cardType.${cardType}`)}
              </button>
            ))}
            {(['all', 'common', 'rare', 'epic', 'legendary'] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={chip(rarityFilter === r)}
                onClick={() => setRarityFilter(r)}
              >
                {r === 'all' ? t('deckbuilder.allRarities') : t(`rarity.${r}`)}
              </button>
            ))}
            {(['all', 0, 1, 2, 3] as const).map((d) => (
              <button
                key={String(d)}
                type="button"
                className={chip(delayFilter === d)}
                onClick={() => setDelayFilter(d)}
              >
                {d === 'all' ? t('deckbuilder.allDelays') : t('common.delayShort', { delay: d })}
              </button>
            ))}
          </div>

          {/* Collection Grid */}
          <div className="grid max-h-[64dvh] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
            {ownedCommanders.map((cmd) => {
              const lv = save.commanders[cmd.id]?.level ?? 1;
              const stats = resolveCardStats(cmd, null, lv);
              const isSelected = deck.commanderId === cmd.id;
              return (
                <div
                  key={cmd.id}
                  className={
                    'flex flex-col gap-1.5 rounded-xl border bg-[#1C1917] p-1.5 text-xs ' +
                    (isSelected ? 'border-[#D97706]' : 'border-[#44403C]')
                  }
                >
                  <button
                    type="button"
                    onClick={() => setModalTarget({ definitionId: cmd.id, level: lv })}
                    className="w-full text-left"
                    title={t('deckbuilder.detailsLevelTitle')}
                  >
                    <CardFrame
                      definitionId={cmd.id}
                      name={cmd.name}
                      faction={cmd.faction}
                      type="commander"
                      rarity={cmd.rarity}
                      attack={stats.attack}
                      hp={stats.hp}
                      maxHp={stats.hp}
                      delay={0}
                      level={lv}
                      skills={stats.skills}
                      size="collection"
                      selected={isSelected}
                    />
                  </button>
                  <button
                    type="button"
                    disabled={isSelected}
                    onClick={() => setDeckCommander(deck.id, cmd.id)}
                    className="min-h-[38px] w-full rounded-lg bg-[#D97706] px-2 text-xs font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
                  >
                    {isSelected
                      ? t('deckbuilder.activeCommander')
                      : t('deckbuilder.setAsCommander')}
                  </button>
                </div>
              );
            })}

            {collectionEntries.map(({ entry, def, stats }) => {
              const exactKey = `${entry.definitionId}|${entry.fusionTier}|${entry.level}`;
              const usedExact = deckCountByExact.get(exactKey) ?? 0;
              const usedTotal = deckCountByDef.get(entry.definitionId) ?? 0;
              const limit = def.rarity === 'legendary' ? 1 : 2;
              const unlocked = isCardUnlocked(
                def,
                CARD_CATALOG_BY_ID,
                ACTIVE_RELEASE_CONFIG,
                registry
              );
              const canAdd =
                unlocked &&
                deck.cards.length < 10 &&
                usedExact < entry.count &&
                usedTotal < limit;

              return (
                <div
                  key={exactKey}
                  className="flex flex-col gap-1.5 rounded-xl border border-[#44403C] bg-[#1C1917] p-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        definitionId: entry.definitionId,
                        fusionTier: entry.fusionTier,
                        level: entry.level,
                      })
                    }
                    className="w-full text-left"
                    title={t('deckbuilder.detailsLevelTitle')}
                  >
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
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="shrink-0 rounded-md border border-[#44403C] bg-[#292524] px-2 py-1.5 text-[11px] font-bold text-[#E7E5E4]">
                      {usedExact}/{entry.count}
                    </span>
                    <button
                      type="button"
                      disabled={!canAdd}
                      onClick={() =>
                        handleAddCard(entry.definitionId, entry.fusionTier, entry.level)
                      }
                      className="min-h-[38px] flex-1 rounded-lg bg-[#D97706] px-2 text-xs font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
                    >
                      {t('deckbuilder.addToDeck')}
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
                  className="flex flex-col gap-1.5 rounded-xl border border-dashed border-[#57534E] bg-[#1C1917]/75 p-1.5 text-xs opacity-80 hover:opacity-100"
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
                    className="w-full text-left"
                    title={t('deckbuilder.craftTitle')}
                  >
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
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        definitionId: def.id,
                        fusionTier: 'single',
                        level: 1,
                      })
                    }
                    className="min-h-[38px] w-full rounded-lg border border-[#D97706]/70 bg-[#292524] px-2 text-xs font-bold text-[#FDE68A]"
                  >
                    {t('deckbuilder.craftButton', { cost })}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Deck */}
        <section className="flex flex-col justify-between gap-2 rounded-xl border border-[#44403C] bg-[#292524] p-3 md:col-span-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#D97706]">
                {t('deckbuilder.deckHeading', { name: deckName(deck) })}
              </h2>
              <span
                className={
                  'text-xs font-bold ' +
                  (deck.cards.length === 10 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]')
                }
              >
                {t('common.cardsCount', { count: deck.cards.length })}
              </span>
            </div>

            {commanderDef && (
              <div className="relative flex h-24 items-center justify-between overflow-hidden rounded-lg border border-[#D97706]/60 bg-[#1C1917] p-3 text-xs">
                {getCardArtworkUrl(commanderDef.id) ? (
                  <img
                    src={getCardArtworkUrl(commanderDef.id)!}
                    alt={cardName(commanderDef.id, commanderDef.name)}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                  />
                ) : (
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-end pr-16 opacity-30"
                    style={{
                      backgroundImage: `radial-gradient(circle at 75% 50%, ${FACTIONS[commanderDef.faction].primaryColor}33 0%, #1C1917 70%)`,
                    }}
                  >
                    <FactionEmblem faction={commanderDef.faction} size={54} />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1C1917]/95 via-[#1C1917]/75 to-[#1C1917]/40" />
                <div className="relative z-10 flex items-center gap-2.5">
                  <FactionEmblem faction={commanderDef.faction} size={22} />
                  <div>
                    <p className="text-sm font-bold text-[#FDE68A]">
                      {cardName(commanderDef.id, commanderDef.name)}
                    </p>
                    <p className="text-[11px] text-[#E7E5E4]">
                      {t('cardType.commander')} {t('common.levelShort', { level: deck.commanderLevel })} ·{' '}
                      {factionName(commanderDef.faction)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({
                      definitionId: commanderDef.id,
                      level: deck.commanderLevel,
                    })
                  }
                  className="relative z-10 min-h-[38px] rounded-md border border-[#D97706]/70 bg-[#1C1917]/85 px-3 text-xs font-semibold text-[#FDE68A]"
                >
                  {t('deckbuilder.levelBtn')}
                </button>
              </div>
            )}

            {/* Delay Curve & Factions */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1C1917] px-2.5 py-1.5 text-[11px]">
              <div className="flex gap-2">
                {delayCurve.map((cnt, idx) => (
                  <span key={idx} className="text-[#D6D3D1]">
                    D{idx === 3 ? '3+' : idx}: <strong>{cnt}</strong>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                {factionCounts.map(([fid, cnt]) => (
                  <span key={fid} className="flex items-center gap-0.5 text-[#A8A29E]">
                    <FactionEmblem faction={fid} size={11} /> {cnt}
                  </span>
                ))}
              </div>
            </div>

            {/* 10 Slots */}
            <div className="grid max-h-[48dvh] grid-cols-2 gap-2 overflow-y-auto pr-1">
              {deck.cards.length === 0 ? (
                <p className="col-span-2 rounded-lg bg-[#1C1917] p-4 text-center text-xs text-[#78716C]">
                  {t('deckbuilder.emptyDeck')}
                </p>
              ) : (
                deck.cards.map((ref, idx) => {
                  const def = CARD_CATALOG_BY_ID[ref.definitionId];
                  if (!def || def.type === 'commander') return null;
                  const displayCardName = cardName(def.id, def.name);
                  const stats = resolveCardStats(def, ref.fusionTier, ref.level);
                  const unlocked = isCardUnlocked(
                    def,
                    CARD_CATALOG_BY_ID,
                    ACTIVE_RELEASE_CONFIG,
                    registry
                  );
                  const artUrl = getCardArtworkUrl(def.id);
                  const meta = FACTIONS[def.faction];
                  return (
                    <div
                      key={`${ref.definitionId}_${idx}`}
                      className={
                        'relative h-[94px] overflow-hidden rounded-lg border text-xs sm:h-[104px] ' +
                        (unlocked
                          ? 'border-[#57534E] bg-[#1C1917]'
                          : 'border-[#7F1D1D] bg-[#450A0A]/40 opacity-75')
                      }
                      style={{ borderTopColor: meta.primaryColor, borderTopWidth: 3 }}
                    >
                      {artUrl ? (
                        <img
                          src={artUrl}
                          alt={displayCardName}
                          loading="lazy"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                        />
                      ) : (
                        <div
                          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30"
                          style={{
                            backgroundImage: `radial-gradient(circle at 50% 45%, ${meta.primaryColor}33 0%, #1C1917 75%)`,
                          }}
                        >
                          <FactionEmblem faction={def.faction} size={38} />
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1C1917]/90 via-[#1C1917]/20 to-[#1C1917]/95" />

                      <button
                        type="button"
                        onClick={() =>
                          setModalTarget({
                            definitionId: ref.definitionId,
                            fusionTier: ref.fusionTier,
                            level: ref.level,
                          })
                        }
                        className="relative z-10 flex h-full w-full flex-col justify-between p-1.5 text-left"
                      >
                        <div className="flex items-start justify-between gap-1 pr-7">
                          <div className="flex min-w-0 items-center gap-1">
                            <FactionEmblem faction={def.faction} size={12} />
                            <span className="truncate font-bold text-[#F5F5F4] drop-shadow">
                              {displayCardName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="rounded bg-[#1C1917]/85 px-1.5 py-0.5 text-[#D6D3D1]">
                            L{ref.level} · D{def.delay}
                          </span>
                          <span className="rounded bg-[#1C1917]/85 px-1.5 py-0.5">
                            {def.type !== 'structure' && (
                              <span className="mr-1 text-[#FCA5A5]">⚔{stats.attack}</span>
                            )}
                            <span className="text-[#86EFAC]">♥{stats.hp}</span>
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => removeCardFromDeck(deck.id, idx)}
                        className="absolute right-1 top-1 z-20 flex h-7 w-7 items-center justify-center rounded border border-[#7F1D1D] bg-[#1C1917]/90 text-xs font-bold text-[#FCA5A5] hover:bg-[#7F1D1D]"
                        aria-label={t('deckbuilder.removeCardAria', { name: displayCardName })}
                      >
                        −
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {!validation.valid && (
              <div className="rounded-lg border border-[#7F1D1D] bg-[#450A0A]/40 p-2 text-[11px] text-[#FCA5A5]">
                {validation.errors.map((e, i) => (
                  <p key={i}>• {formatValidationError(e, locale)}</p>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!validation.valid}
            onClick={() => {
              setActiveDeck(deck.id);
              onNavigate('quick_battle');
            }}
            className="min-h-[44px] w-full rounded-lg bg-[#D97706] font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
          >
            {validation.valid ? t('deckbuilder.playWithDeck') : t('deckbuilder.deckIncomplete')}
          </button>
        </section>
      </div>

      {/* Import / Export Modal */}
      {showImportExport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
          onClick={() => setShowImportExport(false)}
        >
          <div
            className="w-full max-w-lg space-y-3 rounded-xl border border-[#44403C] bg-[#292524] p-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#D97706]">
                {t('deckbuilder.importModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowImportExport(false)}
                className="min-h-[44px] min-w-[44px] rounded border border-[#44403C] text-[#A8A29E]"
                aria-label={t('common.close')}
              >
                ✕
              </button>
            </div>
            <div>
              <p className="mb-1 text-[#A8A29E]">{t('deckbuilder.exportCodeLabel')}</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={exportDeckCode(deck)}
                  className="min-h-[40px] flex-1 rounded border border-[#44403C] bg-[#1C1917] px-2 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(exportDeckCode(deck)).catch(() => {});
                    showToast(t('deckbuilder.codeCopied'));
                  }}
                  className="min-h-[40px] rounded bg-[#D97706] px-3 font-bold text-[#1C1917]"
                >
                  {t('deckbuilder.copy')}
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-[#A8A29E]">{t('deckbuilder.importCodeLabel')}</p>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded border border-[#44403C] bg-[#1C1917] p-2 font-mono text-[11px]"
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
                className="mt-2 min-h-[44px] w-full rounded-lg bg-[#D97706] font-bold text-[#1C1917]"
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
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}
