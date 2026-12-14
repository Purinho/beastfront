import { describe, expect, it } from 'vitest';
import { skipMatch } from '@/ai/monteCarlo';
import { verifyPvpReplay } from '@/ai/pvpVerifier';
import { CURATED_BGES } from '@/data/bges';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { SYSTEM_ARENA_DEFENDERS } from '@/data/pvpSeason';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import { initBattle } from '@/engine/battleEngine';
import { resolveCardStats } from '@/engine/cardStats';
import {
  calculateEloDelta,
  computeSeasonSoftReset,
  getLeagueForRating,
  PVP_FIXED_ENEMY_ROLLOUTS,
  PVP_RATING_FLOOR,
  PVP_SEASON_REWARDS,
} from '@/engine/pvp';
import type { BattleConfig, BattleReplayPayload } from '@/engine/types';
import { registry } from './helpers';

const deps = { registry, catalogById: CARD_CATALOG_BY_ID };

function runDeterministicPvpMatch(seed = 42): BattleReplayPayload {
  const config: BattleConfig = {
    mode: 'surge',
    stalemateRule: 'attacker_loss',
    maxTurns: 50,
    recordEvents: false,
    bges: [CURATED_BGES[1]!],
  };
  const playerDeck = STARTER_DECK;
  const enemyDeck = AI_REFERENCE_DECKS[1]!;
  const { state } = initBattle(playerDeck, enemyDeck, seed, config, CARD_CATALOG_BY_ID);
  const skipped = skipMatch(state, deps, {
    playerDifficulty: 'easy',
    enemyDifficulty: 'hard',
    skipBudgetMsPerTurn: 10,
    skipMaxRolloutsPerTurn: 4,
    fixedEnemyRollouts: PVP_FIXED_ENEMY_ROLLOUTS,
    seed,
    matchSeed: seed,
  });
  return {
    schemaVersion: 1,
    seed,
    config,
    aiMode: 'deterministic_fixed_rollouts',
    fixedEnemyRollouts: PVP_FIXED_ENEMY_ROLLOUTS,
    playerDeck,
    enemyDeck,
    actions: skipped.actionsTaken,
  };
}

describe('Phase 7A PvP Elo & Replay Verifier', () => {
  it('maps ratings to leagues and season rewards accurately', () => {
    expect(getLeagueForRating(800)).toBe('bronze');
    expect(getLeagueForRating(1099)).toBe('bronze');
    expect(getLeagueForRating(1100)).toBe('silver');
    expect(getLeagueForRating(1300)).toBe('gold');
    expect(getLeagueForRating(1500)).toBe('platinum');
    expect(getLeagueForRating(1700)).toBe('apex');
    expect(PVP_SEASON_REWARDS.apex).toEqual({ gold: 500, sp: 250 });
  });

  it('uses K=32 below 1300, K=24 at 1300+, defender K=4, floor 800, and soft reset', () => {
    const low = calculateEloDelta(1000, 1000, 'win');
    expect(low.attackerDelta).toBe(16);
    expect(low.defenderDelta).toBe(-2);

    const high = calculateEloDelta(1400, 1400, 'win');
    expect(high.attackerDelta).toBe(12);
    expect(high.defenderDelta).toBe(-2);

    const floored = calculateEloDelta(PVP_RATING_FLOOR, 1200, 'loss');
    expect(floored.attackerNewRating).toBe(PVP_RATING_FLOOR);
    expect(floored.attackerDelta).toBe(0);

    expect(computeSeasonSoftReset(1600)).toBe(1300);
    expect(computeSeasonSoftReset(900)).toBe(950);
  });

  it('verifies a valid deterministic PvP replay and rejects tampered enemy moves or enemy surrender', () => {
    const validReplay = runDeterministicPvpMatch(123);
    const ok = verifyPvpReplay(validReplay, deps);
    expect(ok.valid).toBe(true);
    if (ok.valid) {
      expect(ok.turnCount).toBeGreaterThan(0);
    }

    // Tamper first enemy action (turn 1 in surge is enemy)
    const tampered: BattleReplayPayload = {
      ...validReplay,
      actions: validReplay.actions.map((a, i) =>
        i === 0 && a.type === 'PLAY_CARD'
          ? { ...a, handIndex: (a.handIndex + 1) % 3 }
          : a
      ),
    };
    const badMove = verifyPvpReplay(tampered, deps);
    expect(badMove.valid).toBe(false);

    const enemySurrender: BattleReplayPayload = {
      ...validReplay,
      actions: [{ type: 'SURRENDER', side: 'enemy' }],
    };
    const badSurrender = verifyPvpReplay(enemySurrender, deps);
    expect(badSurrender.valid).toBe(false);
  });

  it('defines valid 10-card System Arena Defenders across Elo tiers', () => {
    expect(SYSTEM_ARENA_DEFENDERS.length).toBeGreaterThanOrEqual(6);
    for (const def of SYSTEM_ARENA_DEFENDERS) {
      expect(def.deck.cards, def.id).toHaveLength(10);
      const cmd = CARD_CATALOG_BY_ID[def.deck.commanderId];
      expect(cmd?.type, def.id).toBe('commander');
      if (cmd) {
        expect(() => resolveCardStats(cmd, null, def.deck.commanderLevel)).not.toThrow();
      }
      for (const ref of def.deck.cards) {
        const card = CARD_CATALOG_BY_ID[ref.definitionId];
        expect(card, `${def.id}:${ref.definitionId}`).toBeDefined();
        if (card) {
          expect(() => resolveCardStats(card, ref.fusionTier, ref.level)).not.toThrow();
        }
      }
    }
  });
});
