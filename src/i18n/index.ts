import type { CampaignChapter, CampaignMission } from '@/data/campaign';
import { FACTIONS } from '@/data/factions';
import type { DeckValidationResult } from '@/engine/validation';
import type { BattleStatusKind, DeckDefinition, FactionId, SkillId } from '@/engine/types';
import { BGE_TEXT_DE, BGE_TEXT_EN } from './content/bges';
import {
  CHAPTER_TEXT_DE,
  CHAPTER_TEXT_EN,
  DECK_NAMES_DE,
  DECK_NAMES_EN,
  FACTION_TEXT_DE,
  FACTION_TEXT_EN,
  MISSION_TEXT_DE,
  MISSION_TEXT_EN,
} from './content/campaign';
import { CARD_NAMES_DE, CARD_NAMES_EN } from './content/cards';
import { SKILL_DESCRIPTIONS_DE, SKILL_DESCRIPTIONS_EN } from './content/skillDescriptions';
import {
  SKILL_NAMES_DE,
  SKILL_NAMES_EN,
  STATUS_NAMES_DE,
  STATUS_NAMES_EN,
} from './content/skills';
import { CODEX_TEXT_DE, SPEAKER_NAMES_DE, STORY_TEXT_DE } from './content/story.de';
import { CODEX_TEXT_EN, SPEAKER_NAMES_EN, STORY_TEXT_EN } from './content/story.en';
import { de, type TranslationKey } from './locales/de';
import { en } from './locales/en';
import type { SupportedLocale } from './types';

export type { SupportedLocale, LocaleInfo } from './types';
export { SUPPORTED_LOCALES } from './types';
export type { TranslationKey } from './locales/de';

export const LOCALE_BUNDLES: Readonly<Record<SupportedLocale, Readonly<Record<TranslationKey, string>>>> = {
  de,
  en,
};

export function detectDefaultLocale(): SupportedLocale {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'de';
  }
  const lang = (navigator.language ?? '').toLowerCase();
  return lang.startsWith('de') ? 'de' : 'en';
}

export function translate(
  locale: SupportedLocale,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const bundle = LOCALE_BUNDLES[locale] ?? de;
  const template = bundle[key] ?? de[key];
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, name: string) => {
    const val = params[name];
    return val !== undefined ? String(val) : full;
  });
}

export function getCardName(
  definitionId: string,
  fallbackName: string,
  locale: SupportedLocale
): string {
  const bundle = locale === 'en' ? CARD_NAMES_EN : CARD_NAMES_DE;
  return bundle[definitionId] ?? CARD_NAMES_DE[definitionId] ?? fallbackName;
}

export function getFactionName(factionId: FactionId, locale: SupportedLocale): string {
  const bundle = locale === 'en' ? FACTION_TEXT_EN : FACTION_TEXT_DE;
  return bundle[factionId]?.name ?? FACTIONS[factionId].name;
}

export function getFactionArchetype(factionId: FactionId, locale: SupportedLocale): string {
  const bundle = locale === 'en' ? FACTION_TEXT_EN : FACTION_TEXT_DE;
  return bundle[factionId]?.archetype ?? FACTIONS[factionId].archetype;
}

export function getChapterText(
  chapter: Pick<CampaignChapter, 'id' | 'name' | 'subtitle'>,
  locale: SupportedLocale
): { name: string; subtitle: string } {
  const bundle = locale === 'en' ? CHAPTER_TEXT_EN : CHAPTER_TEXT_DE;
  return bundle[chapter.id] ?? { name: chapter.name, subtitle: chapter.subtitle };
}

export function getMissionText(
  mission: Pick<CampaignMission, 'id' | 'name' | 'summary'>,
  locale: SupportedLocale
): { name: string; summary: string } {
  const bundle = locale === 'en' ? MISSION_TEXT_EN : MISSION_TEXT_DE;
  return bundle[mission.id] ?? { name: mission.name, summary: mission.summary };
}

export function getDeckDisplayName(
  deck: Pick<DeckDefinition, 'id' | 'name'>,
  locale: SupportedLocale
): string {
  const deName = DECK_NAMES_DE[deck.id];
  const enName = DECK_NAMES_EN[deck.id];
  if (!deName && !enName) return deck.name;
  if (locale === 'en' && (deck.name === deName || deck.id.startsWith('ai_'))) {
    return enName ?? deck.name;
  }
  if (locale === 'de' && (deck.name === enName || deck.id.startsWith('ai_'))) {
    return deName ?? deck.name;
  }
  return deck.name;
}

export function getSkillName(skillId: SkillId, locale: SupportedLocale): string {
  const bundle = locale === 'de' ? SKILL_NAMES_DE : SKILL_NAMES_EN;
  return bundle[skillId] ?? skillId;
}

export function getSkillDescription(skillId: SkillId, locale: SupportedLocale): string {
  if (locale === 'de') {
    return SKILL_DESCRIPTIONS_DE[skillId] ?? '';
  }
  return SKILL_DESCRIPTIONS_EN[skillId] ?? '';
}

export function getBgeText(
  bgeId: string,
  fallbackName: string,
  locale: SupportedLocale
): { name: string; desc: string } {
  const entry = locale === 'de' ? BGE_TEXT_DE[bgeId] : BGE_TEXT_EN[bgeId];
  return entry ?? { name: fallbackName, desc: '' };
}

export function getStatusName(status: BattleStatusKind, locale: SupportedLocale): string {
  if (locale === 'de') {
    return STATUS_NAMES_DE[status] ?? status;
  }
  return STATUS_NAMES_EN[status] ?? status;
}

export function formatValidationError(
  error: DeckValidationResult['errors'][number],
  locale: SupportedLocale
): string {
  if (locale === 'de') return error.detail;
  const key = `validation.${error.code}` as TranslationKey;
  return translate(locale, key);
}

export function getStoryText(key: string, locale: SupportedLocale): string {
  if (locale === 'en') {
    return STORY_TEXT_EN[key] ?? STORY_TEXT_DE[key] ?? key;
  }
  return STORY_TEXT_DE[key] ?? STORY_TEXT_EN[key] ?? key;
}

export function getSpeakerName(speakerId: string, locale: SupportedLocale): string {
  if (locale === 'en') {
    return SPEAKER_NAMES_EN[speakerId] ?? SPEAKER_NAMES_DE[speakerId] ?? speakerId;
  }
  return SPEAKER_NAMES_DE[speakerId] ?? SPEAKER_NAMES_EN[speakerId] ?? speakerId;
}

export function getCodexEntryText(
  codexId: string,
  locale: SupportedLocale
): { title: string; text: string } {
  const entry =
    locale === 'en'
      ? (CODEX_TEXT_EN[codexId] ?? CODEX_TEXT_DE[codexId])
      : (CODEX_TEXT_DE[codexId] ?? CODEX_TEXT_EN[codexId]);
  return entry ?? { title: codexId, text: '' };
}
