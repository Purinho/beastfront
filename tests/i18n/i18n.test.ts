import { describe, expect, it } from 'vitest';
import { skillLabel } from '@/components/skillLabel';
import { CURATED_BGES } from '@/data/bges';
import { ALL_CAMPAIGN_MISSIONS, CAMPAIGN_CHAPTERS } from '@/data/campaign';
import { CODEX_ENTRIES, STORY_SPEAKERS } from '@/data/campaignStory';
import { ALL_CARDS } from '@/data/cards';
import { ALL_FACTION_IDS } from '@/data/factions';
import { WAVE3_SKILLS } from '@/data/releaseConfig';
import { STARTER_DECK } from '@/data/starterDecks';
import {
  getBgeText,
  getCardName,
  getChapterText,
  getDeckDisplayName,
  getFactionName,
  getMissionText,
  getSkillDescription,
  getSkillName,
  getStatusName,
  LOCALE_BUNDLES,
  SUPPORTED_LOCALES,
  translate,
  type TranslationKey,
} from '@/i18n';
import {
  CHAPTER_TEXT_DE,
  CHAPTER_TEXT_EN,
  DECK_NAMES_DE,
  DECK_NAMES_EN,
  FACTION_TEXT_DE,
  FACTION_TEXT_EN,
  MISSION_TEXT_DE,
  MISSION_TEXT_EN,
} from '@/i18n/content/campaign';
import { CARD_NAMES_DE, CARD_NAMES_EN } from '@/i18n/content/cards';
import {
  SKILL_NAMES_DE,
  SKILL_NAMES_EN,
  STATUS_NAMES_DE,
  STATUS_NAMES_EN,
} from '@/i18n/content/skills';
import { CODEX_TEXT_DE, SPEAKER_NAMES_DE, STORY_TEXT_DE } from '@/i18n/content/story.de';
import { CODEX_TEXT_EN, SPEAKER_NAMES_EN, STORY_TEXT_EN } from '@/i18n/content/story.en';
import { createInitialSaveData, parseSaveData } from '@/store/saveSchema';

function extractPlaceholders(text: string): string[] {
  const matches = [...text.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]!);
  return [...new Set(matches)].sort();
}

