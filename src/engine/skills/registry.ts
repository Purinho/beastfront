export { createWave1Registry, WAVE1_HANDLERS } from './wave1';
import { createWave1Registry } from './wave1';
import type { SkillRegistry } from '../types';

/** Registry in use by the current release. Later waves extend this map. */
export function createRegistry(): SkillRegistry {
  return createWave1Registry();
}
