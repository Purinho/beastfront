import type { SkillHandler } from '../../types';

/** Passive: the attack pipeline reads Armor directly from the card's skills. */
export const armorHandler: SkillHandler = { id: 'Armor', wave: 1, defaultTrigger: 'passive' };
