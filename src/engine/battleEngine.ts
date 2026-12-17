import { createCardInstance } from './cardInstance';
import {
  emit,
  endMatch,
  makeCtx,
  performAttack,
  resolveDeaths,
  type Runtime,
} from './combat';
import { createSeed, shuffleInPlace } from './rng';
import { applyPermanentStatChange } from './skills/targeted';
import { createEmptyStatuses, effectiveAttack, hasSkill, isSnared, opponent, skillValue } from './stats';
import type {
  BattleAction,
  BattleCardInstance,
  BattleConfig,
  BattleEvent,
  BattlegroundEffect,
  BattleInitOptions,
  BattleState,
  BattleStatusKind,
  CardDefinition,
  DeckCardRef,
  DeckDefinition,
  PlayerSide,
  PlayTurnOptions,
  SideState,
  SkillExecutionContext,
  SkillRegistry,
  TurnResult,
} from './types';

export const DEFAULT_BATTLE_CONFIG: BattleConfig = {
  mode: 'standard',
  stalemateRule: 'draw',
  maxTurns: 50,
  recordEvents: true,
  bges: [],
};

export function cloneBattleState(state: BattleState): BattleState {
  return structuredClone(state);
}

export function getLegalActions(state: BattleState, side: PlayerSide): BattleAction[] {
  if (state.winner !== null || state.activeSide !== side) return [];
  const hand = state.sides[side].hand;
  if (hand.length === 0) return [{ type: 'PASS_EMPTY_HAND', side }];
  return hand.map((_, handIndex) => ({ type: 'PLAY_CARD', side, handIndex }));
}

function buildSide(
  state: BattleState,
  owner: PlayerSide,
  deck: DeckDefinition,
  catalogById: Readonly<Record<string, CardDefinition>>
): SideState {
  const cmdDef = catalogById[deck.commanderId];
  if (!cmdDef || cmdDef.type !== 'commander') throw new Error(`Unknown commander ${deck.commanderId}`);
  const commander = createCardInstance(state, owner, cmdDef, null, deck.commanderLevel);
  const cards: BattleCardInstance[] = deck.cards.map((ref) => {
    const def = catalogById[ref.definitionId];
    if (!def || def.type === 'commander') throw new Error(`Unknown card ${ref.definitionId}`);
    return createCardInstance(state, owner, def, ref.fusionTier, ref.level);
  });
  return { commander, assaults: [], structures: [], hand: [], deck: cards, playedTurns: 0 };
}

function draw(rt: Runtime, side: PlayerSide): void {
  const s = rt.state.sides[side];
  const card = s.deck.shift();
  if (!card) return;
  s.hand.push(card);
  emit(rt, { type: 'CARD_DRAWN', side, instanceId: card.instanceId, definitionId: card.definitionId, remainingDeckCount: s.deck.length });
}

export function initBattle(
  playerDeck: DeckDefinition,
  enemyDeck: DeckDefinition,
  seed: number,
  config: BattleConfig,
  catalogById: Readonly<Record<string, CardDefinition>>,
  options?: BattleInitOptions
): { state: BattleState; events: BattleEvent[] } {
  const state = {
    turnNumber: 1,
    activeSide: config.mode === 'surge' ? 'enemy' : 'player',
    rngState: createSeed(seed),
    nextInstanceSeq: 1,
    winner: null,
    endReason: null,
    config,
    sides: {} as BattleState['sides'],
  } as BattleState;
  state.sides.player = buildSide(state, 'player', playerDeck, catalogById);
  state.sides.enemy = buildSide(state, 'enemy', enemyDeck, catalogById);

  if (options?.startingPlayerCommanderHp !== undefined) {
    const cmd = state.sides.player.commander;
    cmd.currentHp = Math.max(1, Math.min(cmd.maxHp, Math.floor(options.startingPlayerCommanderHp)));
  }

  if (options?.startingEnemyCommanderHp !== undefined) {
    const cmd = state.sides.enemy.commander;
    cmd.currentHp = Math.max(1, Math.min(cmd.maxHp, Math.floor(options.startingEnemyCommanderHp)));
  }

  if (options?.bonusEnemyCommanderHp && options.bonusEnemyCommanderHp > 0) {
    const bonus = Math.floor(options.bonusEnemyCommanderHp);
    const cmd = state.sides.enemy.commander;
    cmd.baseMaxHp += bonus;
    cmd.maxHp += bonus;
    cmd.currentHp += bonus;
  }

  const placeStartingField = (
    side: PlayerSide,
    refs: readonly DeckCardRef[] | undefined
  ): void => {
    if (!refs || refs.length === 0) return;
    for (const ref of refs) {
      const def = catalogById[ref.definitionId];
      if (!def || def.type === 'commander') continue;
      const inst = createCardInstance(state, side, def, ref.fusionTier, ref.level);
      inst.statuses.evadeRemaining = skillValue(inst, 'Evade');
      inst.statuses.absorbRemaining = skillValue(inst, 'Absorb');
      inst.statuses.reflectRemaining = skillValue(inst, 'Reflect');
      const targetList = inst.type === 'structure' ? state.sides[side].structures : state.sides[side].assaults;
      targetList.push(inst);
    }
  };
  placeStartingField('player', options?.startingPlayerField);
  placeStartingField('enemy', options?.startingEnemyField);

  const rt: Runtime = { state, registry: new Map(), catalogById, events: [], seq: 0 };
  emit(rt, { type: 'MATCH_STARTED', mode: config.mode, startingSide: state.activeSide });
  for (const side of ['player', 'enemy'] as const) {
    const fixedOrder =
      side === 'player' ? options?.fixedPlayerDeckOrder : options?.fixedEnemyDeckOrder;
    if (!fixedOrder) {
      shuffleInPlace(state.sides[side].deck, state);
    }
    for (let i = 0; i < 3; i++) draw(rt, side);
  }
  return { state, events: rt.events };
}

