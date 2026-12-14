import type { DeckDefinition, ReleaseConfig, SkillId } from '@/engine/types';

export const TUTORIAL_DEMO_SEED = 10;

export const TUTORIAL_DEMO_SKILLS: readonly SkillId[] = [
  'Armor',
  'Wall',
  'Ward',
  'Heal',
  'Strike',
];

export const MAX_IN_BATTLE_SKILL_INTROS = 2;

export const TUTORIAL_PLAYER_DECK: DeckDefinition = {
  id: 'tutorial_demo_player',
  name: 'Übungs-Vorhut',
  commanderId: 'cmd_ib_brann',
  commanderLevel: 1,
  cards: [
    { definitionId: 'ib_01', fusionTier: 'single', level: 3 },
    { definitionId: 'ib_03', fusionTier: 'single', level: 2 },
    { definitionId: 'sw_02', fusionTier: 'dual', level: 3 },
    { definitionId: 'sw_02', fusionTier: 'dual', level: 3 },
  ],
};

export const TUTORIAL_ENEMY_DECK: DeckDefinition = {
  id: 'tutorial_demo_dummy',
  name: 'Übungspuppe',
  commanderId: 'cmd_ib_torin',
  commanderLevel: 1,
  cards: [{ definitionId: 'ib_01', fusionTier: 'single', level: 1 }],
};

export function areAllEnabledSkillsSeen(
  seenSkillIds: readonly string[],
  config: ReleaseConfig
): boolean {
  for (const skillId of config.enabledSkills) {
    if (!seenSkillIds.includes(skillId)) return false;
  }
  return true;
}
