import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { WAVE1_RELEASE_CONFIG } from '@/data/releaseConfig';
import { createRegistry } from '@/engine/skills/registry';
import {
  applyCardSalvage,
  applyCardUpgrade,
  applyCommanderUpgrade,
  applySurplusSalvage,
  createInitialSaveData,
  exportDeckCode,
  getInventoryCount,
  importDeckCode,
  parseSaveData,
} from '@/store/saveSchema';

const registry = createRegistry();

describe('saveSchema', () => {
  it('createInitialSaveData roundtrips through parseSaveData and rejects invalid JSON/schema', () => {
    const initial = createInitialSaveData('2026-12-11T00:00:00.000Z');
    const parsed = parseSaveData(JSON.stringify(initial));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.gold).toBe(200);
      expect(parsed.data.sp).toBe(40);
      expect(parsed.data.decks[0]?.cards).toHaveLength(10);
    }

    expect(parseSaveData('{bad json').ok).toBe(false);
    expect(parseSaveData(JSON.stringify({ ...initial, schemaVersion: 2 })).ok).toBe(false);
  });

  it('syncs DeckCardRef atomically when 2 decks share 1 owned copy of ib_02', () => {
    const base = createInitialSaveData();
    const deck1 = base.decks[0]!;
    const deck2 = { ...structuredClone(deck1), id: 'deck_copy', name: 'Kopie' };
    const save = { ...base, decks: [deck1, deck2] };

    // ib_02 exists once in inventory and is referenced by both deck1 and deck2
    expect(getInventoryCount(save.inventory, 'ib_02', 'single', 1)).toBe(1);
    const res = applyCardUpgrade(save, 'ib_02', 'single', 1, CARD_CATALOG_BY_ID);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getInventoryCount(res.nextSave.inventory, 'ib_02', 'single', 1)).toBe(0);
    expect(getInventoryCount(res.nextSave.inventory, 'ib_02', 'single', 2)).toBe(1);
    for (const d of res.nextSave.decks) {
      const refs = d.cards.filter((c) => c.definitionId === 'ib_02');
      expect(refs).toHaveLength(1);
      expect(refs[0]?.level).toBe(2);
    }
  });

  it('syncs only 1 slot when a deck uses 2 copies and 1 copy is upgraded (ib_01)', () => {
    const base = createInitialSaveData();
    expect(getInventoryCount(base.inventory, 'ib_01', 'single', 1)).toBe(2);

    const res = applyCardUpgrade(base, 'ib_01', 'single', 1, CARD_CATALOG_BY_ID);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getInventoryCount(res.nextSave.inventory, 'ib_01', 'single', 1)).toBe(1);
    expect(getInventoryCount(res.nextSave.inventory, 'ib_01', 'single', 2)).toBe(1);
    const ib01Refs = res.nextSave.decks[0]!.cards.filter((c) => c.definitionId === 'ib_01');
    expect(ib01Refs.map((r) => r.level).sort()).toEqual([1, 2]);
  });

  it('applyCommanderUpgrade updates commander progress and all matching decks', () => {
    const base = createInitialSaveData();
    const res = applyCommanderUpgrade(base, 'cmd_ib_brann', CARD_CATALOG_BY_ID);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextSave.commanders.cmd_ib_brann?.level).toBe(2);
    expect(res.nextSave.decks[0]?.commanderLevel).toBe(2);
    expect(res.nextSave.sp).toBe(base.sp - 20);
  });

  it('exportDeckCode & importDeckCode roundtrip cleanly and report detailed errors', () => {
    const base = createInitialSaveData();
    const code = exportDeckCode(base.decks[0]!);
    const ok = importDeckCode(
      code,
      base,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry,
      'deck_imported'
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.deck.id).toBe('deck_imported');
      expect(ok.deck.cards).toHaveLength(10);
    }

    const badCode = importDeckCode(
      'not-valid-base64!!!',
      base,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(badCode.ok).toBe(false);

    const unownedJson = JSON.stringify({
      name: 'Zu teuer',
      commanderId: 'cmd_ib_brann',
      cards: Array.from({ length: 10 }, () => ({
        definitionId: 'ib_08',
        fusionTier: 'single',
        level: 1,
      })),
    });
    const invalid = importDeckCode(
      unownedJson,
      base,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.length).toBeGreaterThan(0);
    }
  });

  it('loads legacy SaveDataV1 JSON without profile/favoriteCardIds/pwaHintDismissed', () => {
    const initial = createInitialSaveData();
    const legacy: Record<string, unknown> = { ...initial };
    delete legacy.profile;
    delete legacy.favoriteCardIds;
    delete legacy.pwaHintDismissed;

    const parsed = parseSaveData(JSON.stringify(legacy));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.profile.displayName.length).toBeGreaterThan(0);
    expect(parsed.data.favoriteCardIds).toEqual([]);
    expect(parsed.data.pwaHintDismissed).toBe(false);
  });

  it('blocks manual and surplus salvage for favorite-protected cards', () => {
    const base = createInitialSaveData();
    const withSurplus: typeof base = {
      ...base,
      inventory: [
        ...base.inventory,
        { definitionId: 'ib_06', fusionTier: 'single', level: 1, count: 10 },
      ],
      favoriteCardIds: ['ib_06'],
    };

    const manual = applyCardSalvage(
      withSurplus,
      'ib_06',
      'single',
      1,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(manual.ok).toBe(false);

    const surplus = applySurplusSalvage(
      withSurplus,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(surplus.salvagedCount).toBe(0);
  });
});
