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
} from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { COMMANDER_DUPLICATE_COMPENSATION_SP } from '@/data/economy';
import {
  WAVE1_RELEASE_CONFIG,
  WAVE3_RELEASE_CONFIG,
  WAVE3_SKILLS,
} from '@/data/releaseConfig';
import { TUTORIAL_DEMO_SKILLS } from '@/data/tutorial';
import { resolveCardStats } from '@/engine/cardStats';
import {
  applyCampaignMissionResult,
  createInitialSaveData,
  getInventoryCount,
  type SaveDataV1,
} from '@/store/saveSchema';

describe('campaign (Phase 6B)', () => {
  it('defines 6 chapters and 24 unique missions with valid 10-card enemy decks', () => {
    expect(CAMPAIGN_CHAPTERS).toHaveLength(6);
    expect(ALL_CAMPAIGN_MISSIONS).toHaveLength(24);
    expect(new Set(ALL_CAMPAIGN_MISSIONS.map((m) => m.id)).size).toBe(24);

    for (const ch of CAMPAIGN_CHAPTERS) {
      expect(ch.missions).toHaveLength(4);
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

  it('matches docs/11 Wave-1 total first-clear rewards (K1-K3: 1400 Gold, 590 SP, 12 cards)', () => {
    const wave1Missions = ALL_CAMPAIGN_MISSIONS.filter((m) => m.wave === 1);
    expect(wave1Missions).toHaveLength(12);
    const totalGold = wave1Missions.reduce((acc, m) => acc + m.firstClearReward.gold, 0);
    const totalSp = wave1Missions.reduce((acc, m) => acc + m.firstClearReward.sp, 0);
    const cardDrops = wave1Missions.filter((m) => m.firstClearReward.cardDropId !== undefined);
    expect(totalGold).toBe(1400);
    expect(totalSp).toBe(590);
    expect(cardDrops).toHaveLength(12);
  });

  it('enforces linear mission progression and wave release gating', () => {
    expect(isMissionUnlocked('c1_m1', [], WAVE1_RELEASE_CONFIG)).toBe(true);
    expect(isMissionUnlocked('c1_m2', [], WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isMissionUnlocked('c1_m2', ['c1_m1'], WAVE1_RELEASE_CONFIG)).toBe(true);
    expect(isMissionUnlocked('c4_m1', ['c3_m4'], WAVE1_RELEASE_CONFIG)).toBe(false); // Wave 2 locked in Wave 1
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
    // c1_m1 rewards ib_02 (Raze), so config stops at 0
    expect(isMissionAllowedByConfig(getCampaignMissionById('c1_m1')!, noRazeConfig)).toBe(false);
    expect(getCampaignConfigStopIndex(noRazeConfig)).toBe(0);
  });

  it('paces Wave-1 and Wave-3 skills smoothly across chapters and covers all 38 skills', () => {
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
    expect(introducedByMission.c2_m1).toContain('Inspire');
    expect(introducedByMission.c3_m1).toEqual(expect.arrayContaining(['Poison', 'Feast']));

    // K6 distributes the 15 Wave-3 skills evenly (max 4 per mission)
    expect(introducedByMission.c6_m1!.length).toBeLessThanOrEqual(4);
    expect(introducedByMission.c6_m2!.length).toBeLessThanOrEqual(4);
    expect(introducedByMission.c6_m3!.length).toBeLessThanOrEqual(4);
    expect(introducedByMission.c6_m4!.length).toBeLessThanOrEqual(4);

    for (const skill of WAVE3_SKILLS) {
      expect(seen.has(skill), `Skill ${skill} not covered by tutorial + campaign`).toBe(true);
    }
  });

  it('grants first-clear drop once, repeat rewards afterward, and handles commander duplicate SP', () => {
    const base = createInitialSaveData();
    const m1 = getCampaignMissionById('c1_m1')!;
    const beforeIb02 = getInventoryCount(base.inventory, 'ib_02', 'single', 1);

    // First clear
    const first = applyCampaignMissionResult(
      base,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
      },
      CARD_CATALOG_BY_ID
    );
    expect(first.reward.isFirstClear).toBe(true);
    expect(first.reward.gold).toBe(80);
    expect(first.reward.sp).toBe(30);
    expect(first.reward.cardDropId).toBe('ib_02');
    expect(first.nextSave.campaignProgress.completedMissionIds).toContain('c1_m1');
    expect(getInventoryCount(first.nextSave.inventory, 'ib_02', 'single', 1)).toBe(beforeIb02 + 1);

    // Repeat clear -> quick-battle rewards only, no duplicate card drop
    const repeat = applyCampaignMissionResult(
      first.nextSave,
      {
        mission: m1,
        outcome: 'win',
        endReason: 'commander_defeated',
        playerPlayedTurns: 5,
      },
      CARD_CATALOG_BY_ID
    );
    expect(repeat.reward.isFirstClear).toBe(false);
    expect(repeat.reward.gold).toBe(40);
    expect(repeat.reward.sp).toBe(15);
    expect(repeat.reward.cardDropId).toBeNull();
    expect(getInventoryCount(repeat.nextSave.inventory, 'ib_02', 'single', 1)).toBe(beforeIb02 + 1);

    // Commander unlock vs duplicate 150 SP compensation
    const mCmd = getCampaignMissionById('c4_m2')!; // unlocks cmd_vf_malakor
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
    expect(unlocked.reward.unlockedCommanderId).toBe('cmd_vf_malakor');
    expect(unlocked.reward.commanderDuplicateSp).toBe(0);
    expect(unlocked.nextSave.commanders.cmd_vf_malakor?.level).toBe(1);

    const alreadyOwned: SaveDataV1 = {
      ...base,
      commanders: { ...base.commanders, cmd_vf_malakor: { level: 3 } },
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
});
