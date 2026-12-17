import { describe, expect, it } from 'vitest';
import {
  ALL_CAMPAIGN_MISSIONS,
  CAMPAIGN_CHAPTERS,
  getCampaignConfigStopIndex,
  getCampaignMissionById,
  getNextCampaignMission,
  getUnseenMissionSkills,
  isMissionAllowedByConfig,
  isMissionBlockedByConfig,
  isMissionUnlocked,
  MAIN_CAMPAIGN_MISSIONS,
  type CampaignMission,
} from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import {
  CAMPAIGN_DAILY_REPEAT_LIMIT,
  COMMANDER_DUPLICATE_COMPENSATION_SP,
} from '@/data/economy';
import {
  WAVE1_RELEASE_CONFIG,
  WAVE3_RELEASE_CONFIG,
  WAVE3_SKILLS,
} from '@/data/releaseConfig';
import { TUTORIAL_DEMO_SKILLS } from '@/data/tutorial';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import { resolveCardStats } from '@/engine/cardStats';
import { createRegistry } from '@/engine/skills/registry';
import type { BattleState } from '@/engine/types';
import {
  applyCampaignMissionResult,
  applyRegionChestClaim,
  createInitialSaveData,
  evaluateMissionStars,
  getInventoryCount,
  type SaveDataV1,
} from '@/store/saveSchema';

const registry = createRegistry();

function canSolvePuzzleWithinLimit(mission: CampaignMission): boolean {
  const puzzle = mission.puzzle;
  if (!puzzle) return false;
  const maxTurns = puzzle.maxTurnsToWin * 2;
  const config = {
    ...DEFAULT_BATTLE_CONFIG,
    mode: mission.mode,
    stalemateRule: 'attacker_loss' as const,
    maxTurns,
    recordEvents: false,
    bges: [],
  };
  const { state: initialState } = initBattle(
    puzzle.playerDeck,
    mission.enemyDeck,
    1,
    config,
    CARD_CATALOG_BY_ID,
    {
      startingEnemyCommanderHp: puzzle.startingEnemyCommanderHp,
      ...(puzzle.startingEnemyField ? { startingEnemyField: puzzle.startingEnemyField } : {}),
      ...(puzzle.startingPlayerField ? { startingPlayerField: puzzle.startingPlayerField } : {}),
      fixedPlayerDeckOrder: true,
      fixedEnemyDeckOrder: true,
    }
  );

  // Bounded DFS over legal player hand plays
  const search = (state: BattleState): boolean => {
    if (state.winner === 'player') {
      return state.sides.player.playedTurns <= puzzle.maxTurnsToWin;
    }
    if (state.winner !== null) return false;
    if (state.activeSide === 'enemy') {
      const enemyHand = state.sides.enemy.hand;
      const turnIdx = state.sides.enemy.playedTurns;
      const rawIdx = puzzle.fixedEnemyActions?.[turnIdx] ?? 0;
      const action =
        enemyHand.length > 0
          ? {
              type: 'PLAY_CARD' as const,
              side: 'enemy' as const,
              handIndex: Math.min(rawIdx, enemyHand.length - 1),
            }
          : { type: 'PASS_EMPTY_HAND' as const, side: 'enemy' as const };
      const res = playTurn(state, action, registry, CARD_CATALOG_BY_ID);
      return search(res.nextState);
    }
    if (state.sides.player.playedTurns >= puzzle.maxTurnsToWin) return false;
    const hand = state.sides.player.hand;
    if (hand.length === 0) {
      const res = playTurn(
        state,
        { type: 'PASS_EMPTY_HAND', side: 'player' },
        registry,
        CARD_CATALOG_BY_ID
      );
      return search(res.nextState);
    }
    for (let i = 0; i < hand.length; i++) {
      const res = playTurn(
        state,
        { type: 'PLAY_CARD', side: 'player', handIndex: i },
        registry,
        CARD_CATALOG_BY_ID
      );
      if (search(res.nextState)) return true;
    }
    return false;
  };

  return search(initialState);
}

