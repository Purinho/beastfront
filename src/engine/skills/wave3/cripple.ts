import { effectiveAttack, effectiveSkillValue, recalcMaxHp } from '../../stats';
import type { SkillHandler } from '../../types';

/** Cripple X: before being attacked, permanently penalizes attacker's permanent Attack & Max-HP bonuses. */
export const crippleHandler: SkillHandler = {
  id: 'Cripple',
  wave: 3,
  defaultTrigger: 'onAttacked',
  onBeforeAttacked(ctx, defender, attacker, def) {
    if (defender.currentHp <= 0 || attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(defender, def);
    if (value <= 0) return;

    const prevAtk = effectiveAttack(attacker);
    const prevHp = attacker.currentHp;
    const prevMax = attacker.maxHp;

    attacker.statuses.crippleAttackPenalty += value;
    attacker.statuses.crippleHpPenalty += value;
    const nextMax = recalcMaxHp(attacker);
    const nextAtk = effectiveAttack(attacker);

    ctx.emit({
      type: 'STAT_CHANGED',
      sourceId: defender.instanceId,
      targetId: attacker.instanceId,
      skillId: 'Cripple',
      attackDelta: nextAtk - prevAtk,
      maxHpDelta: nextMax - prevMax,
      currentHpDelta: attacker.currentHp - prevHp,
      blockedByWither: 0,
      permanent: true,
      newAttack: nextAtk,
      newHp: attacker.currentHp,
      newMaxHp: attacker.maxHp,
    });
  },
};
