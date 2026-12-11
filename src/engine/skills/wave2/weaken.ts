import { effectiveAttack, effectiveSkillValue, isSnaredForNextTurn, opponent } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';

export const weakenHandler: SkillHandler = {
  id: 'Weaken',
  wave: 2,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const foe = ctx.state.sides[opponent(caster.owner)];
    const candidates = foe.assaults.filter(
      (c) =>
        c.currentHp > 0 &&
        c.currentDelay <= 1 &&
        !isSnaredForNextTurn(ctx.state, c) &&
        effectiveAttack(c) > 0
    );
    const targets = selectTargets(ctx.state, candidates, def);
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Weaken',
      value,
      targetIds: targets.map((t) => t.instanceId),
    });
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { evadable: true, reflectable: true, overloadable: true },
      (src, tgt, flags) => {
        const expiresAfterTurn = flags.isReflected ? ctx.state.turnNumber : ctx.state.turnNumber + 1;
        tgt.statuses.weaken.push({ amount: value, expiresAfterTurn });
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'weaken',
          skillId: 'Weaken',
          amount: value,
          expiresAfterTurn,
        });
      }
    );
  },
};
