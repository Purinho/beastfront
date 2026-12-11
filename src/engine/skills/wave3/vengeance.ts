import { effectiveSkillValue } from '../../stats';
import type { SkillHandler } from '../../types';
import { applyPermanentStatChange } from '../targeted';

/** Vengeance X: +X Attack & Max-HP (floor(X/2) if non-adjacent pre-compaction) on allied assault death. */
export const vengeanceHandler: SkillHandler = {
  id: 'Vengeance',
  wave: 3,
  defaultTrigger: 'passive',
  onAllyDeath(ctx, allyWithSkill, _deadAlly, def, preCompactionAdjacent) {
    if (allyWithSkill.currentHp <= 0) return;
    const value = effectiveSkillValue(allyWithSkill, def);
    if (value <= 0) return;
    const gain = preCompactionAdjacent ? value : Math.floor(value / 2);
    if (gain <= 0) return;
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: allyWithSkill.instanceId,
      skillId: 'Vengeance',
      value: gain,
      targetIds: [allyWithSkill.instanceId],
    });
    applyPermanentStatChange(ctx, allyWithSkill, allyWithSkill, 'Vengeance', gain, gain);
  },
};
