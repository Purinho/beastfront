import { describe, expect, it } from 'vitest';
import { getCardTargetFx } from '@/components/BattleFxOverlay';
import type { BattleEvent } from '@/engine/types';

describe('getCardTargetFx', () => {
  it('returns null when event is null or does not target instanceId', () => {
    expect(getCardTargetFx(null, 'p_1')).toBeNull();
    const atk: BattleEvent = {
      seq: 1,
      turnNumber: 1,
      type: 'ATTACK_DECLARED',
      attackerId: 'p_1',
      originalTargetId: 'e_1',
      actualTargetId: 'e_1',
      redirectedByWall: false,
      effectiveAttack: 4,
    };
    expect(getCardTargetFx(atk, 'p_1')).toBeNull();
    expect(getCardTargetFx(atk, 'e_2')).toBeNull();
  });

  it('maps ATTACK_DECLARED to target_reticle or wall_intercept', () => {
    const direct: BattleEvent = {
      seq: 2,
      turnNumber: 1,
      type: 'ATTACK_DECLARED',
      attackerId: 'p_1',
      originalTargetId: 'e_1',
      actualTargetId: 'e_1',
      redirectedByWall: false,
      effectiveAttack: 3,
    };
    expect(getCardTargetFx(direct, 'e_1')?.kind).toBe('target_reticle');

    const walled: BattleEvent = {
      seq: 3,
      turnNumber: 1,
      type: 'ATTACK_DECLARED',
      attackerId: 'p_1',
      originalTargetId: 'e_cmd',
      actualTargetId: 'e_wall',
      redirectedByWall: true,
      effectiveAttack: 3,
    };
    expect(getCardTargetFx(walled, 'e_wall')?.kind).toBe('wall_intercept');
  });

  it('maps DAMAGE_DEALT to slash, block, partial_block, and skill_hit', () => {
    const slash: BattleEvent = {
      seq: 4,
      turnNumber: 1,
      type: 'DAMAGE_DEALT',
      sourceId: 'p_1',
      targetId: 'e_1',
      cause: 'attack',
      skillId: null,
      rawAmount: 4,
      blockedByArmor: 0,
      blockedByWard: 0,
      blockedByAbsorb: 0,
      pierced: 0,
      finalAmount: 4,
      remainingHp: 2,
    };
    expect(getCardTargetFx(slash, 'e_1')?.kind).toBe('slash');

    const fullBlock: BattleEvent = {
      ...slash,
      seq: 5,
      rawAmount: 2,
      blockedByArmor: 2,
      finalAmount: 0,
    };
    expect(getCardTargetFx(fullBlock, 'e_1')?.kind).toBe('block');

    const partialBlock: BattleEvent = {
      ...slash,
      seq: 6,
      rawAmount: 5,
      blockedByWard: 2,
      finalAmount: 3,
    };
    expect(getCardTargetFx(partialBlock, 'e_1')?.kind).toBe('partial_block');

    const skillDmg: BattleEvent = {
      ...slash,
      seq: 7,
      cause: 'skill',
      skillId: 'Strike',
      finalAmount: 2,
    };
    const skillFx = getCardTargetFx(skillDmg, 'e_1');
    expect(skillFx?.kind).toBe('skill_hit');
    expect(skillFx?.icon).toBe('⚡');
  });

  it('maps SKILL_ACTIVATED and BGE_TRIGGERED only for included targets', () => {
    const healSkill: BattleEvent = {
      seq: 8,
      turnNumber: 1,
      type: 'SKILL_ACTIVATED',
      sourceId: 'p_cmd',
      skillId: 'Heal',
      value: 2,
      targetIds: ['p_1', 'p_2'],
    };
    expect(getCardTargetFx(healSkill, 'p_1')?.kind).toBe('heal');
    expect(getCardTargetFx(healSkill, 'p_2')?.kind).toBe('heal');
    expect(getCardTargetFx(healSkill, 'p_cmd')).toBeNull();

    const wardBge: BattleEvent = {
      seq: 9,
      turnNumber: 1,
      type: 'BGE_TRIGGERED',
      bgeId: 'bge_iron_ward',
      skillId: 'Ward',
      targetIds: ['p_1'],
    };
    expect(getCardTargetFx(wardBge, 'p_1')?.kind).toBe('shield');
  });

  it('maps heal, status, poison, stat change, negate, and reflect events', () => {
    const heal: BattleEvent = {
      seq: 10,
      turnNumber: 1,
      type: 'HEAL_APPLIED',
      sourceId: 'p_cmd',
      targetId: 'p_1',
      cause: 'heal',
      amount: 3,
      blockedByWither: 0,
      newHp: 8,
      maxHp: 8,
    };
    expect(getCardTargetFx(heal, 'p_1')?.kind).toBe('heal');

    const poisonTick: BattleEvent = {
      seq: 11,
      turnNumber: 1,
      type: 'POISON_TICKED',
      targetId: 'e_1',
      damage: 2,
      remainingHp: 4,
      newPoison: 1,
    };
    expect(getCardTargetFx(poisonTick, 'e_1')?.kind).toBe('poison');

    const buff: BattleEvent = {
      seq: 12,
      turnNumber: 1,
      type: 'STAT_CHANGED',
      sourceId: 'p_cmd',
      targetId: 'p_1',
      skillId: 'Inspire',
      attackDelta: 2,
      maxHpDelta: 0,
      currentHpDelta: 0,
      blockedByWither: 0,
      permanent: false,
      newAttack: 5,
      newHp: 6,
      newMaxHp: 6,
    };
    expect(getCardTargetFx(buff, 'p_1')?.kind).toBe('buff');

    const debuff: BattleEvent = {
      ...buff,
      seq: 13,
      skillId: 'Cripple',
      attackDelta: -1,
      newAttack: 2,
    };
    expect(getCardTargetFx(debuff, 'p_1')?.kind).toBe('debuff');

    const negate: BattleEvent = {
      seq: 14,
      turnNumber: 1,
      type: 'SKILL_NEGATED',
      sourceId: 'e_1',
      targetId: 'p_1',
      skillId: 'Strike',
      reason: 'evade',
      remainingCharges: 0,
    };
    expect(getCardTargetFx(negate, 'p_1')?.kind).toBe('negate');

    const reflect: BattleEvent = {
      seq: 15,
      turnNumber: 1,
      type: 'SKILL_REFLECTED',
      originalSourceId: 'e_1',
      reflectorId: 'p_1',
      newTargetId: 'e_1',
      skillId: 'Strike',
      remainingCharges: 0,
    };
    expect(getCardTargetFx(reflect, 'p_1')?.kind).toBe('reflect');
    expect(getCardTargetFx(reflect, 'e_1')?.kind).toBe('skill_hit');
  });
});
