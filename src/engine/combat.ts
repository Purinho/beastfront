import { createCardInstance } from './cardInstance';
import {
  effectiveAttack,
  hasSkill,
  opponent,
  skillValue,
  sumAmounts,
} from './stats';
import type {
  AttackModifyContext,
  AttackReactionContext,
  BattleCardInstance,
  BattleEvent,
  BattleEventPayload,
  BattleState,
  CardDefinition,
  DamageContext,
  PlayerSide,
  SkillDefinition,
  SkillExecutionContext,
  SkillId,
  SkillRegistry,
} from './types';

export interface Runtime {
  state: BattleState;
  registry: SkillRegistry;
  catalogById: Readonly<Record<string, CardDefinition>>;
  events: BattleEvent[];
  snapshots?: BattleState[];
  seq: number;
  resolvingDeaths?: boolean;
}

export function emit(rt: Runtime, payload: BattleEventPayload): void {
  if (!rt.state.config.recordEvents) return;
  rt.events.push({ seq: rt.seq++, turnNumber: rt.state.turnNumber, ...payload } as BattleEvent);
  if (rt.snapshots) {
    rt.snapshots.push(structuredClone(rt.state));
  }
}

export function endMatch(
  rt: Runtime,
  winner: PlayerSide | 'draw',
  reason: 'commander_defeated' | 'stalemate_limit' | 'surrender'
): void {
  if (rt.state.winner !== null) return;
  rt.state.winner = winner;
  rt.state.endReason = reason;
  emit(rt, {
    type: 'MATCH_ENDED',
    winner,
    reason,
    playerPlayedTurns: rt.state.sides.player.playedTurns,
  });
}

function checkCommanders(rt: Runtime): void {
  if (rt.state.winner !== null) return;
  const playerDead = rt.state.sides.player.commander.currentHp <= 0;
  const enemyDead = rt.state.sides.enemy.commander.currentHp <= 0;
  if (!playerDead && !enemyDead) return;
  const winner: PlayerSide | 'draw' =
    playerDead && enemyDead ? opponent(rt.state.activeSide) : playerDead ? 'enemy' : 'player';
  endMatch(rt, winner, 'commander_defeated');
}

function triggerOf(rt: Runtime, def: SkillDefinition): string | undefined {
  return def.trigger ?? rt.registry.get(def.id)?.defaultTrigger;
}

/** Atomic death resolution: destroy, on-death skills, Vengeance (pre-compaction), compaction, commander check. */
export function resolveDeaths(rt: Runtime): void {
  if (rt.resolvingDeaths) return;
  rt.resolvingDeaths = true;
  try {
    for (let guard = 0; guard < 50; guard++) {
      const dead: Array<{ card: BattleCardInstance; side: PlayerSide; zone: 'assault' | 'structure'; slot: number }> = [];
      for (const side of ['player', 'enemy'] as const) {
        const s = rt.state.sides[side];
        s.assaults.forEach((c, i) => {
          if (c.currentHp <= 0) dead.push({ card: c, side, zone: 'assault', slot: i });
        });
        s.structures.forEach((c, i) => {
          if (c.currentHp <= 0) dead.push({ card: c, side, zone: 'structure', slot: i });
        });
      }
      if (dead.length === 0) break;

      const deadIds = new Set(dead.map((d) => d.card.instanceId));
      for (const d of dead) {
        emit(rt, { type: 'CARD_DESTROYED', side: d.side, instanceId: d.card.instanceId, zone: d.card.type, slotIndex: d.slot });
      }
      const ctx = makeCtx(rt);
      for (const d of dead) {
        for (const def of d.card.skills) {
          const handler = rt.registry.get(def.id);
          if (triggerOf(rt, def) === 'onDeath') {
            (handler?.onDeath ?? handler?.onActivate)?.(ctx, d.card, def);
          }
        }
      }

      // Vengeance (onAllyDeath): pre-compaction adjacency, before removal/compaction; dead allies in the same batch do not trigger
      for (const d of dead) {
        if (d.zone !== 'assault') continue;
        const sideAssaults = rt.state.sides[d.side].assaults;
        sideAssaults.forEach((ally, allySlot) => {
          if (deadIds.has(ally.instanceId) || ally.currentHp <= 0) return;
          const adjacent = Math.abs(allySlot - d.slot) === 1;
          for (const def of ally.skills) {
            rt.registry.get(def.id)?.onAllyDeath?.(ctx, ally, d.card, def, adjacent);
          }
        });
      }

      const touched = new Set<string>();
      for (const d of dead) touched.add(`${d.side}:${d.zone}`);
      for (const key of touched) {
        const [side, zone] = key.split(':') as [PlayerSide, 'assault' | 'structure'];
        const s = rt.state.sides[side];
        if (zone === 'assault') s.assaults = s.assaults.filter((c) => !deadIds.has(c.instanceId));
        else s.structures = s.structures.filter((c) => !deadIds.has(c.instanceId));
        const list = zone === 'assault' ? s.assaults : s.structures;
        emit(rt, { type: 'FIELD_COMPACTED', side, zone, orderedInstanceIds: list.map((c) => c.instanceId) });
      }
    }
    checkCommanders(rt);
  } finally {
    rt.resolvingDeaths = false;
  }
}

