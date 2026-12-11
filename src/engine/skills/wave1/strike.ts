import type { SkillHandler } from '../../types';
import { runDamageSkill } from './common';

export const strikeHandler: SkillHandler = {
  id: 'Strike',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    runDamageSkill(ctx, caster, def, 'assaults', 'Strike');
  },
};
