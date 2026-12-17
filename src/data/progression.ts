import { CAMPAIGN_CHAPTERS, isMissionBlockedByConfig } from '@/data/campaign';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import type { ReleaseConfig } from '@/engine/types';
import type { SaveDataV1 } from '@/store/saveSchema';

export interface ProgressionUnlocks {
  hub: boolean;
  campaign: boolean;
  deckbuilder: boolean;
  quickBattle: boolean;
  shop: boolean;
  pvpArena: boolean;
  tower: boolean;
  fusion: boolean;
  quadFusion: boolean;
  deckAssistant: boolean;
  salvageAndCraft: boolean;
  factionBoosters: boolean;
}

export function getProgressionUnlocks(save: SaveDataV1): ProgressionUnlocks {
  const completed = new Set(save.campaignProgress.completedMissionIds);
  const unlockAll = save.settings.unlockAllModesForTesting;
  const step = save.tutorial.completedStep;
  const baseDone =
    step >= 4 || save.tutorial.skipped || completed.size > 0 || unlockAll;
  const regionOneMissionThree = completed.has('c1_m3');
  const regionOneMiniboss = completed.has('c1_m4');
  const regionOneBoss = completed.has('c1_m8') || completed.has('c2_m1');
  const regionTwoBoss = completed.has('c2_m8');

  return {
    hub: step >= 1 || baseDone,
    shop: step >= 1 || baseDone,
    deckbuilder: step >= 2 || baseDone,
    campaign: step >= 3 || baseDone,
    quickBattle: step >= 3 || baseDone,
    fusion: regionOneMissionThree || unlockAll,
    deckAssistant: regionOneMissionThree || unlockAll,
    salvageAndCraft: regionOneMiniboss || unlockAll,
    quadFusion: regionOneMiniboss || unlockAll,
    pvpArena: regionOneBoss || unlockAll,
    factionBoosters: regionOneBoss || unlockAll,
    tower: regionTwoBoss || unlockAll,
  };
}

export function isCampaignChapterUnlocked(
  chapterId: string,
  save: SaveDataV1,
  config: ReleaseConfig = ACTIVE_RELEASE_CONFIG
): boolean {
  if (save.settings.unlockAllModesForTesting) return true;
  const chapter = CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId);
  if (!chapter) return false;
  if (chapter.missions.every((m) => isMissionBlockedByConfig(m.id, config))) {
    return false;
  }
  const completed = save.campaignProgress.completedMissionIds;
  if (chapterId === 'chapter_1') {
    return getProgressionUnlocks(save).campaign;
  }
  if (chapterId === 'chapter_2') {
    return completed.includes('c1_m8');
  }
  if (chapterId === 'chapter_3') {
    return completed.includes('c2_m8');
  }
  if (chapterId === 'chapter_4') {
    return completed.includes('c3_m8');
  }
  if (chapterId === 'chapter_5') {
    return completed.includes('c4_m8');
  }
  return completed.includes('c5_m8');
}
