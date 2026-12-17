import { CURATED_BGES } from '@/data/bges';
import type { BossEncounterConfig } from '@/data/campaign';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import { COMMANDERS } from '@/data/commanders';
import { MAX_LEVEL_BY_RARITY } from '@/data/economy';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { resolveCardStats } from '@/engine/cardStats';
import { nextInt, createSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type {
  AiDifficulty,
  BattleMode,
  CardDefinition,
  DeckCardRef,
  DeckDefinition,
  FactionId,
  FusionTier,
  OwnedCardEntry,
  ReleaseConfig,
} from '@/engine/types';
import { isCardUnlocked } from '@/engine/validation';

const towerRegistry = createRegistry();

export interface TowerRunState {
  checkpointFloor: number;
  currentFloor: number;
  commanderId: string;
  remainingCommanderHp: number;
  exhaustedCardInstanceIds: string[];
  activeDeckCards: DeckCardRef[];
}

export interface TowerProgress {
  highestFloor: number;
  claimedMilestones: number[];
  activeRun: TowerRunState | null;
}

export interface TowerFloorConfig {
  floor: number;
  seed: number;
  isBoss: boolean;
  mode: BattleMode;
  difficulty: AiDifficulty;
  bgeId: string | null;
  enemyDeck: DeckDefinition;
  boss?: BossEncounterConfig;
  floorReward: { gold: number; sp: number };
  milestoneReward?: {
    gold: number;
    sp: number;
    boosterType: 'standard' | 'faction';
    faction?: FactionId;
  };
}

export function cardCopyKey(
  definitionId: string,
  fusionTier: FusionTier,
  level: number,
  copyIndex: number
): string {
  return `${definitionId}:${fusionTier}:${level}#${copyIndex}`;
}

export function parseCardCopyPrefix(key: string): {
  definitionId: string;
  fusionTier: FusionTier;
  level: number;
} | null {
  const hashIdx = key.lastIndexOf('#');
  const raw = hashIdx >= 0 ? key.slice(0, hashIdx) : key;
  const parts = raw.split(':');
  if (parts.length !== 3) return null;
  const [definitionId, tier, lvlStr] = parts;
  if (!definitionId || (tier !== 'single' && tier !== 'dual' && tier !== 'quad')) return null;
  const level = Number(lvlStr);
  if (!Number.isInteger(level) || level < 1) return null;
  return { definitionId, fusionTier: tier, level };
}

export function getAvailableTowerInventory(
  inventory: readonly OwnedCardEntry[],
  exhaustedIds: readonly string[]
): OwnedCardEntry[] {
  const exhaustedCounts = new Map<string, number>();
  for (const key of exhaustedIds) {
    const parsed = parseCardCopyPrefix(key);
    if (!parsed) continue;
    const bucket = `${parsed.definitionId}:${parsed.fusionTier}:${parsed.level}`;
    exhaustedCounts.set(bucket, (exhaustedCounts.get(bucket) ?? 0) + 1);
  }
  const available: OwnedCardEntry[] = [];
  for (const entry of inventory) {
    const bucket = `${entry.definitionId}:${entry.fusionTier}:${entry.level}`;
    const used = exhaustedCounts.get(bucket) ?? 0;
    const rem = Math.max(0, entry.count - used);
    if (rem > 0) {
      available.push({ ...entry, count: rem });
    }
  }
  return available;
}

export function getTotalAvailableTowerCards(
  inventory: readonly OwnedCardEntry[],
  exhaustedIds: readonly string[],
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  config: ReleaseConfig = ACTIVE_RELEASE_CONFIG
): number {
  const available = getAvailableTowerInventory(inventory, exhaustedIds);
  let total = 0;
  for (const e of available) {
    const def = catalogById[e.definitionId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, towerRegistry)) continue;
    total += e.count;
  }
  return total;
}

