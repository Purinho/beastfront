import { describe, expect, it } from 'vitest';
import { getLegalActions } from '@/engine/battleEngine';
import type { BattleState, PlayerSide } from '@/engine/types';
import { start, step } from './helpers';

function playFirst(state: BattleState, side: PlayerSide): BattleState {
  const a = getLegalActions(state, side)[0]!;
  return step(state, a).nextState;
}

describe('turn pipeline', () => {
  it('initBattle: 3 cards in hand each, player starts in standard, enemy in surge', () => {
    const s = start();
    expect(s.sides.player.hand).toHaveLength(3);
    expect(s.sides.enemy.hand).toHaveLength(3);
    expect(s.activeSide).toBe('player');
    expect(start({ mode: 'surge' }).activeSide).toBe('enemy');
  });

  it('is deterministic for equal seeds and differs for different seeds', () => {
    const run = (seed: number) => {
      let s = start({}, seed);
      for (let i = 0; i < 12 && s.winner === null; i++) s = playFirst(s, s.activeSide);
      return JSON.stringify(s);
    };
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
  });

  it('does not mutate the input state', () => {
    const s = start();
    const before = JSON.stringify(s);
    step(s, getLegalActions(s, 'player')[0]!);
    expect(JSON.stringify(s)).toBe(before);
  });

  it('playing a card places it rightmost, draws back to 3 and passes the turn', () => {
    const s = start();
    const played = s.sides.player.hand[0]!;
    const { nextState, events } = step(s, { type: 'PLAY_CARD', side: 'player', handIndex: 0 });
    const field = [...nextState.sides.player.assaults, ...nextState.sides.player.structures];
    expect(field.map((c) => c.instanceId)).toContain(played.instanceId);
    expect(nextState.sides.player.hand).toHaveLength(3);
    expect(nextState.activeSide).toBe('enemy');
    expect(nextState.turnNumber).toBe(2);
    expect(events.some((e) => e.type === 'CARD_PLAYED')).toBe(true);
  });

  it('delay ticks only on already-laid cards before playing', () => {
    let s = start();
    s = playFirst(s, 'player');
    s = playFirst(s, 'enemy');
    const laid = [...s.sides.player.assaults, ...s.sides.player.structures][0]!;
    const delayBefore = laid.currentDelay;
    const second = step(s, getLegalActions(s, 'player')[0]!).nextState;
    const again = [...second.sides.player.assaults, ...second.sides.player.structures].find((c) => c.instanceId === laid.instanceId);
    if (again) expect(again.currentDelay).toBe(Math.max(0, delayBefore - 1));
  });

  it('rejects actions from the wrong side and PASS with a non-empty hand', () => {
    const s = start();
    expect(step(s, { type: 'PLAY_CARD', side: 'enemy', handIndex: 0 }).events).toHaveLength(0);
    expect(step(s, { type: 'PASS_EMPTY_HAND', side: 'player' }).nextState.turnNumber).toBe(1);
  });

  it('surrender ends the match immediately', () => {
    const { nextState, events } = step(start(), { type: 'SURRENDER', side: 'player' });
    expect(nextState.winner).toBe('enemy');
    expect(nextState.endReason).toBe('surrender');
    expect(events.at(-1)?.type).toBe('MATCH_ENDED');
  });

  it('a full match terminates with a winner or the 50-turn stalemate', () => {
    let s = start({ recordEvents: false }, 3);
    let guard = 0;
    while (s.winner === null && guard++ < 200) {
      const a = getLegalActions(s, s.activeSide)[0]!;
      s = step(s, a).nextState;
    }
    expect(s.winner).not.toBeNull();
    expect(s.turnNumber).toBeLessThanOrEqual(50);
  });

  it('stalemate at maxTurns yields draw', () => {
    const s = start({ maxTurns: 1 });
    expect(step(s, getLegalActions(s, 'player')[0]!).nextState.winner).toBe('draw');
  });

  it('commander at 0 HP ends the match', () => {
    const s = start();
    s.sides.enemy.commander.currentHp = 0;
    // an enemy commander at 0 HP is detected at the next resolution
    const afterPlay = step(s, getLegalActions(s, 'player')[0]!).nextState;
    expect(afterPlay.winner).toBe('player');
  });
});




