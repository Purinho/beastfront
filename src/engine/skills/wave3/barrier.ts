import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';

/** Defensive Barrier X (in-turn damage > 0); own-upkeep Barrier runs in battleEngine upkeep. */
export const barrierHandler: SkillHandler = {
  id: 'Barrier',
  wave: 3,
  defaultTrigger: 'onAttacked',
  onAttacked(ctx, defender, _attacker, def) {
    if (ctx.finalDamage <= 0 || defender.currentHp <= 0) return;
    const value = effectiveSkillValue(defender, def);
    if (value <= 0) return;
    const expiresAfterTurn =
      defender.owner === ctx.state.activeSide ? ctx.state.turnNumber + 1 : ctx.state.turnNumber;
    defender.statuses.barrierWard.push({ amount: value, expiresAfterTurn });
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: defender.instanceId,
      targetId: defender.instanceId,
      status: 'barrier',
      skillId: 'Barrier',
      amount: value,
      expiresAfterTurn,
    });
  },
};
