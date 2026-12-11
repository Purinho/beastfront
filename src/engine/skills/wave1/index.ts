import type { SkillHandler, SkillId, SkillRegistry } from '../../types';
import { armorHandler } from './armor';
import { counterHandler } from './counter';
import { feastHandler } from './feast';
import { healHandler } from './heal';
import { inspireHandler } from './inspire';
import { pierceHandler } from './pierce';
import { poisonHandler } from './poison';
import { razeHandler } from './raze';
import { strikeHandler } from './strike';
import { wallHandler } from './wall';
import { wardHandler } from './ward';

export const WAVE1_HANDLERS: readonly SkillHandler[] = [
  strikeHandler, healHandler, armorHandler, wardHandler, inspireHandler, pierceHandler,
  feastHandler, poisonHandler, razeHandler, counterHandler, wallHandler,
];

export function createWave1Registry(): SkillRegistry {
  return new Map<SkillId, SkillHandler>(WAVE1_HANDLERS.map((h) => [h.id, h]));
}
