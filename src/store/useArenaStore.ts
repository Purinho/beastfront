import { create } from 'zustand';
import { z } from 'zod';
import { verifyPvpReplay } from '@/ai/pvpVerifier';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { SYSTEM_ARENA_DEFENDERS, type ArenaDefender } from '@/data/pvpSeason';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { calculateLiveEloDelta } from '@/engine/livePvp';
import {
  calculateEloDelta,
  PVP_DAILY_BONUS,
  PVP_DAILY_BONUS_MAX_WINS,
  PVP_RATING_FLOOR,
  PVP_START_RATING,
} from '@/engine/pvp';
import { createRegistry } from '@/engine/skills/registry';
import type { BattleReplayPayload, DeckDefinition } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { formatValidationError } from '@/i18n';
import { deckDefinitionSchema, type MatchRewardSummary } from './saveSchema';
import { usePlayerStore } from './usePlayerStore';

export const ARENA_STORAGE_KEY = 'beastfront.arena.v1';

const registry = createRegistry();

export interface ArenaMatchRecord {
  id: string;
  defenderId: string;
  defenderName: string;
  defenderRating: number;
  outcome: 'win' | 'loss';
  eloDelta: number;
  newRating: number;
  verified: boolean;
  dailyBonus: boolean;
  playedAt: string;
}

export interface ArenaStateData {
  schemaVersion: 1;
  rating: number;
  peakRating: number;
  liveRating: number;
  livePeakRating: number;
  defenseDeck: DeckDefinition | null;
  dailyWinsDate: string;
  dailyWinsCount: number;
  recentDefenderIds: string[];
  history: ArenaMatchRecord[];
}

const arenaMatchRecordSchema = z.object({
  id: z.string(),
  defenderId: z.string(),
  defenderName: z.string(),
  defenderRating: z.number().int(),
  outcome: z.enum(['win', 'loss']),
  eloDelta: z.number().int(),
  newRating: z.number().int(),
  verified: z.boolean(),
  dailyBonus: z.boolean(),
  playedAt: z.string(),
});

const arenaStateSchema = z.object({
  schemaVersion: z.literal(1),
  rating: z.number().int().min(PVP_RATING_FLOOR),
  peakRating: z.number().int().min(PVP_RATING_FLOOR),
  liveRating: z.number().int().min(PVP_RATING_FLOOR).default(PVP_START_RATING),
  livePeakRating: z.number().int().min(PVP_RATING_FLOOR).default(PVP_START_RATING),
  defenseDeck: deckDefinitionSchema.nullable(),
  dailyWinsDate: z.string(),
  dailyWinsCount: z.number().int().min(0),
  recentDefenderIds: z.array(z.string()),
  history: z.array(arenaMatchRecordSchema),
});

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialArenaState(): ArenaStateData {
  return {
    schemaVersion: 1,
    rating: PVP_START_RATING,
    peakRating: PVP_START_RATING,
    liveRating: PVP_START_RATING,
    livePeakRating: PVP_START_RATING,
    defenseDeck: null,
    dailyWinsDate: todayIsoDate(),
    dailyWinsCount: 0,
    recentDefenderIds: [],
    history: [],
  };
}

function loadArenaState(): ArenaStateData {
  try {
    const raw = localStorage.getItem(ARENA_STORAGE_KEY);
    if (!raw) return createInitialArenaState();
    const parsed = arenaStateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data as ArenaStateData;
  } catch {
    /* ignore storage errors */
  }
  return createInitialArenaState();
}

