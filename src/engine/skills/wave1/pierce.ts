import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

export const pierceHandler: SkillHandler = {
  id: 'Pierce',
  wave: 1,
  defaultTrigger: 'onAttack',
  onAttackModify(ctx, attacker, _defender, def) {
    ctx.extraPierce += effectiveSkillValue(attacker, def);
  },
};
