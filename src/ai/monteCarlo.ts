import { cloneBattleState, getLegalActions, playTurn } from '@/engine/battleEngine';
import { createSeed, deriveAiSeed, nextFloat, nextInt, pickRandom, shuffleInPlace } from '@/engine/rng';
import { opponent } from '@/engine/stats';
import type {
  AiDifficulty,
  BattleAction,
  BattleState,
  CardDefinition,
  PlayerSide,
  SkillRegistry,
} from '@/engine/types';

export interface AiDeps {
  registry: SkillRegistry;
  catalogById: Readonly<Record<string, CardDefinition>>;
}

export interface ChooseMoveOptions {
  timeBudgetMs: number;
  maxRollouts: number | null;
  seed: number;
  epsilon?: number;
}

export interface ChooseMoveResult {
  action: BattleAction;
  rolloutsCompleted: number;
  winRatesByHandIndex: number[];
  elapsedMs: number;
}

export const DIFFICULTY_PROFILES: Readonly<
  Record<AiDifficulty, { timeBudgetMs: number; maxRollouts: number; epsilon: number }>
> = {
  easy: { timeBudgetMs: 80, maxRollouts: 18, epsilon: 0.25 },
  medium: { timeBudgetMs: 200, maxRollouts: 60, epsilon: 0.08 },
  hard: { timeBudgetMs: 400, maxRollouts: 240, epsilon: 0 },
};

const now = (): number => performance.now();

/** Hide the opponent's hidden information: re-deal hand/deck from the unordered pool. */
export function determinizeState(state: BattleState, side: PlayerSide, rng: { rngState: number }): BattleState {
  const s = cloneBattleState(state);
  const opp = s.sides[opponent(side)];
  const handLen = opp.hand.length;
  const pool = shuffleInPlace([...opp.hand, ...opp.deck], rng);
  opp.hand = pool.slice(0, handLen);
  opp.deck = pool.slice(handLen);
  shuffleInPlace(s.sides[side].deck, rng);
  s.rngState = createSeed(nextInt(rng, 0x7fffffff));
  s.config = { ...s.config, recordEvents: false };
  return s;
}

function rollout(start: BattleState, side: PlayerSide, deps: AiDeps, rng: { rngState: number }): number {
  let s = start;
  let guard = 0;
  while (s.winner === null && guard++ < 400) {
    const action = pickRandom(getLegalActions(s, s.activeSide), rng);
    s = playTurn(s, action, deps.registry, deps.catalogById).nextState;
  }
  if (s.winner === side) return 1;
  if (s.winner === 'draw' || s.winner === null) return 0.5;
  return 0;
}

export function chooseMove(
  state: BattleState,
  side: PlayerSide,
  deps: AiDeps,
  options: ChooseMoveOptions
): ChooseMoveResult {
  const t0 = now();
  const hand = state.sides[side].hand;
  if (hand.length === 0) {
    return { action: { type: 'PASS_EMPTY_HAND', side }, rolloutsCompleted: 0, winRatesByHandIndex: [], elapsedMs: 0 };
  }
  if (hand.length === 1) {
    return { action: { type: 'PLAY_CARD', side, handIndex: 0 }, rolloutsCompleted: 0, winRatesByHandIndex: [0.5], elapsedMs: 0 };
  }
  const rng = { rngState: createSeed(options.seed) };
  // De-duplicate identical hand cards before rolling out.
  const groups = new Map<string, number[]>();
  hand.forEach((c, i) => {
    const key = c.definitionId + '|' + String(c.fusionTier) + '|' + String(c.level);
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  const reps = [...groups.values()];
  const winSum = reps.map(() => 0);
  const runs = reps.map(() => 0);

  if (options.epsilon !== undefined && options.epsilon > 0 && nextFloat(rng) < options.epsilon) {
    const group = pickRandom(reps, rng);
    return { action: { type: 'PLAY_CARD', side, handIndex: group[0] ?? 0 }, rolloutsCompleted: 0, winRatesByHandIndex: [], elapsedMs: now() - t0 };
  }

  let total = 0;
  const limit = options.maxRollouts ?? Number.POSITIVE_INFINITY;
  let round = 0;
  while (round === 0 || (total < limit && now() - t0 < options.timeBudgetMs)) {
    for (let k = 0; k < reps.length; k++) {
      const idx = reps[k]?.[0] ?? 0;
      const sim = determinizeState(state, side, rng);
      const first = playTurn(sim, { type: 'PLAY_CARD', side, handIndex: idx }, deps.registry, deps.catalogById).nextState;
      winSum[k] = (winSum[k] ?? 0) + rollout(first, side, deps, rng);
      runs[k] = (runs[k] ?? 0) + 1;
      total++;
    }
    round++;
    if (total >= limit) break;
  }

  let best = 0;
  let bestRate = -1;
  const rates = reps.map((_, k) => (winSum[k] ?? 0) / Math.max(1, runs[k] ?? 1));
  rates.forEach((r, k) => {
    if (r > bestRate) {
      bestRate = r;
      best = k;
    }
  });
  const winRatesByHandIndex = hand.map((_, i) => {
    const k = reps.findIndex((g) => g.includes(i));
    return rates[k] ?? 0;
  });
  return {
    action: { type: 'PLAY_CARD', side, handIndex: reps[best]?.[0] ?? 0 },
    rolloutsCompleted: total,
    winRatesByHandIndex,
    elapsedMs: now() - t0,
  };
}

export interface SkipParams {
  playerDifficulty: AiDifficulty;
  enemyDifficulty: AiDifficulty;
  skipBudgetMsPerTurn: number;
  skipMaxRolloutsPerTurn: number;
  fixedEnemyRollouts: number | null;
  seed: number;
  matchSeed?: number;
}

/** Plays the match to its end with the AI on both sides. */
export function skipMatch(
  start: BattleState,
  deps: AiDeps,
  params: SkipParams
): { finalState: BattleState; actionsTaken: BattleAction[] } {
  const originalRecord = start.config.recordEvents;
  let s: BattleState = { ...cloneBattleState(start), config: { ...start.config, recordEvents: false } };
  const actions: BattleAction[] = [];
  let guard = 0;
  while (s.winner === null && guard++ < 200) {
    const side = s.activeSide;
    const diff = side === 'player' ? params.playerDifficulty : params.enemyDifficulty;
    const fixed = side === 'enemy' ? params.fixedEnemyRollouts : null;
    const turnSeed =
      fixed !== null && params.matchSeed !== undefined
        ? deriveAiSeed(params.matchSeed, s.turnNumber)
        : params.seed + s.turnNumber;
    const result = chooseMove(s, side, deps, {
      timeBudgetMs: fixed !== null ? Number.POSITIVE_INFINITY : params.skipBudgetMsPerTurn,
      maxRollouts: fixed ?? params.skipMaxRolloutsPerTurn,
      seed: turnSeed,
      epsilon: fixed !== null ? 0 : DIFFICULTY_PROFILES[diff].epsilon,
    });
    actions.push(result.action);
    s = playTurn(s, result.action, deps.registry, deps.catalogById).nextState;
  }
  return { finalState: { ...s, config: { ...s.config, recordEvents: originalRecord } }, actionsTaken: actions };
}