export function exhaustDefeatedTowerCards(
  inventory: readonly OwnedCardEntry[],
  existingExhausted: readonly string[],
  defeatedRefs: readonly DeckCardRef[]
): string[] {
  const next = new Set(existingExhausted);
  for (const ref of defeatedRefs) {
    const ownedCount = inventory
      .filter(
        (e) =>
          e.definitionId === ref.definitionId &&
          e.fusionTier === ref.fusionTier &&
          e.level === ref.level
      )
      .reduce((acc, e) => acc + e.count, 0);
    for (let i = 0; i < ownedCount; i++) {
      const k = cardCopyKey(ref.definitionId, ref.fusionTier, ref.level, i);
      if (!next.has(k)) {
        next.add(k);
        break;
      }
    }
  }
  return [...next];
}

export function getUnlockedTowerCheckpoints(highestFloor: number): number[] {
  const checkpoints: number[] = [1];
  for (let floor = 5; floor <= highestFloor; floor += 5) {
    checkpoints.push(floor + 1);
  }
  return checkpoints;
}

export function getCommanderMaxHp(
  commanderId: string,
  commanderLevel: number,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID
): number {
  const def = catalogById[commanderId];
  if (!def || def.type !== 'commander') return 34;
  return resolveCardStats(def, null, commanderLevel).hp;
}

export function autoFillTowerDeck(
  currentCards: readonly DeckCardRef[],
  inventory: readonly OwnedCardEntry[],
  exhaustedIds: readonly string[],
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  config: ReleaseConfig = ACTIVE_RELEASE_CONFIG
): DeckCardRef[] {
  const available = getAvailableTowerInventory(inventory, exhaustedIds);
  const availMap = new Map<string, number>();
  for (const e of available) {
    availMap.set(`${e.definitionId}:${e.fusionTier}:${e.level}`, e.count);
  }
  const perDefCounts = new Map<string, number>();
  const kept: DeckCardRef[] = [];

  for (const ref of currentCards) {
    if (kept.length >= 10) break;
    const def = catalogById[ref.definitionId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, towerRegistry)) continue;
    const bucket = `${ref.definitionId}:${ref.fusionTier}:${ref.level}`;
    const left = availMap.get(bucket) ?? 0;
    const limit = def.rarity === 'legendary' ? 1 : 2;
    const usedDef = perDefCounts.get(ref.definitionId) ?? 0;
    if (left > 0 && usedDef < limit) {
      availMap.set(bucket, left - 1);
      perDefCounts.set(ref.definitionId, usedDef + 1);
      kept.push(ref);
    }
  }

  if (kept.length >= 10) return kept;

  const tierRank: Record<FusionTier, number> = { quad: 3, dual: 2, single: 1 };
  const sortedAvail = [...available].sort(
    (a, b) => tierRank[b.fusionTier] - tierRank[a.fusionTier] || b.level - a.level
  );

  for (const entry of sortedAvail) {
    if (kept.length >= 10) break;
    const def = catalogById[entry.definitionId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, towerRegistry)) continue;
    const bucket = `${entry.definitionId}:${entry.fusionTier}:${entry.level}`;
    const limit = def.rarity === 'legendary' ? 1 : 2;
    while (kept.length < 10) {
      const left = availMap.get(bucket) ?? 0;
      const usedDef = perDefCounts.get(entry.definitionId) ?? 0;
      if (left <= 0 || usedDef >= limit) break;
      availMap.set(bucket, left - 1);
      perDefCounts.set(entry.definitionId, usedDef + 1);
      kept.push({
        definitionId: entry.definitionId,
        fusionTier: entry.fusionTier,
        level: entry.level,
      });
    }
  }

  return kept;
}

