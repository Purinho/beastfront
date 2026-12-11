import type { CardDefinition, FusionTier, LevelStats } from './types';

/** Pure stat resolution. Tokens always use `tiers[tier][0]`; commanders use `levels[level-1]`. */
export function resolveCardStats(
  def: CardDefinition,
  tier: FusionTier | null,
  level: number
): LevelStats {
  if (def.type === 'commander') {
    const s = def.levels[level - 1];
    if (!s) throw new Error(`Invalid commander level ${level} for ${def.id}`);
    return s;
  }
  const t = def.tiers[tier ?? 'single'];
  const s = def.tokenOnly === true ? t[0] : t[level - 1];
  if (!s) throw new Error(`Invalid level ${level} (${tier ?? 'single'}) for ${def.id}`);
  return s;
}