const fieldCards = (s: SideState): BattleCardInstance[] => [...s.structures, ...s.assaults];

function makeBgeCaster(side: PlayerSide, bge: BattlegroundEffect): BattleCardInstance {
  return {
    instanceId: `bge:${bge.id}:${side}`,
    definitionId: bge.id,
    name: bge.name,
    type: 'commander',
    faction: bge.skill.factionFilter ?? 'primordial',
    owner: side,
    fusionTier: null,
    level: 1,
    baseAttack: 0,
    permanentAttackBonus: 0,
    baseMaxHp: 1,
    permanentMaxHpBonus: 0,
    currentHp: 1,
    maxHp: 1,
    currentDelay: 0,
    hasActivatedThisTurn: false,
    hasEverActivated: false,
    defianceEligibleThisTurn: false,
    hasAttackedThisTurn: false,
    summonedThisTurn: false,
    summonUsed: false,
    skillCooldowns: {},
    skills: [bge.skill],
    statuses: createEmptyStatuses(),
  };
}

function runBges(
  rt: Runtime,
  phaseTrigger: 'onTurnStart' | 'onTurnEnd' | 'onPlay',
  activeSide: PlayerSide
): void {
  const bges = rt.state.config.bges;
  if (bges.length === 0) return;

  for (const bge of bges) {
    if (rt.state.winner !== null) return;
    const handler = rt.registry.get(bge.skill.id);
    if (!handler) continue;
    const bgeTrigger = bge.skill.trigger ?? 'onTurnStart';
    if (bgeTrigger !== phaseTrigger) continue;

    const targetSides: readonly PlayerSide[] =
      bge.scope === 'both' ? [activeSide, opponent(activeSide)] : [activeSide];
    const affectedIds = new Set<string>();

    for (const side of targetSides) {
      if (rt.state.winner !== null) break;
      const caster = makeBgeCaster(side, bge);
      const baseCtx = makeCtx(rt);
      const bgeCtx: SkillExecutionContext = {
        ...baseCtx,
        emit: (ev) => {
          if (ev.type === 'SKILL_ACTIVATED') {
            for (const tid of ev.targetIds) affectedIds.add(tid);
          } else if (
            ev.type === 'STATUS_APPLIED' ||
            ev.type === 'HEAL_APPLIED' ||
            ev.type === 'DAMAGE_DEALT' ||
            ev.type === 'STAT_CHANGED'
          ) {
            affectedIds.add(ev.targetId);
          }
          baseCtx.emit(ev);
        },
      };
      if (phaseTrigger === 'onTurnEnd' && handler.onTurnEnd) {
        handler.onTurnEnd(bgeCtx, caster, bge.skill);
      } else if (phaseTrigger === 'onTurnStart' && handler.onTurnStart) {
        handler.onTurnStart(bgeCtx, caster, bge.skill);
      } else {
        handler.onActivate?.(bgeCtx, caster, bge.skill);
      }
    }

    if (affectedIds.size > 0) {
      emit(rt, {
        type: 'BGE_TRIGGERED',
        bgeId: bge.id,
        skillId: bge.skill.id,
        targetIds: [...affectedIds],
      });
    }
  }
}

