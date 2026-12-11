import type { CommanderDefinition, LevelStats, SkillDefinition } from '@/engine/types';

function cmdLevels(
  hps: readonly number[],
  skillsPerLevel: readonly (readonly SkillDefinition[])[]
): readonly LevelStats[] {
  return hps.map((hp, idx) => ({
    level: idx + 1,
    attack: 0,
    hp,
    skills: skillsPerLevel[idx]!,
  }));
}

export const COMMANDERS: readonly CommanderDefinition[] = [
  {
    id: 'cmd_ib_brann',
    name: 'Bärenhauptmann Brann',
    type: 'commander',
    faction: 'ironburrow',
    rarity: 'legendary',
    wave: 1,
    levels: cmdLevels(
      [34, 36, 38, 41, 44, 47, 50, 53, 56, 60],
      [
        [{ id: 'Ward', value: 1 }, { id: 'Heal', value: 1 }],
        [{ id: 'Ward', value: 1 }, { id: 'Heal', value: 1 }],
        [{ id: 'Ward', value: 1 }, { id: 'Heal', value: 2 }],
        [{ id: 'Ward', value: 2 }, { id: 'Heal', value: 2 }],
        [{ id: 'Ward', value: 2 }, { id: 'Heal', value: 2 }],
        [{ id: 'Ward', value: 2 }, { id: 'Heal', value: 3 }],
        [{ id: 'Ward', value: 3 }, { id: 'Heal', value: 3 }],
        [{ id: 'Ward', value: 3 }, { id: 'Heal', value: 3 }],
        [{ id: 'Ward', value: 3 }, { id: 'Heal', value: 4 }],
        [{ id: 'Ward', value: 4 }, { id: 'Heal', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_sw_nyx',
    name: 'Sturmjägerin Nyx',
    type: 'commander',
    faction: 'stormwing',
    rarity: 'legendary',
    wave: 1,
    levels: cmdLevels(
      [31, 33, 35, 38, 41, 43, 46, 49, 52, 55],
      [
        [{ id: 'Strike', value: 1 }, { id: 'Inspire', value: 1 }],
        [{ id: 'Strike', value: 2 }, { id: 'Inspire', value: 1 }],
        [{ id: 'Strike', value: 2 }, { id: 'Inspire', value: 1 }],
        [{ id: 'Strike', value: 2 }, { id: 'Inspire', value: 2 }],
        [{ id: 'Strike', value: 3 }, { id: 'Inspire', value: 2 }],
        [{ id: 'Strike', value: 3 }, { id: 'Inspire', value: 2 }],
        [{ id: 'Strike', value: 3 }, { id: 'Inspire', value: 3 }],
        [{ id: 'Strike', value: 4 }, { id: 'Inspire', value: 3 }],
        [{ id: 'Strike', value: 4 }, { id: 'Inspire', value: 3 }],
        [{ id: 'Strike', value: 4 }, { id: 'Inspire', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_vf_krax',
    name: 'Sumpffürst Krax',
    type: 'commander',
    faction: 'venomfang',
    rarity: 'legendary',
    wave: 1,
    levels: cmdLevels(
      [32, 34, 36, 39, 42, 45, 48, 51, 54, 58],
      [
        [{ id: 'Strike', value: 1 }, { id: 'Heal', value: 1 }],
        [{ id: 'Strike', value: 1 }, { id: 'Heal', value: 2 }],
        [{ id: 'Strike', value: 2 }, { id: 'Heal', value: 2 }],
        [{ id: 'Strike', value: 2 }, { id: 'Heal', value: 2 }],
        [{ id: 'Strike', value: 2 }, { id: 'Heal', value: 3 }],
        [{ id: 'Strike', value: 3 }, { id: 'Heal', value: 3 }],
        [{ id: 'Strike', value: 3 }, { id: 'Heal', value: 3 }],
        [{ id: 'Strike', value: 3 }, { id: 'Heal', value: 4 }],
        [{ id: 'Strike', value: 4 }, { id: 'Heal', value: 4 }],
        [{ id: 'Strike', value: 4 }, { id: 'Heal', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_hh_skarr',
    name: 'Schwarmmutter Skarr',
    type: 'commander',
    faction: 'hollowhive',
    rarity: 'legendary',
    wave: 2,
    levels: cmdLevels(
      [32, 34, 37, 40, 43, 46, 49, 52, 55, 58],
      [
        [{ id: 'Enfeeble', value: 1 }, { id: 'Weaken', value: 1 }],
        [{ id: 'Enfeeble', value: 1 }, { id: 'Weaken', value: 1 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Weaken', value: 1 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Weaken', value: 2 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Weaken', value: 2 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Weaken', value: 2 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Weaken', value: 3 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Weaken', value: 3 }],
        [{ id: 'Enfeeble', value: 4 }, { id: 'Weaken', value: 3 }],
        [{ id: 'Enfeeble', value: 4 }, { id: 'Weaken', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_sc_oron',
    name: 'Hainwächter Oron',
    type: 'commander',
    faction: 'suncrest',
    rarity: 'legendary',
    wave: 2,
    levels: cmdLevels(
      [33, 35, 38, 41, 44, 47, 50, 53, 55, 58],
      [
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 1 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 1 }, { id: 'Heal', factionFilter: 'suncrest', value: 1 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 1 }, { id: 'Heal', factionFilter: 'suncrest', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 1 }, { id: 'Heal', factionFilter: 'suncrest', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 1 }, { id: 'Heal', factionFilter: 'suncrest', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 2 }, { id: 'Heal', factionFilter: 'suncrest', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 2 }, { id: 'Heal', factionFilter: 'suncrest', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 2 }, { id: 'Heal', factionFilter: 'suncrest', value: 4 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 2 }, { id: 'Heal', factionFilter: 'suncrest', value: 4 }],
        [{ id: 'Inspire', all: true, factionFilter: 'suncrest', value: 2 }, { id: 'Heal', factionFilter: 'suncrest', value: 5 }],
      ]
    ),
  },
  {
    id: 'cmd_ib_torin',
    name: 'Bastionsmeister Torin',
    type: 'commander',
    faction: 'ironburrow',
    rarity: 'legendary',
    wave: 2,
    levels: cmdLevels(
      [32, 35, 38, 41, 44, 47, 50, 53, 55, 58],
      [
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 1 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 1 }, { id: 'Heal', factionFilter: 'ironburrow', value: 1 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 1 }, { id: 'Heal', factionFilter: 'ironburrow', value: 1 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 1 }, { id: 'Heal', factionFilter: 'ironburrow', value: 2 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 1 }, { id: 'Heal', factionFilter: 'ironburrow', value: 2 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }, { id: 'Heal', factionFilter: 'ironburrow', value: 2 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }, { id: 'Heal', factionFilter: 'ironburrow', value: 3 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }, { id: 'Heal', factionFilter: 'ironburrow', value: 3 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }, { id: 'Heal', factionFilter: 'ironburrow', value: 3 }],
        [{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }, { id: 'Heal', factionFilter: 'ironburrow', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_sw_veyra',
    name: 'Himmelsspäherin Veyra',
    type: 'commander',
    faction: 'stormwing',
    rarity: 'legendary',
    wave: 2,
    levels: cmdLevels(
      [31, 33, 35, 38, 41, 43, 46, 49, 51, 54],
      [
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 1 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 1 }, { id: 'Strike', value: 1 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 1 }, { id: 'Strike', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 1 }, { id: 'Strike', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 2 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 3 }],
        [{ id: 'Inspire', all: true, factionFilter: 'stormwing', value: 2 }, { id: 'Strike', value: 4 }],
      ]
    ),
  },
  {
    id: 'cmd_vf_malakor',
    name: 'Blutrufer Malakor',
    type: 'commander',
    faction: 'venomfang',
    rarity: 'legendary',
    wave: 2,
    levels: cmdLevels(
      [31, 34, 37, 40, 43, 46, 49, 52, 55, 58],
      [
        [{ id: 'Enfeeble', value: 1 }, { id: 'Strike', value: 1 }],
        [{ id: 'Enfeeble', value: 1 }, { id: 'Strike', value: 1 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Strike', value: 1 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Strike', value: 2 }],
        [{ id: 'Enfeeble', value: 2 }, { id: 'Strike', value: 2 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Strike', value: 2 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Strike', value: 2 }],
        [{ id: 'Enfeeble', value: 3 }, { id: 'Strike', value: 3 }],
        [{ id: 'Enfeeble', value: 4 }, { id: 'Strike', value: 3 }],
        [{ id: 'Enfeeble', value: 4 }, { id: 'Strike', value: 3 }],
      ]
    ),
  },
  {
    id: 'cmd_pm_sylva',
    name: 'Urgeist-Orakel Sylva',
    type: 'commander',
    faction: 'primordial',
    rarity: 'legendary',
    wave: 3,
    levels: cmdLevels(
      [32, 35, 38, 41, 44, 47, 50, 53, 55, 58],
      [
        [{ id: 'Empower', targetSkillId: 'Strike', value: 1 }, { id: 'Ward', value: 1 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 1 }, { id: 'Ward', value: 1 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 2 }, { id: 'Ward', value: 1 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 2 }, { id: 'Ward', value: 2 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 2 }, { id: 'Ward', value: 2 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 3 }, { id: 'Ward', value: 2 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 3 }, { id: 'Ward', value: 2 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 3 }, { id: 'Ward', value: 3 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 4 }, { id: 'Ward', value: 3 }],
        [{ id: 'Empower', targetSkillId: 'Strike', value: 4 }, { id: 'Ward', value: 3 }],
      ]
    ),
  },
];