export function generateTowerFloor(
  floor: number,
  config: ReleaseConfig = ACTIVE_RELEASE_CONFIG
): TowerFloorConfig {
  const safeFloor = Math.max(1, Math.floor(floor));
  const seed = createSeed(10007 + safeFloor * 7919);
  const rng = { rngState: seed };
  const isBoss = safeFloor % 5 === 0;

  const unlockedCommanders = COMMANDERS.filter((c) =>
    isCardUnlocked(c, CARD_CATALOG_BY_ID, config, towerRegistry)
  );
  const commanderPool = unlockedCommanders.length > 0 ? unlockedCommanders : [COMMANDERS[0]!];
  const cmd = commanderPool[nextInt(rng, commanderPool.length)]!;
  const commanderLevel = Math.min(10, 1 + Math.floor((safeFloor - 1) / 2));

  const unlockedCards = MAIN_CARDS.filter((c) =>
    isCardUnlocked(c, CARD_CATALOG_BY_ID, config, towerRegistry)
  );
  const sameFactionCards = unlockedCards.filter((c) => c.faction === cmd.faction);
  const cardPool = sameFactionCards.length >= 6 ? sameFactionCards : unlockedCards;

  const targetTier: FusionTier =
    safeFloor <= 5 ? 'single' : safeFloor <= 15 ? 'dual' : 'quad';

  const cards: DeckCardRef[] = [];
  const copyCounts = new Map<string, number>();
  let guard = 0;
  while (cards.length < 10 && guard < 200) {
    guard += 1;
    const picked = cardPool[nextInt(rng, cardPool.length)]!;
    const maxCopy = picked.rarity === 'legendary' ? 1 : 2;
    const cur = copyCounts.get(picked.id) ?? 0;
    if (cur >= maxCopy) continue;
    copyCounts.set(picked.id, cur + 1);
    const maxLv = MAX_LEVEL_BY_RARITY[picked.rarity];
    const levelOffset = safeFloor <= 5 ? Math.min(maxLv, 1 + Math.floor(safeFloor / 2)) : safeFloor <= 15 ? Math.min(maxLv, 1 + Math.floor((safeFloor - 6) / 3)) : Math.min(maxLv, 1 + Math.floor((safeFloor - 16) / 3));
    cards.push({
      definitionId: picked.id,
      fusionTier: targetTier,
      level: Math.max(1, Math.min(maxLv, levelOffset)),
    });
  }

  const eligibleBges = CURATED_BGES.filter((b) => config.enabledSkills.has(b.skill.id));
  const bge =
    isBoss && eligibleBges.length > 0
      ? eligibleBges[nextInt(rng, eligibleBges.length)]!
      : null;

  const difficulty: AiDifficulty =
    safeFloor <= 3 ? 'easy' : safeFloor <= 8 ? 'medium' : 'hard';
  const mode: BattleMode = safeFloor >= 4 && safeFloor % 2 === 0 ? 'surge' : 'standard';

  const boss: BossEncounterConfig | undefined = isBoss
    ? {
        bossTitleKey: 'tower.bossTitle',
        bonusCommanderHp: 8 + Math.floor(safeFloor / 5) * 4,
        startingEnemyField: cards.slice(0, 1),
      }
    : undefined;

  const floorReward = {
    gold: Math.min(180, 45 + safeFloor * 8),
    sp: Math.min(90, 20 + safeFloor * 4),
  };

  const milestoneReward = isBoss
    ? {
        gold: Math.min(400, 120 + safeFloor * 15),
        sp: Math.min(200, 50 + safeFloor * 8),
        boosterType: (safeFloor % 10 === 0 ? 'faction' : 'standard') as 'standard' | 'faction',
        ...(safeFloor % 10 === 0 ? { faction: cmd.faction } : {}),
      }
    : undefined;

  return {
    floor: safeFloor,
    seed,
    isBoss,
    mode,
    difficulty,
    bgeId: bge?.id ?? null,
    enemyDeck: {
      id: `tower_floor_${safeFloor}`,
      name: `Tower Floor ${safeFloor}`,
      commanderId: cmd.id,
      commanderLevel,
      cards,
    },
    ...(boss ? { boss } : {}),
    floorReward,
    ...(milestoneReward ? { milestoneReward } : {}),
  };
}