function upkeep(rt: Runtime, side: PlayerSide): void {
  const s = rt.state.sides[side];
  for (const card of fieldCards(s)) {
    if (card.currentDelay > 0) {
      const old = card.currentDelay;
      card.currentDelay -= 1;
      emit(rt, { type: 'DELAY_DECREASED', side, instanceId: card.instanceId, oldDelay: old, newDelay: card.currentDelay });
    }
    for (const key of Object.keys(card.skillCooldowns) as Array<keyof typeof card.skillCooldowns>) {
      const v = card.skillCooldowns[key];
      if (v !== undefined && v > 0) card.skillCooldowns[key] = v - 1;
    }
    card.statuses.evadeRemaining = skillValue(card, 'Evade');
    card.statuses.absorbRemaining = skillValue(card, 'Absorb');
    card.statuses.reflectRemaining = skillValue(card, 'Reflect');
    const barrierVal = skillValue(card, 'Barrier');
    if (barrierVal > 0) {
      const expiresAfterTurn = rt.state.turnNumber + 1;
      card.statuses.barrierWard.push({ amount: barrierVal, expiresAfterTurn });
      emit(rt, {
        type: 'STATUS_APPLIED',
        sourceId: card.instanceId,
        targetId: card.instanceId,
        status: 'barrier',
        skillId: 'Barrier',
        amount: barrierVal,
        expiresAfterTurn,
      });
    }
  }
  const foe = rt.state.sides[opponent(side)];
  s.assaults.forEach((card, slot) => {
    if (
      card.currentDelay === 0 &&
      !card.hasEverActivated &&
      !isSnared(rt.state, card) &&
      hasSkill(card, 'Defiance')
    ) {
      const opp = foe.assaults[slot];
      if (opp && opp.currentHp > 0 && effectiveAttack(opp) > effectiveAttack(card)) {
        card.defianceEligibleThisTurn = true;
      }
    }
  });
  const ctx = makeCtx(rt);
  for (const card of fieldCards(s)) {
    if (card.currentDelay !== 0 || isSnared(rt.state, card)) continue;
    for (const def of card.skills) rt.registry.get(def.id)?.onTurnStart?.(ctx, card, def);
  }
  runBges(rt, 'onTurnStart', side);
}

function runSkills(rt: Runtime, card: BattleCardInstance, when: 'onActivate' | 'onPlay'): void {
  const ctx = makeCtx(rt);
  for (const def of [...card.skills]) {
    if (card.currentHp <= 0 || rt.state.winner !== null) return;
    const handler = rt.registry.get(def.id);
    if (!handler) continue;
    const trigger = def.trigger ?? handler.defaultTrigger;
    if (trigger !== when) continue;
    if (when === 'onPlay') (handler.onPlay ?? handler.onActivate)?.(ctx, card, def);
    else handler.onActivate?.(ctx, card, def);
  }
}

function playCard(rt: Runtime, side: PlayerSide, handIndex: number): void {
  const s = rt.state.sides[side];
  const [card] = s.hand.splice(handIndex, 1);
  if (!card) return;
  const list = card.type === 'structure' ? s.structures : s.assaults;
  list.push(card);
  card.statuses.evadeRemaining = skillValue(card, 'Evade');
  card.statuses.absorbRemaining = skillValue(card, 'Absorb');
  card.statuses.reflectRemaining = skillValue(card, 'Reflect');
  emit(rt, {
    type: 'CARD_PLAYED',
    side,
    instanceId: card.instanceId,
    definitionId: card.definitionId,
    zone: card.type === 'structure' ? 'structure' : 'assault',
    slotIndex: list.length - 1,
    delay: card.currentDelay,
  });
  runBges(rt, 'onPlay', side);
  if (
    card.type === 'assault' &&
    card.currentDelay === 0 &&
    !card.hasEverActivated &&
    !isSnared(rt.state, card) &&
    hasSkill(card, 'Defiance')
  ) {
    const slot = list.length - 1;
    const opp = rt.state.sides[opponent(side)].assaults[slot];
    if (opp && opp.currentHp > 0 && effectiveAttack(opp) > effectiveAttack(card)) {
      card.defianceEligibleThisTurn = true;
    }
  }
  runSkills(rt, card, 'onPlay');
  if (rt.state.winner === null && s.deck.length > 0 && s.hand.length < 3) draw(rt, side);
}

