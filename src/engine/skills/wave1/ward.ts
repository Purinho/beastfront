import { effectiveSkillValue } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';
import { ownAssaults } from './common';

export const wardHandler: SkillHandler = {
  id: 'Ward',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const targets = selectTargets(ctx.state, ownAssaults(ctx, caster, def), def);
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Ward',
      value,
      targetIds: targets.map((t) => t.instanceId),
    });
    const expiresAfterTurn = ctx.state.turnNumber + 1;
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { friendly: true, overloadable: true },
      (src, tgt) => {
        tgt.statuses.ward.push({ amount: value, expiresAfterTurn });
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'ward',
          skillId: 'Ward',
          amount: value,
          expiresAfterTurn,
        });
      }
    );
  },
};
