import { effectiveSkillValue } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';
import { ownAssaults } from './common';

export const healHandler: SkillHandler = {
  id: 'Heal',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const targets = selectTargets(
      ctx.state,
      ownAssaults(ctx, caster, def).filter((c) => c.currentHp < c.maxHp),
      def
    );
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Heal',
      value,
      targetIds: targets.map((t) => t.instanceId),
    });
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { friendly: true, overloadable: true },
      (src, tgt) => {
        ctx.applyHeal(src, tgt, value, 'heal');
      }
    );
  },
};
