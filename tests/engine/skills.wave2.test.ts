import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { createCardInstance } from '@/engine/cardInstance';
import { effectiveAttack } from '@/engine/stats';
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
  const s = start({}, 42);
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

function makeUnit(
  s: BattleState,
  side: PlayerSide,
  attack: number,
  hp: number,
  skills: SkillDefinition[],
  faction: BattleCardInstance['faction'] = 'ironburrow'
): BattleCardInstance {
  const inst = place(s, side, 'ib_01', hp);
  inst.faction = faction;
  inst.baseAttack = attack;
  inst.baseMaxHp = hp;
  inst.maxHp = hp;
  inst.currentHp = hp;
  inst.skills = skills;
  return inst;
}

function pass(s: BattleState, side: PlayerSide = s.activeSide): { state: BattleState; events: BattleEvent[] } {
  const r = step(s, { type: 'PASS_EMPTY_HAND', side });
  return { state: r.nextState, events: r.events };
}

describe('wave-2 skills', () => {
  it('Enfeeble increases both skill and attack damage and expires at end of turn', () => {
    const s = setup();
    makeUnit(s, 'player', 2, 10, [{ id: 'Enfeeble', value: 2 }, { id: 'Strike', value: 1 }]);
    const enemy = makeUnit(s, 'enemy', 0, 12, []);
    const { state } = pass(s);
    // Strike (1+2=3) + Attack (2+2=4) = 7 total damage
    const after = state.sides.enemy.assaults[0]!;
    expect(after.currentHp).toBe(enemy.currentHp - 7);
    expect(after.statuses.enfeeble).toHaveLength(0);
  });

  it('Weaken lowers enemy effective attack for its upcoming turn', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [{ id: 'Weaken', value: 2 }]);
    const foe = makeUnit(s, 'enemy', 3, 10, []);
    const r1 = pass(s, 'player');
    expect(effectiveAttack(r1.state.sides.enemy.assaults[0]!)).toBe(1);
    const r2 = pass(r1.state, 'enemy');
    expect(r2.state.sides.player.assaults[0]!.currentHp).toBe(9);
    expect(effectiveAttack(r2.state.sides.enemy.assaults[0]!)).toBe(foe.baseAttack);
  });

  it('Snare prevents enemy activation and attack on its next turn and starts cooldown', () => {
    const s = setup();
    const snarer = makeUnit(s, 'player', 0, 10, [{ id: 'Snare', cooldown: 2 }]);
    makeUnit(s, 'enemy', 4, 10, [{ id: 'Strike', value: 3 }]);
    const r1 = pass(s, 'player');
    expect(r1.state.sides.player.assaults.find((c) => c.instanceId === snarer.instanceId)!.skillCooldowns['Snare']).toBe(2);
    const r2 = pass(r1.state, 'enemy');
    expect(r2.state.sides.player.assaults[0]!.currentHp).toBe(10);
    expect(r2.state.sides.player.commander.currentHp).toBe(s.sides.player.commander.currentHp);
  });

  it('Acid (F9.2) triggers even at 0 attack damage and decays only when not attacking', () => {
    const s = setup();
    const atk = makeUnit(s, 'player', 2, 10, [{ id: 'Ward', value: 1 }]);
    makeUnit(s, 'enemy', 0, 10, [{ id: 'Armor', value: 5 }, { id: 'Acid', value: 2 }]);
    const r1 = pass(s, 'player');
    // 2 dmg vs Armor 5 => finalDamage = 0, but effectiveAttack > 0 so Acid still applies
    const atkAfter = r1.state.sides.player.assaults.find((c) => c.instanceId === atk.instanceId)!;
    expect(atkAfter.statuses.acidDebuff).toBe(2);
    expect(effectiveAttack(atkAfter)).toBe(0);
    // Next player turn: effectiveAttack is 0 -> hasAttackedThisTurn = false -> Acid clears at turn end
    const r2 = pass(r1.state, 'enemy');
    const r3 = pass(r2.state, 'player');
    const atkFinal = r3.state.sides.player.assaults.find((c) => c.instanceId === atk.instanceId)!;
    expect(atkFinal.statuses.acidDebuff).toBe(0);
    expect(effectiveAttack(atkFinal)).toBe(2);
  });

  it('Berserk permanently boosts attack on positive damage dealt', () => {
    const s = setup();
    const zerk = makeUnit(s, 'player', 2, 10, [{ id: 'Berserk', value: 3 }]);
    makeUnit(s, 'enemy', 0, 10, []);
    const r1 = pass(s, 'player');
    const z1 = r1.state.sides.player.assaults.find((c) => c.instanceId === zerk.instanceId)!;
    expect(z1.permanentAttackBonus).toBe(3);
    expect(effectiveAttack(z1)).toBe(5);
  });

  it('Cleave hits pre-attack neighbors even if center dies and Evade does not block it', () => {
    const s = setup();
    makeUnit(s, 'player', 5, 10, [{ id: 'Cleave', value: 2 }]);
    makeUnit(s, 'enemy', 0, 10, [{ id: 'Evade', value: 1 }]); // left? wait slot mismatch!
    // Replace enemies so attacker in slot 1 hits center (slot 1) and cleaves slot 0 & slot 2:
    s.sides.player.assaults = [];
    s.sides.enemy.assaults = [];
    makeUnit(s, 'player', 0, 10, []); // slot 0 ally
    makeUnit(s, 'player', 5, 10, [{ id: 'Cleave', value: 2 }]); // slot 1 cleaver
    const left = makeUnit(s, 'enemy', 0, 6, [{ id: 'Evade', value: 1 }]); // slot 0
    makeUnit(s, 'enemy', 0, 4, []); // slot 1 center (dies on 5 attack!)
    const right = makeUnit(s, 'enemy', 0, 6, [{ id: 'Armor', value: 4 }]); // slot 2
    const { state } = pass(s, 'player');
    expect(state.sides.enemy.assaults).toHaveLength(2);
    expect(state.sides.enemy.assaults.find((c) => c.instanceId === left.instanceId)!.currentHp).toBe(4);
    expect(state.sides.enemy.assaults.find((c) => c.instanceId === right.instanceId)!.currentHp).toBe(4);
  });

  it('Frenzy activates and attacks twice respecting cooldown without double Defiance', () => {
    const s = setup();
    const fl = makeUnit(s, 'player', 2, 12, [
      { id: 'Defiance', value: 2 },
      { id: 'Strike', value: 1 },
      { id: 'Frenzy', cooldown: 2 },
    ]);
    const enemy = makeUnit(s, 'enemy', 5, 20, []);
    const { state, events } = pass(s, 'player');
    const flAfter = state.sides.player.assaults.find((c) => c.instanceId === fl.instanceId)!;
    // Defiance triggered once (+2 -> atk 4). Strikes twice (1+1=2) + attacks twice (4+4=8) = 10 total dmg
    expect(flAfter.permanentAttackBonus).toBe(2);
    expect(flAfter.skillCooldowns['Frenzy']).toBe(2);
    expect(state.sides.enemy.assaults[0]!.currentHp).toBe(enemy.currentHp - 10);
    expect(events.filter((e) => e.type === 'CARD_ACTIVATION_STARTED' && e.instanceId === fl.instanceId && e.isFrenzy)).toHaveLength(1);
  });

  it('Pack boosts attack per same-faction ally; Mend and Fortify affect only direct neighbors', () => {
    const s = setup();
    const left = makeUnit(s, 'player', 1, 8, [], 'suncrest');
    left.currentHp = 5;
    const mid = makeUnit(s, 'player', 3, 10, [{ id: 'Pack', value: 2 }, { id: 'Mend', value: 2 }, { id: 'Fortify', value: 2 }], 'suncrest');
    mid.currentHp = 6; // self should NOT be healed/fortified by Mend/Fortify
    const right = makeUnit(s, 'player', 1, 8, [], 'primordial'); // primordial counts for Pack!
    right.currentHp = 6;
    const { state, events } = pass(s, 'player');
    const [lAfter, mAfter, rAfter] = state.sides.player.assaults;
    expect(lAfter!.currentHp).toBe(9); // +2 heal (7) +2 fortify (9/10)
    expect(lAfter!.maxHp).toBe(10);
    expect(mAfter!.currentHp).toBe(6); // unchanged!
    expect(mAfter!.maxHp).toBe(10);
    expect(rAfter!.currentHp).toBe(10); // +2 heal (8) +2 fortify (10/10)
    // Mid hit enemy commander: 3 base + 2*2 Pack = 7 damage
    const midAtk = events.find((e) => e.type === 'DAMAGE_DEALT' && e.sourceId === mid.instanceId && e.cause === 'attack');
    expect(midAtk && midAtk.type === 'DAMAGE_DEALT' ? midAtk.finalAmount : -1).toBe(7);
  });

  it('Evade negates enemy Strike before damage', () => {
    const s = setup();
    makeUnit(s, 'player', 0, 10, [{ id: 'Strike', value: 5 }]);
    const evader = makeUnit(s, 'enemy', 0, 10, [{ id: 'Evade', value: 1 }]);
    evader.statuses.evadeRemaining = 1;
    const { state, events } = pass(s, 'player');
    expect(state.sides.enemy.assaults[0]!.currentHp).toBe(evader.currentHp);
    expect(events.some((e) => e.type === 'SKILL_NEGATED' && e.reason === 'evade')).toBe(true);
  });
});
