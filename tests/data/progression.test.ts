import { describe, expect, it } from 'vitest';
import { getProgressionUnlocks, isCampaignChapterUnlocked } from '@/data/progression';
import { WAVE1_RELEASE_CONFIG, WAVE3_RELEASE_CONFIG } from '@/data/releaseConfig';
import { createInitialSaveData, parseSaveData } from '@/store/saveSchema';

describe('progressive unlocks', () => {
  it('unlocks hub/shop after step 1, deckbuilder after step 2, and campaign/quick battle after step 3', () => {
    const save = createInitialSaveData();
    const atStep0 = getProgressionUnlocks(save);
    expect(atStep0.hub).toBe(false);
    expect(atStep0.shop).toBe(false);
    expect(atStep0.deckbuilder).toBe(false);
    expect(atStep0.campaign).toBe(false);

    const atStep1 = getProgressionUnlocks({
      ...save,
      tutorial: { ...save.tutorial, completedStep: 1 },
    });
    expect(atStep1.hub).toBe(true);
    expect(atStep1.shop).toBe(true);
    expect(atStep1.deckbuilder).toBe(false);

    const atStep2 = getProgressionUnlocks({
      ...save,
      tutorial: { ...save.tutorial, completedStep: 2 },
    });
    expect(atStep2.deckbuilder).toBe(true);
    expect(atStep2.campaign).toBe(false);

    const atStep3 = getProgressionUnlocks({
      ...save,
      tutorial: { ...save.tutorial, completedStep: 3 },
    });
    expect(atStep3.campaign).toBe(true);
    expect(atStep3.quickBattle).toBe(true);
  });

  it('unlocks basis hub immediately when tutorial is skipped while preserving campaign milestone locks', () => {
    const save = createInitialSaveData();
    const skipped = getProgressionUnlocks({
      ...save,
      tutorial: { ...save.tutorial, skipped: true, completedStep: 4, started: true },
    });
    expect(skipped.hub).toBe(true);
    expect(skipped.campaign).toBe(true);
    expect(skipped.deckbuilder).toBe(true);
    expect(skipped.quickBattle).toBe(true);
    expect(skipped.shop).toBe(true);
    expect(skipped.fusion).toBe(false);
    expect(skipped.salvageAndCraft).toBe(false);
    expect(skipped.pvpArena).toBe(false);
  });

  it('derives campaign unlocks from completed mission ids and respects release config gating', () => {
    const save = createInitialSaveData();
    const regionOne = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m3'] },
    };
    expect(getProgressionUnlocks(regionOne).fusion).toBe(true);
    expect(getProgressionUnlocks(regionOne).deckAssistant).toBe(true);
    expect(getProgressionUnlocks(regionOne).salvageAndCraft).toBe(false);
    expect(isCampaignChapterUnlocked('chapter_2', regionOne)).toBe(false);

    const regionOneBoss = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m4'] },
    };
    expect(getProgressionUnlocks(regionOneBoss).salvageAndCraft).toBe(true);
    expect(getProgressionUnlocks(regionOneBoss).quadFusion).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_2', regionOneBoss)).toBe(true);
    expect(getProgressionUnlocks(regionOneBoss).pvpArena).toBe(false);

    const regionTwo = {
      ...regionOne,
      campaignProgress: {
        ...regionOne.campaignProgress,
        completedMissionIds: ['c1_m4', 'c2_m1'],
      },
    };
    expect(getProgressionUnlocks(regionTwo).pvpArena).toBe(true);
    expect(getProgressionUnlocks(regionTwo).factionBoosters).toBe(true);

    const regionTwoBoss = {
      ...regionTwo,
      campaignProgress: {
        ...regionTwo.campaignProgress,
        completedMissionIds: ['c1_m4', 'c2_m4'],
      },
    };
    expect(isCampaignChapterUnlocked('chapter_3', regionTwoBoss)).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_4', regionTwoBoss, WAVE3_RELEASE_CONFIG)).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_4', regionTwoBoss, WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isCampaignChapterUnlocked('chapter_5', regionTwoBoss, WAVE3_RELEASE_CONFIG)).toBe(false);
    expect(
      isCampaignChapterUnlocked(
        'chapter_5',
        {
          ...regionTwoBoss,
          campaignProgress: {
            ...regionTwoBoss.campaignProgress,
            completedMissionIds: ['c1_m4', 'c2_m4', 'c4_m4'],
          },
        },
        WAVE3_RELEASE_CONFIG
      )
    ).toBe(true);
  });

  it('keeps existing saves compatible and infers seen skills from completed missions', () => {
    const save = createInitialSaveData();
    const legacy = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m1', 'c1_m2'] },
    };
    delete (legacy as Partial<typeof legacy>).tutorial;

    const parsed = parseSaveData(JSON.stringify(legacy));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.tutorial.completedStep).toBe(4);
    expect(parsed.data.tutorial.seenSkillIds).toEqual(
      expect.arrayContaining(['Armor', 'Wall', 'Ward', 'Heal', 'Strike', 'Raze'])
    );
    expect(getProgressionUnlocks(parsed.data).hub).toBe(true);
  });

  it('allows the parent/test override to unlock every existing mode', () => {
    const save = createInitialSaveData();
    const unlocked = getProgressionUnlocks({
      ...save,
      settings: { ...save.settings, unlockAllModesForTesting: true },
    });
    expect(Object.values(unlocked).every(Boolean)).toBe(true);
    expect(
      isCampaignChapterUnlocked('chapter_6', {
        ...save,
        settings: { ...save.settings, unlockAllModesForTesting: true },
      })
    ).toBe(true);
  });
});
