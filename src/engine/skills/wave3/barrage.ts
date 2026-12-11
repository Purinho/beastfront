import { effectiveSkillValue, opponent } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';

/** Barrage X: hits enemy structure for X, or falls back to enemy assault for ceil(X / 2). */
export const barrageHandler: SkillHandler = {
  id: 'Barrage',
  wave: 3,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (!hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const foe = ctx.state.sides[opponent(caster.owner)];
    const liveStructures = foe.structures.filter((s) => s.currentHp > 0);
    const hittingStructures = liveStructures.length > 0;
    const pool = hittingStructures ? liveStructures : foe.assaults.filter((a) => a.currentHp > 0);
    const targets = selectTargets(ctx.state, pool, def);
    if (targets.length === 0) return;
    const dmg = hittingStructures ? value : Math.ceil(value / 2);
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Barrage',
      value: dmg,
      targetIds: targets.map((t) => t.instanceId),
    });
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      targets,
      { evadable: true, reflectable: true, overloadable: true },
      (src, tgt, flags) => {
        ctx.dealSkillDamage(src, tgt, dmg, 'Barrage', { bypassWard: flags.isOverloaded });
      }
    );
  },
};
