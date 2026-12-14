import type { BattlegroundEffect } from '@/engine/types';

export const CURATED_BGES: readonly BattlegroundEffect[] = [
  {
    id: 'bge_iron_ward',
    name: 'Eisenbau-Bollwerk',
    scope: 'activeSide',
    skill: { id: 'Ward', trigger: 'onTurnStart', all: true, value: 1 },
  },
  {
    id: 'bge_storm_fury',
    name: 'Sturmfront',
    scope: 'activeSide',
    skill: { id: 'Inspire', trigger: 'onTurnStart', all: true, value: 1 },
  },
  {
    id: 'bge_mire_decay',
    name: 'Sumpfnebel',
    scope: 'activeSide',
    skill: { id: 'Enfeeble', trigger: 'onTurnStart', value: 1 },
  },
  {
    id: 'bge_grove_mend',
    name: 'Lebensquell',
    scope: 'activeSide',
    skill: { id: 'Heal', trigger: 'onTurnStart', all: true, value: 1 },
  },
];

export function getBgeById(bgeId: string): BattlegroundEffect | undefined {
  return CURATED_BGES.find((b) => b.id === bgeId);
}
