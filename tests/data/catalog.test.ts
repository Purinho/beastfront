import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARD_CATALOG_BY_ID, MAIN_CARDS, TOKENS } from '@/data/cards';
import { COMMANDERS } from '@/data/commanders';
import { WAVE1_RELEASE_CONFIG, WAVE1_SKILLS, WAVE2_RELEASE_CONFIG, WAVE3_RELEASE_CONFIG } from '@/data/releaseConfig';
import {
  AI_REFERENCE_DECKS,
  ONBOARDING_COMMANDERS,
  ONBOARDING_OWNED_CARDS,
  STARTER_DECK,
} from '@/data/starterDecks';
import { createRegistry } from '@/engine/skills/registry';
import { isCardUnlocked, validateDeck } from '@/engine/validation';
import type { SkillHandler, SkillId, SkillRegistry } from '@/engine/types';

function stubRegistry(ids: Iterable<SkillId>): SkillRegistry {
  const m = new Map<SkillId, SkillHandler>();
  for (const id of ids) m.set(id, { id, wave: 1, defaultTrigger: 'onActivate' });
  return m;
}
const registryW1 = stubRegistry(WAVE1_SKILLS);
const registryAll = stubRegistry(WAVE3_RELEASE_CONFIG.enabledSkills);

describe('catalog', () => {
  it('has 9 commanders, 65 cards, 2 tokens, unique ids', () => {
    expect(COMMANDERS).toHaveLength(9);
    expect(MAIN_CARDS).toHaveLength(65);
    expect(TOKENS).toHaveLength(2);
    expect(new Set(ALL_CARDS.map((c) => c.id)).size).toBe(76);
  });

  it('commanders have 10 levels', () => {
    for (const c of COMMANDERS) expect(c.levels).toHaveLength(10);
  });

  it('structures have attack 0', () => {
    for (const c of MAIN_CARDS.filter((x) => x.type === 'structure')) {
      for (const t of ['single', 'dual', 'quad'] as const) {
        for (const l of c.tiers[t]) expect(l.attack).toBe(0);
      }
    }
  });

  it('F10.2: Dual L1 >= Single Max and Quad L1 >= Dual Max for Rare+ (docs/10 data: 88 of 100 transitions exactly equal, 12 slightly higher)', () => {
    for (const c of MAIN_CARDS.filter((x) => x.rarity !== 'common')) {
      const s = c.tiers.single.at(-1)!;
      const d1 = c.tiers.dual[0]!;
      expect(d1.attack, c.id).toBeGreaterThanOrEqual(s.attack);
      expect(d1.hp, c.id).toBeGreaterThanOrEqual(s.hp);
      const d = c.tiers.dual.at(-1)!;
      const q1 = c.tiers.quad[0]!;
      expect(q1.attack, c.id).toBeGreaterThanOrEqual(d.attack);
      expect(q1.hp, c.id).toBeGreaterThanOrEqual(d.hp);
    }
  });

  it('summon targets exist', () => {
    for (const c of MAIN_CARDS) {
      for (const l of c.tiers.single) {
        for (const s of l.skills) {
          if (s.summonCardId) expect(CARD_CATALOG_BY_ID[s.summonCardId]).toBeDefined();
        }
      }
    }
  });

  it('wave 1 unlocks exactly 3 commanders and 24 cards', () => {
    const unlocked = ALL_CARDS.filter((c) =>
      isCardUnlocked(c, CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registryW1)
    );
    expect(unlocked.filter((c) => c.type === 'commander')).toHaveLength(3);
    expect(unlocked.filter((c) => c.type !== 'commander')).toHaveLength(24);
  });

  it('real registry covers all 38 skills and unlocks Wave 1/2/3 card counts accurately', () => {
    const real = createRegistry();
    expect(real.size).toBe(38);
    const w2 = ALL_CARDS.filter((c) => isCardUnlocked(c, CARD_CATALOG_BY_ID, WAVE2_RELEASE_CONFIG, real));
    expect(w2.filter((c) => c.type === 'commander')).toHaveLength(8);
    expect(w2.filter((c) => c.type !== 'commander')).toHaveLength(49);
    const w3 = ALL_CARDS.filter((c) => isCardUnlocked(c, CARD_CATALOG_BY_ID, WAVE3_RELEASE_CONFIG, real));
    expect(w3.filter((c) => c.type === 'commander')).toHaveLength(9);
    expect(w3.filter((c) => c.type !== 'commander')).toHaveLength(65);
  });

  it('tokens are locked without allowToken', () => {
    const tok = CARD_CATALOG_BY_ID['tok_spark']!;
    expect(isCardUnlocked(tok, CARD_CATALOG_BY_ID, WAVE3_RELEASE_CONFIG, registryAll)).toBe(false);
    expect(
      isCardUnlocked(tok, CARD_CATALOG_BY_ID, WAVE3_RELEASE_CONFIG, registryAll, { allowToken: true })
    ).toBe(true);
  });

  it('starter and AI reference decks are valid in their target waves', () => {
    const r = validateDeck(
      STARTER_DECK,
      ONBOARDING_OWNED_CARDS,
      ONBOARDING_COMMANDERS,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registryW1
    );
    expect(r.errors).toEqual([]);
    const realRegistry = createRegistry();
    const allOwnedCommanders = Object.fromEntries(COMMANDERS.map((c) => [c.id, { level: 1 }]));
    for (const d of AI_REFERENCE_DECKS.slice(0, 3)) {
      const inv = d.cards.map((c) => ({ ...c, count: 2 }));
      const res = validateDeck(d, inv, ONBOARDING_COMMANDERS, CARD_CATALOG_BY_ID, WAVE1_RELEASE_CONFIG, registryW1);
      expect(res.errors, d.name).toEqual([]);
    }
    for (const d of AI_REFERENCE_DECKS) {
      const inv = d.cards.map((c) => ({ ...c, count: 2 }));
      const res = validateDeck(d, inv, allOwnedCommanders, CARD_CATALOG_BY_ID, WAVE3_RELEASE_CONFIG, realRegistry);
      expect(res.errors, d.name).toEqual([]);
    }
  });
});

