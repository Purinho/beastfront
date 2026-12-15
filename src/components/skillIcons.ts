import type { SkillDefinition, SkillId } from '@/engine/types';

export const SKILL_ICONS: Readonly<Record<SkillId, string>> = {
  Strike: '⚡',
  Heal: '💚',
  Armor: '🛡',
  Ward: '🔷',
  Inspire: '🔥',
  Pierce: '🗡',
  Feast: '🩸',
  Poison: '☠',
  Raze: '💥',
  Counter: '↩',
  Wall: '🧱',
  Enfeeble: '💢',
  Weaken: '📉',
  Snare: '❄',
  Acid: '⚗',
  Berserk: '😡',
  Cleave: '🪓',
  Frenzy: '🌪',
  Defiance: '🦁',
  Pack: '🐺',
  Evade: '💨',
  Mend: '🌿',
  Fortify: '🏰',
  Harmony: '✨',
  Unleash: '☄',
  Absorb: '💠',
  Barrier: '⛨',
  Reflect: '🪞',
  Vengeance: '⚔',
  Summon: '🥚',
  Empower: '▲',
  Silence: '🔇',
  Wither: '🥀',
  Sap: '🦇',
  Cripple: '🩹',
  Curse: '🎯',
  Barrage: '🏹',
  Venom: '🐍',
};

export function getSkillIcon(id: SkillId): string {
  return SKILL_ICONS[id] ?? '✦';
}

export function compactSkillBadge(skill: SkillDefinition): string {
  const icon = getSkillIcon(skill.id);
  if (skill.value !== undefined) return `${icon}${skill.value}`;
  return icon;
}
