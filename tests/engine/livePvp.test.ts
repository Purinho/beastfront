import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import {
  calculateLiveEloDelta,
  evaluateTimeoutConsequence,
  generateLiveBotOpponent,
  generateRoomCode,
  getMatchmakingWindow,
  isMatchmakingCompatible,
  isValidRoomCode,
  LIVE_EMOTES,
  normalizeRoomCode,
  reconstructLiveMatchState,
} from '@/engine/livePvp';
import { PVP_RATING_FLOOR } from '@/engine/pvp';
import { createSeed } from '@/engine/rng';
import type { BattleAction, OwnedCardEntry } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { registry } from './helpers';

describe('Phase 10 Live-PvP Engine Core', () => {
  it('generates deterministic, valid animal room codes and normalizes input', () => {
    const codeA = generateRoomCode({ rngState: createSeed(42) });
    const codeB = generateRoomCode({ rngState: createSeed(42) });
    expect(codeA).toBe(codeB);
    expect(isValidRoomCode(codeA)).toBe(true);
    expect(normalizeRoomCode('  baer-42 ')).toBe('BAER-42');
    expect(isValidRoomCode('baer-42')).toBe(true);
    expect(isValidRoomCode('BAD')).toBe(false);
    expect(isValidRoomCode('1234-42')).toBe(false);
    expect(LIVE_EMOTES).toHaveLength(6);
  });

  it('applies staged matchmaking search windows (0-8s, 8-20s, >=20s bot fallback)', () => {
    const w1 = getMatchmakingWindow(3);
    expect(w1).toEqual({ tier: 1, maxPowerDiffRatio: 0.12, maxEloDiff: 150, shouldFallbackToBot: false });

    const w2 = getMatchmakingWindow(12);
    expect(w2).toEqual({ tier: 2, maxPowerDiffRatio: 0.25, maxEloDiff: 300, shouldFallbackToBot: false });

    const w3 = getMatchmakingWindow(20);
    expect(w3).toEqual({ tier: 3, maxPowerDiffRatio: 0.05, maxEloDiff: Infinity, shouldFallbackToBot: true });

    expect(
      isMatchmakingCompatible({ deckPower: 200, rating: 1000 }, { deckPower: 220, rating: 1100 }, 5)
    ).toBe(true);
    expect(
      isMatchmakingCompatible({ deckPower: 200, rating: 1000 }, { deckPower: 240, rating: 1100 }, 5)
    ).toBe(false);
    expect(
      isMatchmakingCompatible({ deckPower: 200, rating: 1000 }, { deckPower: 240, rating: 1200 }, 12)
    ).toBe(true);
    expect(
      isMatchmakingCompatible({ deckPower: 200, rating: 1000 }, { deckPower: 240, rating: 1350 }, 12)
    ).toBe(false);
  });

  it('generates deterministic valid bot fallback decks close to targetDeckPower', () => {
    for (const targetPower of [140, 320]) {
      const botA = generateLiveBotOpponent({
        targetDeckPower: targetPower,
        targetRating: 1050,
        seed: 777 + targetPower,
        catalog: CARD_CATALOG_BY_ID,
        releaseConfig: ACTIVE_RELEASE_CONFIG,
        registry,
      });
      const botB = generateLiveBotOpponent({
        targetDeckPower: targetPower,
        targetRating: 1050,
        seed: 777 + targetPower,
        catalog: CARD_CATALOG_BY_ID,
        releaseConfig: ACTIVE_RELEASE_CONFIG,
        registry,
      });

      expect(botA).toEqual(botB);
      expect(botA.deck.cards).toHaveLength(10);
      expect(Math.abs(botA.deckPower - targetPower)).toBeLessThanOrEqual(targetPower * 0.05);

      const syntheticInventory: OwnedCardEntry[] = botA.deck.cards.map((c) => ({
        definitionId: c.definitionId,
        fusionTier: c.fusionTier,
        level: c.level,
        count: 2,
      }));
      const validation = validateDeck(
        botA.deck,
        syntheticInventory,
        { [botA.deck.commanderId]: { level: botA.deck.commanderLevel } },
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      expect(validation.valid).toBe(true);
    }
  });

  it('tracks consecutive timeouts and forfeits on the 3rd consecutive timeout', () => {
    expect(evaluateTimeoutConsequence(0)).toEqual({ nextCount: 1, forfeitByAfk: false });
    expect(evaluateTimeoutConsequence(1)).toEqual({ nextCount: 2, forfeitByAfk: false });
    expect(evaluateTimeoutConsequence(2)).toEqual({ nextCount: 3, forfeitByAfk: true });
  });

  it('computes live Elo deltas with floor >= 800', () => {
    const win = calculateLiveEloDelta(1000, 1000, 'win');
    expect(win.delta).toBe(16);
    expect(win.newRating).toBe(1016);

    const loss = calculateLiveEloDelta(1000, 1000, 'loss');
    expect(loss.delta).toBe(-16);
    expect(loss.newRating).toBe(984);

    const floored = calculateLiveEloDelta(PVP_RATING_FLOOR, 1300, 'loss');
    expect(floored.newRating).toBe(PVP_RATING_FLOOR);
    expect(floored.delta).toBe(0);
  });

  it('reconstructs bit-identical state via deterministic lockstep actions', () => {
    const seed = 9001;
    const config = { ...DEFAULT_BATTLE_CONFIG, recordEvents: false };
    const playerDeck = STARTER_DECK;
    const enemyDeck = AI_REFERENCE_DECKS[0]!;

    let stepState = initBattle(playerDeck, enemyDeck, seed, config, CARD_CATALOG_BY_ID).state;
    const actions: BattleAction[] = [];

    for (let i = 0; i < 6 && stepState.winner === null; i += 1) {
      const action: BattleAction =
        stepState.sides[stepState.activeSide].hand.length > 0
          ? { type: 'PLAY_CARD', side: stepState.activeSide, handIndex: 0 }
          : { type: 'PASS_EMPTY_HAND', side: stepState.activeSide };
      actions.push(action);
      stepState = playTurn(stepState, action, registry, CARD_CATALOG_BY_ID).nextState;
    }

    const reconstructed = reconstructLiveMatchState({
      seed,
      playerDeck,
      enemyDeck,
      config,
      actions,
      catalog: CARD_CATALOG_BY_ID,
      registry,
    });

    expect(reconstructed).toEqual(stepState);
  });
});
