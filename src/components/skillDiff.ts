import type { SkillDefinition } from '@/engine/types';

export type SkillDiffEntry =
  | { kind: 'added'; next: SkillDefinition }
  | { kind: 'changed'; previous: SkillDefinition; next: SkillDefinition }
  | { kind: 'unchanged'; next: SkillDefinition };

function skillMatchKey(skill: SkillDefinition): string {
  return [
    skill.id,
    skill.trigger ?? 'active',
    skill.factionFilter ?? '',
    skill.targetSkillId ?? '',
    skill.summonCardId ?? '',
  ].join('|');
}

function skillsEqual(a: SkillDefinition, b: SkillDefinition): boolean {
  return (
    a.value === b.value &&
    Boolean(a.all) === Boolean(b.all) &&
    a.cooldown === b.cooldown &&
    a.targetCount === b.targetCount
  );
}

/** Compares current vs. next skills to highlight value/parameter upgrades and newly unlocked skills. */
export function diffSkills(
  currentSkills: readonly SkillDefinition[],
  nextSkills: readonly SkillDefinition[]
): SkillDiffEntry[] {
  const currentByKey = new Map<string, SkillDefinition[]>();
  for (const skill of currentSkills) {
    const key = skillMatchKey(skill);
    const list = currentByKey.get(key);
    if (list) {
      list.push(skill);
    } else {
      currentByKey.set(key, [skill]);
    }
  }

  const usedIndices = new Map<string, number>();
  return nextSkills.map((next) => {
    const key = skillMatchKey(next);
    const prevList = currentByKey.get(key);
    const idx = usedIndices.get(key) ?? 0;
    const previous = prevList?.[idx];
    if (!previous) {
      return { kind: 'added', next };
    }
    usedIndices.set(key, idx + 1);
    if (!skillsEqual(previous, next)) {
      return { kind: 'changed', previous, next };
    }
    return { kind: 'unchanged', next };
  });
}
