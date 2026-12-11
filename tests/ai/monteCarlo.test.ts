import { describe, expect, it } from 'vitest';
import { chooseMove, skipMatch } from '@/ai/monteCarlo';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { registry, start } from '../engine/helpers';

const deps = { registry, catalogById: CARD_CATALOG_BY_ID };

describe('monteCarlo', () => {
  it('fast-path: empty hand passes, single card plays index 0', () => {
    const s = start();
    s.sides.player.hand = [];
    expect(chooseMove(s, 'player', deps, { timeBudgetMs: 10, maxRollouts: 4, seed: 1 }).action.type).toBe('PASS_EMPTY_HAND');
    const s2 = start();
    s2.sides.player.hand = s2.sides.player.hand.slice(0, 1);
    const r = chooseMove(s2, 'player', deps, { timeBudgetMs: 10, maxRollouts: 4, seed: 1 });
    expect(r.action).toEqual({ type: 'PLAY_CARD', side: 'player', handIndex: 0 });
    expect(r.rolloutsCompleted).toBe(0);
  });

  it('is deterministic with a fixed rollout count and infinite budget', () => {
    const s = start({}, 5);
    const o = { timeBudgetMs: Number.POSITIVE_INFINITY, maxRollouts: 12, seed: 99 };
    const a = chooseMove(s, 'player', deps, o);
    const b = chooseMove(s, 'player', deps, o);
    expect(a.action).toEqual(b.action);
    expect(a.winRatesByHandIndex).toEqual(b.winRatesByHandIndex);
  });

  it('returns a legal action and respects the rollout cap', () => {
    const s = start({}, 2);
    const r = chooseMove(s, 'player', deps, { timeBudgetMs: Number.POSITIVE_INFINITY, maxRollouts: 6, seed: 3 });
    expect(r.action.type).toBe('PLAY_CARD');
    expect(r.rolloutsCompleted).toBeLessThanOrEqual(9);
  });

  it('skipMatch finishes the match', () => {
    const s = start({}, 4);
    const r = skipMatch(s, deps, {
      playerDifficulty: 'easy',
      enemyDifficulty: 'easy',
      skipBudgetMsPerTurn: 5,
      skipMaxRolloutsPerTurn: 3,
      fixedEnemyRollouts: null,
      seed: 1,
    });
    expect(r.finalState.winner).not.toBeNull();
    expect(r.actionsTaken.length).toBeGreaterThan(0);
  });
});
