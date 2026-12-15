import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialSaveData } from '@/store/saveSchema';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

afterEach(() => {
  useBattleStore.getState().backToSetup();
  usePlayerStore.setState({ save: createInitialSaveData('2026-12-15T00:00:00.000Z') });
  vi.useRealTimers();
});

describe('useBattleStore sequential playback (B11)', () => {
  it('updates displayState step-by-step during playing_events instead of jumping to final turn state', () => {
    vi.useFakeTimers();

    const store = useBattleStore.getState();
    store.startTutorialDemoMatch();
    useBattleStore.getState().setSpeed(1);

    expect(useBattleStore.getState().phase).toBe('awaiting_player_input');
    expect(useBattleStore.getState().displayState?.turnNumber).toBe(1);

    useBattleStore.getState().playCard(0);

    // Canonical state is already at the end of turn 1 (turnNumber 2, enemy active, card drawn back to 3),
    // while displayState paused right after CARD_PLAYED (still turn 1, player active, hand size 2 before CARD_DRAWN).
    const immediate = useBattleStore.getState();
    expect(immediate.phase).toBe('playing_events');
    expect(immediate.state?.turnNumber).toBe(2);
    expect(immediate.state?.activeSide).toBe('enemy');
    expect(immediate.currentEvent?.type).toBe('CARD_PLAYED');
    expect(immediate.displayState?.turnNumber).toBe(1);
    expect(immediate.displayState?.activeSide).toBe('player');
    expect(immediate.displayState?.sides.player.assaults).toHaveLength(1);
    expect(immediate.displayState?.sides.player.hand).toHaveLength(2);
    expect(immediate.eventQueue.length).toBeGreaterThan(0);

    // Advance timers step-by-step until turn 1 playback finishes and enemy starts thinking
    let steps = 0;
    while (useBattleStore.getState().phase === 'playing_events' && steps < 20) {
      vi.advanceTimersToNextTimer();
      steps += 1;
    }

    const afterTurn1 = useBattleStore.getState();
    expect(steps).toBeGreaterThan(0);
    expect(afterTurn1.phase).toBe('ai_thinking');
    expect(afterTurn1.displayState).toBe(afterTurn1.state);
    expect(afterTurn1.displayState?.turnNumber).toBe(2);
    expect(afterTurn1.displayState?.sides.player.hand).toHaveLength(3);
  });

  it('flushes pending events and syncs displayState immediately when switching speed to 0 (instant)', () => {
    vi.useFakeTimers();

    useBattleStore.getState().startTutorialDemoMatch();
    useBattleStore.getState().setSpeed(1);
    useBattleStore.getState().playCard(0);

    expect(useBattleStore.getState().phase).toBe('playing_events');
    expect(useBattleStore.getState().displayState?.turnNumber).toBe(1);

    useBattleStore.getState().setSpeed(0);

    const synced = useBattleStore.getState();
    expect(synced.eventQueue).toHaveLength(0);
    expect(synced.phase).not.toBe('playing_events');
    expect(synced.displayState).toBe(synced.state);
    expect(synced.displayState?.turnNumber).toBe(2);
  });
});
