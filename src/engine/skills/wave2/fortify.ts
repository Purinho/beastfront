import { effectiveSkillValue } from '../../stats';
import type { BattleCardInstance, SkillHandler } from '../../types';
import {
  applyPermanentStatChange,
  hasCooldownReady,
  resolveTargetedSkill,
  startCooldown,
} from '../targeted';

export const fortifyHandler: SkillHandler = {
  id: 'Fortify',
  wave: 2,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (caster.type !== 'assault' || !hasCooldownReady(caster, def)) return;
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const assaults = ctx.state.sides[caster.owner].assaults;
    const slot = assaults.indexOf(caster);
    if (slot < 0) return;
    const neighbors = [assaults[slot - 1], assaults[slot + 1]].filter(
      (c): c is BattleCardInstance => c !== undefined && c.currentHp > 0
    );
    if (neighbors.length === 0) return;
    startCooldown(caster, def);
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Fortify',
      value,
      targetIds: neighbors.map((t) => t.instanceId),
    });
    resolveTargetedSkill(
      ctx,
      caster,
      def,
      neighbors,
      { friendly: true, overloadable: true },
      (src, tgt) => {
        applyPermanentStatChange(ctx, src, tgt, 'Fortify', 0, value);
      }
    );
  },
};
