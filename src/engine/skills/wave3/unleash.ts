import {
  hasOverloadableActiveSkill,
  isSnared,
  isUnleashed,
} from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';
import { ownAssaults } from '../wave1/common';

export const unleashHandler: SkillHandler = {
  id: 'Unleash',
  wave: 3,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const count = def.targetCount ?? def.value ?? 1;
    if (count <= 0) return;
    const candidates = ownAssaults(ctx, caster, def).filter(
      (c) =>
        c.instanceId !== caster.instanceId &&
        c.currentDelay === 0 &&
        !c.hasActivatedThisTurn &&
        !isSnared(ctx.state, c) &&
        !isUnleashed(ctx.state, c) &&
        hasOverloadableActiveSkill(c, ctx.registry)
    );
    const targets = selectTargets(ctx.state, candidates, { ...def, targetCount: count });
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Unleash',
      value: targets.length,
      targetIds: targets.map((t) => t.instanceId),
    });
    const expiresAfterTurn = ctx.state.turnNumber;
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { friendly: true, overloadable: false },
      (src, tgt) => {
        tgt.statuses.unleashUntilTurn = expiresAfterTurn;
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'unleash',
          skillId: 'Unleash',
          amount: 1,
          expiresAfterTurn,
        });
      }
    );
  },
};
