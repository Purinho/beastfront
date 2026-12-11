import { effectiveSkillValue, isSnared } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';
import { ownAssaults } from './common';

export const inspireHandler: SkillHandler = {
  id: 'Inspire',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const candidates = ownAssaults(ctx, caster, def).filter(
      (c) =>
        c.instanceId !== caster.instanceId &&
        c.currentDelay === 0 &&
        !c.hasActivatedThisTurn &&
        !isSnared(ctx.state, c)
    );
    const targets = selectTargets(ctx.state, candidates, def);
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Inspire',
      value,
      targetIds: targets.map((t) => t.instanceId),
    });
    const expiresAfterTurn = ctx.state.turnNumber;
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { friendly: true, overloadable: true },
      (src, tgt) => {
        tgt.statuses.inspire.push({ amount: value, expiresAfterTurn });
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'inspire',
          skillId: 'Inspire',
          amount: value,
          expiresAfterTurn,
        });
      }
    );
  },
};
