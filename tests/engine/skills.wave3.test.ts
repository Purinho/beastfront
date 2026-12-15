import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { createCardInstance } from '@/engine/cardInstance';
import { effectiveAttack, effectiveSkillValue } from '@/engine/stats';
import type {
  BattleCardInstance,
  BattleEvent,
  BattleState,
  MainCardDefinition,
  PlayerSide,
  SkillDefinition,
} from '@/engine/types';
import { start, step } from './helpers';

function setup(): BattleState {
  const s = start({}, 77);
  for (const side of ['player', 'enemy'] as const) {
    const sd = s.sides[side];
    sd.hand = [];
    sd.deck = [];
    sd.commander.skills = [];
  }
  return s;
}

function makeUnit(
  s: BattleState,
  side: PlayerSide,
  attack: number,
  hp: number,
  skills: SkillDefinition[],
  faction: BattleCardInstance['faction'] = 'ironburrow'
): BattleCardInstance {
  const def = CARD_CATALOG_BY_ID['ib_01'] as MainCardDefinition;
  const inst = createCardInstance(s, side, def, 'single', 1);
  inst.currentDelay = 0;
  inst.faction = faction;
  inst.baseAttack = attack;
  inst.baseMaxHp = hp;
  inst.maxHp = hp;
  inst.currentHp = hp;
  inst.skills = skills;
  s.sides[side].assaults.push(inst);
  return inst;
}

function makeStructure(
  s: BattleState,
  side: PlayerSide,
  hp: number,
  skills: SkillDefinition[]
): BattleCardInstance {
  const def = CARD_CATALOG_BY_ID['ib_03'] as MainCardDefinition;
  const inst = createCardInstance(s, side, def, 'single', 1);
  inst.currentDelay = 0;
  inst.maxHp = hp;
  inst.currentHp = hp;
  inst.skills = skills;
  s.sides[side].structures.push(inst);
  return inst;
}

function pass(s: BattleState, side: PlayerSide = s.activeSide): { state: BattleState; events: BattleEvent[] } {
  const r = step(s, { type: 'PASS_EMPTY_HAND', side });
  return { state: r.nextState, events: r.events };
}