export function makeCtx(rt: Runtime): SkillExecutionContext {
  return {
    state: rt.state,
    catalogById: rt.catalogById,
    registry: rt.registry,
    emit: (e) => emit(rt, e),
    dealSkillDamage: (source, target, rawAmount, skillId, options) =>
      dealSkillDamage(rt, source, target, rawAmount, skillId, options),
    applyHeal: (source, target, amount, cause) => applyHeal(rt, source, target, amount, cause),
    summonCard: (source, definitionId) => summonCard(rt, source, definitionId),
    destroyIfDead: (target) => {
      resolveDeaths(rt);
      return target.currentHp <= 0;
    },
  };
}

function causeOf(skillId: SkillId): 'skill' | 'counter' | 'cleave' {
  if (skillId === 'Counter') return 'counter';
  if (skillId === 'Cleave') return 'cleave';
  return 'skill';
}

export function dealSkillDamage(
  rt: Runtime,
  source: BattleCardInstance,
  target: BattleCardInstance,
  rawAmount: number,
  skillId: SkillId,
  options?: { bypassWard?: boolean }
): number {
  const st = target.statuses;
  const raw = rawAmount + (target.type === 'assault' ? sumAmounts(st.enfeeble) : 0);
  const prot =
    options?.bypassWard === true
      ? 0
      : Math.max(0, sumAmounts(st.ward) + sumAmounts(st.barrierWard) - st.acidDebuff);
  const afterProt = Math.max(0, raw - prot);
  const absorbed = Math.min(st.absorbRemaining, afterProt);
  st.absorbRemaining -= absorbed;
  const final = afterProt - absorbed;
  target.currentHp -= final;
  emit(rt, {
    type: 'DAMAGE_DEALT',
    sourceId: source.instanceId,
    targetId: target.instanceId,
    cause: causeOf(skillId),
    skillId,
    rawAmount: raw,
    blockedByArmor: 0,
    blockedByWard: Math.min(prot, raw),
    blockedByAbsorb: absorbed,
    pierced: 0,
    finalAmount: final,
    remainingHp: Math.max(0, target.currentHp),
  });
  if (final > 0 && target.currentHp > 0 && skillId !== 'Counter') {
    const rctx: AttackReactionContext = { ...makeCtx(rt), effectiveAttack: 0, finalDamage: final };
    for (const def of target.skills) {
      if (def.id === 'Barrier') {
        rt.registry.get('Barrier')?.onAttacked?.(rctx, target, source, def);
      }
    }
  }
  return final;
}

export function applyHeal(
  rt: Runtime,
  source: BattleCardInstance,
  target: BattleCardInstance,
  amount: number,
  cause: 'heal' | 'feast' | 'mend' | 'refresh'
): number {
  const missing = Math.max(0, target.maxHp - target.currentHp);
  const attempted = Math.min(amount, missing);
  const blocked = Math.min(target.statuses.witherPool, attempted);
  target.statuses.witherPool -= blocked;
  const healed = attempted - blocked;
  target.currentHp += healed;
  emit(rt, {
    type: 'HEAL_APPLIED',
    sourceId: source.instanceId,
    targetId: target.instanceId,
    cause,
    amount: healed,
    blockedByWither: blocked,
    newHp: target.currentHp,
    maxHp: target.maxHp,
  });
  return healed;
}

export function summonCard(
  rt: Runtime,
  source: BattleCardInstance,
  definitionId: string
): BattleCardInstance | null {
  const def = rt.catalogById[definitionId];
  if (!def || def.type === 'commander') return null;
  const side = rt.state.sides[source.owner];
  if (def.type === 'assault' && side.assaults.length >= 10) return null;
  const inst = createCardInstance(rt.state, source.owner, def, source.fusionTier, 1);
  inst.summonedThisTurn = true;
  const list = def.type === 'assault' ? side.assaults : side.structures;
  list.push(inst);
  emit(rt, {
    type: 'CARD_SUMMONED',
    side: source.owner,
    sourceId: source.instanceId,
    instanceId: inst.instanceId,
    definitionId,
    zone: def.type,
    slotIndex: list.length - 1,
    delay: inst.currentDelay,
  });
  return inst;
}