describe('campaign (64-station World Map)', () => {
  it('defines 6 regions, 64 unique missions (48 main + 16 return), 3 chests per region, and valid decks', () => {
    expect(CAMPAIGN_CHAPTERS).toHaveLength(6);
    expect(ALL_CAMPAIGN_MISSIONS).toHaveLength(64);
    expect(MAIN_CAMPAIGN_MISSIONS).toHaveLength(48);
    expect(new Set(ALL_CAMPAIGN_MISSIONS.map((m) => m.id)).size).toBe(64);

    for (const ch of CAMPAIGN_CHAPTERS) {
      expect(ch.chests).toHaveLength(3);
      expect(ch.missions.filter((m) => m.pathType === 'main')).toHaveLength(8);
    }

    for (const mission of ALL_CAMPAIGN_MISSIONS) {
      const deck = mission.enemyDeck;
      expect(deck.cards, mission.id).toHaveLength(10);
      const cmdDef = CARD_CATALOG_BY_ID[deck.commanderId];
      expect(cmdDef?.type, mission.id).toBe('commander');
      if (cmdDef) {
        expect(() => resolveCardStats(cmdDef, null, deck.commanderLevel)).not.toThrow();
      }
      for (const ref of deck.cards) {
        const def = CARD_CATALOG_BY_ID[ref.definitionId];
        expect(def, `${mission.id}:${ref.definitionId}`).toBeDefined();
        if (def) {
          expect(() => resolveCardStats(def, ref.fusionTier, ref.level)).not.toThrow();
        }
      }
    }
  });

  it('verifies all 12 tactical puzzles are deterministically winnable within maxTurnsToWin', () => {
    const puzzles = ALL_CAMPAIGN_MISSIONS.filter((m) => m.nodeKind === 'puzzle');
    expect(puzzles).toHaveLength(12);
    const unsolvable = puzzles.filter((p) => !canSolvePuzzleWithinLimit(p)).map((p) => p.id);
    expect(unsolvable).toEqual([]);
  });

  it('enforces linear main-path progression, return-path prerequisites, and wave release gating', () => {
    expect(isMissionUnlocked('c1_m1', [], WAVE1_RELEASE_CONFIG)).toBe(true);
    expect(isMissionUnlocked('c1_m2', [], WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isMissionUnlocked('c1_m2', ['c1_m1'], WAVE1_RELEASE_CONFIG)).toBe(true);
    // Wave 1 allows all 24 Act 1 main missions while blocking Wave 2 return & R4+
    expect(
      isMissionUnlocked(
        'c2_m1',
        ['c1_m1', 'c1_m2', 'c1_m3', 'c1_m4', 'c1_m5', 'c1_m6', 'c1_m7', 'c1_m8'],
        WAVE1_RELEASE_CONFIG
      )
    ).toBe(true);
    expect(isMissionUnlocked('c1_r2_1', ['c3_m8'], WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isMissionUnlocked('c1_r2_1', ['c3_m8'], WAVE3_RELEASE_CONFIG)).toBe(true);
    expect(isMissionUnlocked('c1_r2_2', ['c3_m8'], WAVE3_RELEASE_CONFIG)).toBe(false);
    expect(isMissionUnlocked('c1_r2_2', ['c3_m8', 'c1_r2_1'], WAVE3_RELEASE_CONFIG)).toBe(true);
    expect(isMissionUnlocked('c4_m1', ['c3_m8'], WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isMissionUnlocked('c4_m1', ['c3_m8'], WAVE3_RELEASE_CONFIG)).toBe(true);
  });

  it('stops campaign progression immediately when any mission card or drop uses a locked skill', () => {
    const withoutCounterSkills = new Set(WAVE3_RELEASE_CONFIG.enabledSkills);
    withoutCounterSkills.delete('Counter');
    const customConfig = { ...WAVE3_RELEASE_CONFIG, enabledSkills: withoutCounterSkills };

    expect(getCampaignConfigStopIndex(customConfig)).toBe(2); // Stops right before c1_m3
    expect(isMissionBlockedByConfig('c1_m1', customConfig)).toBe(false);
    expect(isMissionBlockedByConfig('c1_m2', customConfig)).toBe(false);
    expect(isMissionBlockedByConfig('c1_m3', customConfig)).toBe(true);
    expect(isMissionBlockedByConfig('c1_m4', customConfig)).toBe(true);
    expect(isMissionUnlocked('c1_m3', ['c1_m1', 'c1_m2'], customConfig)).toBe(false);
    expect(getNextCampaignMission('c1_m2', customConfig)).toBeNull();

    const withoutRazeSkills = new Set(WAVE3_RELEASE_CONFIG.enabledSkills);
    withoutRazeSkills.delete('Raze');
    const noRazeConfig = { ...WAVE3_RELEASE_CONFIG, enabledSkills: withoutRazeSkills };
    expect(isMissionAllowedByConfig(getCampaignMissionById('c1_m1')!, noRazeConfig)).toBe(false);
    expect(getCampaignConfigStopIndex(noRazeConfig)).toBe(0);
  });

  it('paces Wave-1, Wave-2, and Wave-3 skills smoothly across all 64 stations and covers all 38 skills', () => {
    const seen = new Set<string>(TUTORIAL_DEMO_SKILLS);
    const introducedByMission: Record<string, string[]> = {};

    for (const m of ALL_CAMPAIGN_MISSIONS) {
      const unseen = getUnseenMissionSkills(m, [...seen], WAVE3_RELEASE_CONFIG);
      introducedByMission[m.id] = unseen;
      unseen.forEach((s) => seen.add(s));
    }

    expect(introducedByMission.c1_m1).toEqual([]);
    expect(introducedByMission.c1_m2).toEqual(['Raze']);
    expect(introducedByMission.c1_m3).toEqual(['Counter']);
    expect(introducedByMission.c1_m4).toEqual(['Pierce']);
    expect(introducedByMission.c2_m1).toEqual(expect.arrayContaining(['Inspire']));
    expect(introducedByMission.c3_m1).toEqual(expect.arrayContaining(['Poison', 'Feast']));

    for (const skill of WAVE3_SKILLS) {
      expect(seen.has(skill), `Skill ${skill} not covered by tutorial + campaign`).toBe(true);
    }
  });

  it('grants first-clear drops, calculates 1-3 stars, unlocks codex entries, and handles region chests', () => {
    const base = createInitialSaveData();
    const m1 = getCampaignMissionById('c1_m1')!;
    const beforeIb02 = getInventoryCount(base.inventory, 'ib_02', 'single', 1);

    // 3-star first clear (full HP, 0 units lost)
    const first = applyCampaignMissionResult(
      base,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
        playerCommanderHp: 30,
        playerCommanderMaxHp: 34,
        playerUnitsLost: 0,
      },
      CARD_CATALOG_BY_ID
    );
    expect(first.reward.isFirstClear).toBe(true);
    expect(first.reward.starsEarned).toBe(3);
    expect(first.nextSave.missionStars.c1_m1).toBe(3);
    expect(first.nextSave.unlockedCodexIds).toContain('codex_r1_mines');
    expect(first.nextSave.campaignProgress.completedMissionIds).toContain('c1_m1');
    expect(getInventoryCount(first.nextSave.inventory, 'ib_02', 'single', 1)).toBe(beforeIb02 + 1);

    // Star evaluation edge cases
    expect(
      evaluateMissionStars(m1, {
        playerPlayedTurns: 5,
        playerCommanderHp: 10,
        playerCommanderMaxHp: 34,
        playerUnitsLost: 0,
      })
    ).toBe(1);
    expect(
      evaluateMissionStars(m1, {
        playerPlayedTurns: 5,
        playerCommanderHp: 20,
        playerCommanderMaxHp: 34,
        playerUnitsLost: 2,
      })
    ).toBe(2);

    // Region chest claim requires 8 stars
    const r1 = CAMPAIGN_CHAPTERS[0]!;
    expect(
      applyRegionChestClaim(
        first.nextSave,
        r1,
        8,
        CARD_CATALOG_BY_ID,
        WAVE1_RELEASE_CONFIG,
        registry
      ).ok
    ).toBe(false);

    const with8Stars: SaveDataV1 = {
      ...first.nextSave,
      missionStars: { c1_m1: 3, c1_m2: 3, c1_m3: 2 },
    };
    const chestRes = applyRegionChestClaim(
      with8Stars,
      r1,
      8,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry,
      42
    );
    expect(chestRes.ok).toBe(true);
    if (chestRes.ok) {
      expect(chestRes.result.gold).toBe(120);
      expect(chestRes.result.sp).toBe(40);
      expect(chestRes.result.boosterCards).toHaveLength(3);
      expect(chestRes.nextSave.claimedRegionChests).toContain('r1_chest_8');
    }

    // Commander unlock vs duplicate 150 SP compensation (c1_r2_2 unlocks cmd_ib_torin)
    const mCmd = getCampaignMissionById('c1_r2_2')!;
    const unlocked = applyCampaignMissionResult(
      base,
      {
        mission: mCmd,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 6,
      },
      CARD_CATALOG_BY_ID
    );
    expect(unlocked.reward.unlockedCommanderId).toBe('cmd_ib_torin');
    expect(unlocked.reward.commanderDuplicateSp).toBe(0);
    expect(unlocked.nextSave.commanders.cmd_ib_torin?.level).toBe(1);

    const alreadyOwned: SaveDataV1 = {
      ...base,
      commanders: { ...base.commanders, cmd_ib_torin: { level: 3 } },
    };
    const dup = applyCampaignMissionResult(
      alreadyOwned,
      {
        mission: mCmd,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 6,
      },
      CARD_CATALOG_BY_ID
    );
    expect(dup.reward.unlockedCommanderId).toBeNull();
    expect(dup.reward.commanderDuplicateSp).toBe(COMMANDER_DUPLICATE_COMPENSATION_SP);
    expect(dup.reward.sp).toBe(mCmd.firstClearReward.sp + COMMANDER_DUPLICATE_COMPENSATION_SP);
  });

  it('caps rewarded campaign repeats at CAMPAIGN_DAILY_REPEAT_LIMIT per day and resets next day', () => {
    const base = createInitialSaveData('2026-12-14T00:00:00.000Z');
    const m1 = getCampaignMissionById('c1_m1')!;
    const day1 = '2026-12-14';
    const day2 = '2026-12-15';

    let current = applyCampaignMissionResult(
      base,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
      },
      CARD_CATALOG_BY_ID,
      day1
    ).nextSave;
    expect(current.campaignProgress.dailyRepeatsCount).toBe(0);

    for (let i = 1; i <= CAMPAIGN_DAILY_REPEAT_LIMIT; i++) {
      const res = applyCampaignMissionResult(
        current,
        {
          mission: m1,
          outcome: 'win',
          endReason: 'commander_defeated',
          playerPlayedTurns: 5,
        },
        CARD_CATALOG_BY_ID,
        day1
      );
      expect(res.reward.gold).toBe(40);
      expect(res.reward.sp).toBe(15);
      expect(res.nextSave.campaignProgress.dailyRepeatsCount).toBe(i);
      current = res.nextSave;
    }

    const blocked = applyCampaignMissionResult(
      current,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
      },
      CARD_CATALOG_BY_ID,
      day1
    );
    expect(blocked.reward.gold).toBe(0);
    expect(blocked.reward.sp).toBe(0);
    expect(blocked.reward.zeroRewardReason).toBe('campaign_repeat_limit');

    const nextDay = applyCampaignMissionResult(
      blocked.nextSave,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
      },
      CARD_CATALOG_BY_ID,
      day2
    );
    expect(nextDay.reward.gold).toBe(40);
    expect(nextDay.reward.sp).toBe(15);
    expect(nextDay.nextSave.campaignProgress.dailyRepeatsDate).toBe(day2);
    expect(nextDay.nextSave.campaignProgress.dailyRepeatsCount).toBe(1);
  });
});
