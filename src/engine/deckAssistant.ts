import { calculateCardPower, calculateDeckPower } from './deckPower';
import type {
  CardDefinition,
  CommanderDefinition,
  DeckCardRef,
  DeckDefinition,
  FactionId,
  MainCardDefinition,
  OwnedCardEntry,
  ReleaseConfig,
  SkillRegistry,
} from './types';
import { isCardUnlocked, validateDeck } from './validation';

export interface DeckUpgradeSuggestion {
  suggestedDeck: DeckDefinition;
  changesCount: number;
  powerBefore: number;
  powerAfter: number;
}

interface OwnedCopyCandidate {
  ref: DeckCardRef;
  def: MainCardDefinition;
  power: number;
}

function refKey(ref: Pick<DeckCardRef, 'definitionId' | 'fusionTier' | 'level'>): string {
  return `${ref.definitionId}|${ref.fusionTier}|${ref.level}`;
}

function expandUnlockedCandidates(
  inventory: readonly OwnedCardEntry[],
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): OwnedCopyCandidate[] {
  const candidates: OwnedCopyCandidate[] = [];
  for (const entry of inventory) {
    if (entry.count <= 0) continue;
    const def = catalogById[entry.definitionId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, registry)) continue;
    const limit = def.rarity === 'legendary' ? 1 : 2;
    const copies = Math.min(entry.count, limit);
    const power = calculateCardPower(def, entry.fusionTier, entry.level);
    for (let i = 0; i < copies; i++) {
      candidates.push({
        ref: {
          definitionId: entry.definitionId,
          fusionTier: entry.fusionTier,
          level: entry.level,
        },
        def,
        power,
      });
    }
  }
  return candidates;
}

function pickBestCommander(
  preferredFaction: FactionId | 'best',
  ownedCommanders: Readonly<Record<string, { level: number }>>,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { commanderId: string; commanderLevel: number } | null {
  const unlocked: Array<{ def: CommanderDefinition; level: number; score: number }> = [];
  for (const [id, info] of Object.entries(ownedCommanders)) {
    const def = catalogById[id];
    if (!def || def.type !== 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, registry)) continue;
    const factionBonus =
      preferredFaction !== 'best' && def.faction === preferredFaction ? 1000 : 0;
    unlocked.push({ def, level: info.level, score: factionBonus + info.level * 12 });
  }
  unlocked.sort((a, b) => b.score - a.score || a.def.id.localeCompare(b.def.id));
  const best = unlocked[0];
  return best ? { commanderId: best.def.id, commanderLevel: best.level } : null;
}

/**
 * Builds a valid 10-card deck from owned cards, prioritizing the chosen faction
 * (with primordial wildcards & strongest remaining cards as fallback).
 */
export function buildFactionDeck(
  faction: FactionId | 'best',
  inventory: readonly OwnedCardEntry[],
  ownedCommanders: Readonly<Record<string, { level: number }>>,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry,
  deckTemplate: Pick<DeckDefinition, 'id' | 'name'> = {
    id: 'assistant_deck',
    name: 'Assistent-Deck',
  }
): DeckDefinition | null {
  const cmd = pickBestCommander(faction, ownedCommanders, catalogById, config, registry);
  if (!cmd) return null;

  const allCandidates = expandUnlockedCandidates(inventory, catalogById, config, registry);
  allCandidates.sort((a, b) => {
    const aFit =
      faction === 'best'
        ? 0
        : a.def.faction === faction
          ? 200
          : a.def.faction === 'primordial'
            ? 80
            : 0;
    const bFit =
      faction === 'best'
        ? 0
        : b.def.faction === faction
          ? 200
          : b.def.faction === 'primordial'
            ? 80
            : 0;
    return bFit + b.power - (aFit + a.power) || a.def.delay - b.def.delay;
  });

  const picked: DeckCardRef[] = [];
  const usedByDef = new Map<string, number>();
  const usedByExact = new Map<string, number>();

  for (const c of allCandidates) {
    if (picked.length >= 10) break;
    const limit = c.def.rarity === 'legendary' ? 1 : 2;
    const curDef = usedByDef.get(c.def.id) ?? 0;
    if (curDef >= limit) continue;

    const k = refKey(c.ref);
    const ownedExact = inventory
      .filter((e) => e.definitionId === c.ref.definitionId && e.fusionTier === c.ref.fusionTier && e.level === c.ref.level)
      .reduce((s, e) => s + e.count, 0);
    const curExact = usedByExact.get(k) ?? 0;
    if (curExact >= ownedExact) continue;

    picked.push(c.ref);
    usedByDef.set(c.def.id, curDef + 1);
    usedByExact.set(k, curExact + 1);
  }

  if (picked.length < 10) return null;
  const deck: DeckDefinition = {
    id: deckTemplate.id,
    name: deckTemplate.name,
    commanderId: cmd.commanderId,
    commanderLevel: cmd.commanderLevel,
    cards: picked,
  };
  const check = validateDeck(deck, inventory, ownedCommanders, catalogById, config, registry);
  return check.valid ? deck : null;
}

/**
 * Suggests up to `maxSwaps` (default 3) concrete card upgrades from the player's
 * inventory while preserving deck validity and copy limits.
 */
