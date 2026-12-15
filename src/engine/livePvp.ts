import { initBattle, playTurn } from './battleEngine';
import { calculateDeckPower } from './deckPower';
import { PVP_RATING_FLOOR } from './pvp';
import { createSeed, nextInt, pickRandom, type RngBox } from './rng';
import type {
  AiDifficulty,
  BattleAction,
  BattleConfig,
  BattleState,
  CardDefinition,
  CommanderDefinition,
  DeckCardRef,
  DeckDefinition,
  FusionTier,
  MainCardDefinition,
  SkillRegistry,
  ReleaseConfig,
} from './types';
import { isCardUnlocked } from './validation';

export const LIVE_TURN_BUDGET_SECONDS = 25;
export const LIVE_FUSE_WARNING_SECONDS = 10;
export const LIVE_MAX_CONSECUTIVE_TIMEOUTS = 3;
export const LIVE_RECONNECT_WINDOW_SECONDS = 45;
export const LIVE_EMOTE_COOLDOWN_MS = 3000;
export const LIVE_BOT_FALLBACK_SECONDS = 20;

export const LIVE_ANIMAL_WORDS = [
  'BAER',
  'FUCHS',
  'EULE',
  'DACHS',
  'LUCHS',
  'WOLF',
  'FALKE',
  'ELCH',
  'BIBER',
  'KRANICH',
  'WISENT',
  'GEPARD',
] as const;

export type LiveEmoteId =
  | 'hello'
  | 'good_move'
  | 'oops'
  | 'watch_out'
  | 'good_luck'
  | 'well_played';

export const LIVE_EMOTES: readonly { id: LiveEmoteId; emoji: string }[] = [
  { id: 'hello', emoji: '🦡' },
  { id: 'good_move', emoji: '🦊' },
  { id: 'oops', emoji: '🐻' },
  { id: 'watch_out', emoji: '🦉' },
  { id: 'good_luck', emoji: '🐍' },
  { id: 'well_played', emoji: '🦢' },
];

const LIVE_BOT_NAMES = [
  'Waldläufer-Milo',
  'Sturmpfote-Lina',
  'Eulenfeder-Leo',
  'Eisenbau-Nora',
  'Sonnenkamm-Tim',
  'Fuchsbau-Mia',
  'Klippenjäger-Ben',
  'Silberkralle-Jule',
] as const;

