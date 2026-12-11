import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';
import { applyPermanentStatChange } from '../targeted';

export const berserkHandler: SkillHandler = {
  id: 'Berserk',
  wave: 2,
  defaultTrigger: 'onDamageDealt',
  onDamageDealt(ctx, attacker, _defender, def) {
    if (ctx.finalDamage <= 0 || attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    applyPermanentStatChange(ctx, attacker, attacker, 'Berserk', value, 0);
  },
};
