import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

/** Defensive Acid (F9.2): triggers on every attack with effectiveAttack > 0, even at 0 damage. */
export const acidHandler: SkillHandler = {
  id: 'Acid',
  wave: 2,
  defaultTrigger: 'onAttacked',
  onAttacked(ctx, defender, attacker, def) {
    if (ctx.effectiveAttack <= 0 || attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(defender, def);
    if (value <= 0) return;
    attacker.statuses.acidDebuff = Math.max(attacker.statuses.acidDebuff, value);
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: defender.instanceId,
      targetId: attacker.instanceId,
      status: 'acid',
      skillId: 'Acid',
      amount: attacker.statuses.acidDebuff,
      expiresAfterTurn: null,
    });
  },
};
