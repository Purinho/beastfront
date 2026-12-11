import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { createCardInstance } from '@/engine/cardInstance';
import type { BattleCardInstance, BattleEvent, BattleState, MainCardDefinition, PlayerSide } from '@/engine/types';
import { start, step } from './helpers';

function setup(): BattleState {
  const s = start({}, 11);
  for (const side of ['player', 'enemy'] as const) {
    const sd = s.sides[side];
    sd.hand = [];
    sd.deck = [];
    sd.commander.skills = [];
  }
  return s;
}

function place(s: BattleState, side: PlayerSide, id: string, hp?: number): BattleCardInstance {
  const def = CARD_CATALOG_BY_ID[id] as MainCardDefinition;
  const inst = createCardInstance(s, side, def, 'single', 1);
  inst.currentDelay = 0;
  if (hp !== undefined) inst.currentHp = hp;
  (def.type === 'structure' ? s.sides[side].structures : s.sides[side].assaults).push(inst);
  return inst;
}

function pass(s: BattleState): { state: BattleState; events: BattleEvent[] } {
  const r = step(s, { type: 'PASS_EMPTY_HAND', side: 'player' });
  return { state: r.nextState, events: r.events };
}

function dmg(events: BattleEvent[], cause: string) {
  return events.filter((e) => e.type === 'DAMAGE_DEALT' && e.cause === cause);
}

describe('wave-1 skills', () => {
  it('Strike ignores Armor and only hits assaults', () => {
    const s = setup();
    place(s, 'player', 'sw_03');
    const target = place(s, 'enemy', 'ib_01');
    const { state } = pass(s);
    expect(state.sides.enemy.assaults[0]!.currentHp).toBe(target.currentHp - 1);
  });

  it('Raze hits structures', () => {
    const s = setup();
    place(s, 'player', 'sw_05');
    const wall = place(s, 'enemy', 'ib_03');
    const { state } = pass(s);
    expect(state.sides.enemy.structures[0]!.currentHp).toBe(wall.currentHp - 3);
  });

  it('Heal never overheals and Ward is applied', () => {
    const s = setup();
    place(s, 'player', 'ib_05');
    const a = place(s, 'player', 'ib_01', 6);
    const { state } = pass(s);
    const healed = state.sides.player.assaults.find((c) => c.instanceId === a.instanceId)!;
    expect(healed.currentHp).toBe(7);
    expect(healed.statuses.ward).toHaveLength(1);
  });

  it('Inspire buffs another activated-later assault for its attack', () => {
    const s = setup();
    place(s, 'player', 'sw_03');
    place(s, 'player', 'ib_01');
    const { events } = pass(s);
    const hit = dmg(events, 'attack')[0];
    expect(hit && hit.type === 'DAMAGE_DEALT' ? hit.finalAmount : -1).toBe(5);
  });

  it('Armor reduces attack damage', () => {
    const s = setup();
    place(s, 'player', 'vf_01');
    place(s, 'enemy', 'ib_01');
    const { events } = pass(s);
    const hit = dmg(events, 'attack')[0];
    expect(hit && hit.type === 'DAMAGE_DEALT' ? [hit.finalAmount, hit.blockedByArmor] : []).toEqual([2, 1]);
  });

  it('Pierce bypasses Armor', () => {
    const s = setup();
    place(s, 'player', 'sw_01');
    place(s, 'enemy', 'ib_01');
    const { events } = pass(s);
    const hit = dmg(events, 'attack')[0];
    expect(hit && hit.type === 'DAMAGE_DEALT' ? [hit.finalAmount, hit.pierced] : []).toEqual([3, 1]);
  });

  it('Counter damages the attacker even through Armor', () => {
    const s = setup();
    const atk = place(s, 'player', 'vf_01');
    place(s, 'enemy', 'ib_04');
    const { state } = pass(s);
    expect(state.sides.player.assaults.find((c) => c.instanceId === atk.instanceId)!.currentHp).toBe(atk.currentHp - 1);
  });

  it('Feast heals vs assaults but not vs the commander', () => {
    const s = setup();
    const a = place(s, 'player', 'vf_02', 3);
    place(s, 'enemy', 'ib_01');
    const r1 = pass(s);
    expect(r1.state.sides.player.assaults[0]!.currentHp).toBe(5);
    const s2 = setup();
    place(s2, 'player', 'vf_02', 3);
    const r2 = pass(s2);
    expect(r2.state.sides.player.assaults[0]!.currentHp).toBe(a.currentHp);
    expect(r2.events.some((e) => e.type === 'HEAL_APPLIED')).toBe(false);
  });

  it('Counter resolves before Feast and a lethal Counter prevents Feast', () => {
    const s = setup();
    place(s, 'player', 'vf_02', 1);
    place(s, 'enemy', 'ib_04');
    const { state, events } = pass(s);
    expect(state.sides.player.assaults).toHaveLength(0);
    expect(events.some((e) => e.type === 'HEAL_APPLIED')).toBe(false);
  });

  it('defensive Poison poisons the attacker and ticks at its turn end with decay', () => {
    const s = setup();
    const atk = place(s, 'player', 'sw_01');
    place(s, 'enemy', 'vf_01');
    const { state } = pass(s);
    const a = state.sides.player.assaults.find((c) => c.instanceId === atk.instanceId)!;
    expect(a.statuses.poison).toBe(1);
    expect(a.currentHp).toBe(atk.currentHp - 2);
  });

  it('Wall redirects commander attacks to the leftmost Wall', () => {
    const s = setup();
    place(s, 'player', 'vf_01');
    const wall = place(s, 'enemy', 'ib_03');
    const { state, events } = pass(s);
    const decl = events.find((e) => e.type === 'ATTACK_DECLARED');
    expect(decl && decl.type === 'ATTACK_DECLARED' && decl.redirectedByWall).toBe(true);
    expect(state.sides.enemy.structures[0]!.currentHp).toBeLessThan(wall.currentHp);
    expect(state.sides.enemy.commander.currentHp).toBe(s.sides.enemy.commander.currentHp);
  });

  it('killing an assault compacts the line immediately', () => {
    const s = setup();
    place(s, 'player', 'vf_01');
    const weak = place(s, 'enemy', 'ib_01', 1);
    const other = place(s, 'enemy', 'ib_02');
    const { state, events } = pass(s);
    expect(state.sides.enemy.assaults[0]!.instanceId).toBe(other.instanceId);
    expect(events.some((e) => e.type === 'CARD_DESTROYED' && e.instanceId === weak.instanceId)).toBe(true);
    expect(events.some((e) => e.type === 'FIELD_COMPACTED')).toBe(true);
  });
});

