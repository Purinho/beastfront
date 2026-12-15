import { describe, expect, it } from 'vitest';
import { diffSkills } from '@/components/skillDiff';
import type { SkillDefinition } from '@/engine/types';

describe('diffSkills', () => {
  it('marks unchanged, changed (value/all/cooldown), and newly added skills', () => {
    const current: SkillDefinition[] = [
      { id: 'Armor', value: 1 },
      { id: 'Strike', value: 2 },
      { id: 'Inspire', trigger: 'onPlay', factionFilter: 'ironburrow', all: false, value: 1 },
      { id: 'Heal', value: 2, cooldown: 2 },
    ];
    const next: SkillDefinition[] = [
      { id: 'Armor', value: 1 },
      { id: 'Strike', value: 3 },
      { id: 'Inspire', trigger: 'onPlay', factionFilter: 'ironburrow', all: true, value: 1 },
      { id: 'Heal', value: 2, cooldown: 1 },
      { id: 'Counter', value: 2 },
    ];

    const result = diffSkills(current, next);
    expect(result).toHaveLength(5);
    expect(result[0]).toEqual({ kind: 'unchanged', next: { id: 'Armor', value: 1 } });
    expect(result[1]).toEqual({
      kind: 'changed',
      previous: { id: 'Strike', value: 2 },
      next: { id: 'Strike', value: 3 },
    });
    expect(result[2]).toEqual({
      kind: 'changed',
      previous: {
        id: 'Inspire',
        trigger: 'onPlay',
        factionFilter: 'ironburrow',
        all: false,
        value: 1,
      },
      next: {
        id: 'Inspire',
        trigger: 'onPlay',
        factionFilter: 'ironburrow',
        all: true,
        value: 1,
      },
    });
    expect(result[3]).toEqual({
      kind: 'changed',
      previous: { id: 'Heal', value: 2, cooldown: 2 },
      next: { id: 'Heal', value: 2, cooldown: 1 },
    });
    expect(result[4]).toEqual({ kind: 'added', next: { id: 'Counter', value: 2 } });
  });

  it('keeps identical skill IDs with different triggers separate', () => {
    const current: SkillDefinition[] = [{ id: 'Strike', value: 2 }];
    const next: SkillDefinition[] = [
      { id: 'Strike', value: 2 },
      { id: 'Strike', trigger: 'onDeath', value: 3 },
    ];

    const result = diffSkills(current, next);
    expect(result).toEqual([
      { kind: 'unchanged', next: { id: 'Strike', value: 2 } },
      { kind: 'added', next: { id: 'Strike', trigger: 'onDeath', value: 3 } },
    ]);
  });
});
