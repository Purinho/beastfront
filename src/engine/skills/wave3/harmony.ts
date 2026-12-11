import { effectiveSkillValue } from '../../stats';
import type { FactionId, SkillHandler } from '../../types';

/** Harmony X: +X attack damage per distinct faction among allied assaults (primordial counts as 1). */
export const harmonyHandler: SkillHandler = {
  id: 'Harmony',
  wave: 3,
  defaultTrigger: 'onAttack',
  onAttackModify(ctx, attacker, _defender, def) {
    const value = effectiveSkillValue(attacker, def);
    if (value <= 0) return;
    const factions = new Set<FactionId>();
    for (const c of ctx.state.sides[attacker.owner].assaults) {
      if (c.currentHp > 0) factions.add(c.faction);
    }
    if (factions.size > 0) {
      ctx.extraAttackDamage += value * factions.size;
    }
  },
};