function activate(rt: Runtime, card: BattleCardInstance, withAttack: boolean, isFrenzy = false): void {
  if (!isFrenzy) {
    card.hasActivatedThisTurn = true;
    card.hasEverActivated = true;
  }
  emit(rt, { type: 'CARD_ACTIVATION_STARTED', side: card.owner, instanceId: card.instanceId, zone: card.type, isFrenzy });

  if (!isFrenzy && card.defianceEligibleThisTurn) {
    card.defianceEligibleThisTurn = false;
    const defVal = skillValue(card, 'Defiance');
    if (defVal > 0 && rt.registry.has('Defiance')) {
      const ctx = makeCtx(rt);
      emit(rt, { type: 'SKILL_ACTIVATED', sourceId: card.instanceId, skillId: 'Defiance', value: defVal, targetIds: [card.instanceId] });
      applyPermanentStatChange(ctx, card, card, 'Defiance', defVal, 0);
    }
  }

  runSkills(rt, card, 'onActivate');
  if (withAttack && card.currentHp > 0 && rt.state.winner === null && !isSnared(rt.state, card) && effectiveAttack(card) > 0) {
    const attackedBefore = card.hasAttackedThisTurn;
    card.hasAttackedThisTurn = false;
    performAttack(rt, card);
    const attackedNow = card.hasAttackedThisTurn;
    card.hasAttackedThisTurn = attackedBefore || attackedNow;

    if (!isFrenzy && attackedNow && card.currentHp > 0 && rt.state.winner === null && !isSnared(rt.state, card)) {
      const frenzyDef = card.skills.find((s) => s.id === 'Frenzy');
      if (frenzyDef && rt.registry.has('Frenzy') && (card.skillCooldowns['Frenzy'] ?? 0) === 0) {
        const cd = frenzyDef.cooldown ?? 2;
        card.skillCooldowns['Frenzy'] = cd;
        emit(rt, { type: 'SKILL_ACTIVATED', sourceId: card.instanceId, skillId: 'Frenzy', value: cd, targetIds: [card.instanceId] });
        activate(rt, card, true, true);
      }
    }
  }
}

function activationPhase(rt: Runtime, side: PlayerSide): void {
  const s = rt.state.sides[side];
  const find = (id: string): BattleCardInstance | undefined =>
    [...s.structures, ...s.assaults].find((c) => c.instanceId === id);
  const eligible = (c: BattleCardInstance | undefined): c is BattleCardInstance =>
    c !== undefined && c.currentHp > 0 && c.currentDelay === 0 && !isSnared(rt.state, c) && !c.summonedThisTurn;

  emit(rt, { type: 'CARD_ACTIVATION_STARTED', side, instanceId: s.commander.instanceId, zone: 'commander', isFrenzy: false });
  runSkills(rt, s.commander, 'onActivate');
  if (rt.state.winner !== null) return;

  for (const id of s.structures.map((c) => c.instanceId)) {
    const c = find(id);
    if (!eligible(c)) continue;
    activate(rt, c, false);
    if (rt.state.winner !== null) return;
  }
  for (const id of s.assaults.map((c) => c.instanceId)) {
    const c = find(id);
    if (!eligible(c)) continue;
    activate(rt, c, true);
    if (rt.state.winner !== null) return;
  }
}

function pruneExpired(rt: Runtime, card: BattleCardInstance): void {
  const t = rt.state.turnNumber;
  const st = card.statuses;
  const expire = (status: BattleStatusKind, removed: boolean): void => {
    if (removed) emit(rt, { type: 'STATUS_EXPIRED', targetId: card.instanceId, status });
  };
  const prune = <T extends { expiresAfterTurn: number }>(list: T[]): { list: T[]; removed: boolean } => {
    const kept = list.filter((m) => m.expiresAfterTurn > t);
    return { list: kept, removed: kept.length !== list.length };
  };
  let r = prune(st.inspire); st.inspire = r.list; expire('inspire', r.removed);
  r = prune(st.enfeeble); st.enfeeble = r.list; expire('enfeeble', r.removed);
  r = prune(st.ward); st.ward = r.list; expire('ward', r.removed);
  r = prune(st.weaken); st.weaken = r.list; expire('weaken', r.removed);
  r = prune(st.barrierWard); st.barrierWard = r.list; expire('barrier', r.removed);
  r = prune(st.sap); st.sap = r.list; expire('sap', r.removed);
  const e = prune(st.empower); st.empower = e.list; expire('empower', e.removed);
  const i = prune(st.silence); st.silence = i.list; expire('silence', i.removed);
  if (st.snaredWindow !== null && st.snaredWindow.expiresAfterTurn <= t) {
    st.snaredWindow = null;
    expire('snare', true);
  }
  if (st.unleashUntilTurn !== null && st.unleashUntilTurn <= t) {
    st.unleashUntilTurn = null;
    expire('unleash', true);
  }
}

