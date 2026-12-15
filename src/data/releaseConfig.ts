import type { FactionId, ReleaseConfig, SkillId } from '@/engine/types';

export const WAVE1_SKILLS: readonly SkillId[] = [
  'Strike',
  'Heal',
  'Armor',
  'Ward',
  'Inspire',
  'Pierce',
  'Feast',
  'Poison',
  'Raze',
  'Counter',
  'Wall',
];

export const WAVE2_SKILLS: readonly SkillId[] = [
  ...WAVE1_SKILLS,
  'Enfeeble',
  'Weaken',
  'Snare',
  'Acid',
  'Berserk',
  'Cleave',
  'Frenzy',
  'Defiance',
  'Pack',
  'Evade',
  'Mend',
  'Fortify',
];

export const WAVE3_SKILLS: readonly SkillId[] = [
  ...WAVE2_SKILLS,
  'Harmony',
  'Unleash',
  'Absorb',
  'Barrier',
  'Reflect',
  'Vengeance',
  'Summon',
  'Empower',
  'Silence',
  'Wither',
  'Sap',
  'Cripple',
  'Curse',
  'Barrage',
  'Venom',
];

export const WAVE1_FACTIONS: readonly FactionId[] = [
  'ironburrow',
  'stormwing',
  'venomfang',
];

export const WAVE2_FACTIONS: readonly FactionId[] = [
  ...WAVE1_FACTIONS,
  'hollowhive',
  'suncrest',
];

export const WAVE3_FACTIONS: readonly FactionId[] = [
  ...WAVE2_FACTIONS,
  'primordial',
];

export const WAVE1_RELEASE_CONFIG: ReleaseConfig = {
  activeWave: 1,
  enabledFactions: new Set(WAVE1_FACTIONS),
  enabledSkills: new Set(WAVE1_SKILLS),
};

export const WAVE2_RELEASE_CONFIG: ReleaseConfig = {
  activeWave: 2,
  enabledFactions: new Set(WAVE2_FACTIONS),
  enabledSkills: new Set(WAVE2_SKILLS),
};

export const WAVE3_RELEASE_CONFIG: ReleaseConfig = {
  activeWave: 3,
  enabledFactions: new Set(WAVE3_FACTIONS),
  enabledSkills: new Set(WAVE3_SKILLS),
};

/**
 * Zentrale Entwickler-/Release-Konfiguration für den aktuellen Build (Phase 6C: Welle 1–3 aktiv).
 */
export const ACTIVE_RELEASE_CONFIG: ReleaseConfig = WAVE1_RELEASE_CONFIG;
