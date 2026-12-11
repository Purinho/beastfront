import { effectiveSkillValue } from '../../stats';
import { selectTargets } from '../../targeting';
import type { SkillHandler } from '../../types';
import { ownAssaults } from './common';

export const wardHandler: SkillHandler = {
  id: 'Ward',
  wave: 1,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    const value = effectiveSkillValue(caster, def);
    if (value <= 0) return;
    const targets = selectTargets(ctx.state, ownAssaults(ctx, caster, def), def);
    if (targets.length === 0) return;
    ctx.emit({ type: 'SKILL_ACTIVATED', sourceId: caster.instanceId, skillId: 'Ward', value, targetIds: targets.map((t) => t.instanceId) });
    const expiresAfterTurn = ctx.state.turnNumber + 1;
    for (const t of targets) {
      t.statuses.ward.push({ amount: value, expiresAfterTurn });
      ctx.emit({ type: 'STATUS_APPLIED', sourceId: caster.instanceId, targetId: t.instanceId, status: 'ward', skillId: 'Ward', amount: value, expiresAfterTurn });
    }
  },
};
