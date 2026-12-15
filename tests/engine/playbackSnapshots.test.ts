import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { playTurn } from '@/engine/battleEngine';
import { createCardInstance } from '@/engine/cardInstance';
import type {
  BattleCardInstance,
  BattleState,
  MainCardDefinition,
  PlayerSide,
  SkillDefinition,
} from '@/engine/types';
import { registry, start } from './helpers';

function makeEmptyState(): BattleState {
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
  skills: SkillDefinition[]
): BattleCardInstance {
  const def = CARD_CATALOG_BY_ID['ib_01'] as MainCardDefinition;
  const inst = createCardInstance(s, side, def, 'single', 1);
  inst.currentDelay = 0;
  inst.baseAttack = attack;
  inst.baseMaxHp = hp;
  inst.maxHp = hp;
  inst.currentHp = hp;
  inst.skills = skills;
  s.sides[side].assaults.push(inst);
  return inst;
}

describe('playTurn eventSnapshots (B11)', () => {
  it('omits eventSnapshots by default and records one snapshot per event when enabled', () => {
    const s = start({}, 11);
    const defaultRes = playTurn(s, { type: 'PLAY_CARD', side: 'player', handIndex: 0 }, registry, CARD_CATALOG_BY_ID);
    expect(defaultRes.eventSnapshots).toBeUndefined();

    const snapRes = playTurn(
      s,
      { type: 'PLAY_CARD', side: 'player', handIndex: 0 },
      registry,
      CARD_CATALOG_BY_ID,
      { recordSnapshots: true }
    );
    expect(snapRes.eventSnapshots).toBeDefined();
    expect(snapRes.eventSnapshots).toHaveLength(snapRes.events.length);
  });

  it('applies slot-0 attack damage before later slot-1 Barrage damage across snapshots', () => {
    const s = makeEmptyState();
    const attackerLeft = makeUnit(s, 'player', 4, 10, []);
    const attackerRight = makeUnit(s, 'player', 2, 10, [{ id: 'Barrage', value: 6 }]);
    const defenderLeft = makeUnit(s, 'enemy', 0, 10, []);

    const res = playTurn(
      s,
      { type: 'PASS_EMPTY_HAND', side: 'player' },
      registry,
      CARD_CATALOG_BY_ID,
      { recordSnapshots: true }
    );
    const snaps = res.eventSnapshots!;
    expect(snaps).toHaveLength(res.events.length);

    const findIdx = (pred: (e: (typeof res.events)[number]) => boolean) =>
      res.events.findIndex(pred);

    const leftAttackDeclIdx = findIdx(
      (e) => e.type === 'ATTACK_DECLARED' && e.attackerId === attackerLeft.instanceId
    );
    const leftAttackDmgIdx = findIdx(
      (e) =>
        e.type === 'DAMAGE_DEALT' &&
        e.sourceId === attackerLeft.instanceId &&
        e.targetId === defenderLeft.instanceId
    );
    const barrageSkillIdx = findIdx(
      (e) =>
        e.type === 'SKILL_ACTIVATED' &&
        e.sourceId === attackerRight.instanceId &&
        e.skillId === 'Barrage'
    );
    const barrageDmgIdx = findIdx(
      (e) =>
        e.type === 'DAMAGE_DEALT' &&
        e.sourceId === attackerRight.instanceId &&
        e.skillId === 'Barrage' &&
        e.targetId === defenderLeft.instanceId
    );

    expect(leftAttackDeclIdx).toBeGreaterThanOrEqual(0);
    expect(leftAttackDmgIdx).toBeGreaterThan(leftAttackDeclIdx);
    expect(barrageSkillIdx).toBeGreaterThan(leftAttackDmgIdx);
    expect(barrageDmgIdx).toBeGreaterThan(barrageSkillIdx);

    const hpAt = (idx: number) =>
      snaps[idx]!.sides.enemy.assaults.find((c) => c.instanceId === defenderLeft.instanceId)!.currentHp;

    // Before slot 0 damage lands: defender still at full 10 HP
    expect(hpAt(leftAttackDeclIdx)).toBe(10);
    // After slot 0 attack lands (4 dmg), Barrage has NOT hit yet: defender at 6 HP
    expect(hpAt(leftAttackDmgIdx)).toBe(6);
    // When slot 1 activates Barrage, defender is still at 6 HP
    expect(hpAt(barrageSkillIdx)).toBe(6);
    // When Barrage damage lands (ceil(6/2) = 3 dmg against assault): defender drops to 3 HP
    expect(hpAt(barrageDmgIdx)).toBe(3);
  });

  it('preserves pre-death slot on DAMAGE_DEALT and CARD_DESTROYED, then compacts on FIELD_COMPACTED', () => {
    const s = makeEmptyState();
    const attacker = makeUnit(s, 'player', 10, 10, []);
    const dyingTarget = makeUnit(s, 'enemy', 0, 5, []);
    const survivingRight = makeUnit(s, 'enemy', 0, 12, []);

    const res = playTurn(
      s,
      { type: 'PASS_EMPTY_HAND', side: 'player' },
      registry,
      CARD_CATALOG_BY_ID,
      { recordSnapshots: true }
    );
    const snaps = res.eventSnapshots!;

    const dmgIdx = res.events.findIndex(
      (e) => e.type === 'DAMAGE_DEALT' && e.sourceId === attacker.instanceId && e.targetId === dyingTarget.instanceId
    );
    const destroyedIdx = res.events.findIndex(
      (e) => e.type === 'CARD_DESTROYED' && e.instanceId === dyingTarget.instanceId
    );
    const compactedIdx = res.events.findIndex(
      (e) => e.type === 'FIELD_COMPACTED' && e.side === 'enemy' && e.zone === 'assault'
    );

    expect(dmgIdx).toBeGreaterThanOrEqual(0);
    expect(destroyedIdx).toBeGreaterThan(dmgIdx);
    expect(compactedIdx).toBeGreaterThan(destroyedIdx);

    // At DAMAGE_DEALT and CARD_DESTROYED, dyingTarget is still in slot 0 with <= 0 HP
    expect(snaps[dmgIdx]!.sides.enemy.assaults.map((c) => c.instanceId)).toEqual([
      dyingTarget.instanceId,
      survivingRight.instanceId,
    ]);
    expect(snaps[destroyedIdx]!.sides.enemy.assaults[0]!.currentHp).toBeLessThanOrEqual(0);

    // At FIELD_COMPACTED, dyingTarget is removed and survivingRight shifted to slot 0
    expect(snaps[compactedIdx]!.sides.enemy.assaults.map((c) => c.instanceId)).toEqual([
      survivingRight.instanceId,
    ]);
  });

  it('keeps Absorb pool intact on ATTACK_DECLARED and decrements it on DAMAGE_DEALT', () => {
    const s = makeEmptyState();
    const attacker = makeUnit(s, 'player', 5, 10, []);
    const defender = makeUnit(s, 'enemy', 0, 10, [{ id: 'Absorb', value: 3 }]);
    defender.statuses.absorbRemaining = 3;

    const res = playTurn(
      s,
      { type: 'PASS_EMPTY_HAND', side: 'player' },
      registry,
      CARD_CATALOG_BY_ID,
      { recordSnapshots: true }
    );
    const snaps = res.eventSnapshots!;

    const declIdx = res.events.findIndex(
      (e) => e.type === 'ATTACK_DECLARED' && e.attackerId === attacker.instanceId
    );
    const dmgIdx = res.events.findIndex(
      (e) => e.type === 'DAMAGE_DEALT' && e.targetId === defender.instanceId
    );

    expect(declIdx).toBeGreaterThanOrEqual(0);
    expect(dmgIdx).toBeGreaterThan(declIdx);

    const defAtDecl = snaps[declIdx]!.sides.enemy.assaults[0]!;
    const defAtDmg = snaps[dmgIdx]!.sides.enemy.assaults[0]!;
    expect(defAtDecl.statuses.absorbRemaining).toBe(3);
    expect(defAtDecl.currentHp).toBe(10);
    expect(defAtDmg.statuses.absorbRemaining).toBe(0);
    expect(defAtDmg.currentHp).toBe(8);
  });
});
