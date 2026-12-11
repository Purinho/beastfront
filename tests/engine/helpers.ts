import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import { createRegistry } from '@/engine/skills/registry';
import type { BattleAction, BattleConfig, BattleState } from '@/engine/types';

export const registry = createRegistry();

export function start(config: Partial<BattleConfig> = {}, seed = 1): BattleState {
  return initBattle(STARTER_DECK, AI_REFERENCE_DECKS[0]!, seed, { ...DEFAULT_BATTLE_CONFIG, ...config }, CARD_CATALOG_BY_ID).state;
}

export function step(state: BattleState, action: BattleAction) {
  return playTurn(state, action, registry, CARD_CATALOG_BY_ID);
}