/** Complete 9-step attack & reaction pipeline (docs/09 §1.3). */
export function performAttack(rt: Runtime, attacker: BattleCardInstance): void {
  const state = rt.state;
  let eff = effectiveAttack(attacker);
  if (eff <= 0 || attacker.currentHp <= 0) return;
  const own = state.sides[attacker.owner];
  const foe = state.sides[opponent(attacker.owner)];
  const slot = own.assaults.indexOf(attacker);
  const direct = slot >= 0 ? foe.assaults[slot] : undefined;
  let target: BattleCardInstance;
  let redirected = false;
  let leftNeighborId: string | undefined;
  let rightNeighborId: string | undefined;
  if (direct && direct.currentHp > 0) {
    target = direct;
    leftNeighborId = foe.assaults[slot - 1]?.instanceId;
    rightNeighborId = foe.assaults[slot + 1]?.instanceId;
  } else {
    const wall = foe.structures.find((s) => s.currentHp > 0 && hasSkill(s, 'Wall'));
    if (wall) {
      target = wall;
      redirected = true;
    } else {
      target = foe.commander;
    }
  }

  // Step 1: Cripple (before being attacked — adjusts permanent Attack & Max HP before damage)
  const bctx = makeCtx(rt);
  for (const def of target.skills) {
    rt.registry.get(def.id)?.onBeforeAttacked?.(bctx, target, attacker, def);
  }
  eff = effectiveAttack(attacker);

  const mctx: AttackModifyContext = { ...makeCtx(rt), extraAttackDamage: 0, extraPierce: 0 };
  for (const def of attacker.skills) {
    rt.registry.get(def.id)?.onAttackModify?.(mctx, attacker, target, def);
  }

  const st = target.statuses;
  const armor = target.type === 'assault' ? skillValue(target, 'Armor') : 0;
  const totalProt = armor + sumAmounts(st.ward) + sumAmounts(st.barrierWard);
  const effProt = Math.max(0, totalProt - st.acidDebuff - mctx.extraPierce);
  const raw = eff + mctx.extraAttackDamage + sumAmounts(st.enfeeble) + st.curseBonus;
  const afterProt = Math.max(0, raw - effProt);
  const absorbed = Math.min(st.absorbRemaining, afterProt);
  const final = afterProt - absorbed;
  const blockedTotal = raw - afterProt;
  const blockedByArmor = Math.min(armor, blockedTotal);

  // Step 2: Attack declaration, damage dealt, atomic death resolution
  emit(rt, {
    type: 'ATTACK_DECLARED',
    attackerId: attacker.instanceId,
    originalTargetId: redirected ? foe.commander.instanceId : target.instanceId,
    actualTargetId: target.instanceId,
    redirectedByWall: redirected,
    effectiveAttack: eff,
  });
  attacker.hasAttackedThisTurn = true;
  st.absorbRemaining -= absorbed;
  target.currentHp -= final;
  emit(rt, {
    type: 'DAMAGE_DEALT',
    sourceId: attacker.instanceId,
    targetId: target.instanceId,
    cause: 'attack',
    skillId: null,
    rawAmount: raw,
    blockedByArmor,
    blockedByWard: blockedTotal - blockedByArmor,
    blockedByAbsorb: absorbed,
    pierced: Math.min(mctx.extraPierce, totalProt),
    finalAmount: final,
    remainingHp: Math.max(0, target.currentHp),
  });
  if (target.currentHp <= 0) resolveDeaths(rt);
  if (state.winner !== null) return;

  // Steps 3-5: Defender Counter -> Barrier -> Poison
  const rctx: AttackReactionContext = { ...makeCtx(rt), effectiveAttack: eff, finalDamage: final };
  for (const stage of ['Counter', 'Barrier', 'Poison'] as const) {
    for (const def of target.skills) {
      if (def.id !== stage) continue;
      rt.registry.get(def.id)?.onAttacked?.(rctx, target, attacker, def);
      if (state.winner !== null || attacker.currentHp <= 0) return;
    }
  }

  // Step 6: Attacker On-Damage-Dealt (Feast, Berserk, Venom) if final > 0 and attacker survived Counter
  if (final > 0 && attacker.currentHp > 0) {
    const dctx: DamageContext = { ...makeCtx(rt), finalDamage: final, cause: 'attack' };
    for (const def of attacker.skills) {
      rt.registry.get(def.id)?.onDamageDealt?.(dctx, attacker, target, def);
      if (state.winner !== null || attacker.currentHp <= 0) return;
    }
  }

  // Step 7: Defender Acid (after Berserk; triggers even on 0 damage per F9.2)
  for (const def of target.skills) {
    if (def.id !== 'Acid') continue;
    rt.registry.get('Acid')?.onAttacked?.(rctx, target, attacker, def);
    if (state.winner !== null || attacker.currentHp <= 0) return;
  }

  // Step 8: Attacker post-attack skills against Assaults (Cleave, Curse — even at 0 damage)
  if (target.type === 'assault' && attacker.currentHp > 0) {
    const actx: AttackReactionContext = {
      ...makeCtx(rt),
      effectiveAttack: eff,
      finalDamage: final,
      ...(leftNeighborId !== undefined ? { leftNeighborId } : {}),
      ...(rightNeighborId !== undefined ? { rightNeighborId } : {}),
    };
    for (const def of attacker.skills) {
      rt.registry.get(def.id)?.onAttack?.(actx, attacker, target, def);
      if (state.winner !== null || attacker.currentHp <= 0) return;
    }
  }
}
