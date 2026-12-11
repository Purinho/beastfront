import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

export const venomHandler: SkillHandler = {
  id: 'Venom',
  wave: 3,
  defaultTrigger: 'onAttack',
  onAttackModify(ctx, attacker, defender, def) {
    if (defender.statuses.poison <= 0) return;
    const value = effectiveSkillValue(attacker, def);
    if (value > 0) ctx.extraAttackDamage += value;
  },
  onDamageDealt(ctx, attacker, defender, def) {
    if (
      ctx.finalDamage <= 0 ||
      defender.type !== 'assault' ||
      defender.currentHp <= 0 ||
      attacker.currentHp <= 0
    ) {
      return;
    }
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    defender.statuses.poison += value;
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: attacker.instanceId,
      targetId: defender.instanceId,
      status: 'poison',
      skillId: 'Venom',
      amount: value,
      expiresAfterTurn: null,
    });
  },
};