function endOfTurn(rt: Runtime, side: PlayerSide): void {
  const state = rt.state;
  const s = state.sides[side];
  // Poison tick (active side, snapshot L->R)
  for (const id of s.assaults.map((c) => c.instanceId)) {
    const c = s.assaults.find((x) => x.instanceId === id);
    if (!c || c.currentHp <= 0 || c.statuses.poison <= 0) continue;
    const dmg = c.statuses.poison;
    c.currentHp -= dmg;
    c.statuses.poison = Math.floor(dmg / 2);
    emit(rt, { type: 'POISON_TICKED', targetId: c.instanceId, damage: dmg, remainingHp: Math.max(0, c.currentHp), newPoison: c.statuses.poison });
    resolveDeaths(rt);
    if (state.winner !== null) return;
  }
  // Acid decay
  for (const c of s.assaults) {
    if (c.statuses.acidDebuff > 0 && !c.hasAttackedThisTurn) {
      c.statuses.acidDebuff = 0;
      emit(rt, { type: 'STATUS_EXPIRED', targetId: c.instanceId, status: 'acid' });
    }
  }
  for (const side2 of ['player', 'enemy'] as const) {
    const o = state.sides[side2];
    for (const c of [o.commander, ...o.structures, ...o.assaults]) pruneExpired(rt, c);
  }
  for (const c of [s.commander, ...s.structures, ...s.assaults]) {
    c.hasActivatedThisTurn = false;
    c.hasAttackedThisTurn = false;
    c.summonedThisTurn = false;
    c.defianceEligibleThisTurn = false;
  }
  runBges(rt, 'onTurnEnd', side);
}

/** Pure turn function: never mutates the input state. */
export function playTurn(
  input: BattleState,
  action: BattleAction,
  registry: SkillRegistry,
  catalogById: Readonly<Record<string, CardDefinition>>,
  options?: PlayTurnOptions
): TurnResult {
  const state = cloneBattleState(input);
  const recordSnapshots = options?.recordSnapshots === true && state.config.recordEvents;
  const rt: Runtime = {
    state,
    registry,
    catalogById,
    events: [],
    seq: 0,
    ...(recordSnapshots ? { snapshots: [] } : {}),
  };
  const buildResult = (): TurnResult => ({
    nextState: state,
    events: rt.events,
    ...(rt.snapshots ? { eventSnapshots: rt.snapshots } : {}),
  });
  if (state.winner !== null) return buildResult();

  if (action.type === 'SURRENDER') {
    endMatch(rt, opponent(action.side), 'surrender');
    return buildResult();
  }
  const side = state.activeSide;
  if (action.side !== side) return buildResult();
  const hand = state.sides[side].hand;
  if (action.type === 'PLAY_CARD' && (hand.length === 0 || action.handIndex < 0 || action.handIndex >= hand.length)) {
    return buildResult();
  }
  if (action.type === 'PASS_EMPTY_HAND' && hand.length !== 0) return buildResult();

  state.sides[side].playedTurns += 1;
  emit(rt, { type: 'TURN_STARTED', side });
  upkeep(rt, side);
  if (action.type === 'PLAY_CARD') playCard(rt, side, action.handIndex);
  if (state.winner === null) activationPhase(rt, side);
  if (state.winner === null) endOfTurn(rt, side);
  if (state.winner === null) {
    resolveDeaths(rt);
  }
  if (state.winner === null) {
    if (state.turnNumber >= state.config.maxTurns) {
      endMatch(rt, state.config.stalemateRule === 'draw' ? 'draw' : 'enemy', 'stalemate_limit');
    } else {
      emit(rt, { type: 'TURN_ENDED', side });
      state.turnNumber += 1;
      state.activeSide = opponent(side);
    }
  }
  return buildResult();
}