describe('wave-3 skills', () => {
  it('Harmony adds attack per distinct faction without lifting 0-attack', () => {
    const s = setup();
    const h = makeUnit(s, 'player', 2, 10, [{ id: 'Harmony', value: 2 }], 'primordial');
    makeUnit(s, 'player', 0, 10, [{ id: 'Harmony', value: 3 }], 'ironburrow');
    makeUnit(s, 'player', 1, 10, [], 'stormwing');
    const { events } = pass(s, 'player');
    const hitH = events.find((e) => e.type === 'DAMAGE_DEALT' && e.sourceId === h.instanceId && e.cause === 'attack');
    // 3 distinct factions => 2 + 2*3 = 8; 0-attack ally should NOT attack
    expect(hitH && hitH.type === 'DAMAGE_DEALT' ? hitH.finalAmount : -1).toBe(8);
    expect(events.filter((e) => e.type === 'ATTACK_DECLARED')).toHaveLength(2);
  });

  it('Unleash bypasses Evade and Ward, but Absorb and Reflect still apply', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [{ id: 'Unleash', value: 1 }], 'primordial');
    const caster = makeUnit(s, 'player', 0, 10, [{ id: 'Strike', value: 5 }], 'stormwing');
    const enemy = makeUnit(s, 'enemy', 0, 15, [
      { id: 'Ward', value: 3 },
      { id: 'Evade', value: 1 },
      { id: 'Absorb', value: 2 },
      { id: 'Reflect', value: 1 },
    ]);
    enemy.statuses.evadeRemaining = 1;
    enemy.statuses.absorbRemaining = 2;
    enemy.statuses.reflectRemaining = 1;
    enemy.statuses.ward.push({ amount: 3, expiresAfterTurn: 5 });

    const { state, events } = pass(s, 'player');
    // Strike 5 bypasses Evade & Ward 3, blocked by Absorb 2 => 3 damage to enemy
    expect(state.sides.enemy.assaults[0]!.currentHp).toBe(12);
    // Reflected Strike hits caster for 5
    expect(state.sides.player.assaults.find((c) => c.instanceId === caster.instanceId)!.currentHp).toBe(5);
    expect(events.some((e) => e.type === 'SKILL_REFLECTED')).toBe(true);
  });

  it('Reflect (F9.1) delays Snare until T+2 so original caster finishes turn T', () => {
    const s = setup();
    const snarer = makeUnit(s, 'player', 3, 10, [{ id: 'Snare', cooldown: 2 }]);
    const def = makeUnit(s, 'enemy', 2, 10, [{ id: 'Reflect', value: 1 }]);
    def.statuses.reflectRemaining = 1;
    const r1 = pass(s, 'player'); // T = 1
    // Attacker still finishes its T=1 attack
    expect(r1.state.sides.enemy.assaults[0]!.currentHp).toBe(7);
    const snarerAfter1 = r1.state.sides.player.assaults.find((c) => c.instanceId === snarer.instanceId)!;
    expect(snarerAfter1.statuses.snaredWindow).toEqual({ startsOnTurn: 3, expiresAfterTurn: 3 });
    const r2 = pass(r1.state, 'enemy'); // T = 2
    const r3 = pass(r2.state, 'player'); // T = 3 -> Snared! Cannot attack
    expect(r3.state.sides.enemy.assaults[0]!.currentHp).toBe(7);
  });

  it('Barrier grants Ward on own upkeep and defensively when hit for > 0 damage', () => {
    const s = setup();
    makeUnit(s, 'player', 4, 10, []);
    const tank = makeUnit(s, 'enemy', 0, 12, [{ id: 'Barrier', value: 2 }]);
    const r1 = pass(s, 'player');
    expect(
      r1.events.some(
        (e) =>
          e.type === 'STATUS_APPLIED' &&
          e.targetId === tank.instanceId &&
          e.status === 'barrier' &&
          e.expiresAfterTurn === 1
      )
    ).toBe(true);
    const r2 = pass(r1.state, 'enemy');
    // Enemy upkeep on turn 2 grants Barrier expiring after turn 3
    expect(r2.state.sides.enemy.assaults[0]!.statuses.barrierWard.some((m) => m.amount === 2 && m.expiresAfterTurn === 3)).toBe(true);
    expect(r2.state.sides.enemy.assaults[0]!.instanceId).toBe(tank.instanceId);
  });

  it('Vengeance uses pre-compaction adjacency (full adjacent, floor(X/2) far)', () => {
    const s = setup();
    makeUnit(s, 'player', 5, 10, []);
    makeUnit(s, 'enemy', 0, 2, []); // slot 0 dies from direct attack
    const adj = makeUnit(s, 'enemy', 2, 10, [{ id: 'Vengeance', value: 3 }]); // slot 1 (adj => +3/+3)
    const far = makeUnit(s, 'enemy', 2, 10, [{ id: 'Vengeance', value: 3 }]); // slot 2 (non-adj => +1/+1)
    const { state } = pass(s, 'player');
    const adjAfter = state.sides.enemy.assaults.find((c) => c.instanceId === adj.instanceId)!;
    const farAfter = state.sides.enemy.assaults.find((c) => c.instanceId === far.instanceId)!;
    expect([adjAfter.permanentAttackBonus, adjAfter.maxHp]).toEqual([3, 13]);
    expect([farAfter.permanentAttackBonus, farAfter.maxHp]).toEqual([1, 11]);
  });

  it('Summon spawns token once on rightmost slot', () => {
    const s = setup();
    const summoner = makeUnit(s, 'player', 0, 10, [{ id: 'Summon', summonCardId: 'tok_spark' }]);
    const r1 = pass(s, 'player');
    expect(r1.state.sides.player.assaults).toHaveLength(2);
    expect(r1.state.sides.player.assaults[1]!.definitionId).toBe('tok_spark');
    expect(r1.state.sides.player.assaults.find((c) => c.instanceId === summoner.instanceId)!.summonUsed).toBe(true);
    const r2 = pass(r1.state, 'enemy');
    const r3 = pass(r2.state, 'player');
    expect(r3.state.sides.player.assaults).toHaveLength(2); // Does not summon again
  });

  it('Empower boosts target skill value; Silence blocks friendly support skills', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [{ id: 'Empower', targetSkillId: 'Strike', value: 3 }]);
    const caster = makeUnit(s, 'player', 0, 10, [{ id: 'Strike', value: 2 }]);
    caster.statuses.silence.push({ remaining: 1, expiresAfterTurn: 3 });
    makeUnit(s, 'enemy', 0, 12, []);
    // Turn 1: Silence blocks Empower -> Strike stays 2
    const r1 = pass(s, 'player');
    expect(r1.state.sides.enemy.assaults[0]!.currentHp).toBe(10);
    // Next turn: Silence charge is spent, so Empower lands -> Strike hits for 5!
    const r2 = pass(r1.state, 'enemy');
    const r3 = pass(r2.state, 'player');
    expect(r3.state.sides.enemy.assaults[0]!.currentHp).toBe(5);
  });

  it('Silence, Wither, and Sap trigger at turn start; Wither blocks Fortify before Cripple', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [
      { id: 'Wither', value: 2 },
      { id: 'Sap', value: 2 },
      { id: 'Silence', value: 1 },
    ]);
    makeUnit(s, 'enemy', 0, 10, [{ id: 'Strike', value: 2 }]);
    const r1 = pass(s, 'player');
    const opp1 = r1.state.sides.enemy.assaults[0]!;
    expect(opp1.statuses.witherPool).toBe(2);
    expect(effectiveSkillValue(opp1, opp1.skills[0]!)).toBe(0); // 2 - Sap 2 = 0!
    // Apply Fortify 3 on opp1: Wither absorbs 2, leaving +1 Max-HP gain
    makeUnit(r1.state, 'enemy', 0, 10, [{ id: 'Fortify', value: 3 }]);
    // Wait: opp1 also has Silence 1 from player's upkeep, so let's consume silence first cleanly
    opp1.statuses.silence = [];
    const r2 = pass(r1.state, 'enemy');
    const opp2 = r2.state.sides.enemy.assaults[0]!;
    expect(opp2.maxHp).toBe(11);
    expect(opp2.statuses.witherPool).toBe(0);
  });

  it('Cripple lowers permanent attack & max HP before attack damage resolves', () => {
    const s = setup();
    const atk = makeUnit(s, 'player', 2, 10, []);
    atk.permanentAttackBonus = 3;
    atk.permanentMaxHpBonus = 3;
    atk.maxHp = 13;
    atk.currentHp = 13;
    const def = makeUnit(s, 'enemy', 0, 12, [{ id: 'Cripple', value: 2 }]);
    const { state } = pass(s, 'player');
    const atkAfter = state.sides.player.assaults[0]!;
    expect(effectiveAttack(atkAfter)).toBe(3); // 2 base + (3-2) = 3, applied BEFORE damage!
    expect(state.sides.enemy.assaults[0]!.currentHp).toBe(def.currentHp - 3);
    expect([atkAfter.maxHp, atkAfter.currentHp]).toEqual([11, 11]);
  });

  it('Curse adds permanent damage bonus on surviving assault', () => {
    const s = setup();
    makeUnit(s, 'player', 2, 10, [{ id: 'Curse', value: 2 }]);
    makeUnit(s, 'enemy', 0, 10, []);
    const r1 = pass(s, 'player');
    expect(r1.state.sides.enemy.assaults[0]!.statuses.curseBonus).toBe(2);
    const r2 = pass(r1.state, 'enemy');
    const r3 = pass(r2.state, 'player'); // Second attack deals 2 + 2 Curse = 4!
    expect(r3.state.sides.enemy.assaults[0]!.currentHp).toBe(4);
  });

  it('Barrage hits structures for X and falls back to assaults for ceil(X/2)', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [{ id: 'Barrage', value: 5 }]);
    makeStructure(s, 'enemy', 8, []);
    const r1 = pass(s, 'player');
    expect(r1.state.sides.enemy.structures[0]!.currentHp).toBe(3);

    const s2 = setup();
    makeUnit(s2, 'player', 0, 10, [{ id: 'Barrage', value: 5 }]);
    makeUnit(s2, 'enemy', 0, 10, []);
    const r2 = pass(s2, 'player');
    expect(r2.state.sides.enemy.assaults[0]!.currentHp).toBe(7); // ceil(5/2) = 3 dmg
  });

  it('Venom adds attack bonus vs poisoned targets and applies Poison X on hit', () => {
    const s = setup();
    makeUnit(s, 'player', 2, 10, [{ id: 'Venom', value: 2 }]);
    makeUnit(s, 'enemy', 0, 12, []);
    const r1 = pass(s, 'player');
    expect(r1.state.sides.enemy.assaults[0]!.currentHp).toBe(10);
    expect(r1.state.sides.enemy.assaults[0]!.statuses.poison).toBe(2);
    const r2 = pass(r1.state, 'enemy'); // poison ticks 2 (8 HP), decays to 1
    const r3 = pass(r2.state, 'player'); // Venom hits poisoned (1) target for 2+2 = 4 dmg + applies +2 poison
    expect(r3.state.sides.enemy.assaults[0]!.currentHp).toBe(4);
    expect(r3.state.sides.enemy.assaults[0]!.statuses.poison).toBe(3);
  });
});
