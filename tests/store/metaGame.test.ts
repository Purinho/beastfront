import { afterEach, describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import {
  BOOSTER_COST_GOLD,
  CRAFT_COSTS,
  getSalvageValue,
  MAX_LEVEL_BY_RARITY,
  rollBoosterPack,
} from '@/data/economy';
import { ACTIVE_RELEASE_CONFIG, WAVE1_RELEASE_CONFIG } from '@/data/releaseConfig';
import { createSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import { isCardUnlocked } from '@/engine/validation';
import {
  addCardToInventory,
  applyCardCraft,
  applyCardFusion,
  applyCardSalvage,
  applySurplusSalvage,
  canCraftCard,
  canFuseCard,
  canSalvageCard,
  createInitialSaveData,
  getInventoryCount,
  type SaveDataV1,
} from '@/store/saveSchema';
import { usePlayerStore } from '@/store/usePlayerStore';

afterEach(() => {
  usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
});

const registry = createRegistry();

describe('metaGame (Phase 6A)', () => {
  it('fuses 2x Single Max into 1x Dual L1 at 0 SP and warns/syncs when a deck drops from 10 to 9', () => {
    const base = createInitialSaveData();
    const maxLv = MAX_LEVEL_BY_RARITY.common; // 3
    // Starter save has 2x ib_01 Single L1 in starter deck + 5 reserve cards (capacity 14).
    // Swap deck's 2x ib_01 Single L1 -> Single L3 and match inventory.
    let inv = addCardToInventory(base.inventory, 'ib_01', 'single', 1, -2);
    inv = addCardToInventory(inv, 'ib_01', 'single', maxLv, 2);
    const deck = {
      ...base.decks[0]!,
      cards: base.decks[0]!.cards.map((r) =>
        r.definitionId === 'ib_01' ? { ...r, level: maxLv } : r
      ),
    };
    const save: SaveDataV1 = { ...base, inventory: inv, decks: [deck] };

    const check = canFuseCard(
      save,
      'ib_01',
      'single',
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.nextTier).toBe('dual');
    expect(check.affectedDecks.some((d) => d.dropsBelowTen)).toBe(true);

    const fused = applyCardFusion(
      save,
      'ib_01',
      'single',
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(fused.ok).toBe(true);
    if (!fused.ok) return;

    expect(fused.nextSave.sp).toBe(save.sp); // 0 SP cost
    expect(getInventoryCount(fused.nextSave.inventory, 'ib_01', 'single', maxLv)).toBe(0);
    expect(getInventoryCount(fused.nextSave.inventory, 'ib_01', 'dual', 1)).toBe(1);

    const updatedDeck = fused.nextSave.decks[0]!;
    expect(updatedDeck.cards).toHaveLength(9);
    const ib01InDeck = updatedDeck.cards.filter((r) => r.definitionId === 'ib_01');
    expect(ib01InDeck).toEqual([{ definitionId: 'ib_01', fusionTier: 'dual', level: 1 }]);
  });

  it('enforces anti-softlock invariant (deckableCardCapacity >= 10) for BOTH Salvage and Fusion', () => {
    const base = createInitialSaveData();
    // Construct minimal inventory with exact capacity = 10:
    // 2x ib_01 Single L3 (counts 2 toward cap) + 8 other distinct single L1 cards = 10 total.
    const minimalInv = [
      { definitionId: 'ib_01', fusionTier: 'single' as const, level: 3, count: 2 },
      { definitionId: 'ib_02', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'ib_03', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'ib_04', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'sw_01', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'sw_02', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'sw_03', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'vf_01', fusionTier: 'single' as const, level: 1, count: 1 },
      { definitionId: 'vf_02', fusionTier: 'single' as const, level: 1, count: 1 },
    ];
    const emptyDeck = { ...base.decks[0]!, cards: [] };
    const save: SaveDataV1 = { ...base, inventory: minimalInv, decks: [emptyDeck] };

    const salvageBlocked = canSalvageCard(
      save,
      'ib_02',
      'single',
      1,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(salvageBlocked.ok).toBe(false);

    const fuseBlocked = canFuseCard(
      save,
      'ib_01',
      'single',
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(fuseBlocked.ok).toBe(false);
  });

  it('blocks salvaging copies still referenced in a deck and names the deck', () => {
    const save = createInitialSaveData();
    // ib_02 has 1 copy and is used in Drei-Klauen-Vorhut
    const check = canSalvageCard(
      save,
      'ib_02',
      'single',
      1,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.reason).toContain('Drei-Klauen-Vorhut');
    }

    // Reserve card sw_05 is NOT in the deck and capacity is 14 -> salvageable
    const reserve = applyCardSalvage(
      save,
      'sw_05',
      'single',
      1,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(reserve.ok).toBe(true);
    if (reserve.ok) {
      expect(reserve.spGain).toBe(getSalvageValue('rare', 'single', 1));
      expect(reserve.nextSave.sp).toBe(save.sp + reserve.spGain);
    }
  });

  it('applySurplusSalvage converts excess copies above cap 8/4 to SP without violating cap or decks', () => {
    const base = createInitialSaveData();
    // Add 9 extra ib_01 Single L1 (total 11 -> cap is 8, so 3 surplus copies)
    const inv = addCardToInventory(base.inventory, 'ib_01', 'single', 1, 9);
    const save: SaveDataV1 = { ...base, inventory: inv };

    const res = applySurplusSalvage(save, CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registry);
    expect(res.salvagedCount).toBe(3);
    expect(res.totalSpGain).toBe(3 * getSalvageValue('common', 'single', 1));
    expect(getInventoryCount(res.nextSave.inventory, 'ib_01', 'single', 1)).toBe(8);
  });

  it('crafts unlocked cards and enforces SP cost and auto-salvage cap', () => {
    const base = createInitialSaveData();
    const save: SaveDataV1 = { ...base, sp: 200 };

    const res = applyCardCraft(
      save,
      'ib_06', // Epic (180 SP)
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toBe(CRAFT_COSTS.epic);
    expect(res.nextSave.sp).toBe(20);
    expect(getInventoryCount(res.nextSave.inventory, 'ib_06', 'single', 1)).toBe(1);

    // Cap check: 4 copies of a Legendary blocks further crafting
    const legCapped: SaveDataV1 = {
      ...base,
      sp: 1000,
      inventory: addCardToInventory(base.inventory, 'ib_08', 'single', 1, 4),
    };
    expect(
      canCraftCard(legCapped, 'ib_08', CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registry).ok
    ).toBe(false);
  });

  it('opens 5x standard/faction boosters atomically with sequential pity and supports 0-reward training matches', () => {
    const initial = createInitialSaveData('2026-12-14T00:00:00.000Z');
    usePlayerStore.setState({ save: { ...initial, gold: 1200 } });

    const res = usePlayerStore.getState().openBooster({ count: 5, seed: 54321 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.cards).toHaveLength(15);
    expect(res.pulls).toHaveLength(15);
    expect(usePlayerStore.getState().save.gold).toBe(1200 - BOOSTER_COST_GOLD.standard * 5);

    // Check sequential pity progression parity against rolling 5 packs in sequence
    const pool = MAIN_CARDS.filter((c) =>
      isCardUnlocked(c, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)
    );
    const rngBox = { rngState: createSeed(54321) };
    let expectedPity = initial.pity;
    for (let i = 0; i < 5; i++) {
      expectedPity = rollBoosterPack({ pool, pity: expectedPity, rng: rngBox }).nextPity;
    }
    expect(res.nextPity).toEqual(expectedPity);

    // Quick battle training mode suppresses Gold & SP rewards
    const beforeGold = usePlayerStore.getState().save.gold;
    const beforeSp = usePlayerStore.getState().save.sp;
    const trainingSummary = usePlayerStore.getState().recordMatchResult({
      outcome: 'win',
      endReason: 'commander_defeated',
      playerPlayedTurns: 5,
      suppressReward: true,
      zeroRewardReason: 'training_mode',
    });
    expect(trainingSummary.gold).toBe(0);
    expect(trainingSummary.sp).toBe(0);
    expect(trainingSummary.zeroRewardReason).toBe('training_mode');
    expect(usePlayerStore.getState().save.gold).toBe(beforeGold);
    expect(usePlayerStore.getState().save.sp).toBe(beforeSp);
  });
});
