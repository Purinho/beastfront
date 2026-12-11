import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import {
  BASE_SALVAGE,
  getDeckableCardCapacity,
  getMatchReward,
  getSalvageValue,
  MAX_LEVEL_BY_RARITY,
  rollBoosterPack,
} from '@/data/economy';
import { WAVE1_RELEASE_CONFIG } from '@/data/releaseConfig';
import { createSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type { OwnedCardEntry, Rarity } from '@/engine/types';
import { isCardUnlocked } from '@/engine/validation';

const registry = createRegistry();
const wave1Pool = MAIN_CARDS.filter((c) =>
  isCardUnlocked(c, CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registry)
);

describe('economy', () => {
  it('salvage of an unleveled single common equals base salvage', () => {
    expect(getSalvageValue('common', 'single', 1)).toBe(BASE_SALVAGE.common);
  });

  it('salvage grows monotonically with invested SP and has no fusion cliff', () => {
    for (const rarity of ['common', 'rare', 'epic', 'legendary'] as const satisfies readonly Rarity[]) {
      const maxLv = MAX_LEVEL_BY_RARITY[rarity];
      const singleMax = getSalvageValue(rarity, 'single', maxLv);
      const dualL1 = getSalvageValue(rarity, 'dual', 1);
      const dualMax = getSalvageValue(rarity, 'dual', maxLv);
      const quadL1 = getSalvageValue(rarity, 'quad', 1);
      expect(dualL1).toBeGreaterThanOrEqual(2 * singleMax);
      expect(quadL1).toBeGreaterThanOrEqual(2 * dualMax);
    }
  });

  it('rollBoosterPack is deterministic and guarantees Epic+ at pack 8 and Legendary at pack 25', () => {
    const a = rollBoosterPack({
      pool: wave1Pool,
      pity: { packsSinceEpicOrHigher: 0, packsSinceLegendary: 0 },
      rng: { rngState: createSeed(123) },
    });
    const b = rollBoosterPack({
      pool: wave1Pool,
      pity: { packsSinceEpicOrHigher: 0, packsSinceLegendary: 0 },
      rng: { rngState: createSeed(123) },
    });
    expect(a.cards.map((c) => c.id)).toEqual(b.cards.map((c) => c.id));
    expect(a.cards).toHaveLength(3);

    const p8 = rollBoosterPack({
      pool: wave1Pool,
      pity: { packsSinceEpicOrHigher: 7, packsSinceLegendary: 7 },
      rng: { rngState: createSeed(99) },
    });
    expect(p8.cards.some((c) => c.rarity === 'epic' || c.rarity === 'legendary')).toBe(true);
    expect(p8.nextPity.packsSinceEpicOrHigher).toBe(0);

    const p25 = rollBoosterPack({
      pool: wave1Pool,
      pity: { packsSinceEpicOrHigher: 7, packsSinceLegendary: 24 },
      rng: { rngState: createSeed(99) },
    });
    expect(p25.cards.some((c) => c.rarity === 'legendary')).toBe(true);
    expect(p25.nextPity).toEqual({ packsSinceEpicOrHigher: 0, packsSinceLegendary: 0 });
  });

  it('getMatchReward enforces anti-insta-surrender before 3 played turns', () => {
    expect(
      getMatchReward({ outcome: 'win', endReason: 'commander_defeated', playerPlayedTurns: 4 })
    ).toEqual({ gold: 40, sp: 15 });
    expect(
      getMatchReward({ outcome: 'draw', endReason: 'stalemate_limit', playerPlayedTurns: 25 })
    ).toEqual({ gold: 25, sp: 10 });
    expect(
      getMatchReward({ outcome: 'loss', endReason: 'surrender', playerPlayedTurns: 2 })
    ).toEqual({ gold: 0, sp: 0 });
    expect(
      getMatchReward({ outcome: 'loss', endReason: 'surrender', playerPlayedTurns: 3 })
    ).toEqual({ gold: 15, sp: 5 });
  });

  it('getDeckableCardCapacity respects legendary cap 1 and fusion tiers', () => {
    const inv: OwnedCardEntry[] = [
      { definitionId: 'ib_01', fusionTier: 'single', level: 1, count: 4 },
      { definitionId: 'ib_08', fusionTier: 'single', level: 1, count: 3 },
      { definitionId: 'sw_01', fusionTier: 'dual', level: 1, count: 1 },
    ];
    expect(getDeckableCardCapacity(inv, CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registry)).toBe(4);
  });
});
