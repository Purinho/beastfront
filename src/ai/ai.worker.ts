import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { createRegistry } from '@/engine/skills/registry';
import { chooseMove, DIFFICULTY_PROFILES, skipMatch } from './monteCarlo';
import type { AiWorkerRequest, AiWorkerResponse } from './workerProtocol';

interface WorkerScope {
  postMessage(message: AiWorkerResponse): void;
  onmessage: ((e: MessageEvent<AiWorkerRequest>) => void) | null;
}
const scope = self as unknown as WorkerScope;
const deps = { registry: createRegistry(), catalogById: CARD_CATALOG_BY_ID };

scope.onmessage = (e) => {
  const req = e.data;
  const t0 = performance.now();
  try {
    if (req.type === 'CANCEL') {
      scope.postMessage({ type: 'CANCELLED', requestId: req.requestId });
    } else if (req.type === 'CHOOSE_MOVE') {
      const profile = DIFFICULTY_PROFILES[req.difficulty];
      const r = chooseMove(req.state, req.side, deps, {
        timeBudgetMs: req.timeBudgetMs,
        maxRollouts: req.maxRollouts,
        seed: req.seed,
        epsilon: profile.epsilon,
      });
      scope.postMessage({
        type: 'MOVE_CHOSEN',
        requestId: req.requestId,
        chosenAction: r.action,
        rolloutsCompleted: r.rolloutsCompleted,
        winRatesByHandIndex: r.winRatesByHandIndex,
        elapsedMs: r.elapsedMs,
      });
    } else {
      const r = skipMatch(req.state, deps, {
        playerDifficulty: req.playerDifficulty,
        enemyDifficulty: req.enemyDifficulty,
        skipBudgetMsPerTurn: req.skipBudgetMsPerTurn,
        skipMaxRolloutsPerTurn: req.skipMaxRolloutsPerTurn,
        fixedEnemyRollouts: req.fixedEnemyRollouts,
        seed: req.seed,
        ...(req.matchSeed !== undefined ? { matchSeed: req.matchSeed } : {}),
      });
      scope.postMessage({
        type: 'MATCH_SKIPPED',
        requestId: req.requestId,
        finalState: r.finalState,
        actionsTaken: r.actionsTaken,
        elapsedMs: performance.now() - t0,
      });
    }
  } catch (err) {
    scope.postMessage({ type: 'ERROR', requestId: req.requestId, message: err instanceof Error ? err.message : String(err) });
  }
};

