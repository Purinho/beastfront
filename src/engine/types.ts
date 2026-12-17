export type FactionId =
  | 'ironburrow'   // Eisenbau
  | 'stormwing'    // Sturmschwinge
  | 'venomfang'    // Giftzahn-Klan
  | 'hollowhive'   // Tiefschwarm
  | 'suncrest'     // Sonnenhain
  | 'primordial';  // Urgeister (Wildcard)

export type CardType = 'commander' | 'assault' | 'structure';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type FusionTier = 'single' | 'dual' | 'quad';
export type PlayerSide = 'player' | 'enemy';
export type BattleMode = 'standard' | 'surge';
export type StalemateRule = 'draw' | 'attacker_loss';
export type SkillWave = 1 | 2 | 3;
export type AiDifficulty = 'easy' | 'medium' | 'hard';

export type SkillTrigger =
  | 'onActivate'
  | 'onPlay'
  | 'onDeath'
  | 'onAttack'
  | 'onDamageDealt'
  | 'onDamaged'
  | 'onAttacked'
  | 'onTurnStart'
  | 'onTurnEnd'
  | 'passive';

export type SkillId =
  // Welle 1 (11 Starter)
  | 'Strike'
  | 'Heal'
  | 'Armor'
  | 'Ward'
  | 'Inspire'
  | 'Pierce'
  | 'Feast'
  | 'Poison'
  | 'Raze'
  | 'Counter'
  | 'Wall'
  // Welle 2 (12 Ausbau)
  | 'Enfeeble'
  | 'Weaken'
  | 'Snare'
  | 'Acid'
  | 'Berserk'
  | 'Cleave'
  | 'Frenzy'
  | 'Defiance'
  | 'Pack'
  | 'Evade'
  | 'Mend'
  | 'Fortify'
  // Welle 3 (15 Experten)
  | 'Harmony'
  | 'Unleash'
  | 'Absorb'
  | 'Barrier'
  | 'Reflect'
  | 'Vengeance'
  | 'Summon'
  | 'Empower'
  | 'Silence'
  | 'Wither'
  | 'Sap'
  | 'Cripple'
  | 'Curse'
  | 'Barrage'
  | 'Venom';

export type BattleStatusKind =
  | 'poison'
  | 'inspire'
  | 'ward'
  | 'barrier'
  | 'enfeeble'
  | 'weaken'
  | 'snare'
  | 'acid'
  | 'unleash'
  | 'empower'
  | 'silence'
  | 'sap'
  | 'wither'
  | 'cripple'
  | 'curse';

export interface SkillDefinition {
  id: SkillId;
  trigger?: SkillTrigger;
  value?: number;
  targetCount?: number;
  all?: boolean;
  factionFilter?: FactionId;
  cooldown?: number;
  summonCardId?: string;
  targetSkillId?: SkillId;
  evolveToSkillId?: SkillId;
}

export interface LevelStats {
  level: number;
  attack: number;
  hp: number;
  skills: readonly SkillDefinition[];
}

export interface MainCardDefinition {
  id: string;
  name: string;
  type: 'assault' | 'structure';
  faction: FactionId;
  rarity: Rarity;
  wave: SkillWave;
  delay: number;
  tokenOnly?: boolean;
  tiers: {
    single: readonly LevelStats[];
    dual: readonly LevelStats[];
    quad: readonly LevelStats[];
  };
}

export interface CommanderDefinition {
  id: string;
  name: string;
  type: 'commander';
  faction: FactionId;
  rarity: 'legendary';
  wave: SkillWave;
  levels: readonly LevelStats[];
}

export type CardDefinition = MainCardDefinition | CommanderDefinition;

export interface DeckCardRef {
  definitionId: string;
  fusionTier: FusionTier;
  level: number;
}

export interface DeckDefinition {
  id: string;
  name: string;
  commanderId: string;
  commanderLevel: number;
  cards: readonly DeckCardRef[];
}

export interface TimedModifier {
  amount: number;
  expiresAfterTurn: number;
}

export interface TimedChargeModifier {
  remaining: number;
  expiresAfterTurn: number;
}

export interface TimedSkillModifier {
  skillId: SkillId;
  amount: number;
  expiresAfterTurn: number;
}

export interface SnaredWindow {
  startsOnTurn: number;
  expiresAfterTurn: number;
}

