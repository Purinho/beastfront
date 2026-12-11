import {
  effectiveAttack,
  hasActiveOnActivateSkill,
  isSnaredForNextTurn,
  opponent,
} from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';

export const snareHandler: SkillHandler = {
  id: 'Snare',
  wave: 2,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const foe = ctx.state.sides[opponent(caster.owner)];
    const candidates = foe.assaults.filter(
      (c) =>
        c.currentHp > 0 &&
        c.currentDelay <= 1 &&
        !isSnaredForNextTurn(ctx.state, c) &&
        (effectiveAttack(c) > 0 || hasActiveOnActivateSkill(c, ctx.registry))
    );
    const targetDef = { ...def, targetCount: def.targetCount ?? def.value ?? 1 };
    const targets = selectTargets(ctx.state, candidates, targetDef);
    if (targets.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Snare',
      value: targets.length,
      targetIds: targets.map((t) => t.instanceId),
    });
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { evadable: true, reflectable: true, overloadable: true },
      (src, tgt, flags) => {
        const turn = ctx.state.turnNumber;
        // F9.1: reflected Snare skips attacker's next own turn (T + 2)
        const snareRange = flags.isReflected
          ? { startsOnTurn: turn + 2, expiresAfterTurn: turn + 2 }
          : { startsOnTurn: turn + 1, expiresAfterTurn: turn + 1 };
        tgt.statuses.snaredWindow = snareRange;
        ctx.emit({
          type: 'STATUS_APPLIED',
          sourceId: src.instanceId,
          targetId: tgt.instanceId,
          status: 'snare',
          skillId: 'Snare',
          amount: 1,
          expiresAfterTurn: snareRange.expiresAfterTurn,
        });
      }
    );
  },
};
