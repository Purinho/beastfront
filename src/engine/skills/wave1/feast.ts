import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

/** Classic heal-feast (F3.3a): only against enemy assaults, after Counter. */
export const feastHandler: SkillHandler = {
  id: 'Feast',
  wave: 1,
  defaultTrigger: 'onDamageDealt',
  onDamageDealt(ctx, attacker, defender, def) {
    if (defender.type !== 'assault' || attacker.currentHp <= 0 || ctx.finalDamage <= 0) return;
    const amount = Math.min(effectiveSkillValue(attacker, def), ctx.finalDamage);
    if (amount > 0) ctx.applyHeal(attacker, attacker, amount, 'feast');
  },
};
