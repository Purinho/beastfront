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
    expect(skipped.tower).toBe(false);
  });

  it('derives campaign unlocks from completed mission ids (c1_m3, c1_m4, c1_m8, c2_m8) and respects release config', () => {
    const save = createInitialSaveData();
    const r1m3 = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m3'] },
    };
    expect(getProgressionUnlocks(r1m3).fusion).toBe(true);
    expect(getProgressionUnlocks(r1m3).deckAssistant).toBe(true);
    expect(getProgressionUnlocks(r1m3).salvageAndCraft).toBe(false);
    expect(isCampaignChapterUnlocked('chapter_2', r1m3)).toBe(false);

    const r1Miniboss = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m4'] },
    };
    expect(getProgressionUnlocks(r1Miniboss).salvageAndCraft).toBe(true);
    expect(getProgressionUnlocks(r1Miniboss).quadFusion).toBe(true);
    expect(getProgressionUnlocks(r1Miniboss).pvpArena).toBe(false);

    const r1Boss = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m8'] },
    };
    expect(getProgressionUnlocks(r1Boss).pvpArena).toBe(true);
    expect(getProgressionUnlocks(r1Boss).factionBoosters).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_2', r1Boss)).toBe(true);
    expect(getProgressionUnlocks(r1Boss).tower).toBe(false);

    const r2Boss = {
      ...r1Boss,
      campaignProgress: {
        ...r1Boss.campaignProgress,
        completedMissionIds: ['c1_m8', 'c2_m8'],
      },
    };
    expect(getProgressionUnlocks(r2Boss).tower).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_3', r2Boss)).toBe(true);

    const r3Boss = {
      ...r2Boss,
      campaignProgress: {
        ...r2Boss.campaignProgress,
        completedMissionIds: ['c1_m8', 'c2_m8', 'c3_m8'],
      },
    };
    expect(isCampaignChapterUnlocked('chapter_4', r3Boss, WAVE3_RELEASE_CONFIG)).toBe(true);
    expect(isCampaignChapterUnlocked('chapter_4', r3Boss, WAVE1_RELEASE_CONFIG)).toBe(false);
    expect(isCampaignChapterUnlocked('chapter_5', r3Boss, WAVE3_RELEASE_CONFIG)).toBe(false);
  });

  it('keeps existing saves compatible and infers seen skills, stars, and codex entries', () => {
    const save = createInitialSaveData();
    const legacy = {
      ...save,
      campaignProgress: { ...save.campaignProgress, completedMissionIds: ['c1_m1', 'c1_m2'] },
    };
    delete (legacy as Partial<typeof legacy>).tutorial;
    delete (legacy as Partial<typeof legacy>).missionStars;
    delete (legacy as Partial<typeof legacy>).unlockedCodexIds;

    const parsed = parseSaveData(JSON.stringify(legacy));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.tutorial.completedStep).toBe(4);
    expect(parsed.data.tutorial.seenSkillIds).toEqual(
      expect.arrayContaining(['Armor', 'Wall', 'Ward', 'Heal', 'Strike', 'Raze'])
    );
    expect(parsed.data.missionStars.c1_m1).toBe(1);
    expect(parsed.data.unlockedCodexIds).toContain('codex_r1_mines');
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
