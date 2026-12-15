import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

export const curseHandler: SkillHandler = {
  id: 'Curse',
  wave: 3,
  defaultTrigger: 'onAttack',
  onAttack(ctx, attacker, defender, def) {
    if (defender.type !== 'assault' || defender.currentHp <= 0) return;
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    defender.statuses.curseBonus += value;
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: attacker.instanceId,
      targetId: defender.instanceId,
      status: 'curse',
      skillId: 'Curse',
      amount: value,
      expiresAfterTurn: null,
    });
  },
};
