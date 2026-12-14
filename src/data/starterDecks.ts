import type { DeckCardRef, DeckDefinition, OwnedCardEntry } from '@/engine/types';

const single1 = (definitionId: string): DeckCardRef => ({ definitionId, fusionTier: 'single', level: 1 });

export const STARTER_DECK: DeckDefinition = {
  id: 'deck_starter_three_claws',
  name: 'Drei-Klauen-Vorhut',
  commanderId: 'cmd_ib_brann',
  commanderLevel: 1,
  cards: ['ib_01', 'ib_01', 'ib_02', 'ib_03', 'ib_04', 'sw_01', 'sw_02', 'sw_03', 'vf_01', 'vf_02'].map(single1),
};

export const STARTER_RESERVE_CARD_IDS: readonly string[] = ['sw_05', 'vf_03', 'vf_04', 'sw_01', 'vf_01'];

export const ONBOARDING_COMMANDERS: Readonly<Record<string, { level: number }>> = {
  cmd_ib_brann: { level: 1 },
  cmd_sw_nyx: { level: 1 },
  cmd_vf_krax: { level: 1 },
};

function aggregate(ids: readonly string[]): OwnedCardEntry[] {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([definitionId, count]) => ({ definitionId, fusionTier: 'single', level: 1, count }));
}

export const ONBOARDING_OWNED_CARDS: readonly OwnedCardEntry[] = aggregate([
  ...STARTER_DECK.cards.map((c) => c.definitionId),
  ...STARTER_RESERVE_CARD_IDS,
]);

function aiDeck(id: string, name: string, commanderId: string, spec: ReadonlyArray<readonly [string, number]>): DeckDefinition {
  return {
    id,
    name,
    commanderId,
    commanderLevel: 1,
    cards: spec.flatMap(([cardId, n]) => Array.from({ length: n }, () => single1(cardId))),
  };
}

export const AI_REFERENCE_DECKS: readonly DeckDefinition[] = [
  aiDeck('ai_ironburrow_bulwark', 'Eisenbau-Bollwerk', 'cmd_ib_brann', [['ib_01', 2], ['ib_02', 2], ['ib_03', 2], ['ib_04', 2], ['ib_05', 1], ['ib_06', 1]]),
  aiDeck('ai_stormwing_blitz', 'Sturmschwingen-Blitz', 'cmd_sw_nyx', [['sw_01', 2], ['sw_02', 2], ['sw_03', 2], ['sw_04', 2], ['sw_05', 1], ['sw_06', 1]]),
  aiDeck('ai_venomfang_swarm', 'Giftzahn-Meute', 'cmd_vf_krax', [['vf_01', 2], ['vf_02', 2], ['vf_03', 2], ['vf_04', 2], ['vf_05', 1], ['vf_07', 1]]),
  aiDeck('ai_hollowhive_swarm', 'Tiefschwarm-Netz', 'cmd_hh_skarr', [['hh_01', 2], ['hh_02', 2], ['hh_03', 2], ['hh_04', 2], ['hh_05', 1], ['hh_06', 1]]),
  aiDeck('ai_suncrest_grove', 'Sonnenhain-Garde', 'cmd_sc_oron', [['sc_01', 2], ['sc_02', 2], ['sc_03', 2], ['sc_04', 2], ['sc_05', 1], ['sc_06', 1]]),
  aiDeck('ai_primordial_aether', 'Urgeist-Konvergenz', 'cmd_pm_sylva', [['pm_01', 2], ['pm_02', 2], ['pm_03', 1], ['pm_04', 1], ['ib_04', 2], ['sw_04', 2]]),
];