export function suggestDeckUpgrade(
  deck: DeckDefinition,
  inventory: readonly OwnedCardEntry[],
  ownedCommanders: Readonly<Record<string, { level: number }>>,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry,
  maxSwaps = 3
): DeckUpgradeSuggestion {
  const powerBefore = calculateDeckPower(deck, catalogById).total;

  // If deck is incomplete (< 10) or has invalid cards, fill/repair up to 10 first
  const validCurrent: Array<{ ref: DeckCardRef; power: number }> = [];
  const usedByDef = new Map<string, number>();
  const usedByExact = new Map<string, number>();

  for (const ref of deck.cards) {
    const def = catalogById[ref.definitionId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, registry)) continue;
    const limit = def.rarity === 'legendary' ? 1 : 2;
    const curDef = usedByDef.get(def.id) ?? 0;
    const k = refKey(ref);
    const ownedExact = inventory
      .filter((e) => e.definitionId === ref.definitionId && e.fusionTier === ref.fusionTier && e.level === ref.level)
      .reduce((s, e) => s + e.count, 0);
    const curExact = usedByExact.get(k) ?? 0;
    if (curDef >= limit || curExact >= ownedExact) continue;

    validCurrent.push({ ref, power: calculateCardPower(def, ref.fusionTier, ref.level) });
    usedByDef.set(def.id, curDef + 1);
    usedByExact.set(k, curExact + 1);
  }

  const allCandidates = expandUnlockedCandidates(inventory, catalogById, config, registry);
  allCandidates.sort((a, b) => b.power - a.power || a.def.delay - b.def.delay);

  const nextCards = validCurrent.map((c) => c.ref);
  let changesCount = Math.max(0, deck.cards.length - nextCards.length);

  // Fill empty slots first
  for (const cand of allCandidates) {
    if (nextCards.length >= 10) break;
    const limit = cand.def.rarity === 'legendary' ? 1 : 2;
    const curDef = usedByDef.get(cand.def.id) ?? 0;
    const k = refKey(cand.ref);
    const ownedExact = inventory
      .filter((e) => e.definitionId === cand.ref.definitionId && e.fusionTier === cand.ref.fusionTier && e.level === cand.ref.level)
      .reduce((s, e) => s + e.count, 0);
    const curExact = usedByExact.get(k) ?? 0;
    if (curDef >= limit || curExact >= ownedExact) continue;

    nextCards.push(cand.ref);
    usedByDef.set(cand.def.id, curDef + 1);
    usedByExact.set(k, curExact + 1);
    changesCount += 1;
  }

  // Upgrade weakest slots up to maxSwaps
  let swapsDone = 0;
  while (swapsDone < maxSwaps && nextCards.length === 10) {
    let weakestIdx = -1;
    let weakestPower = Infinity;
    for (let i = 0; i < nextCards.length; i++) {
      const ref = nextCards[i]!;
      const def = catalogById[ref.definitionId];
      if (!def || def.type === 'commander') continue;
      const p = calculateCardPower(def, ref.fusionTier, ref.level);
      if (p < weakestPower) {
        weakestPower = p;
        weakestIdx = i;
      }
    }
    if (weakestIdx < 0) break;
    const weakestRef = nextCards[weakestIdx]!;

    // Temporarily release weakestRef from copy counts so same-card higher-level swaps work
    const wDefId = weakestRef.definitionId;
    const wKey = refKey(weakestRef);
    usedByDef.set(wDefId, Math.max(0, (usedByDef.get(wDefId) ?? 1) - 1));
    usedByExact.set(wKey, Math.max(0, (usedByExact.get(wKey) ?? 1) - 1));

    const replacement = allCandidates.find((cand) => {
      if (cand.power <= weakestPower) return false;
      const limit = cand.def.rarity === 'legendary' ? 1 : 2;
      const curDef = usedByDef.get(cand.def.id) ?? 0;
      if (curDef >= limit) return false;
      const k = refKey(cand.ref);
      const ownedExact = inventory
        .filter((e) => e.definitionId === cand.ref.definitionId && e.fusionTier === cand.ref.fusionTier && e.level === cand.ref.level)
        .reduce((s, e) => s + e.count, 0);
      const curExact = usedByExact.get(k) ?? 0;
      return curExact < ownedExact;
    });

    if (!replacement) {
      // Restore counts and stop
      usedByDef.set(wDefId, (usedByDef.get(wDefId) ?? 0) + 1);
      usedByExact.set(wKey, (usedByExact.get(wKey) ?? 0) + 1);
      break;
    }

    nextCards[weakestIdx] = replacement.ref;
    usedByDef.set(replacement.def.id, (usedByDef.get(replacement.def.id) ?? 0) + 1);
    const rk = refKey(replacement.ref);
    usedByExact.set(rk, (usedByExact.get(rk) ?? 0) + 1);
    swapsDone += 1;
    changesCount += 1;
  }

  const cmd =
    catalogById[deck.commanderId] && ownedCommanders[deck.commanderId]
      ? {
          commanderId: deck.commanderId,
          commanderLevel: ownedCommanders[deck.commanderId]!.level,
        }
      : pickBestCommander('best', ownedCommanders, catalogById, config, registry);

  const suggestedDeck: DeckDefinition = {
    ...deck,
    commanderId: cmd?.commanderId ?? deck.commanderId,
    commanderLevel: cmd?.commanderLevel ?? deck.commanderLevel,
    cards: nextCards,
  };

  return {
    suggestedDeck,
    changesCount,
    powerBefore,
    powerAfter: calculateDeckPower(suggestedDeck, catalogById).total,
  };
}
