import { effectiveSkillValue, opponent } from '../../stats';
import type { SkillHandler } from '../../types';

export const sapHandler: SkillHandler = {
  id: 'Sap',
  wave: 3,
  defaultTrigger: 'onTurnStart',
  onTurnStart(ctx, caster, def) {
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const slot = ctx.state.sides[caster.owner].assaults.indexOf(caster);
    if (slot < 0) return;
    const opp = ctx.state.sides[opponent(caster.owner)].assaults[slot];
    if (!opp || opp.currentHp <= 0) return;
    const expiresAfterTurn = ctx.state.turnNumber + 1;
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Sap',
      value,
      targetIds: [opp.instanceId],
    });
    opp.statuses.sap.push({ amount: value, expiresAfterTurn });
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: caster.instanceId,
      targetId: opp.instanceId,
      status: 'sap',
      skillId: 'Sap',
      amount: value,
      expiresAfterTurn,
    });
  },
};
