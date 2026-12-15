import type { RngBox } from '@/engine/rng';
import { nextFloat, pickRandom } from '@/engine/rng';
import type {
  CardDefinition,
  FusionTier,
  MainCardDefinition,
  OwnedCardEntry,
  Rarity,
  ReleaseConfig,
  SkillRegistry,
} from '@/engine/types';
import { isCardUnlocked } from '@/engine/validation';

export const MAX_LEVEL_BY_RARITY: Readonly<Record<Rarity, number>> = {
  common: 3,
  rare: 4,
  epic: 5,
  legendary: 6,
};

export const COMMANDER_MAX_LEVEL = 10;

export const UPGRADE_COSTS: Readonly<Record<Rarity, readonly number[]>> = {
  common: [5, 15],
  rare: [5, 15, 30],
  epic: [10, 20, 40, 70],
  legendary: [10, 20, 40, 70, 120],
};

export const COMMANDER_UPGRADE_COSTS: readonly number[] = [
  20, 35, 55, 80, 110, 145, 185, 235, 285,
];

export const CRAFT_COSTS: Readonly<Record<Rarity, number>> = {
  common: 20,
  rare: 60,
  epic: 180,
  legendary: 480,
};

export const COMMANDER_UNLOCK_SP_COST = 400;
export const COMMANDER_DUPLICATE_COMPENSATION_SP = 150;

export const BASE_SALVAGE: Readonly<Record<Rarity, number>> = {
  common: 5,
  rare: 15,
  epic: 45,
  legendary: 120,
};

export const COPIES_IN_TIER: Readonly<Record<FusionTier, number>> = {
  single: 1,
  dual: 2,
  quad: 4,
};

const PRIOR_FULL_TIERS: Readonly<Record<FusionTier, number>> = {
  single: 0,
  dual: 2,
  quad: 6,
};

export const AUTO_SALVAGE_CAP: Readonly<Record<Rarity, number>> = {
  common: 8,
  rare: 8,
  epic: 8,
  legendary: 4,
};

export const BOOSTER_COST_GOLD = {
  standard: 100,
  faction: 130,
} as const;

export const BOOSTER_SLOTS = 3;

export const PITY_THRESHOLDS = {
  epicOrHigherPack: 8,
  legendaryPack: 25,
} as const;

export const ONBOARDING_RESOURCES = {
  gold: 200,
  sp: 40,
} as const;

export const MATCH_REWARDS = {
  win: { gold: 40, sp: 15 },
  loss: { gold: 15, sp: 5 },
  draw: { gold: 25, sp: 10 },
  surrenderTooEarly: { gold: 0, sp: 0 },
  minPlayedTurnsForLossReward: 3,
} as const;

export const CAMPAIGN_DAILY_REPEAT_LIMIT = 3;

export interface PityCounter {
  packsSinceEpicOrHigher: number;
  packsSinceLegendary: number;
}

export function getCumulativeInvestedSP(
  rarity: Rarity,
  tier: FusionTier,
  level: number
): number {
  const steps = UPGRADE_COSTS[rarity];
  const tierFullCost = steps.reduce((sum, step) => sum + step, 0);
  const currentTierCost = steps
    .slice(0, Math.max(0, level - 1))
    .reduce((sum, step) => sum + step, 0);
  return PRIOR_FULL_TIERS[tier] * tierFullCost + currentTierCost;
}

export function getSalvageValue(
  rarity: Rarity,
  tier: FusionTier,
  level: number
): number {
  const investedSP = getCumulativeInvestedSP(rarity, tier, level);
  return COPIES_IN_TIER[tier] * BASE_SALVAGE[rarity] + Math.floor(investedSP * 0.25);
}

export function getUpgradeCost(rarity: Rarity, currentLevel: number): number | null {
  const maxLv = MAX_LEVEL_BY_RARITY[rarity];
  if (currentLevel < 1 || currentLevel >= maxLv) return null;
  return UPGRADE_COSTS[rarity][currentLevel - 1] ?? null;
}

export function getCommanderUpgradeCost(currentLevel: number): number | null {
  if (currentLevel < 1 || currentLevel >= COMMANDER_MAX_LEVEL) return null;
  return COMMANDER_UPGRADE_COSTS[currentLevel - 1] ?? null;
}

export function getMatchReward(params: {
  outcome: 'win' | 'loss' | 'draw';
  endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
  playerPlayedTurns: number;
}): { gold: number; sp: number } {
  if (params.outcome === 'win') return { ...MATCH_REWARDS.win };
  if (params.outcome === 'draw') return { ...MATCH_REWARDS.draw };
  if (
    params.endReason === 'surrender' &&
    params.playerPlayedTurns < MATCH_REWARDS.minPlayedTurnsForLossReward
  ) {
    return { ...MATCH_REWARDS.surrenderTooEarly };
  }
  return { ...MATCH_REWARDS.loss };
}

export function getTotalBaseCopiesOwned(
  definitionId: string,
  inventory: readonly OwnedCardEntry[]
): number {
  let total = 0;
  for (const entry of inventory) {
    if (entry.definitionId === definitionId && entry.count > 0) {
      total += entry.count * COPIES_IN_TIER[entry.fusionTier];
    }
  }
  return total;
}

