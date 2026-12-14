import type { AiDifficulty, BattleAction, BattleState, PlayerSide } from '@/engine/types';

export type AiWorkerRequest =
  | {
      type: 'CHOOSE_MOVE';
      requestId: number;
      state: BattleState;
      side: PlayerSide;
      difficulty: AiDifficulty;
      timeBudgetMs: number;
      maxRollouts: number | null;
      seed: number;
    }
  | {
      type: 'SKIP_MATCH';
      requestId: number;
      state: BattleState;
      playerDifficulty: AiDifficulty;
      enemyDifficulty: AiDifficulty;
      skipBudgetMsPerTurn: number;
      skipMaxRolloutsPerTurn: number;
      fixedEnemyRollouts: number | null;
      seed: number;
      matchSeed?: number;
    }
  | { type: 'CANCEL'; requestId: number };

export type AiWorkerResponse =
  | {
      type: 'MOVE_CHOSEN';
      requestId: number;
      chosenAction: BattleAction;
      rolloutsCompleted: number;
      winRatesByHandIndex: number[];
      elapsedMs: number;
    }
  | {
      type: 'MATCH_SKIPPED';
      requestId: number;
      finalState: BattleState;
      actionsTaken: BattleAction[];
      elapsedMs: number;
    }
  | { type: 'CANCELLED'; requestId: number }
  | { type: 'ERROR'; requestId: number; message: string };
