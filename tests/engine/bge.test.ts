import { describe, expect, it } from 'vitest';
import { CURATED_BGES } from '@/data/bges';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { createCardInstance } from '@/engine/cardInstance';
import { effectiveAttack } from '@/engine/stats';
import type { BattlegroundEffect } from '@/engine/types';
import { start, step } from './helpers';

describe('Battleground Effects & Phase 2.4 Delay-0 Defiance', () => {
  it('triggers onTurnStart BGE (scope: activeSide) during upkeep and emits BGE_TRIGGERED', () => {
    const wardBge = CURATED_BGES.find((b) => b.id === 'bge_iron_ward')!;
    const state = start({ bges: [wardBge] });
    state.sides.player.commander.skills = [];

    const playerUnit = createCardInstance(state, 'player', CARD_CATALOG_BY_ID['vf_02']!, 'single', 1);
    const enemyUnit = createCardInstance(state, 'enemy', CARD_CATALOG_BY_ID['vf_02']!, 'single', 1);
    state.sides.player.assaults.push(playerUnit);
    state.sides.enemy.assaults.push(enemyUnit);
    state.sides.player.hand = [];

    const res = step(state, { type: 'PASS_EMPTY_HAND', side: 'player' });
    const bgeEv = res.events.find((e) => e.type === 'BGE_TRIGGERED');
    expect(bgeEv).toBeDefined();
    if (bgeEv && bgeEv.type === 'BGE_TRIGGERED') {
      expect(bgeEv.bgeId).toBe('bge_iron_ward');
      expect(bgeEv.targetIds).toEqual([playerUnit.instanceId]);
    }
    const pAfter = res.nextState.sides.player.assaults.find((c) => c.instanceId === playerUnit.instanceId)!;
    const eAfter = res.nextState.sides.enemy.assaults.find((c) => c.instanceId === enemyUnit.instanceId)!;
    expect(pAfter.statuses.ward.reduce((a, w) => a + w.amount, 0)).toBe(1);
    expect(eAfter.statuses.ward).toHaveLength(0);
  });

  it('triggers onTurnStart BGE with scope both on both sides', () => {
    const bothWard: BattlegroundEffect = {
      id: 'bge_test_both',
      name: 'Test Both',
      scope: 'both',
      skill: { id: 'Ward', trigger: 'onTurnStart', all: true, value: 2 },
    };
    const state = start({ bges: [bothWard] });
    state.sides.player.commander.skills = [];
    const pUnit = createCardInstance(state, 'player', CARD_CATALOG_BY_ID['vf_02']!, 'single', 1);
    const eUnit = createCardInstance(state, 'enemy', CARD_CATALOG_BY_ID['vf_02']!, 'single', 1);
    state.sides.player.assaults.push(pUnit);
    state.sides.enemy.assaults.push(eUnit);
    state.sides.player.hand = [];

    const res = step(state, { type: 'PASS_EMPTY_HAND', side: 'player' });
    const bgeEv = res.events.find((e) => e.type === 'BGE_TRIGGERED');
    expect(bgeEv).toBeDefined();
    if (bgeEv && bgeEv.type === 'BGE_TRIGGERED') {
      expect(bgeEv.targetIds).toContain(pUnit.instanceId);
      expect(bgeEv.targetIds).toContain(eUnit.instanceId);
    }
    expect(res.nextState.sides.player.assaults[0]!.statuses.ward.reduce((a, w) => a + w.amount, 0)).toBe(2);
    expect(res.nextState.sides.enemy.assaults[0]!.statuses.ward.reduce((a, w) => a + w.amount, 0)).toBe(2);
  });

  it('triggers onTurnEnd BGE without triggering enemy Reflect', () => {
    const strikeEnd: BattlegroundEffect = {
      id: 'bge_test_end_strike',
      name: 'End Strike',
      scope: 'activeSide',
      skill: { id: 'Strike', trigger: 'onTurnEnd', value: 2 },
    };
    const state = start({ bges: [strikeEnd] });
    const reflector = createCardInstance(state, 'enemy', CARD_CATALOG_BY_ID['sc_09']!, 'single', 1); // Reflect 1
    reflector.statuses.reflectRemaining = 1;
    state.sides.enemy.assaults.push(reflector);
    state.sides.player.hand = [];

    const res = step(state, { type: 'PASS_EMPTY_HAND', side: 'player' });
    expect(res.events.some((e) => e.type === 'BGE_TRIGGERED')).toBe(true);
    expect(res.events.some((e) => e.type === 'SKILL_REFLECTED')).toBe(false);
    expect(res.nextState.sides.enemy.assaults[0]!.currentHp).toBe(reflector.maxHp - 2);
  });

  it('triggers Defiance on a Delay-0 assault played opposite a stronger enemy assault (Phase 2.4)', () => {
    const state = start();
    const opp = createCardInstance(state, 'enemy', CARD_CATALOG_BY_ID['ib_08']!, 'single', 1);
    opp.baseAttack = 8;
    state.sides.enemy.assaults.push(opp);

    const defianceUnit = createCardInstance(state, 'player', CARD_CATALOG_BY_ID['sc_04']!, 'single', 1);
    defianceUnit.currentDelay = 0; // simulate Delay-0 assault with Defiance
    state.sides.player.hand = [defianceUnit];

    const res = step(state, { type: 'PLAY_CARD', side: 'player', handIndex: 0 });
    const played = res.nextState.sides.player.assaults.find((c) => c.instanceId === defianceUnit.instanceId)!;
    expect(played.permanentAttackBonus).toBe(2);
    expect(effectiveAttack(played)).toBe(defianceUnit.baseAttack + 2);
  });
});
