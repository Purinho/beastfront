import { afterEach, describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import {
  TUTORIAL_DEMO_SEED,
  TUTORIAL_DEMO_SKILLS,
  TUTORIAL_ENEMY_DECK,
  TUTORIAL_PLAYER_DECK,
} from '@/data/tutorial';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import { createRegistry } from '@/engine/skills/registry';
import { createInitialSaveData } from '@/store/saveSchema';
import { usePlayerStore } from '@/store/usePlayerStore';

afterEach(() => {
  usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
});

describe('tutorial progress', () => {
  it('runs the 4-step in-app tutorial deterministically and grants each reward once', () => {
    usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
    const store = usePlayerStore.getState();
    store.startTutorial({ displayName: 'Flinke Kralle', avatarId: 'cmd_sw_nyx' });
    expect(usePlayerStore.getState().save.tutorial.started).toBe(true);
    expect(usePlayerStore.getState().save.profile.avatarId).toBe('cmd_sw_nyx');
    expect(usePlayerStore.getState().save.decks[0]?.commanderId).toBe('cmd_sw_nyx');

    // Step 1: Demo Battle -> +50 Gold, +20 SP + demo skills in seenSkillIds
    expect(store.completeTutorialStep(1)).toEqual([]);
    expect(usePlayerStore.getState().save.gold).toBe(250);
    expect(usePlayerStore.getState().save.sp).toBe(60);
    expect(usePlayerStore.getState().save.tutorial.seenSkillIds).toEqual(
      expect.arrayContaining([...TUTORIAL_DEMO_SKILLS])
    );
    expect(store.completeTutorialStep(1)).toBeNull();

    // Step 2: Free Starter Booster in Shop -> deterministic 3 cards, 0 Gold cost
    const pulls = store.completeTutorialStep(2);
    expect(pulls).toHaveLength(3);
    expect(usePlayerStore.getState().save.gold).toBe(250);
    expect(usePlayerStore.getState().save.tutorial.completedStep).toBe(2);
    expect(store.completeTutorialStep(2)).toBeNull();

    // Step 3: Forge Upgrade + Deck Swap -> +50 Gold
    store.completeTutorialStep(3);
    expect(usePlayerStore.getState().save.gold).toBe(300);
    expect(usePlayerStore.getState().save.tutorial.completedStep).toBe(3);

    // Step 4: Start Campaign
    expect(store.completeTutorialStep(4)).toEqual([]);
    expect(usePlayerStore.getState().save.tutorial.completedStep).toBe(4);

    // Determinism check for step 2 starter booster
    usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
    const restarted = usePlayerStore.getState();
    restarted.startTutorial({ displayName: 'Flinke Kralle', avatarId: 'cmd_sw_nyx' });
    restarted.completeTutorialStep(1);
    expect(restarted.completeTutorialStep(2)?.map(({ card }) => card.id)).toEqual(
      pulls?.map(({ card }) => card.id)
    );
  });

  it('allows ending tutorial at any time and remembers seen skills & coachmarks idempotently', () => {
    usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
    const store = usePlayerStore.getState();
    store.startTutorial({ displayName: 'Mutiger Dachs', avatarId: 'cmd_ib_brann' });
    store.markSkillsSeen(['Raze', 'Counter']);
    store.markSkillsSeen(['Raze']);
    store.markHintSeen('hint_quick_battle');
    store.markHintSeen('hint_quick_battle');
    expect(usePlayerStore.getState().save.tutorial.seenSkillIds).toEqual(['Raze', 'Counter']);
    expect(usePlayerStore.getState().save.tutorial.seenHints).toEqual(['hint_quick_battle']);

    store.endTutorial();
    const afterEnd = usePlayerStore.getState().save;
    expect(afterEnd.tutorial).toMatchObject({ completedStep: 4, skipped: true, started: true });
    expect(afterEnd.gold).toBe(200);
    expect(afterEnd.sp).toBe(40);
    expect(store.completeTutorialStep(1)).toBeNull();
  });

  it('skips directly to the hub state without granting tutorial rewards', () => {
    usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
    usePlayerStore.getState().skipTutorial({
      displayName: 'Mutiger Dachs',
      avatarId: 'cmd_ib_brann',
    });

    const save = usePlayerStore.getState().save;
    expect(save.tutorial).toMatchObject({ completedStep: 4, skipped: true, started: true });
    expect(save.starterPackClaimed).toBe(true);
    expect(save.gold).toBe(200);
    expect(save.sp).toBe(40);
  });

  it('marks deckEdited when modifying a deck and swaps cards atomically', () => {
    usePlayerStore.setState({ save: createInitialSaveData('2026-12-14T00:00:00.000Z') });
    usePlayerStore.getState().startTutorial({ displayName: 'Mutiger Dachs', avatarId: 'cmd_ib_brann' });
    const save = usePlayerStore.getState().save;
    const slotIndex = save.decks[0]!.cards.findIndex((card) => card.definitionId === 'ib_04');

    const result = usePlayerStore.getState().swapDeckCard(save.activeDeckId, slotIndex, {
      definitionId: 'sw_05',
      fusionTier: 'single',
      level: 1,
    });

    expect(result.ok).toBe(true);
    const updated = usePlayerStore.getState().save;
    expect(updated.tutorial.deckEdited).toBe(true);
    expect(updated.decks[0]!.cards).toHaveLength(10);
    expect(updated.decks[0]!.cards[slotIndex]?.definitionId).toBe('sw_05');
  });

  it('plays the guided demo battle deterministically to a guaranteed player victory', () => {
    const registry = createRegistry();
    const { state } = initBattle(
      TUTORIAL_PLAYER_DECK,
      TUTORIAL_ENEMY_DECK,
      TUTORIAL_DEMO_SEED,
      DEFAULT_BATTLE_CONFIG,
      CARD_CATALOG_BY_ID
    );
    expect(state.sides.player.hand.map((c) => c.definitionId)).toEqual(['ib_01', 'ib_03', 'sw_02']);

    let current = state;
    while (!current.winner) {
      const side = current.activeSide;
      const action =
        current.sides[side].hand.length > 0
          ? ({ type: 'PLAY_CARD', side, handIndex: 0 } as const)
          : ({ type: 'PASS_EMPTY_HAND', side } as const);
      current = playTurn(current, action, registry, CARD_CATALOG_BY_ID).nextState;
    }

    expect(current.winner).toBe('player');
    expect(current.sides.player.commander.currentHp).toBe(34);
  });
});