function persistArenaState(data: ArenaStateData): ArenaStateData {
  try {
    localStorage.setItem(ARENA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage quota errors */
  }
  return data;
}

export function getMatchedOpponents(arena: ArenaStateData): ArenaDefender[] {
  const lastId = arena.recentDefenderIds[0];
  const pool = SYSTEM_ARENA_DEFENDERS.filter((d) => d.id !== lastId);
  const band150 = pool.filter((d) => Math.abs(d.rating - arena.rating) <= 150);
  const band300 = pool.filter((d) => Math.abs(d.rating - arena.rating) <= 300);

  const chosen: ArenaDefender[] = [];
  const pushUnique = (list: readonly ArenaDefender[]): void => {
    for (const d of list) {
      if (chosen.length >= 3) break;
      if (!chosen.some((x) => x.id === d.id)) chosen.push(d);
    }
  };

  pushUnique(band150);
  if (chosen.length < 3) pushUnique(band300);
  if (chosen.length < 3) {
    const sorted = [...pool].sort(
      (a, b) => Math.abs(a.rating - arena.rating) - Math.abs(b.rating - arena.rating)
    );
    pushUnique(sorted);
  }
  return chosen.sort((a, b) => a.rating - b.rating);
}

export type ArenaTab = 'online' | 'friend' | 'async';

export interface PvpOutcomeSummary {
  eloDelta: number;
  newRating: number;
  dailyBonus: boolean;
  verified: boolean;
}

interface ArenaStore {
  arena: ArenaStateData;
  activeTab: ArenaTab;
  setActiveTab(tab: ArenaTab): void;
  setDefenseDeck(deck: DeckDefinition): { ok: true } | { ok: false; reason: string };
  recordArenaMatchResult(params: {
    defenderId: string;
    defenderName: string;
    defenderRating: number;
    replay: BattleReplayPayload;
    outcome: 'win' | 'loss' | 'draw';
    endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
    isRematch?: boolean;
  }): { reward: MatchRewardSummary; pvp: PvpOutcomeSummary };
  recordLiveRankedResult(params: {
    opponentName: string;
    opponentRating: number;
    outcome: 'win' | 'loss' | 'draw';
    endReason?: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
  }): { reward: MatchRewardSummary; pvp: PvpOutcomeSummary };
  recordLiveFriendResult(params: {
    outcome: 'win' | 'loss' | 'draw';
    endReason?: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
  }): MatchRewardSummary;
  resetArena(): void;
}

export const useArenaStore = create<ArenaStore>((set, get) => {
  const commit = (next: ArenaStateData): void => {
    set({ arena: persistArenaState(next) });
  };

  return {
    arena: loadArenaState(),
    activeTab: 'online',

    setActiveTab(tab) {
      set({ activeTab: tab });
    },

    setDefenseDeck(deck) {
      const save = usePlayerStore.getState().save;
      const validation = validateDeck(
        deck,
        save.inventory,
        save.commanders,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (!validation.valid) {
        const first = validation.errors[0];
        return {
          ok: false,
          reason: first ? formatValidationError(first, save.settings.locale) : 'Invalid deck',
        };
      }
      commit({
        ...get().arena,
        defenseDeck: structuredClone(deck),
      });
      return { ok: true };
    },

    recordArenaMatchResult(params) {
      const { arena } = get();
      const today = todayIsoDate();
      const prevDailyWins = arena.dailyWinsDate === today ? arena.dailyWinsCount : 0;
      const eloOutcome: 'win' | 'loss' = params.outcome === 'win' ? 'win' : 'loss';

      const verification = verifyPvpReplay(params.replay, {
        registry,
        catalogById: CARD_CATALOG_BY_ID,
      });
      const verified = verification.valid;

      const dailyBonus = eloOutcome === 'win' && prevDailyWins < PVP_DAILY_BONUS_MAX_WINS;
      const bonusGold = dailyBonus ? PVP_DAILY_BONUS.gold : 0;
      const bonusSp = dailyBonus ? PVP_DAILY_BONUS.sp : 0;
      const suppressRematchLoss = params.isRematch === true && eloOutcome === 'loss';

      const reward = usePlayerStore.getState().recordMatchResult({
        outcome: eloOutcome,
        endReason: params.endReason,
        playerPlayedTurns: params.playerPlayedTurns,
        bonusGold,
        bonusSp,
        ...(suppressRematchLoss
          ? { suppressReward: true, zeroRewardReason: 'pvp_rematch_loss' as const }
          : {}),
      });

      const elo = calculateEloDelta(arena.rating, params.defenderRating, eloOutcome);
      const record: ArenaMatchRecord = {
        id: `pvp_${Date.now()}`,
        defenderId: params.defenderId,
        defenderName: params.defenderName,
        defenderRating: params.defenderRating,
        outcome: eloOutcome,
        eloDelta: elo.attackerDelta,
        newRating: elo.attackerNewRating,
        verified,
        dailyBonus,
        playedAt: new Date().toISOString(),
      };

      const nextArena: ArenaStateData = {
        ...arena,
        rating: elo.attackerNewRating,
        peakRating: Math.max(arena.peakRating, elo.attackerNewRating),
        dailyWinsDate: today,
        dailyWinsCount: prevDailyWins + (eloOutcome === 'win' ? 1 : 0),
        recentDefenderIds: [
          params.defenderId,
          ...arena.recentDefenderIds.filter((id) => id !== params.defenderId),
        ].slice(0, 3),
        history: [record, ...arena.history].slice(0, 20),
      };
      commit(nextArena);

      return {
        reward,
        pvp: {
          eloDelta: elo.attackerDelta,
          newRating: elo.attackerNewRating,
          dailyBonus,
          verified,
        },
      };
    },

    recordLiveRankedResult(params) {
      const { arena } = get();
      const today = todayIsoDate();
      const prevDailyWins = arena.dailyWinsDate === today ? arena.dailyWinsCount : 0;
      const eloOutcome: 'win' | 'loss' = params.outcome === 'win' ? 'win' : 'loss';
      const dailyBonus = eloOutcome === 'win' && prevDailyWins < PVP_DAILY_BONUS_MAX_WINS;
      const bonusGold = dailyBonus ? PVP_DAILY_BONUS.gold : 0;
      const bonusSp = dailyBonus ? PVP_DAILY_BONUS.sp : 0;

      const reward = usePlayerStore.getState().recordMatchResult({
        outcome: eloOutcome,
        endReason: params.endReason ?? 'commander_defeated',
        playerPlayedTurns: params.playerPlayedTurns,
        bonusGold,
        bonusSp,
      });

      const elo = calculateLiveEloDelta(arena.liveRating, params.opponentRating, eloOutcome);
      const record: ArenaMatchRecord = {
        id: `live_${Date.now()}`,
        defenderId: 'live_ranked',
        defenderName: params.opponentName,
        defenderRating: params.opponentRating,
        outcome: eloOutcome,
        eloDelta: elo.delta,
        newRating: elo.newRating,
        verified: true,
        dailyBonus,
        playedAt: new Date().toISOString(),
      };

      commit({
        ...arena,
        liveRating: elo.newRating,
        livePeakRating: Math.max(arena.livePeakRating, elo.newRating),
        dailyWinsDate: today,
        dailyWinsCount: prevDailyWins + (eloOutcome === 'win' ? 1 : 0),
        history: [record, ...arena.history].slice(0, 20),
      });

      return {
        reward,
        pvp: {
          eloDelta: elo.delta,
          newRating: elo.newRating,
          dailyBonus,
          verified: true,
        },
      };
    },

    recordLiveFriendResult(params) {
      const outcome: 'win' | 'loss' = params.outcome === 'win' ? 'win' : 'loss';
      return usePlayerStore.getState().recordMatchResult({
        outcome,
        endReason: params.endReason ?? 'commander_defeated',
        playerPlayedTurns: params.playerPlayedTurns,
      });
    },

    resetArena() {
      commit(createInitialArenaState());
    },
  };
});