export function generateRoomCode(rng: RngBox): string {
  const animal = pickRandom(LIVE_ANIMAL_WORDS, rng);
  const num = 10 + nextInt(rng, 90);
  return `${animal}-${num}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z]{3,10}-\d{2,3}$/.test(normalizeRoomCode(code));
}

export interface MatchmakingWindow {
  tier: 1 | 2 | 3;
  maxPowerDiffRatio: number;
  maxEloDiff: number;
  shouldFallbackToBot: boolean;
}

export function getMatchmakingWindow(elapsedSeconds: number): MatchmakingWindow {
  if (elapsedSeconds < 8) {
    return {
      tier: 1,
      maxPowerDiffRatio: 0.12,
      maxEloDiff: 150,
      shouldFallbackToBot: false,
    };
  }
  if (elapsedSeconds < LIVE_BOT_FALLBACK_SECONDS) {
    return {
      tier: 2,
      maxPowerDiffRatio: 0.25,
      maxEloDiff: 300,
      shouldFallbackToBot: false,
    };
  }
  return {
    tier: 3,
    maxPowerDiffRatio: 0.05,
    maxEloDiff: Infinity,
    shouldFallbackToBot: true,
  };
}

export function isMatchmakingCompatible(
  a: { deckPower: number; rating: number },
  b: { deckPower: number; rating: number },
  elapsedSeconds: number
): boolean {
  const win = getMatchmakingWindow(elapsedSeconds);
  const maxPowerDiff = Math.max(1, a.deckPower) * win.maxPowerDiffRatio;
  if (Math.abs(a.deckPower - b.deckPower) > maxPowerDiff) return false;
  if (Math.abs(a.rating - b.rating) > win.maxEloDiff) return false;
  return true;
}

export interface LiveBotOpponentResult {
  name: string;
  avatarId: string;
  rating: number;
  difficulty: AiDifficulty;
  deck: DeckDefinition;
  deckPower: number;
}

function nextTier(tier: FusionTier): FusionTier | null {
  if (tier === 'single') return 'dual';
  if (tier === 'dual') return 'quad';
  return null;
}

export function generateLiveBotOpponent(params: {
  targetDeckPower: number;
  targetRating: number;
  seed: number;
  catalog: Readonly<Record<string, CardDefinition>>;
  releaseConfig: ReleaseConfig;
  registry: SkillRegistry;
}): LiveBotOpponentResult {
  const rng: RngBox = { rngState: createSeed(params.seed) };
  const allSorted = Object.values(params.catalog).sort((a, b) => a.id.localeCompare(b.id));

  const unlockedCommanders: CommanderDefinition[] = [];
  const unlockedMainCards: MainCardDefinition[] = [];

  for (const card of allSorted) {
    if (!isCardUnlocked(card, params.catalog, params.releaseConfig, params.registry)) {
      continue;
    }
    if (card.type === 'commander') {
      unlockedCommanders.push(card);
    } else if (card.tokenOnly !== true) {
      unlockedMainCards.push(card);
    }
  }

  if (unlockedCommanders.length === 0 || unlockedMainCards.length < 5) {
    throw new Error('Not enough unlocked cards to generate live bot opponent');
  }

  const commander = pickRandom(unlockedCommanders, rng);
  const avgPowerTarget = Math.max(10, (params.targetDeckPower - 12) / 10);

  const eligiblePool = unlockedMainCards.filter((card) => {
    if (avgPowerTarget < 15) return card.rarity === 'common';
    if (avgPowerTarget < 21) return card.rarity === 'common' || card.rarity === 'rare';
    if (avgPowerTarget < 28) return card.rarity !== 'legendary';
    return true;
  });
  const pool = eligiblePool.length >= 6 ? eligiblePool : unlockedMainCards;

  const cards: DeckCardRef[] = [];
  const copyCounts = new Map<string, number>();

  while (cards.length < 10) {
    const candidate = pickRandom(pool, rng);
    const limit = candidate.rarity === 'legendary' ? 1 : 2;
    const current = copyCounts.get(candidate.id) ?? 0;
    if (current >= limit) continue;
    copyCounts.set(candidate.id, current + 1);
    cards.push({
      definitionId: candidate.id,
      fusionTier: 'single',
      level: 1,
    });
  }

  const deck: DeckDefinition = {
    id: `live_bot_${createSeed(params.seed)}`,
    name: 'Live Bot',
    commanderId: commander.id,
    commanderLevel: 1,
    cards,
  };

  let currentPower = calculateDeckPower(deck, params.catalog).total;
  let bestDiff = Math.abs(params.targetDeckPower - currentPower);

  for (let step = 0; step < 120; step += 1) {
    let bestAction: (() => void) | null = null;
    let bestNextDiff = bestDiff;

    if (deck.commanderLevel < commander.levels.length) {
      deck.commanderLevel += 1;
      const nextPower = calculateDeckPower(deck, params.catalog).total;
      deck.commanderLevel -= 1;
      const diff = Math.abs(params.targetDeckPower - nextPower);
      if (diff < bestNextDiff) {
        bestNextDiff = diff;
        bestAction = () => {
          deck.commanderLevel += 1;
        };
      }
    }

    for (let i = 0; i < deck.cards.length; i += 1) {
      const ref = deck.cards[i]!;
      const def = params.catalog[ref.definitionId];
      if (!def || def.type === 'commander') continue;

      const maxLv = def.tiers[ref.fusionTier].length;
      if (ref.level < maxLv) {
        const origLevel = ref.level;
        ref.level = origLevel + 1;
        const nextPower = calculateDeckPower(deck, params.catalog).total;
        ref.level = origLevel;
        const diff = Math.abs(params.targetDeckPower - nextPower);
        if (diff < bestNextDiff) {
          bestNextDiff = diff;
          bestAction = () => {
            ref.level = origLevel + 1;
          };
        }
      }

      const upgradedTier = nextTier(ref.fusionTier);
      if (upgradedTier) {
        const origTier = ref.fusionTier;
        const origLevel = ref.level;
        const nextMaxLv = def.tiers[upgradedTier].length;
        ref.fusionTier = upgradedTier;
        ref.level = Math.min(origLevel, nextMaxLv);
        const nextPower = calculateDeckPower(deck, params.catalog).total;
        ref.fusionTier = origTier;
        ref.level = origLevel;
        const diff = Math.abs(params.targetDeckPower - nextPower);
        if (diff < bestNextDiff) {
          bestNextDiff = diff;
          bestAction = () => {
            ref.fusionTier = upgradedTier;
            ref.level = Math.min(origLevel, nextMaxLv);
          };
        }
      }
    }

    if (!bestAction) break;
    bestAction();
    currentPower = calculateDeckPower(deck, params.catalog).total;
    bestDiff = bestNextDiff;
    if (bestDiff === 0) break;
  }

  const name = pickRandom(LIVE_BOT_NAMES, rng);
  const ratingOffset = nextInt(rng, 41) - 20;
  const rating = Math.max(PVP_RATING_FLOOR, params.targetRating + ratingOffset);
  const difficulty: AiDifficulty = params.targetDeckPower >= 260 ? 'hard' : 'medium';

  return {
    name,
    avatarId: commander.id,
    rating,
    difficulty,
    deck,
    deckPower: currentPower,
  };
}

export function evaluateTimeoutConsequence(consecutiveTimeouts: number): {
  nextCount: number;
  forfeitByAfk: boolean;
} {
  const nextCount = Math.max(0, consecutiveTimeouts) + 1;
  return {
    nextCount,
    forfeitByAfk: nextCount >= LIVE_MAX_CONSECUTIVE_TIMEOUTS,
  };
}

export function calculateLiveEloDelta(
  playerRating: number,
  opponentRating: number,
  outcome: 'win' | 'loss'
): { newRating: number; delta: number } {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actual = outcome === 'win' ? 1 : 0;
  const k = playerRating < 1300 ? 32 : 24;
  const rawDelta = Math.round(k * (actual - expected));
  const newRating = Math.max(PVP_RATING_FLOOR, playerRating + rawDelta);
  return {
    newRating,
    delta: newRating - playerRating,
  };
}

export function reconstructLiveMatchState(params: {
  seed: number;
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  config: BattleConfig;
  actions: readonly BattleAction[];
  catalog: Readonly<Record<string, CardDefinition>>;
  registry: SkillRegistry;
}): BattleState {
  let state = initBattle(
    params.playerDeck,
    params.enemyDeck,
    params.seed,
    params.config,
    params.catalog
  ).state;

  for (const action of params.actions) {
    if (state.winner !== null) break;
    state = playTurn(state, action, params.registry, params.catalog).nextState;
  }

  return state;
}