/**
 * Summe der maximal legal in ein 10-Karten-Deck einsetzbaren Hauptkarten-Instanzen.
 * Ein Dual oder Quad zählt dabei als 1 spielbare Instanz (Anti-Softlock für Salvage & Fusion).
 */
export function getDeckableCardCapacity(
  inventory: readonly OwnedCardEntry[],
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): number {
  const countsByDef = new Map<string, number>();
  for (const entry of inventory) {
    if (entry.count <= 0) continue;
    countsByDef.set(
      entry.definitionId,
      (countsByDef.get(entry.definitionId) ?? 0) + entry.count
    );
  }

  let capacity = 0;
  for (const [defId, ownedInstances] of countsByDef.entries()) {
    const def = catalogById[defId];
    if (!def || def.type === 'commander') continue;
    if (!isCardUnlocked(def, catalogById, config, registry)) continue;
    const cap = def.rarity === 'legendary' ? 1 : 2;
    capacity += Math.min(ownedInstances, cap);
  }
  return capacity;
}

function rollStandardRarity(rng: RngBox): Rarity {
  const r = nextFloat(rng);
  if (r < 0.64) return 'common';
  if (r < 0.89) return 'rare';
  if (r < 0.98) return 'epic';
  return 'legendary';
}

function rollEpicPlusRarity(rng: RngBox): 'epic' | 'legendary' {
  return nextFloat(rng) < 9 / 11 ? 'epic' : 'legendary';
}

function pickCardFromPoolForRarity(
  poolByRarity: Record<Rarity, MainCardDefinition[]>,
  targetRarity: Rarity,
  rng: RngBox
): MainCardDefinition {
  const order: readonly Rarity[] =
    targetRarity === 'common'
      ? ['common', 'rare', 'epic', 'legendary']
      : targetRarity === 'rare'
        ? ['rare', 'epic', 'legendary', 'common']
        : targetRarity === 'epic'
          ? ['epic', 'legendary', 'rare', 'common']
          : ['legendary', 'epic', 'rare', 'common'];

  for (const rarity of order) {
    const bucket = poolByRarity[rarity];
    if (bucket.length > 0) {
      return pickRandom(bucket, rng);
    }
  }
  throw new Error('Booster-Pool enthält keine freigeschalteten Hauptkarten.');
}

/**
 * Zieht exakt 3 Karten gemäß docs/11 §4.2 (inkl. Pack-#8- und Pack-#25-Pity-Kollisionsregel).
 */
export function rollBoosterPack(params: {
  pool: readonly MainCardDefinition[];
  pity: PityCounter;
  rng: RngBox;
}): { cards: MainCardDefinition[]; nextPity: PityCounter } {
  const poolByRarity: Record<Rarity, MainCardDefinition[]> = {
    common: [],
    rare: [],
    epic: [],
    legendary: [],
  };
  for (const card of params.pool) {
    poolByRarity[card.rarity].push(card);
  }

  const slot1 = pickCardFromPoolForRarity(poolByRarity, rollStandardRarity(params.rng), params.rng);
  const slot2 = pickCardFromPoolForRarity(poolByRarity, rollStandardRarity(params.rng), params.rng);

  const hasLegendaryInFirstTwo =
    slot1.rarity === 'legendary' || slot2.rarity === 'legendary';
  const hasEpicPlusInFirstTwo =
    hasLegendaryInFirstTwo || slot1.rarity === 'epic' || slot2.rarity === 'epic';

  let slot3Rarity: Rarity;
  if (hasLegendaryInFirstTwo) {
    slot3Rarity = rollStandardRarity(params.rng);
  } else if (params.pity.packsSinceLegendary >= PITY_THRESHOLDS.legendaryPack - 1) {
    slot3Rarity = 'legendary';
  } else if (
    !hasEpicPlusInFirstTwo &&
    params.pity.packsSinceEpicOrHigher >= PITY_THRESHOLDS.epicOrHigherPack - 1
  ) {
    slot3Rarity = rollEpicPlusRarity(params.rng);
  } else {
    slot3Rarity = rollStandardRarity(params.rng);
  }

  const slot3 = pickCardFromPoolForRarity(poolByRarity, slot3Rarity, params.rng);
  const cards = [slot1, slot2, slot3];

  const pulledLegendary = cards.some((c) => c.rarity === 'legendary');
  const pulledEpic = cards.some((c) => c.rarity === 'epic');

  const nextPity: PityCounter = pulledLegendary
    ? { packsSinceEpicOrHigher: 0, packsSinceLegendary: 0 }
    : pulledEpic
      ? {
          packsSinceEpicOrHigher: 0,
          packsSinceLegendary: params.pity.packsSinceLegendary + 1,
        }
      : {
          packsSinceEpicOrHigher: params.pity.packsSinceEpicOrHigher + 1,
          packsSinceLegendary: params.pity.packsSinceLegendary + 1,
        };

  return { cards, nextPity };
}
