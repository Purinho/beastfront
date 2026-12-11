import { effectiveSkillValue, opponent } from '../../stats';
import type { SkillHandler } from '../../types';

export const witherHandler: SkillHandler = {
  id: 'Wither',
  wave: 3,
  defaultTrigger: 'onTurnStart',
  onTurnStart(ctx, caster, def) {
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const slot = ctx.state.sides[caster.owner].assaults.indexOf(caster);
    if (slot < 0) return;
    const opp = ctx.state.sides[opponent(caster.owner)].assaults[slot];
    if (!opp || opp.currentHp <= 0) return;
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Wither',
      value,
      targetIds: [opp.instanceId],
    });
    opp.statuses.witherPool += value;
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: caster.instanceId,
      targetId: opp.instanceId,
      status: 'wither',
      skillId: 'Wither',
      amount: value,
      expiresAfterTurn: null,
    });
  },
};
