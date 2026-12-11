import type { SkillHandler } from '../../types';

/** Passive: the attack pipeline redirects commander attacks to the leftmost living Wall. */
export const wallHandler: SkillHandler = { id: 'Wall', wave: 1, defaultTrigger: 'passive' };
