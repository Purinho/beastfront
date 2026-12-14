import { getBgeById } from '@/data/bges';
import type { BattlegroundEffect, DeckCardRef, DeckDefinition, FusionTier } from '@/engine/types';

export interface PvpSeasonInfo {
  id: string;
  nameDe: string;
  nameEn: string;
  mode: 'surge';
  durationDays: number;
  bges: readonly BattlegroundEffect[];
}

export const ACTIVE_PVP_SEASON: PvpSeasonInfo = {
  id: 'season_1',
  nameDe: 'Sturmfront-Saison 1',
  nameEn: 'Stormfront Season 1',
  mode: 'surge',
  durationDays: 28,
  bges: [getBgeById('bge_storm_fury')!],
};

export interface ArenaDefender {
  id: string;
  nameDe: string;
  nameEn: string;
  rating: number;
  deck: DeckDefinition;
}

function defCards(
  tier: FusionTier,
  level: number,
  specs: ReadonlyArray<readonly [string, number]>
): DeckCardRef[] {
  return specs.flatMap(([definitionId, count]) =>
    Array.from({ length: count }, () => ({ definitionId, fusionTier: tier, level }))
  );
}

export const SYSTEM_ARENA_DEFENDERS: readonly ArenaDefender[] = [
  {
    id: 'arena_def_1',
    nameDe: 'Eisenbau-Rekrut',
    nameEn: 'Ironburrow Recruit',
    rating: 900,
    deck: {
      id: 'arena_deck_1',
      name: 'Eisenbau-Rekrut',
      commanderId: 'cmd_ib_brann',
      commanderLevel: 1,
      cards: defCards('single', 1, [
        ['ib_01', 2],
        ['ib_02', 2],
        ['ib_03', 2],
        ['ib_04', 2],
        ['ib_05', 1],
        ['ib_06', 1],
      ]),
    },
  },
  {
    id: 'arena_def_2',
    nameDe: 'Windklippen-Späher',
    nameEn: 'Windcliff Scout',
    rating: 1000,
    deck: {
      id: 'arena_deck_2',
      name: 'Windklippen-Späher',
      commanderId: 'cmd_sw_nyx',
      commanderLevel: 2,
      cards: defCards('single', 2, [
        ['sw_01', 2],
        ['sw_02', 2],
        ['sw_03', 2],
        ['sw_04', 2],
        ['sw_05', 1],
        ['sw_06', 1],
      ]),
    },
  },
  {
    id: 'arena_def_3',
    nameDe: 'Giftsumpf-Jäger',
    nameEn: 'Venombog Hunter',
    rating: 1120,
    deck: {
      id: 'arena_deck_3',
      name: 'Giftsumpf-Jäger',
      commanderId: 'cmd_vf_krax',
      commanderLevel: 3,
      cards: defCards('single', 3, [
        ['vf_01', 2],
        ['vf_02', 2],
        ['vf_03', 2],
        ['vf_04', 2],
        ['vf_06', 1],
        ['vf_07', 1],
      ]),
    },
  },
  {
    id: 'arena_def_4',
    nameDe: 'Schwarm-Strategin',
    nameEn: 'Hive Tactician',
    rating: 1260,
    deck: {
      id: 'arena_deck_4',
      name: 'Schwarm-Strategin',
      commanderId: 'cmd_hh_skarr',
      commanderLevel: 4,
      cards: defCards('dual', 1, [
        ['hh_01', 2],
        ['hh_02', 2],
        ['hh_03', 2],
        ['hh_04', 2],
        ['hh_05', 1],
        ['hh_06', 1],
      ]),
    },
  },
  {
    id: 'arena_def_5',
    nameDe: 'Sonnenhain-Hüter',
    nameEn: 'Suncrest Guardian',
    rating: 1420,
    deck: {
      id: 'arena_deck_5',
      name: 'Sonnenhain-Hüter',
      commanderId: 'cmd_sc_oron',
      commanderLevel: 5,
      cards: defCards('dual', 2, [
        ['sc_01', 2],
        ['sc_02', 2],
        ['sc_03', 2],
        ['sc_04', 2],
        ['sc_06', 1],
        ['sc_07', 1],
      ]),
    },
  },
  {
    id: 'arena_def_6',
    nameDe: 'Himmelsspäher-Elite',
    nameEn: 'Skyscout Elite',
    rating: 1580,
    deck: {
      id: 'arena_deck_6',
      name: 'Himmelsspäher-Elite',
      commanderId: 'cmd_sw_veyra',
      commanderLevel: 7,
      cards: defCards('quad', 1, [
        ['sw_04', 2],
        ['sw_06', 2],
        ['sw_07', 2],
        ['sw_09', 2],
        ['sw_10', 1],
        ['sw_11', 1],
      ]),
    },
  },
  {
    id: 'arena_def_7',
    nameDe: 'Urgeist-Apex',
    nameEn: 'Primordial Apex',
    rating: 1750,
    deck: {
      id: 'arena_deck_7',
      name: 'Urgeist-Apex',
      commanderId: 'cmd_pm_sylva',
      commanderLevel: 9,
      cards: defCards('quad', 3, [
        ['pm_01', 2],
        ['pm_02', 2],
        ['pm_03', 1],
        ['pm_04', 2],
        ['pm_05', 1],
        ['sw_12', 2],
      ]),
    },
  },
];

export function getArenaDefenderById(id: string): ArenaDefender | undefined {
  return SYSTEM_ARENA_DEFENDERS.find((d) => d.id === id);
}
