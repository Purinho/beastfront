import { effectiveSkillValue, opponent } from '../../stats';
import type { BattleCardInstance, SkillExecutionContext, SkillHandler } from '../../types';

function opposingAssault(ctx: SkillExecutionContext, caster: BattleCardInstance): BattleCardInstance | null {
  const slot = ctx.state.sides[caster.owner].assaults.indexOf(caster);
  if (slot < 0) return null;
  const opp = ctx.state.sides[opponent(caster.owner)].assaults[slot];
  return opp && opp.currentHp > 0 ? opp : null;
}

export const silenceHandler: SkillHandler = {
  id: 'Silence',
  wave: 3,
  defaultTrigger: 'onTurnStart',
  onTurnStart(ctx, caster, def) {
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const opp = opposingAssault(ctx, caster);
    if (!opp) return;
    const expiresAfterTurn = ctx.state.turnNumber + 1;
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Silence',
      value,
      targetIds: [opp.instanceId],
    });
    opp.statuses.silence.push({ remaining: value, expiresAfterTurn });
    ctx.emit({
      type: 'STATUS_APPLIED',
      sourceId: caster.instanceId,
      targetId: opp.instanceId,
      status: 'silence',
      skillId: 'Silence',
      amount: value,
      expiresAfterTurn,
    });
  },
};
