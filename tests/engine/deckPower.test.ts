import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG, WAVE1_RELEASE_CONFIG } from '@/data/releaseConfig';
import { STARTER_DECK } from '@/data/starterDecks';
import { buildFactionDeck, suggestDeckUpgrade } from '@/engine/deckAssistant';
import { calculateCardPower, calculateDeckPower } from '@/engine/deckPower';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { createInitialSaveData } from '@/store/saveSchema';

const registry = createRegistry();

describe('deckPower & deckAssistant', () => {
  it('calculates card power monotonically across rarity, tier, and level', () => {
    const commonDef = CARD_CATALOG_BY_ID.ib_01!;
    const epicDef = CARD_CATALOG_BY_ID.ib_07!;
    if (commonDef.type === 'commander' || epicDef.type === 'commander') {
      throw new Error('Expected main cards');
    }
    const cSingle1 = calculateCardPower(commonDef, 'single', 1);
    const cSingle2 = calculateCardPower(commonDef, 'single', 2);
    const cDual1 = calculateCardPower(commonDef, 'dual', 1);
    const cQuad1 = calculateCardPower(commonDef, 'quad', 1);
    const epicSingle1 = calculateCardPower(epicDef, 'single', 1);

    expect(cSingle1).toBe(10);
    expect(cSingle2).toBe(17);
    expect(cDual1).toBe(28);
    expect(cQuad1).toBe(46);
    expect(epicSingle1).toBe(28);
  });

  it('returns deckPowerScore and clamped 1..5 offense/defense/tempo bars', () => {
    const summary = calculateDeckPower(STARTER_DECK, CARD_CATALOG_BY_ID);
    expect(summary.total).toBeGreaterThan(100);
    expect(summary.offense).toBeGreaterThanOrEqual(1);
    expect(summary.offense).toBeLessThanOrEqual(5);
    expect(summary.defense).toBeGreaterThanOrEqual(1);
    expect(summary.defense).toBeLessThanOrEqual(5);
    expect(summary.tempo).toBeGreaterThanOrEqual(1);
    expect(summary.tempo).toBeLessThanOrEqual(5);
  });

  it('buildFactionDeck builds a valid 10-card deck from onboarding inventory', () => {
    const save = createInitialSaveData();
    const built = buildFactionDeck(
      'stormwing',
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry,
      { id: 'built_sw', name: 'Sturm-Test' }
    );
    expect(built).not.toBeNull();
    if (!built) return;
    expect(built.commanderId).toBe('cmd_sw_nyx');
    expect(built.cards).toHaveLength(10);
    const check = validateDeck(
      built,
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(check.valid).toBe(true);
  });

  it('suggestDeckUpgrade swaps weak slots for stronger owned cards up to maxSwaps', () => {
    const save = createInitialSaveData();
    save.inventory.push({ definitionId: 'ib_08', fusionTier: 'quad', level: 3, count: 1 });
    save.inventory.push({ definitionId: 'sw_08', fusionTier: 'dual', level: 2, count: 1 });

    const res = suggestDeckUpgrade(
      STARTER_DECK,
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      ACTIVE_RELEASE_CONFIG,
      registry,
      3
    );

    expect(res.changesCount).toBeGreaterThan(0);
    expect(res.changesCount).toBeLessThanOrEqual(3);
    expect(res.powerAfter).toBeGreaterThan(res.powerBefore);
    const check = validateDeck(
      res.suggestedDeck,
      save.inventory,
      save.commanders,
      CARD_CATALOG_BY_ID,
      ACTIVE_RELEASE_CONFIG,
      registry
    );
    expect(check.valid).toBe(true);
  });
});
