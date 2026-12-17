import type { CardDefinition, MainCardDefinition } from '@/engine/types';
import { resolveCardStats } from '@/engine/cardStats';
import { COMMANDERS } from './commanders';
import { GENERATED_CARDS } from './cards.generated';

export { resolveCardStats };

/** 83 collectible main cards. */
export const MAIN_CARDS: readonly MainCardDefinition[] = GENERATED_CARDS.filter(
  (c) => c.tokenOnly !== true
);

/** 2 non-collectible summon tokens. */
export const TOKENS: readonly MainCardDefinition[] = GENERATED_CARDS.filter(
  (c) => c.tokenOnly === true
);

export const ALL_CARDS: readonly CardDefinition[] = [...COMMANDERS, ...MAIN_CARDS, ...TOKENS];

export const CARD_CATALOG_BY_ID: Readonly<Record<string, CardDefinition>> = Object.fromEntries(
  ALL_CARDS.map((c) => [c.id, c])
);
