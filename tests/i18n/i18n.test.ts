import { describe, expect, it } from 'vitest';
import { skillLabel } from '@/components/skillLabel';
import { CURATED_BGES } from '@/data/bges';
import { ALL_CAMPAIGN_MISSIONS, CAMPAIGN_CHAPTERS } from '@/data/campaign';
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
  CHAPTER_TEXT_EN,
  FACTION_TEXT_EN,
  MISSION_TEXT_EN,
} from '@/i18n/content/campaign.en';
import { CARD_NAMES_EN } from '@/i18n/content/cards.en';
import { SKILL_NAMES_DE, STATUS_NAMES_DE, STATUS_NAMES_EN } from '@/i18n/content/skills.de';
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

  it('provides English names for all 76 cards, commanders, and tokens', () => {
    const catalogIds = new Set(ALL_CARDS.map((c) => c.id));
    for (const c of ALL_CARDS) {
      const enName = CARD_NAMES_EN[c.id];
      expect(enName, `missing EN name for ${c.id}`).toBeTruthy();
      expect(getCardName(c.id, c.name, 'en')).toBe(enName);
      expect(getCardName(c.id, c.name, 'de')).toBe(c.name);
    }
    for (const id of Object.keys(CARD_NAMES_EN)) {
      expect(catalogIds.has(id), `obsolete CARD_NAMES_EN entry ${id}`).toBe(true);
    }
  });

  it('provides localized text for all factions, campaign chapters, and missions', () => {
    for (const fid of ALL_FACTION_IDS) {
      expect(FACTION_TEXT_EN[fid].name.length).toBeGreaterThan(0);
      expect(getFactionName(fid, 'en')).toBe(FACTION_TEXT_EN[fid].name);
    }

    for (const ch of CAMPAIGN_CHAPTERS) {
      expect(CHAPTER_TEXT_EN[ch.id], `missing chapter EN ${ch.id}`).toBeDefined();
      expect(getChapterText(ch, 'en').name).toBe(CHAPTER_TEXT_EN[ch.id]!.name);
    }

    for (const m of ALL_CAMPAIGN_MISSIONS) {
      expect(MISSION_TEXT_EN[m.id], `missing mission EN ${m.id}`).toBeDefined();
      expect(getMissionText(m, 'en').name).toBe(MISSION_TEXT_EN[m.id]!.name);
    }
  });

  it('provides German translations and DE/EN descriptions for all 38 skills, 15 statuses, and curated BGEs', () => {
    for (const skillId of WAVE3_SKILLS) {
      expect(SKILL_NAMES_DE[skillId].trim().length, skillId).toBeGreaterThan(0);
      expect(getSkillName(skillId, 'de')).toBe(SKILL_NAMES_DE[skillId]);
      expect(getSkillName(skillId, 'en')).toBe(skillId);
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
});
