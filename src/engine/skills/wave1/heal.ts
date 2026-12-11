import { effectiveSkillValue } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { ownAssaults } from './common';

export const healHandler: SkillHandler = {
  id: 'Heal',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const targets = selectTargets(ctx.state, ownAssaults(ctx, caster, def).filter((c) => c.currentHp < c.maxHp), def);
    if (targets.length === 0) return;
    ctx.emit({ type: 'SKILL_ACTIVATED', sourceId: caster.instanceId, skillId: 'Heal', value, targetIds: targets.map((t) => t.instanceId) });
    for (const t of targets) ctx.applyHeal(caster, t, value, 'heal');
  },
};