describe('i18n bundles and content coverage', () => {
  it('maintains 100% key and placeholder parity across all supported locales', () => {
    const deKeys = Object.keys(LOCALE_BUNDLES.de).sort() as TranslationKey[];
    for (const loc of SUPPORTED_LOCALES) {
      const bundle = LOCALE_BUNDLES[loc.code];
      expect(Object.keys(bundle).sort()).toEqual(deKeys);
      for (const key of deKeys) {
        const val = bundle[key];
        expect(val.trim().length, `${loc.code}:${key}`).toBeGreaterThan(0);
        expect(
          extractPlaceholders(val),
          `placeholders mismatch in ${loc.code}:${key}`
        ).toEqual(extractPlaceholders(LOCALE_BUNDLES.de[key]));
      }
    }
  });

  it('provides DE and EN names for all 94 cards, commanders, and tokens', () => {
    const catalogIds = new Set(ALL_CARDS.map((c) => c.id));
    expect(Object.keys(CARD_NAMES_DE).sort()).toEqual(Object.keys(CARD_NAMES_EN).sort());
    for (const c of ALL_CARDS) {
      const deName = CARD_NAMES_DE[c.id];
      const enName = CARD_NAMES_EN[c.id];
      expect(deName, `missing DE name for ${c.id}`).toBeTruthy();
      expect(enName, `missing EN name for ${c.id}`).toBeTruthy();
      expect(getCardName(c.id, c.name, 'en')).toBe(enName);
      expect(getCardName(c.id, c.name, 'de')).toBe(deName);
    }
    for (const id of Object.keys(CARD_NAMES_EN)) {
      expect(catalogIds.has(id), `obsolete CARD_NAMES_EN entry ${id}`).toBe(true);
    }
  });

  it('provides DE and EN text for all factions, campaign chapters, missions, and builtin decks', () => {
    expect(Object.keys(FACTION_TEXT_DE).sort()).toEqual(Object.keys(FACTION_TEXT_EN).sort());
    expect(Object.keys(CHAPTER_TEXT_DE).sort()).toEqual(Object.keys(CHAPTER_TEXT_EN).sort());
    expect(Object.keys(MISSION_TEXT_DE).sort()).toEqual(Object.keys(MISSION_TEXT_EN).sort());
    expect(Object.keys(DECK_NAMES_DE).sort()).toEqual(Object.keys(DECK_NAMES_EN).sort());

    for (const fid of ALL_FACTION_IDS) {
      expect(FACTION_TEXT_DE[fid].name.length).toBeGreaterThan(0);
      expect(FACTION_TEXT_EN[fid].name.length).toBeGreaterThan(0);
      expect(getFactionName(fid, 'de')).toBe(FACTION_TEXT_DE[fid].name);
      expect(getFactionName(fid, 'en')).toBe(FACTION_TEXT_EN[fid].name);
    }

    for (const ch of CAMPAIGN_CHAPTERS) {
      expect(CHAPTER_TEXT_DE[ch.id], `missing chapter DE ${ch.id}`).toBeDefined();
      expect(CHAPTER_TEXT_EN[ch.id], `missing chapter EN ${ch.id}`).toBeDefined();
      expect(getChapterText(ch, 'de').name).toBe(CHAPTER_TEXT_DE[ch.id]!.name);
      expect(getChapterText(ch, 'en').name).toBe(CHAPTER_TEXT_EN[ch.id]!.name);
    }

    for (const m of ALL_CAMPAIGN_MISSIONS) {
      expect(MISSION_TEXT_DE[m.id], `missing mission DE ${m.id}`).toBeDefined();
      expect(MISSION_TEXT_EN[m.id], `missing mission EN ${m.id}`).toBeDefined();
      expect(getMissionText(m, 'de').name).toBe(MISSION_TEXT_DE[m.id]!.name);
      expect(getMissionText(m, 'en').name).toBe(MISSION_TEXT_EN[m.id]!.name);
    }
  });

  it('provides DE and EN translations and descriptions for all 38 skills, 15 statuses, and curated BGEs', () => {
    expect(Object.keys(SKILL_NAMES_DE).sort()).toEqual(Object.keys(SKILL_NAMES_EN).sort());
    for (const skillId of WAVE3_SKILLS) {
      expect(SKILL_NAMES_DE[skillId].trim().length, skillId).toBeGreaterThan(0);
      expect(SKILL_NAMES_EN[skillId].trim().length, skillId).toBeGreaterThan(0);
      expect(getSkillName(skillId, 'de')).toBe(SKILL_NAMES_DE[skillId]);
      expect(getSkillName(skillId, 'en')).toBe(SKILL_NAMES_EN[skillId]);
      expect(getSkillDescription(skillId, 'de').trim().length, `de desc ${skillId}`).toBeGreaterThan(0);
      expect(getSkillDescription(skillId, 'en').trim().length, `en desc ${skillId}`).toBeGreaterThan(0);
    }
    for (const bge of CURATED_BGES) {
      expect(getBgeText(bge.id, bge.name, 'de').name.length).toBeGreaterThan(0);
      expect(getBgeText(bge.id, bge.name, 'de').desc.length).toBeGreaterThan(0);
      expect(getBgeText(bge.id, bge.name, 'en').name.length).toBeGreaterThan(0);
      expect(getBgeText(bge.id, bge.name, 'en').desc.length).toBeGreaterThan(0);
    }
    expect(Object.keys(STATUS_NAMES_DE).sort()).toEqual(Object.keys(STATUS_NAMES_EN).sort());
    expect(getStatusName('ward', 'de')).toBe('Schutz');
    expect(getStatusName('ward', 'en')).toBe('Ward');
    expect(getSkillName('Curse', 'de')).toBe('Fluch');
    expect(getSkillName('Curse', 'en')).toBe('Curse');
    expect(getStatusName('curse', 'de')).toBe('Verflucht');
    expect(getStatusName('curse', 'en')).toBe('Cursed');

    // Renamed cards from B2 & B3
    expect(getCardName('sw_10', 'Sturm-Gepard', 'de')).toBe('Sturm-Gepard');
    expect(getCardName('sw_10', 'Sturm-Gepard', 'en')).toBe('Storm Cheetah');
    expect(getCardName('hh_09', 'Bann-Mantis', 'de')).toBe('Bann-Mantis');
    expect(getCardName('hh_09', 'Bann-Mantis', 'en')).toBe('Spellban Mantis');
    expect(getCardName('vf_12', 'Fluch-Hyäne', 'de')).toBe('Fluch-Hyäne');
    expect(getCardName('vf_12', 'Fluch-Hyäne', 'en')).toBe('Cursefang Hyena');
  });

  it('interpolates parameters, translates skill labels, and respects custom deck names', () => {
    expect(
      translate('en', 'hub.commanderLine', { name: 'Bear Captain Brann', level: 4 })
    ).toBe('Commander: Bear Captain Brann (Lv 4)');

    expect(
      skillLabel(
        { id: 'Inspire', trigger: 'onPlay', factionFilter: 'stormwing', all: true, value: 2 },
        'en'
      )
    ).toBe('On Play: Inspire Stormwing All 2');

    expect(
      skillLabel(
        { id: 'Inspire', trigger: 'onPlay', factionFilter: 'stormwing', all: true, value: 2 },
        'de'
      )
    ).toBe('Beim Ausspielen: Ansporn Sturmschwinge Alle 2');

    expect(getDeckDisplayName(STARTER_DECK, 'en')).toBe('Three-Claw Vanguard');
    expect(
      getDeckDisplayName({ id: STARTER_DECK.id, name: 'Mein Custom Deck' }, 'en')
    ).toBe('Mein Custom Deck');
  });

  it('migrates legacy saves without settings.locale cleanly and preserves en locale', () => {
    const initial = createInitialSaveData();
    const legacy = {
      ...initial,
      settings: {
        playbackSpeed: initial.settings.playbackSpeed,
        showCombatLog: initial.settings.showCombatLog,
        preferredMode: initial.settings.preferredMode,
        audioMuted: initial.settings.audioMuted,
      },
    };
    const resLegacy = parseSaveData(JSON.stringify(legacy));
    expect(resLegacy.ok).toBe(true);
    if (resLegacy.ok) expect(resLegacy.data.settings.locale).toBe('de');

    const enSave = { ...initial, settings: { ...initial.settings, locale: 'en' as const } };
    const resEn = parseSaveData(JSON.stringify(enSave));
    expect(resEn.ok).toBe(true);
    if (resEn.ok) expect(resEn.data.settings.locale).toBe('en');
  });

  it('provides DE and EN story texts, speakers, and all 27 codex entries with 100% key parity', () => {
    expect(CODEX_ENTRIES).toHaveLength(27);
    expect(Object.keys(STORY_TEXT_DE).sort()).toEqual(Object.keys(STORY_TEXT_EN).sort());
    expect(Object.keys(CODEX_TEXT_DE).sort()).toEqual(Object.keys(CODEX_TEXT_EN).sort());
    expect(Object.keys(SPEAKER_NAMES_DE).sort()).toEqual(Object.keys(SPEAKER_NAMES_EN).sort());

    for (const spId of Object.keys(STORY_SPEAKERS)) {
      expect(SPEAKER_NAMES_DE[spId], `missing DE speaker ${spId}`).toBeTruthy();
      expect(SPEAKER_NAMES_EN[spId], `missing EN speaker ${spId}`).toBeTruthy();
    }
    for (const entry of CODEX_ENTRIES) {
      expect(CODEX_TEXT_DE[entry.id]?.text.length, `missing DE codex ${entry.id}`).toBeGreaterThan(0);
      expect(CODEX_TEXT_EN[entry.id]?.text.length, `missing EN codex ${entry.id}`).toBeGreaterThan(0);
    }
    for (const m of ALL_CAMPAIGN_MISSIONS) {
      expect(STORY_TEXT_DE[m.story.briefingTextKey], `missing DE briefing ${m.id}`).toBeTruthy();
      expect(STORY_TEXT_EN[m.story.briefingTextKey], `missing EN briefing ${m.id}`).toBeTruthy();
      if (m.puzzle) {
        expect(STORY_TEXT_DE[m.puzzle.hintTextKey], `missing DE hint ${m.id}`).toBeTruthy();
        expect(STORY_TEXT_EN[m.puzzle.hintTextKey], `missing EN hint ${m.id}`).toBeTruthy();
      }
      if (m.boss) {
        expect(STORY_TEXT_DE[m.boss.bossTitleKey], `missing DE bossTitle ${m.id}`).toBeTruthy();
        expect(STORY_TEXT_EN[m.boss.bossTitleKey], `missing EN bossTitle ${m.id}`).toBeTruthy();
      }
      for (const line of [...(m.story.preDialogue ?? []), ...(m.story.postDialogue ?? [])]) {
        expect(STORY_SPEAKERS[line.speakerId], `unknown speaker ${line.speakerId} in ${m.id}`).toBeDefined();
        expect(STORY_TEXT_DE[line.textKey], `missing DE dialogue ${line.textKey}`).toBeTruthy();
        expect(STORY_TEXT_EN[line.textKey], `missing EN dialogue ${line.textKey}`).toBeTruthy();
      }
      for (const bark of m.story.inBattleBarks ?? []) {
        expect(STORY_SPEAKERS[bark.speakerId], `unknown speaker ${bark.speakerId} in ${m.id}`).toBeDefined();
        expect(STORY_TEXT_DE[bark.textKey], `missing DE bark ${bark.textKey}`).toBeTruthy();
        expect(STORY_TEXT_EN[bark.textKey], `missing EN bark ${bark.textKey}`).toBeTruthy();
      }
    }
  });
});