export interface CardStatusState {
  poison: number;
  inspire: TimedModifier[];
  enfeeble: TimedModifier[];
  ward: TimedModifier[];
  weaken: TimedModifier[];
  barrierWard: TimedModifier[];
  empower: TimedSkillModifier[];
  silence: TimedChargeModifier[];
  sap: TimedModifier[];
  snaredWindow: SnaredWindow | null;
  unleashUntilTurn: number | null;
  acidDebuff: number;
  crippleAttackPenalty: number;
  crippleHpPenalty: number;
  cripplePool: number;
  curseBonus: number;
  witherPool: number;
  absorbRemaining: number;
  evadeRemaining: number;
  reflectRemaining: number;
}

export interface BattleCardInstance {
  instanceId: string;
  definitionId: string;
  name: string;
  type: CardType;
  faction: FactionId;
  owner: PlayerSide;
  fusionTier: FusionTier | null;
  level: number;
  baseAttack: number;
  permanentAttackBonus: number;
  baseMaxHp: number;
  permanentMaxHpBonus: number;
  currentHp: number;
  maxHp: number;
  currentDelay: number;
  hasActivatedThisTurn: boolean;
  hasEverActivated: boolean;
  defianceEligibleThisTurn: boolean;
  hasAttackedThisTurn: boolean;
  summonedThisTurn: boolean;
  summonUsed: boolean;
  skillCooldowns: Partial<Record<SkillId, number>>;
  skills: SkillDefinition[];
  statuses: CardStatusState;
}

export interface SideState {
  commander: BattleCardInstance;
  assaults: BattleCardInstance[];
  structures: BattleCardInstance[];
  hand: BattleCardInstance[];
  deck: BattleCardInstance[];
  playedTurns: number;
}

export interface BattlegroundEffect {
  id: string;
  name: string;
  scope: 'activeSide' | 'both';
  skill: SkillDefinition;
}

export interface BattleConfig {
  mode: BattleMode;
  stalemateRule: StalemateRule;
  maxTurns: number;
  recordEvents: boolean;
  bges: readonly BattlegroundEffect[];
}

export interface BattleState {
  turnNumber: number;
  activeSide: PlayerSide;
  rngState: number;
  nextInstanceSeq: number;
  winner: PlayerSide | 'draw' | null;
  endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender' | null;
  config: BattleConfig;
  sides: Record<PlayerSide, SideState>;
}

export type BattleAction =
  | { type: 'PLAY_CARD'; side: PlayerSide; handIndex: number }
  | { type: 'PASS_EMPTY_HAND'; side: PlayerSide }
  | { type: 'SURRENDER'; side: PlayerSide };

