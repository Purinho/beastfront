import {
  effectiveAttack,
  isOverloadableSkill,
  isUnleashed,
  recalcMaxHp,
} from '../stats';
import type {
  BattleCardInstance,
  SkillDefinition,
  SkillExecutionContext,
  SkillId,
} from '../types';

export function hasCooldownReady(card: BattleCardInstance, def: SkillDefinition): boolean {
  return (card.skillCooldowns[def.id] ?? 0) === 0;
}

export function startCooldown(card: BattleCardInstance, def: SkillDefinition): void {
  if (def.cooldown !== undefined && def.cooldown > 0) {
    card.skillCooldowns[def.id] = def.cooldown;
  }
}

export function applyPermanentStatChange(
  ctx: SkillExecutionContext,
  source: BattleCardInstance,
  target: BattleCardInstance,
  skillId: SkillId,
  attackDelta: number,
  maxHpDelta: number
): void {
  const blockedByWither =
    maxHpDelta > 0 ? Math.min(target.statuses.witherPool, maxHpDelta) : 0;
  target.statuses.witherPool -= blockedByWither;
  const afterWither = Math.max(0, maxHpDelta - blockedByWither);

  const prevMaxHp = target.maxHp;
  target.permanentAttackBonus += attackDelta;
  target.permanentMaxHpBonus += afterWither;
  const nextMaxHp = recalcMaxHp(target);
  const actualHpGain = Math.max(0, nextMaxHp - prevMaxHp);
  target.currentHp += actualHpGain;

  ctx.emit({
    type: 'STAT_CHANGED',
    sourceId: source.instanceId,
    targetId: target.instanceId,
    skillId,
    attackDelta,
    maxHpDelta: actualHpGain,
    currentHpDelta: actualHpGain,
    blockedByWither,
    permanent: true,
    newAttack: effectiveAttack(target),
    newHp: target.currentHp,
    newMaxHp: target.maxHp,
  });
}

export interface TargetedSkillOptions {
  friendly?: boolean;
  evadable?: boolean;
  reflectable?: boolean;
  overloadable?: boolean;
}

export interface TargetResolutionFlags {
  isOverloaded: boolean;
  isReflected: boolean;
}

function consumeSilenceCharge(target: BattleCardInstance): number | null {
  const idx = target.statuses.silence.findIndex((s) => s.remaining > 0);
  if (idx < 0) return null;
  const entry = target.statuses.silence[idx]!;
  entry.remaining -= 1;
  if (entry.remaining <= 0) {
    target.statuses.silence.splice(idx, 1);
  }
  return target.statuses.silence.reduce((sum, s) => sum + s.remaining, 0);
}

/**
 * Unified targeted skill resolution (§1.4):
 * Unleash -> Silence (friendly) -> Evade -> Reflect (capture) -> Effect -> Reflected effect -> Death resolution.
 */
export function resolveTargetedSkill(
  ctx: SkillExecutionContext,
  caster: BattleCardInstance,
  def: SkillDefinition,
  targets: readonly BattleCardInstance[],
  opts: TargetedSkillOptions,
  applyEffect: (
    effectSource: BattleCardInstance,
    effectTarget: BattleCardInstance,
    flags: TargetResolutionFlags
  ) => void
): void {
  if (targets.length === 0) return;

  const isOverloaded =
    (opts.overloadable === true || isOverloadableSkill(def.id)) &&
    isUnleashed(ctx.state, caster);

  const reflectedFrom: BattleCardInstance[] = [];

  for (const target of targets) {
    if (target.currentHp <= 0) continue;

    // 3a. Friendly Silence (inhibited target ignores non-unleashed friendly support skills)
    if (opts.friendly === true && !isOverloaded) {
      const rem = consumeSilenceCharge(target);
      if (rem !== null) {
        ctx.emit({
          type: 'SKILL_NEGATED',
          sourceId: caster.instanceId,
          targetId: target.instanceId,
          skillId: def.id,
          reason: 'silence',
          remainingCharges: rem,
        });
        continue;
      }
    }

    // 3b. Enemy Evade (before Reflect and Absorb; bypassed by Unleash)
    if (opts.evadable === true && !isOverloaded && target.statuses.evadeRemaining > 0) {
      target.statuses.evadeRemaining -= 1;
      ctx.emit({
        type: 'SKILL_NEGATED',
        sourceId: caster.instanceId,
        targetId: target.instanceId,
        skillId: def.id,
        reason: 'evade',
        remainingCharges: target.statuses.evadeRemaining,
      });
      continue;
    }

    // 3c. Enemy Reflect (assault casters only; fires even if overloaded or target dies from hit)
    let pendingReflect = false;
    if (
      opts.reflectable === true &&
      caster.type === 'assault' &&
      target.statuses.reflectRemaining > 0
    ) {
      target.statuses.reflectRemaining -= 1;
      pendingReflect = true;
    }

    // 3d. Apply effect to target
    applyEffect(caster, target, { isOverloaded, isReflected: false });
    if (pendingReflect) {
      reflectedFrom.push(target);
    }
  }

  // 3e. Resolve queued reflections back onto original caster (never evadable/reflectable again)
  for (const reflector of reflectedFrom) {
    if (caster.currentHp <= 0 || ctx.state.winner !== null) break;
    ctx.emit({
      type: 'SKILL_REFLECTED',
      originalSourceId: caster.instanceId,
      reflectorId: reflector.instanceId,
      newTargetId: caster.instanceId,
      skillId: def.id,
      remainingCharges: reflector.statuses.reflectRemaining,
    });
    applyEffect(reflector, caster, { isOverloaded: false, isReflected: true });
  }

  // Gather atomic death resolution after ALL targets + reflections finish
  const first = targets[0];
  if (first) ctx.destroyIfDead(first);
}
