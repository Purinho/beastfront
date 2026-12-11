import { effectiveSkillValue, opponent } from '../../stats';
import type { BattleCardInstance, SkillExecutionContext, SkillHandler } from '../../types';

function applyPoison(ctx: SkillExecutionContext, source: BattleCardInstance, target: BattleCardInstance, amount: number): void {
  target.statuses.poison += amount;
  ctx.emit({ type: 'STATUS_APPLIED', sourceId: source.instanceId, targetId: target.instanceId, status: 'poison', skillId: 'Poison', amount, expiresAfterTurn: null });
}

export const poisonHandler: SkillHandler = {
  id: 'Poison',
  wave: 1,
  defaultTrigger: 'onAttacked',
  onAttacked(ctx, defender, attacker, def) {
    if (attacker.currentHp <= 0) return;
    const value = effectiveSkillValue(defender, def);
    if (value > 0) applyPoison(ctx, defender, attacker, value);
  },
  onDeath(ctx, dead, def) {
    const value = effectiveSkillValue(dead, def);
    if (value <= 0) return;
    for (const t of ctx.state.sides[opponent(dead.owner)].assaults) {
      if (t.currentHp > 0) applyPoison(ctx, dead, t, value);
    }
  },
};
