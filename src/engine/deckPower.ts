import { resolveCardStats } from './cardStats';
import type {
  CardDefinition,
  DeckDefinition,
  FusionTier,
  MainCardDefinition,
  Rarity,
} from './types';

export const RARITY_POWER_BASE: Readonly<Record<Rarity, number>> = {
  common: 10,
  rare: 18,
  epic: 28,
  legendary: 40,
};

export const TIER_POWER_INDEX: Readonly<Record<FusionTier, number>> = {
  single: 0,
  dual: 1,
  quad: 2,
};

export type PowerRatingBar = 1 | 2 | 3 | 4 | 5;

export interface DeckPowerSummary {
  total: number;
  offense: PowerRatingBar;
  defense: PowerRatingBar;
  tempo: PowerRatingBar;
}

const OFFENSE_SKILLS = new Set([
  'Strike',
  'Pierce',
  'Inspire',
  'Cleave',
  'Frenzy',
  'Berserk',
  'Enfeeble',
  'Curse',
  'Barrage',
  'Poison',
  'Venom',
  'Acid',
]);

const DEFENSE_SKILLS = new Set([
  'Armor',
  'Ward',
  'Barrier',
  'Heal',
  'Mend',
  'Wall',
  'Counter',
  'Fortify',
  'Absorb',
  'Reflect',
  'Evade',
  'Defiance',
]);

function clampBar(raw: number): PowerRatingBar {
  const rounded = Math.round(raw);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

/**
 * Pure per-card power score matching the PvP matchmaking contract (docs/15 §2.2).
 */
export function calculateCardPower(
  def: Pick<MainCardDefinition, 'rarity'>,
  fusionTier: FusionTier,
  level: number
): number {
  const base = RARITY_POWER_BASE[def.rarity];
  const tierIdx = TIER_POWER_INDEX[fusionTier];
  return base + tierIdx * 18 + Math.max(0, level - 1) * 7;
}

/**
 * Computes total `deckPowerScore` plus 1–5 Offense / Defense / Tempo bars for UI & matchmaking.
 */
export function calculateDeckPower(
  deck: DeckDefinition,
  catalogById: Readonly<Record<string, CardDefinition>>
): DeckPowerSummary {
  let cardSum = 0;
  let offensePoints = 0;
  let defensePoints = 0;
  let delaySum = 0;
  let validCount = 0;

  for (const ref of deck.cards) {
    const def = catalogById[ref.definitionId];
    if (!def || def.type === 'commander') continue;
    validCount += 1;
    cardSum += calculateCardPower(def, ref.fusionTier, ref.level);
    delaySum += def.delay;

    const stats = resolveCardStats(def, ref.fusionTier, ref.level);
    let cardOff = stats.attack;
    let cardDef = stats.hp * 0.6;
    for (const sk of stats.skills) {
      const val = sk.value ?? 1;
      if (OFFENSE_SKILLS.has(sk.id)) cardOff += val * 1.4;
      if (DEFENSE_SKILLS.has(sk.id)) cardDef += sk.id === 'Wall' ? 5 : val * 1.6;
    }
    offensePoints += cardOff;
    defensePoints += cardDef;
  }

  const total = deck.commanderLevel * 12 + cardSum;
  if (validCount === 0) {
    return { total, offense: 1, defense: 1, tempo: 1 };
  }

  const avgOff = offensePoints / validCount;
  const avgDef = defensePoints / validCount;
  const avgDelay = delaySum / validCount;

  // Empirically calibrated for Beastfront wave 1–3 decks:
  // avgOff ~ 3..14, avgDef ~ 5..16, avgDelay ~ 0.6..2.5
  const offense = clampBar(1 + (avgOff - 2.5) / 2.2);
  const defense = clampBar(1 + (avgDef - 4.5) / 2.4);
  const tempo = clampBar(5.2 - avgDelay * 1.6);

  return { total, offense, defense, tempo };
}
