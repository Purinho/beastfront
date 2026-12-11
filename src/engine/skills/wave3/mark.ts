import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

export const markHandler: SkillHandler = {
  id: 'Mark',
  wave: 3,
  defaultTrigger: 'onAttack',
  onAttack(ctx, attacker, defender, def) {
    if (defender.type !== 'assault' || defender.currentHp <= 0) return;
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    defender.statuses.markBonus += value;
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: attacker.instanceId,
      targetId: defender.instanceId,
      status: 'mark',
      skillId: 'Mark',
      amount: value,
      expiresAfterTurn: null,
    });
  },
};
