import type { SkillHandler } from '../../types';

export const summonHandler: SkillHandler = {
  id: 'Summon',
  wave: 3,
  defaultTrigger: 'onActivate',
  onActivate(ctx, caster, def) {
    if (caster.summonUsed || !def.summonCardId) return;
    const summoned = ctx.summonCard(caster, def.summonCardId);
    if (!summoned) return;
    caster.summonUsed = true;
    ctx.emit({
      type: 'SKILL_ACTIVATED',
      sourceId: caster.instanceId,
      skillId: 'Summon',
      value: 1,
      targetIds: [summoned.instanceId],
    });
  },
};
