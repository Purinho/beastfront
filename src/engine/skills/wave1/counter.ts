import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

export const counterHandler: SkillHandler = {
  id: 'Counter',
  wave: 1,
  defaultTrigger: 'onAttacked',
  onAttacked(ctx, defender, attacker, def) {
    if (defender.type !== 'assault' || attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(defender, def);
    if (value <= 0) return;
    ctx.dealSkillDamage(defender, attacker, value, 'Counter');
    ctx.destroyIfDead(attacker);
  },
};
