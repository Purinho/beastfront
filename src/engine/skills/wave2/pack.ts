import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

/** Pack X: +X attack damage per other allied assault of the same faction (or primordial wildcard). */
export const packHandler: SkillHandler = {
  id: 'Pack',
  wave: 2,
  defaultTrigger: 'onAttack',
  onAttackModify(ctx, attacker, _defender, def) {
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    const sameFactionCount = ctx.state.sides[attacker.owner].assaults.filter(
      (c) =>
        c.currentHp > 0 &&
        c.instanceId !== attacker.instanceId &&
        (c.faction === attacker.faction ||
          c.faction === 'primordial' ||
          attacker.faction === 'primordial')
    ).length;
    if (sameFactionCount > 0) {
      ctx.extraAttackDamage += value * sameFactionCount;
    }
  },
};
