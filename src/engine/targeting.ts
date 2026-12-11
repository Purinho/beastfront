import { nextInt } from './rng';
import type { BattleCardInstance, BattleState, SkillDefinition } from './types';

/**
 * Smart-random target selection with the seeded PRNG stored in `state.rngState`.
 * `candidates` must already be filtered by the skill's smart-target rules.
 */
export function selectTargets(
  state: BattleState,
  candidates: readonly BattleCardInstance[],
  def: SkillDefinition
): BattleCardInstance[] {
  if (candidates.length === 0) return [];
  if (def.all === true) return [...candidates];
  const count = def.targetCount ?? 1;
  const pool = [...candidates];
  const picked: BattleCardInstance[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = pool.length === 1 ? 0 : nextInt(state, pool.length);
    const [t] = pool.splice(idx, 1);
    if (t) picked.push(t);
  }
  return picked;
}
