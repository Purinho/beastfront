import { getLegalActions, initBattle, playTurn } from '@/engine/battleEngine';
import { PVP_FIXED_ENEMY_ROLLOUTS } from '@/engine/pvp';
import { deriveAiSeed } from '@/engine/rng';
import type { BattleAction, BattleReplayPayload, PlayerSide } from '@/engine/types';
import { chooseMove, type AiDeps } from './monteCarlo';

export type PvpVerifyResult =
  | {
      valid: true;
      winner: PlayerSide | 'draw';
      endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
      turnCount: number;
      playerPlayedTurns: number;
    }
  | {
      valid: false;
      reason: string;
    };

function actionsEqual(a: BattleAction, b: BattleAction): boolean {
  if (a.type !== b.type || a.side !== b.side) return false;
  if (a.type === 'PLAY_CARD' && b.type === 'PLAY_CARD') {
    return a.handIndex === b.handIndex;
  }
  return true;
}

/**
 * Deterministically re-simulates an async PvP replay and checks that every enemy move
 * matches the fixed-rollout (60, epsilon=0) AI for the frozen match seed.
 */
export function verifyPvpReplay(replay: BattleReplayPayload, deps: AiDeps): PvpVerifyResult {
  if (replay.schemaVersion !== 1) {
    return { valid: false, reason: 'Unsupported replay schema version' };
  }
  if (replay.config.mode !== 'surge') {
    return { valid: false, reason: 'PvP matches must run in surge mode' };
  }
  if (replay.config.stalemateRule !== 'attacker_loss') {
    return { valid: false, reason: 'PvP matches must use attacker_loss stalemate rule' };
  }
  if (
    replay.aiMode !== 'deterministic_fixed_rollouts' ||
    replay.fixedEnemyRollouts !== PVP_FIXED_ENEMY_ROLLOUTS
  ) {
    return { valid: false, reason: 'PvP replay must use deterministic fixed 60 rollouts' };
  }

  let { state } = initBattle(
    replay.playerDeck,
    replay.enemyDeck,
    replay.seed,
    { ...replay.config, recordEvents: false },
    deps.catalogById
  );

  let idx = 0;
  while (state.winner === null && idx < replay.actions.length) {
    const recorded = replay.actions[idx]!;
    if (recorded.type === 'SURRENDER' && recorded.side === 'enemy') {
      return { valid: false, reason: 'Enemy surrender is not allowed in PvP' };
    }
    if (recorded.side !== state.activeSide) {
      return { valid: false, reason: `Action #${idx} side mismatch` };
    }

    if (state.activeSide === 'enemy') {
      const expected = chooseMove(state, 'enemy', deps, {
        timeBudgetMs: Number.POSITIVE_INFINITY,
        maxRollouts: PVP_FIXED_ENEMY_ROLLOUTS,
        seed: deriveAiSeed(replay.seed, state.turnNumber),
        epsilon: 0,
      }).action;
      if (!actionsEqual(recorded, expected)) {
        return { valid: false, reason: `Enemy AI action mismatch on turn ${state.turnNumber}` };
      }
    } else if (recorded.type !== 'SURRENDER') {
      const legal = getLegalActions(state, 'player');
      if (!legal.some((a) => actionsEqual(a, recorded))) {
        return { valid: false, reason: `Illegal player action on turn ${state.turnNumber}` };
      }
    }

    state = playTurn(state, recorded, deps.registry, deps.catalogById).nextState;
    idx++;
  }

  if (idx !== replay.actions.length) {
    return { valid: false, reason: 'Replay contains trailing actions after match end' };
  }
  if (state.winner === null) {
    return { valid: false, reason: 'Replay ended before a winner was determined' };
  }

  return {
    valid: true,
    winner: state.winner,
    endReason: state.endReason ?? 'commander_defeated',
    turnCount: state.turnNumber,
    playerPlayedTurns: state.sides.player.playedTurns,
  };
}
