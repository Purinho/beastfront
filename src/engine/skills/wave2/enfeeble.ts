import { effectiveSkillValue, opponent } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';

export const enfeebleHandler: SkillHandler = {
  id: 'Enfeeble',
  wave: 2,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const foe = ctx.state.sides[opponent(caster.owner)];
    const targets = selectTargets(
      ctx.state,
      foe.assaults.filter((c) => c.currentHp > 0),
      def
    );
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Enfeeble',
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
        const expiresAfterTurn = flags.isReflected ? ctx.state.turnNumber + 1 : ctx.state.turnNumber;
        tgt.statuses.enfeeble.push({ amount: value, expiresAfterTurn });
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'enfeeble',
          skillId: 'Enfeeble',
          amount: value,
          expiresAfterTurn,
        });
      }
    );
  },
};
