import { resolveCardStats } from './cardStats';
import { createEmptyStatuses } from './stats';
import type {
  BattleCardInstance,
  BattleState,
  CardDefinition,
  FusionTier,
  PlayerSide,
} from './types';

export function createCardInstance(
  state: BattleState,
  owner: PlayerSide,
  def: CardDefinition,
  tier: FusionTier | null,
  level: number
): BattleCardInstance {
  const stats = resolveCardStats(def, tier, level);
  const seq = state.nextInstanceSeq++;
  return {
    instanceId: `${owner}_${seq}`,
    definitionId: def.id,
    name: def.name,
    type: def.type,
    faction: def.faction,
    owner,
    fusionTier: def.type === 'commander' ? null : (tier ?? 'single'),
    level,
    baseAttack: stats.attack,
    permanentAttackBonus: 0,
    baseMaxHp: stats.hp,
    permanentMaxHpBonus: 0,
    currentHp: stats.hp,
    maxHp: stats.hp,
    currentDelay: def.type === 'commander' ? 0 : def.delay,
    hasActivatedThisTurn: false,
    hasEverActivated: false,
    defianceEligibleThisTurn: false,
    hasAttackedThisTurn: false,
    summonedThisTurn: false,
    summonUsed: false,
    skillCooldowns: {},
    skills: [...stats.skills],
    statuses: createEmptyStatuses(),
  };
}
