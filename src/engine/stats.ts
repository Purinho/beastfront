import type {
  BattleCardInstance,
  BattleState,
  CardStatusState,
  PlayerSide,
  SkillDefinition,
  SkillId,
  SkillRegistry,
} from './types';

export const opponent = (side: PlayerSide): PlayerSide => (side === 'player' ? 'enemy' : 'player');

export const sumAmounts = (list: readonly { amount: number }[]): number =>
  list.reduce((acc, m) => acc + m.amount, 0);

export function createEmptyStatuses(): CardStatusState {
  return {
    poison: 0,
    inspire: [],
    enfeeble: [],
    ward: [],
    weaken: [],
    barrierWard: [],
    empower: [],
    silence: [],
    sap: [],
    snaredWindow: null,
    unleashUntilTurn: null,
    acidDebuff: 0,
    crippleAttackPenalty: 0,
    crippleHpPenalty: 0,
    cripplePool: 0,
    curseBonus: 0,
    witherPool: 0,
    absorbRemaining: 0,
    evadeRemaining: 0,
    reflectRemaining: 0,
  };
}

export function effectiveAttack(card: BattleCardInstance): number {
  const s = card.statuses;
  const perm = Math.max(0, card.permanentAttackBonus - s.crippleAttackPenalty);
  return Math.max(0, card.baseAttack + perm + sumAmounts(s.inspire) - sumAmounts(s.weaken) - s.acidDebuff);
}

export function isSnared(state: BattleState, card: BattleCardInstance): boolean {
  const w = card.statuses.snaredWindow;
  return w !== null && state.turnNumber >= w.startsOnTurn && state.turnNumber <= w.expiresAfterTurn;
}

export function isSnaredForNextTurn(state: BattleState, card: BattleCardInstance): boolean {
  const w = card.statuses.snaredWindow;
  return w !== null && state.turnNumber + 1 >= w.startsOnTurn && state.turnNumber + 1 <= w.expiresAfterTurn;
}

export function isUnleashed(state: BattleState, card: BattleCardInstance): boolean {
  const u = card.statuses.unleashUntilTurn;
  return u !== null && state.turnNumber <= u;
}

export function recalcMaxHp(card: BattleCardInstance): number {
  const nextMax = card.baseMaxHp + Math.max(0, card.permanentMaxHpBonus - card.statuses.crippleHpPenalty);
  card.maxHp = nextMax;
  if (card.currentHp > nextMax) card.currentHp = nextMax;
  return nextMax;
}

const OVERLOADABLE_SKILLS: ReadonlySet<SkillId> = new Set([
  'Strike',
  'Raze',
  'Barrage',
  'Enfeeble',
  'Weaken',
  'Snare',
  'Heal',
  'Ward',
  'Inspire',
  'Mend',
  'Fortify',
  'Empower',
]);

export function isOverloadableSkill(id: SkillId): boolean {
  return OVERLOADABLE_SKILLS.has(id);
}

export function hasActiveOnActivateSkill(card: BattleCardInstance, registry: SkillRegistry): boolean {
  return card.skills.some((s) => {
    const h = registry.get(s.id);
    const trig = s.trigger ?? h?.defaultTrigger;
    return trig === 'onActivate' && h?.onActivate !== undefined;
  });
}

export function hasOverloadableActiveSkill(card: BattleCardInstance, registry: SkillRegistry): boolean {
  return card.skills.some((s) => {
    const h = registry.get(s.id);
    const trig = s.trigger ?? h?.defaultTrigger;
    return trig === 'onActivate' && isOverloadableSkill(s.id);
  });
}

export function isAlive(card: BattleCardInstance): boolean {
  return card.currentHp > 0;
}

/** Sum of the printed values of all skills with the given id. */
export function skillValue(card: BattleCardInstance, id: SkillId): number {
  return card.skills.filter((s) => s.id === id).reduce((acc, s) => acc + (s.value ?? 0), 0);
}

export function hasSkill(card: BattleCardInstance, id: SkillId): boolean {
  return card.skills.some((s) => s.id === id);
}

/** Effective numeric value: base + empower - sap (min 0). */
export function effectiveSkillValue(card: BattleCardInstance, def: SkillDefinition): number {
  const empower = card.statuses.empower
    .filter((e) => e.skillId === def.id)
    .reduce((acc, e) => acc + e.amount, 0);
  return Math.max(0, (def.value ?? 0) + empower - sumAmounts(card.statuses.sap));
}

export function factionMatches(target: BattleCardInstance, def: SkillDefinition): boolean {
  return def.factionFilter === undefined || target.faction === def.factionFilter || target.faction === 'primordial';
}

export function findCardById(
  state: BattleState,
  instanceId: string
): { card: BattleCardInstance; side: PlayerSide } | null {
  for (const side of ['player', 'enemy'] as const) {
    const s = state.sides[side];
    const all = [s.commander, ...s.structures, ...s.assaults, ...s.hand, ...s.deck];
    const card = all.find((c) => c.instanceId === instanceId);
    if (card) return { card, side };
  }
  return null;
}
