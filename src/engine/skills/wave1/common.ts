import { effectiveSkillValue, factionMatches, opponent } from '../../stats';
import { selectTargets } from '../../targeting';
import type {
  BattleCardInstance,
  SkillDefinition,
  SkillExecutionContext,
  SkillId,
} from '../../types';
import { hasCooldownReady, resolveTargetedSkill, startCooldown } from '../targeted';

export const alive = (c: BattleCardInstance): boolean => c.currentHp > 0;

export function ownAssaults(ctx: SkillExecutionContext, caster: BattleCardInstance, def: SkillDefinition): BattleCardInstance[] {
  return ctx.state.sides[caster.owner].assaults.filter((c) => alive(c) && factionMatches(c, def));
}

/** Shared implementation of targeted damage skills (Strike, Raze). */
export function runDamageSkill(
  ctx: SkillExecutionContext,
  caster: BattleCardInstance,
  def: SkillDefinition,
  zone: 'assaults' | 'structures',
  skillId: SkillId
): void {
  if (!hasCooldownReady(caster, def)) return;
  const value = effectiveSkillValue(caster, def);
  if (value <= 0) return;
  const foe = ctx.state.sides[opponent(caster.owner)];
  const targets = selectTargets(ctx.state, foe[zone].filter(alive), def);
  if (targets.length === 0) return;
  startCooldown(caster, def);
  ctx.emit({ type: 'SKILL_ACTIVATED', sourceId: caster.instanceId, skillId, value, targetIds: targets.map((t) => t.instanceId) });
  resolveTargetedSkill(
    ctx,
    caster,
    def,
    targets,
    { evadable: true, reflectable: true, overloadable: true },
    (src, tgt, flags) => {
      ctx.dealSkillDamage(src, tgt, value, skillId, { bypassWard: flags.isOverloaded });
    }
  );
}
