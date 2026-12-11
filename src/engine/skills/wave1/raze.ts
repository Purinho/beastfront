import type { SkillHandler } from '../../types';
import { runDamageSkill } from './common';

export const razeHandler: SkillHandler = {
  id: 'Raze',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    runDamageSkill(ctx, caster, def, 'structures', 'Raze');
  },
};
