import type { SkillHandler, SkillId, SkillRegistry } from '../types';
import { WAVE1_HANDLERS } from './wave1';
import { WAVE2_HANDLERS } from './wave2';
import { WAVE3_HANDLERS } from './wave3';

export { createWave1Registry, WAVE1_HANDLERS } from './wave1';
export { WAVE2_HANDLERS } from './wave2';
export { WAVE3_HANDLERS } from './wave3';

export const ALL_SKILL_HANDLERS: readonly SkillHandler[] = [
  ...WAVE1_HANDLERS,
  ...WAVE2_HANDLERS,
  ...WAVE3_HANDLERS,
];

/** Registry covering all 38 Wave 1-3 skills (release gating happens via ReleaseConfig). */
export function createRegistry(): SkillRegistry {
  return new Map<SkillId, SkillHandler>(ALL_SKILL_HANDLERS.map((h) => [h.id, h]));
}
