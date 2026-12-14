export const PVP_START_RATING = 1000;
export const PVP_RATING_FLOOR = 800;
export const PVP_FIXED_ENEMY_ROLLOUTS = 60;
export const PVP_DAILY_BONUS_MAX_WINS = 3;
export const PVP_DAILY_BONUS = {
  gold: 40,
  sp: 15,
} as const;

export type PvpLeagueId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'apex';

export const PVP_SEASON_REWARDS: Readonly<Record<PvpLeagueId, { gold: number; sp: number }>> = {
  bronze: { gold: 100, sp: 50 },
  silver: { gold: 175, sp: 85 },
  gold: { gold: 250, sp: 125 },
  platinum: { gold: 350, sp: 175 },
  apex: { gold: 500, sp: 250 },
};

export function getLeagueForRating(rating: number): PvpLeagueId {
  if (rating >= 1700) return 'apex';
  if (rating >= 1500) return 'platinum';
  if (rating >= 1300) return 'gold';
  if (rating >= 1100) return 'silver';
  return 'bronze';
}

export interface EloDeltaResult {
  attackerNewRating: number;
  attackerDelta: number;
  defenderNewRating: number;
  defenderDelta: number;
}

/**
 * Calculates attacker (K=32 below 1300, K=24 at 1300+) and offline defender (K=4)
 * Elo changes clamped to PVP_RATING_FLOOR (800).
 */
export function calculateEloDelta(
  attackerRating: number,
  defenderRating: number,
  outcome: 'win' | 'loss'
): EloDeltaResult {
  const expectedA = 1 / (1 + Math.pow(10, (defenderRating - attackerRating) / 400));
  const actualA = outcome === 'win' ? 1 : 0;
  const attackerK = attackerRating < 1300 ? 32 : 24;
  const defenderK = 4;

  const rawDeltaA = Math.round(attackerK * (actualA - expectedA));
  const rawDeltaD = Math.round(defenderK * (expectedA - actualA));

  const attackerNewRating = Math.max(PVP_RATING_FLOOR, attackerRating + rawDeltaA);
  const defenderNewRating = Math.max(PVP_RATING_FLOOR, defenderRating + rawDeltaD);

  return {
    attackerNewRating,
    attackerDelta: attackerNewRating - attackerRating,
    defenderNewRating,
    defenderDelta: defenderNewRating - defenderRating,
  };
}

export function computeSeasonSoftReset(oldRating: number): number {
  return PVP_START_RATING + Math.floor((oldRating - PVP_START_RATING) * 0.5);
}
