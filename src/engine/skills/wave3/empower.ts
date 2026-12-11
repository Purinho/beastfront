import { effectiveSkillValue, hasSkill, isSnared } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';
import { ownAssaults } from '../wave1/common';

export const empowerHandler: SkillHandler = {
  id: 'Empower',
  wave: 3,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def) || !def.targetSkillId) return;
    const targetSkillId = def.targetSkillId;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;

    const targetHandler = ctx.registry.get(targetSkillId);
    const targetIsOnActivate = targetHandler?.defaultTrigger === 'onActivate';
    const candidates = ownAssaults(ctx, caster, def).filter((c) => {
      if (!hasSkill(c, targetSkillId)) return false;
      if (!targetIsOnActivate) return true;
      return (
        c.instanceId !== caster.instanceId &&
        c.currentDelay === 0 &&
        !c.hasActivatedThisTurn &&
        !isSnared(ctx.state, c)
      );
    });
    const targets = selectTargets(ctx.state, candidates, def);
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Empower',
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
        tgt.statuses.empower.push({ skillId: targetSkillId, amount: value, expiresAfterTurn });
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'empower',
          skillId: 'Empower',
          amount: value,
          expiresAfterTurn,
        });
      }
    );
  },
};
