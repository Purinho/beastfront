import { useCallback } from 'react';
import type { CampaignChapter, CampaignMission } from '@/data/campaign';
import type { BattleStatusKind, DeckDefinition, FactionId, SkillId } from '@/engine/types';
import { usePlayerStore } from '@/store/usePlayerStore';
import {
  getBgeText,
  getCardName,
  getChapterText,
  getCodexEntryText,
  getDeckDisplayName,
  getFactionArchetype,
  getFactionName,
  getMissionText,
  getSkillDescription,
  getSkillName,
  getSpeakerName,
  getStatusName,
  getStoryText,
  translate,
  type SupportedLocale,
  type TranslationKey,
} from './index';

export function getActiveLocale(): SupportedLocale {
  return usePlayerStore.getState().save.settings.locale;
}

export function tActive(
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  return translate(getActiveLocale(), key, params);
}

export function useI18n() {
  const locale = usePlayerStore((s) => s.save.settings.locale);
  const updateSettings = usePlayerStore((s) => s.updateSettings);

  const setLocale = useCallback(
    (next: SupportedLocale) => {
      updateSettings({ locale: next });
    },
    [updateSettings]
  );

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale]
  );

  const cardName = useCallback(
    (definitionId: string, fallbackName: string) =>
      getCardName(definitionId, fallbackName, locale),
    [locale]
  );

  const factionName = useCallback(
    (factionId: FactionId) => getFactionName(factionId, locale),
    [locale]
  );

  const factionArchetype = useCallback(
    (factionId: FactionId) => getFactionArchetype(factionId, locale),
    [locale]
  );

  const chapterText = useCallback(
    (chapter: Pick<CampaignChapter, 'id' | 'name' | 'subtitle'>) =>
      getChapterText(chapter, locale),
    [locale]
  );

  const missionText = useCallback(
    (mission: Pick<CampaignMission, 'id' | 'name' | 'summary'>) =>
      getMissionText(mission, locale),
    [locale]
  );

  const deckName = useCallback(
    (deck: Pick<DeckDefinition, 'id' | 'name'>) => getDeckDisplayName(deck, locale),
    [locale]
  );

  const skillName = useCallback(
    (skillId: SkillId) => getSkillName(skillId, locale),
    [locale]
  );

  const skillDescription = useCallback(
    (skillId: SkillId) => getSkillDescription(skillId, locale),
    [locale]
  );

  const bgeText = useCallback(
    (bgeId: string, fallbackName: string) => getBgeText(bgeId, fallbackName, locale),
    [locale]
  );

  const statusName = useCallback(
    (status: BattleStatusKind) => getStatusName(status, locale),
    [locale]
  );

  const storyText = useCallback((key: string) => getStoryText(key, locale), [locale]);
  const speakerName = useCallback(
    (speakerId: string) => getSpeakerName(speakerId, locale),
    [locale]
  );
  const codexText = useCallback(
    (codexId: string) => getCodexEntryText(codexId, locale),
    [locale]
  );

  return {
    locale,
    setLocale,
    t,
    cardName,
    factionName,
    factionArchetype,
    chapterText,
    missionText,
    deckName,
    skillName,
    skillDescription,
    bgeText,
    statusName,
    storyText,
    speakerName,
    codexText,
  };
}