export type BattleEvent =
  | { seq: number; turnNumber: number; type: 'MATCH_STARTED'; mode: BattleMode; startingSide: PlayerSide }
  | { seq: number; turnNumber: number; type: 'TURN_STARTED'; side: PlayerSide }
  | { seq: number; turnNumber: number; type: 'BGE_TRIGGERED'; bgeId: string; skillId: SkillId; targetIds: string[] }
  | { seq: number; turnNumber: number; type: 'DELAY_DECREASED'; side: PlayerSide; instanceId: string; oldDelay: number; newDelay: number }
  | { seq: number; turnNumber: number; type: 'CARD_PLAYED'; side: PlayerSide; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { seq: number; turnNumber: number; type: 'CARD_DRAWN'; side: PlayerSide; instanceId: string; definitionId: string; remainingDeckCount: number }
  | { seq: number; turnNumber: number; type: 'CARD_SUMMONED'; side: PlayerSide; sourceId: string; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { seq: number; turnNumber: number; type: 'CARD_ACTIVATION_STARTED'; side: PlayerSide; instanceId: string; zone: CardType; isFrenzy: boolean }
  | { seq: number; turnNumber: number; type: 'SKILL_ACTIVATED'; sourceId: string; skillId: SkillId; value: number; targetIds: string[] }
  | { seq: number; turnNumber: number; type: 'SKILL_NEGATED'; sourceId: string; targetId: string; skillId: SkillId; reason: 'evade' | 'silence'; remainingCharges: number }
  | { seq: number; turnNumber: number; type: 'SKILL_REFLECTED'; originalSourceId: string; reflectorId: string; newTargetId: string; skillId: SkillId; remainingCharges: number }
  | { seq: number; turnNumber: number; type: 'ATTACK_DECLARED'; attackerId: string; originalTargetId: string; actualTargetId: string; redirectedByWall: boolean; effectiveAttack: number }
  | { seq: number; turnNumber: number; type: 'DAMAGE_DEALT'; sourceId: string; targetId: string; cause: 'attack' | 'skill' | 'counter' | 'cleave'; skillId: SkillId | null; rawAmount: number; blockedByArmor: number; blockedByWard: number; blockedByAbsorb: number; pierced: number; finalAmount: number; remainingHp: number }
  | { seq: number; turnNumber: number; type: 'HEAL_APPLIED'; sourceId: string; targetId: string; cause: 'heal' | 'feast' | 'mend' | 'refresh'; amount: number; blockedByWither: number; newHp: number; maxHp: number }
  | { seq: number; turnNumber: number; type: 'STAT_CHANGED'; sourceId: string; targetId: string; skillId: SkillId; attackDelta: number; maxHpDelta: number; currentHpDelta: number; blockedByWither: number; permanent: boolean; newAttack: number; newHp: number; newMaxHp: number }
  | { seq: number; turnNumber: number; type: 'STATUS_APPLIED'; sourceId: string; targetId: string; status: BattleStatusKind; skillId: SkillId | null; amount: number; expiresAfterTurn: number | null }
  | { seq: number; turnNumber: number; type: 'STATUS_EXPIRED'; targetId: string; status: BattleStatusKind }
  | { seq: number; turnNumber: number; type: 'POISON_TICKED'; targetId: string; damage: number; remainingHp: number; newPoison: number }
  | { seq: number; turnNumber: number; type: 'CARD_DESTROYED'; side: PlayerSide; instanceId: string; zone: CardType; slotIndex: number }
  | { seq: number; turnNumber: number; type: 'FIELD_COMPACTED'; side: PlayerSide; zone: 'assault' | 'structure'; orderedInstanceIds: string[] }
  | { seq: number; turnNumber: number; type: 'TURN_ENDED'; side: PlayerSide }
  | { seq: number; turnNumber: number; type: 'MATCH_ENDED'; winner: PlayerSide | 'draw'; reason: 'commander_defeated' | 'stalemate_limit' | 'surrender'; playerPlayedTurns: number };

export type BattleEventPayload =
  | { type: 'MATCH_STARTED'; mode: BattleMode; startingSide: PlayerSide }
  | { type: 'TURN_STARTED'; side: PlayerSide }
  | { type: 'BGE_TRIGGERED'; bgeId: string; skillId: SkillId; targetIds: string[] }
  | { type: 'DELAY_DECREASED'; side: PlayerSide; instanceId: string; oldDelay: number; newDelay: number }
  | { type: 'CARD_PLAYED'; side: PlayerSide; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { type: 'CARD_DRAWN'; side: PlayerSide; instanceId: string; definitionId: string; remainingDeckCount: number }
  | { type: 'CARD_SUMMONED'; side: PlayerSide; sourceId: string; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { type: 'CARD_ACTIVATION_STARTED'; side: PlayerSide; instanceId: string; zone: CardType; isFrenzy: boolean }
  | { type: 'SKILL_ACTIVATED'; sourceId: string; skillId: SkillId; value: number; targetIds: string[] }
  | { type: 'SKILL_NEGATED'; sourceId: string; targetId: string; skillId: SkillId; reason: 'evade' | 'silence'; remainingCharges: number }
  | { type: 'SKILL_REFLECTED'; originalSourceId: string; reflectorId: string; newTargetId: string; skillId: SkillId; remainingCharges: number }
  | { type: 'ATTACK_DECLARED'; attackerId: string; originalTargetId: string; actualTargetId: string; redirectedByWall: boolean; effectiveAttack: number }
  | { type: 'DAMAGE_DEALT'; sourceId: string; targetId: string; cause: 'attack' | 'skill' | 'counter' | 'cleave'; skillId: SkillId | null; rawAmount: number; blockedByArmor: number; blockedByWard: number; blockedByAbsorb: number; pierced: number; finalAmount: number; remainingHp: number }
  | { type: 'HEAL_APPLIED'; sourceId: string; targetId: string; cause: 'heal' | 'feast' | 'mend' | 'refresh'; amount: number; blockedByWither: number; newHp: number; maxHp: number }
  | { type: 'STAT_CHANGED'; sourceId: string; targetId: string; skillId: SkillId; attackDelta: number; maxHpDelta: number; currentHpDelta: number; blockedByWither: number; permanent: boolean; newAttack: number; newHp: number; newMaxHp: number }
  | { type: 'STATUS_APPLIED'; sourceId: string; targetId: string; status: BattleStatusKind; skillId: SkillId | null; amount: number; expiresAfterTurn: number | null }
  | { type: 'STATUS_EXPIRED'; targetId: string; status: BattleStatusKind }
  | { type: 'POISON_TICKED'; targetId: string; damage: number; remainingHp: number; newPoison: number }
  | { type: 'CARD_DESTROYED'; side: PlayerSide; instanceId: string; zone: CardType; slotIndex: number }
  | { type: 'FIELD_COMPACTED'; side: PlayerSide; zone: 'assault' | 'structure'; orderedInstanceIds: string[] }
  | { type: 'TURN_ENDED'; side: PlayerSide }
  | { type: 'MATCH_ENDED'; winner: PlayerSide | 'draw'; reason: 'commander_defeated' | 'stalemate_limit' | 'surrender'; playerPlayedTurns: number };

export interface PlayTurnOptions {
  recordSnapshots?: boolean;
}

export interface TurnResult {
  nextState: BattleState;
  events: BattleEvent[];
  eventSnapshots?: BattleState[];
}

export interface SkillExecutionContext {
  state: BattleState;
  catalogById: Readonly<Record<string, CardDefinition>>;
  registry: SkillRegistry;
  emit(event: BattleEventPayload): void;
  dealSkillDamage(
    source: BattleCardInstance,
    target: BattleCardInstance,
    rawAmount: number,
    skillId: SkillId,
    options?: { bypassWard?: boolean }
  ): number;
  applyHeal(
    source: BattleCardInstance,
    target: BattleCardInstance,
    amount: number,
    cause: 'heal' | 'feast' | 'mend' | 'refresh'
  ): number;
  summonCard(source: BattleCardInstance, definitionId: string): BattleCardInstance | null;
  destroyIfDead(target: BattleCardInstance): boolean;
}

export interface AttackModifyContext extends SkillExecutionContext {
  extraAttackDamage: number;
  extraPierce: number;
}

export interface DamageContext extends SkillExecutionContext {
  finalDamage: number;
  cause: 'attack' | 'skill' | 'counter' | 'cleave';
}

export interface AttackReactionContext extends SkillExecutionContext {
  effectiveAttack: number;
  finalDamage: number;
  leftNeighborId?: string;
  rightNeighborId?: string;
}

export interface SkillHandler {
  id: SkillId;
  wave: SkillWave;
  defaultTrigger: SkillTrigger;
  onTurnStart?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
  onPlay?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
  onActivate?(ctx: SkillExecutionContext, caster: BattleCardInstance, def: SkillDefinition): void;
  onAttackModify?(
    ctx: AttackModifyContext,
    attacker: BattleCardInstance,
    defender: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onAttack?(
    ctx: AttackReactionContext,
    attacker: BattleCardInstance,
    defender: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onDamageDealt?(
    ctx: DamageContext,
    attacker: BattleCardInstance,
    defender: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onBeforeAttacked?(
    ctx: SkillExecutionContext,
    defender: BattleCardInstance,
    attacker: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onAttacked?(
    ctx: AttackReactionContext,
    defender: BattleCardInstance,
    attacker: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onDamaged?(
    ctx: DamageContext,
    victim: BattleCardInstance,
    source: BattleCardInstance,
    def: SkillDefinition
  ): void;
  onDeath?(ctx: SkillExecutionContext, deadCard: BattleCardInstance, def: SkillDefinition): void;
  onAllyDeath?(
    ctx: SkillExecutionContext,
    allyWithSkill: BattleCardInstance,
    deadAlly: BattleCardInstance,
    def: SkillDefinition,
    preCompactionAdjacent: boolean
  ): void;
  onTurnEnd?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
}

export type SkillRegistry = ReadonlyMap<SkillId, SkillHandler>;

export interface ReleaseConfig {
  activeWave: SkillWave;
  enabledFactions: ReadonlySet<FactionId>;
  enabledSkills: ReadonlySet<SkillId>;
}

export interface OwnedCardEntry {
  definitionId: string;
  fusionTier: FusionTier;
  level: number;
  count: number;
}

export interface BattleInitOptions {
  startingPlayerCommanderHp?: number;
  startingEnemyCommanderHp?: number;
  bonusEnemyCommanderHp?: number;
  startingPlayerField?: readonly DeckCardRef[];
  startingEnemyField?: readonly DeckCardRef[];
  fixedPlayerDeckOrder?: boolean;
  fixedEnemyDeckOrder?: boolean;
}

export interface BattleReplayPayload {
  schemaVersion: 1;
  seed: number;
  config: BattleConfig;
  initOptions?: BattleInitOptions;
  aiMode: 'local_timed' | 'deterministic_fixed_rollouts';
  fixedEnemyRollouts: number | null;
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  actions: BattleAction[];
}
