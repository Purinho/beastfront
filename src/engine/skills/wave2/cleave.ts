import { findCardById } from '../../stats';
import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

/** Cleave X: hits pre-attack snapshot neighbors when attacking an enemy assault (even at 0 damage). */
export const cleaveHandler: SkillHandler = {
  id: 'Cleave',
  wave: 2,
  defaultTrigger: 'onAttack',
  onAttack(ctx, attacker, defender, def) {
    if (defender.type !== 'assault' || attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    const neighborIds = [ctx.leftNeighborId, ctx.rightNeighborId].filter(
      (id): id is string => id !== undefined
    );
    const liveNeighbors = neighborIds
      .map((id) => findCardById(ctx.state, id)?.card)
      .filter((c): c is NonNullable<typeof c> => c !== undefined && c.currentHp > 0);
    if (liveNeighbors.length === 0) return;

    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: attacker.instanceId,
      skillId: 'Cleave',
      value,
      targetIds: liveNeighbors.map((n) => n.instanceId),
    });
    for (const n of liveNeighbors) {
      ctx.dealSkillDamage(attacker, n, value, 'Cleave');
    }
    const first = liveNeighbors[0];
    if (first) ctx.destroyIfDead(first);
  },
};
