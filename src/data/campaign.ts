import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { MAX_LEVEL_BY_RARITY } from '@/data/economy';
import { resolveCardStats } from '@/engine/cardStats';
import { createRegistry } from '@/engine/skills/registry';
import type {
  AiDifficulty,
  BattleMode,
  CardDefinition,
  DeckCardRef,
  DeckDefinition,
  FactionId,
  FusionTier,
  ReleaseConfig,
  SkillId,
  SkillRegistry,
  SkillWave,
} from '@/engine/types';
import { isCardUnlocked } from '@/engine/validation';

const campaignRegistry = createRegistry();

export interface CampaignReward {
  gold: number;
  sp: number;
  cardDropId?: string;
  commanderUnlockId?: string;
}

export interface CampaignMission {
  id: string;
  chapterId: string;
  index: number;
  name: string;
  isBoss: boolean;
  wave: SkillWave;
  mode: BattleMode;
  difficulty: AiDifficulty;
  summary: string;
  enemyDeck: DeckDefinition;
  firstClearReward: CampaignReward;
}

export interface CampaignChapter {
  id: string;
  index: number;
  name: string;
  faction: FactionId;
  wave: SkillWave;
  subtitle: string;
  missions: readonly CampaignMission[];
}

type CardSpec = readonly [
  definitionId: string,
  count: number,
  fusionTier: FusionTier,
  level: number | 'max',
];

function buildDeck(
  id: string,
  name: string,
  commanderId: string,
  commanderLevel: number,
  specs: readonly CardSpec[]
): DeckDefinition {
  const cards: DeckCardRef[] = [];
  for (const [definitionId, count, fusionTier, levelSpec] of specs) {
    const def = CARD_CATALOG_BY_ID[definitionId];
    if (!def || def.type === 'commander') {
      throw new Error(`Ungültige Kampagnen-Karten-ID '${definitionId}' in Deck '${id}'.`);
    }
    const maxLv = MAX_LEVEL_BY_RARITY[def.rarity];
    const level = levelSpec === 'max' ? maxLv : Math.max(1, Math.min(maxLv, levelSpec));
    for (let i = 0; i < count; i++) {
      cards.push({ definitionId, fusionTier, level });
    }
  }
  return {
    id,
    name,
    commanderId,
    commanderLevel,
    cards,
  };
}

export const CAMPAIGN_CHAPTERS: readonly CampaignChapter[] = [
  {
    id: 'chapter_1',
    index: 1,
    name: 'K1: Steinkamm',
    faction: 'ironburrow',
    wave: 1,
    subtitle: 'Eisenbau · Defensive Bollwerke & Panzerung',
    missions: [
      {
        id: 'c1_m1',
        chapterId: 'chapter_1',
        index: 1,
        name: 'Grenzposten',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Erste Patrouille aus Schilddachsen, Palisaden und Schildkröten.',
        enemyDeck: buildDeck('cmp_c1_m1', 'Grenzposten', 'cmd_ib_brann', 1, [
          ['ib_01', 4, 'single', 1],
          ['ib_03', 2, 'single', 1],
          ['ib_05', 2, 'single', 1],
          ['ib_06', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 80, sp: 30, cardDropId: 'ib_02' },
      },
      {
        id: 'c1_m2',
        chapterId: 'chapter_1',
        index: 2,
        name: 'Palisaden-Pass',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Befestigter Pass, an dem Höhlen-Biber gegnerische Mauern einreißen.',
        enemyDeck: buildDeck('cmp_c1_m2', 'Palisaden-Pass', 'cmd_ib_brann', 2, [
          ['ib_01', 3, 'single', 2],
          ['ib_02', 3, 'single', 2],
          ['ib_03', 2, 'single', 2],
          ['ib_05', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 90, sp: 35, cardDropId: 'ib_05' },
      },
      {
        id: 'c1_m3',
        chapterId: 'chapter_1',
        index: 3,
        name: 'Schildwall der Dachse',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Schwere Frontlinie mit gepanzerten Schnappschildkröten.',
        enemyDeck: buildDeck('cmp_c1_m3', 'Schildwall der Dachse', 'cmd_ib_brann', 3, [
          ['ib_01', 2, 'single', 'max'],
          ['ib_03', 2, 'single', 'max'],
          ['ib_04', 2, 'single', 'max'],
          ['ib_05', 2, 'single', 'max'],
          ['ib_06', 2, 'single', 'max'],
        ]),
        firstClearReward: { gold: 110, sp: 45, cardDropId: 'ib_06' },
      },
      {
        id: 'c1_m4',
        chapterId: 'chapter_1',
        index: 4,
        name: 'Boss: Runenpanzer-Kammer',
        isBoss: true,
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        summary: 'Branns Elitegarde samt Runenpanzer-Grizzly im Surge-Vorteil.',
        enemyDeck: buildDeck('cmp_c1_m4', 'Runenpanzer-Kammer', 'cmd_ib_brann', 4, [
          ['ib_03', 2, 'single', 'max'],
          ['ib_04', 2, 'single', 'max'],
          ['ib_05', 2, 'single', 'max'],
          ['ib_06', 2, 'single', 'max'],
          ['ib_07', 1, 'single', 'max'],
          ['ib_08', 1, 'single', 'max'],
        ]),
        firstClearReward: { gold: 140, sp: 60, cardDropId: 'ib_07' },
      },
    ],
  },
  {
    id: 'chapter_2',
    index: 2,
    name: 'K2: Windklippen',
    faction: 'stormwing',
    wave: 1,
    subtitle: 'Sturmschwinge · Tempo & Direktschaden',
    missions: [
      {
        id: 'c2_m1',
        chapterId: 'chapter_2',
        index: 1,
        name: 'Spähturm-Grat',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Schnelle Delay-0-Späher unter Deckung von Wind-Spähtürmen.',
        enemyDeck: buildDeck('cmp_c2_m1', 'Spähturm-Grat', 'cmd_sw_nyx', 2, [
          ['sw_01', 2, 'single', 2],
          ['sw_02', 2, 'single', 2],
          ['sw_03', 2, 'single', 2],
          ['sw_04', 2, 'single', 2],
          ['sw_05', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 90, sp: 35, cardDropId: 'sw_02' },
      },
      {
        id: 'c2_m2',
        chapterId: 'chapter_2',
        index: 2,
        name: 'Falkensturz',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Gezielte Pierce- & Strike-Angriffe gegen gepanzerte Ziele.',
        enemyDeck: buildDeck('cmp_c2_m2', 'Falkensturz', 'cmd_sw_nyx', 3, [
          ['sw_01', 2, 'single', 3],
          ['sw_02', 2, 'single', 3],
          ['sw_04', 2, 'single', 3],
          ['sw_05', 2, 'single', 3],
          ['sw_06', 2, 'single', 3],
        ]),
        firstClearReward: { gold: 100, sp: 40, cardDropId: 'sw_04' },
      },
      {
        id: 'c2_m3',
        chapterId: 'chapter_2',
        index: 3,
        name: 'Belagerungsschlucht',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Blitz-Wiesel und Katapulte setzen Gebäude unter Dauerfeuer.',
        enemyDeck: buildDeck('cmp_c2_m3', 'Belagerungsschlucht', 'cmd_sw_nyx', 4, [
          ['sw_02', 2, 'single', 'max'],
          ['sw_04', 2, 'single', 'max'],
          ['sw_05', 2, 'single', 'max'],
          ['sw_06', 2, 'single', 'max'],
          ['sw_07', 2, 'single', 'max'],
        ]),
        firstClearReward: { gold: 120, sp: 50, cardDropId: 'sw_06' },
      },
      {
        id: 'c2_m4',
        chapterId: 'chapter_2',
        index: 4,
        name: 'Boss: Horst des Greifen',
        isBoss: true,
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        summary: 'Sturmjägerin Nyx führt fusionierte Dual-Truppen und den Himmelsfürst-Greif an.',
        enemyDeck: buildDeck('cmp_c2_m4', 'Horst des Greifen', 'cmd_sw_nyx', 5, [
          ['sw_03', 2, 'dual', 1],
          ['sw_04', 2, 'dual', 1],
          ['sw_05', 1, 'dual', 1],
          ['sw_06', 2, 'dual', 1],
          ['sw_07', 2, 'dual', 1],
          ['sw_08', 1, 'dual', 1],
        ]),
        firstClearReward: { gold: 150, sp: 65, cardDropId: 'sw_07' },
      },
    ],
  },
  {
    id: 'chapter_3',
    index: 3,
    name: 'K3: Giftsumpf',
    faction: 'venomfang',
    wave: 1,
    subtitle: 'Giftzahn-Klan · Lebensraub & Gift',
    missions: [
      {
        id: 'c3_m1',
        chapterId: 'chapter_3',
        index: 1,
        name: 'Dornendickicht',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Dornenwälle und Vipern bestrafen jeden Nahkampftreffer.',
        enemyDeck: buildDeck('cmp_c3_m1', 'Dornendickicht', 'cmd_vf_krax', 3, [
          ['vf_01', 2, 'single', 3],
          ['vf_02', 2, 'single', 3],
          ['vf_03', 2, 'single', 3],
          ['vf_04', 2, 'single', 3],
          ['vf_05', 2, 'single', 3],
        ]),
        firstClearReward: { gold: 100, sp: 40, cardDropId: 'vf_02' },
      },
      {
        id: 'c3_m2',
        chapterId: 'chapter_3',
        index: 2,
        name: 'Totem-Lichtung',
        isBoss: false,
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Sumpf-Totems decken das Feld ein, während Sumpfeber kontern.',
        enemyDeck: buildDeck('cmp_c3_m2', 'Totem-Lichtung', 'cmd_vf_krax', 4, [
          ['vf_01', 2, 'single', 'max'],
          ['vf_03', 2, 'single', 'max'],
          ['vf_04', 2, 'single', 'max'],
          ['vf_05', 2, 'single', 'max'],
          ['vf_07', 2, 'single', 'max'],
        ]),
        firstClearReward: { gold: 110, sp: 50, cardDropId: 'vf_05' },
      },
      {
        id: 'c3_m3',
        chapterId: 'chapter_3',
        index: 3,
        name: 'Rudeljagd',
        isBoss: false,
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        summary: 'Dual-Rudel aus Alpha-Schattenwölfen und Wüsten-Skorpionen.',
        enemyDeck: buildDeck('cmp_c3_m3', 'Rudeljagd', 'cmd_vf_krax', 5, [
          ['vf_02', 2, 'dual', 1],
          ['vf_04', 2, 'dual', 2],
          ['vf_05', 2, 'dual', 1],
          ['vf_06', 2, 'dual', 2],
          ['vf_07', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 130, sp: 60, cardDropId: 'vf_06' },
      },
      {
        id: 'c3_m4',
        chapterId: 'chapter_3',
        index: 4,
        name: 'Boss: Mantikoren-Kessel',
        isBoss: true,
        wave: 1,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Welle-1-Finale gegen Krax auf Schwer mit der Klingen-Mantikore.',
        enemyDeck: buildDeck('cmp_c3_m4', 'Mantikoren-Kessel', 'cmd_vf_krax', 6, [
          ['vf_03', 2, 'dual', 3],
          ['vf_04', 2, 'dual', 3],
          ['vf_06', 2, 'dual', 3],
          ['vf_07', 2, 'dual', 3],
          ['vf_05', 1, 'dual', 3],
          ['vf_08', 1, 'dual', 3],
        ]),
        firstClearReward: { gold: 180, sp: 80, cardDropId: 'vf_07' },
      },
    ],
  },
  {
    id: 'chapter_4',
    index: 4,
    name: 'K4: Tiefschwarm-Nest',
    faction: 'hollowhive',
    wave: 2,
    subtitle: 'Tiefschwarm & Giftzahn-Ausbau · Welle 2',
    missions: [
      {
        id: 'c4_m1',
        chapterId: 'chapter_4',
        index: 1,
        name: 'Sporen-Stollen',
        isBoss: false,
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Enfeeble- und Weaken-Schwärme in engen Stollen.',
        enemyDeck: buildDeck('cmp_c4_m1', 'Sporen-Stollen', 'cmd_hh_skarr', 4, [
          ['hh_01', 2, 'dual', 1],
          ['hh_02', 2, 'dual', 1],
          ['hh_03', 2, 'dual', 1],
          ['hh_04', 2, 'dual', 1],
          ['hh_05', 2, 'dual', 1],
        ]),
        firstClearReward: { gold: 120, sp: 50, cardDropId: 'hh_01' },
      },
      {
        id: 'c4_m2',
        chapterId: 'chapter_4',
        index: 2,
        name: 'Blutzahn-Hinterhalt',
        isBoss: false,
        wave: 2,
        mode: 'surge',
        difficulty: 'medium',
        summary: 'Malakors Berserker-Meute mit Blutzahn-Alpha.',
        enemyDeck: buildDeck('cmp_c4_m2', 'Blutzahn-Hinterhalt', 'cmd_vf_malakor', 5, [
          ['vf_07', 2, 'dual', 2],
          ['vf_09', 2, 'dual', 2],
          ['vf_10', 2, 'dual', 2],
          ['vf_04', 2, 'dual', 2],
          ['vf_05', 1, 'dual', 2],
          ['vf_11', 1, 'dual', 2],
        ]),
        firstClearReward: { gold: 140, sp: 60, commanderUnlockId: 'cmd_vf_malakor' },
      },
      {
        id: 'c4_m3',
        chapterId: 'chapter_4',
        index: 3,
        name: 'Netz-Katakomben',
        isBoss: false,
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Snare-Kontrolle durch Netz-Weberinnen und Säure-Skarabäen.',
        enemyDeck: buildDeck('cmp_c4_m3', 'Netz-Katakomben', 'cmd_hh_skarr', 6, [
          ['hh_02', 2, 'dual', 3],
          ['hh_03', 2, 'dual', 3],
          ['hh_04', 2, 'dual', 3],
          ['hh_05', 2, 'dual', 3],
          ['hh_06', 2, 'dual', 3],
        ]),
        firstClearReward: { gold: 160, sp: 75, cardDropId: 'hh_05' },
      },
      {
        id: 'c4_m4',
        chapterId: 'chapter_4',
        index: 4,
        name: 'Boss: Schwarmmutter-Brut',
        isBoss: true,
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Schwarmmutter Skarr schützt ihre Brut mit Evade und der Grab-Tarantel.',
        enemyDeck: buildDeck('cmp_c4_m4', 'Schwarmmutter-Brut', 'cmd_hh_skarr', 7, [
          ['hh_03', 2, 'dual', 'max'],
          ['hh_04', 2, 'dual', 'max'],
          ['hh_06', 2, 'dual', 'max'],
          ['hh_07', 2, 'dual', 'max'],
          ['hh_05', 1, 'dual', 'max'],
          ['hh_08', 1, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 200,
          sp: 90,
          cardDropId: 'hh_06',
          commanderUnlockId: 'cmd_hh_skarr',
        },
      },
    ],
  },
  {
    id: 'chapter_5',
    index: 5,
    name: 'K5: Sonnenhain',
    faction: 'suncrest',
    wave: 2,
    subtitle: 'Sonnenhain & Fraktions-Ausbau · Welle 2',
    missions: [
      {
        id: 'c5_m1',
        chapterId: 'chapter_5',
        index: 1,
        name: 'Morgentau-Lichtung',
        isBoss: false,
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Kraniche, Eulen und Runenbäume stärken ihre Formation im Gleichschritt.',
        enemyDeck: buildDeck('cmp_c5_m1', 'Morgentau-Lichtung', 'cmd_sc_oron', 5, [
          ['sc_01', 2, 'dual', 2],
          ['sc_02', 2, 'dual', 2],
          ['sc_03', 2, 'dual', 2],
          ['sc_04', 2, 'dual', 2],
          ['sc_05', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 130, sp: 55, cardDropId: 'sc_01' },
      },
      {
        id: 'c5_m2',
        chapterId: 'chapter_5',
        index: 2,
        name: 'Gipfelsturm',
        isBoss: false,
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Veyras Frenzy- und Cleave-Staffel fegt über unvorbereitete Reihen.',
        enemyDeck: buildDeck('cmp_c5_m2', 'Gipfelsturm', 'cmd_sw_veyra', 6, [
          ['sw_06', 2, 'dual', 3],
          ['sw_09', 2, 'dual', 3],
          ['sw_10', 2, 'dual', 3],
          ['sw_04', 2, 'dual', 3],
          ['sw_07', 1, 'dual', 3],
          ['sw_11', 1, 'dual', 3],
        ]),
        firstClearReward: { gold: 160, sp: 70, commanderUnlockId: 'cmd_sw_veyra' },
      },
      {
        id: 'c5_m3',
        chapterId: 'chapter_5',
        index: 3,
        name: 'Zitadelle der Alten',
        isBoss: false,
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Torins unerschütterliche Festungs-Dachse und Bären-Zitadelle.',
        enemyDeck: buildDeck('cmp_c5_m3', 'Zitadelle der Alten', 'cmd_ib_torin', 7, [
          ['ib_06', 2, 'dual', 'max'],
          ['ib_09', 2, 'dual', 'max'],
          ['ib_10', 2, 'dual', 'max'],
          ['ib_05', 2, 'dual', 'max'],
          ['ib_08', 1, 'dual', 'max'],
          ['ib_11', 1, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 180,
          sp: 80,
          cardDropId: 'sc_05',
          commanderUnlockId: 'cmd_ib_torin',
        },
      },
      {
        id: 'c5_m4',
        chapterId: 'chapter_5',
        index: 4,
        name: 'Boss: Alteiche-Heiligtum',
        isBoss: true,
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Hainwächter Oron verteidigt das Heiligtum mit Pack, Wisenten und dem Alteiche-Elch.',
        enemyDeck: buildDeck('cmp_c5_m4', 'Alteiche-Heiligtum', 'cmd_sc_oron', 8, [
          ['sc_02', 2, 'dual', 'max'],
          ['sc_04', 2, 'dual', 'max'],
          ['sc_05', 1, 'dual', 'max'],
          ['sc_06', 2, 'quad', 1],
          ['sc_07', 2, 'quad', 1],
          ['sc_08', 1, 'quad', 1],
        ]),
        firstClearReward: {
          gold: 220,
          sp: 100,
          cardDropId: 'sc_06',
          commanderUnlockId: 'cmd_sc_oron',
        },
      },
    ],
  },
  {
    id: 'chapter_6',
    index: 6,
    name: 'K6: Urgeist-Schwelle',
    faction: 'primordial',
    wave: 3,
    subtitle: 'Urgeister & Experten-Karten · Welle 3',
    missions: [
      {
        id: 'c6_m1',
        chapterId: 'chapter_6',
        index: 1,
        name: 'Äther-Riss',
        isBoss: false,
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Sylvas Äther-Kirins, Urgeist-Behemoths und Runen-Bastionen vereinen mehrere Fraktionen.',
        enemyDeck: buildDeck('cmp_c6_m1', 'Äther-Riss', 'cmd_pm_sylva', 7, [
          ['pm_01', 3, 'quad', 1],
          ['pm_02', 3, 'quad', 1],
          ['ib_12', 2, 'quad', 1],
          ['sc_06', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 160, sp: 75, cardDropId: 'pm_01' },
      },
      {
        id: 'c6_m2',
        chapterId: 'chapter_6',
        index: 2,
        name: 'Seuchen-Konvergenz',
        isBoss: false,
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Fluch-Mantisse und Mal-Hyänen belegen Ziele mit Stille, Entzug, Mal und Seuche.',
        enemyDeck: buildDeck('cmp_c6_m2', 'Seuchen-Konvergenz', 'cmd_hh_skarr', 8, [
          ['hh_06', 2, 'quad', 2],
          ['hh_09', 3, 'quad', 2],
          ['vf_12', 3, 'quad', 2],
          ['vf_07', 2, 'quad', 2],
        ]),
        firstClearReward: { gold: 180, sp: 85, cardDropId: 'pm_03' },
      },
      {
        id: 'c6_m3',
        chapterId: 'chapter_6',
        index: 3,
        name: 'Patriarchen-Prüfung',
        isBoss: false,
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Dämmerungs-Eulen, Chimären und Mörser-Schwingen kombinieren Spiegelung, Vergeltung und Sperrfeuer.',
        enemyDeck: buildDeck('cmp_c6_m3', 'Patriarchen-Prüfung', 'cmd_sc_oron', 9, [
          ['sc_09', 2, 'quad', 3],
          ['pm_04', 2, 'quad', 3],
          ['sc_10', 2, 'quad', 3],
          ['sw_12', 2, 'quad', 3],
          ['ib_13', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 210, sp: 100, cardDropId: 'pm_04' },
      },
      {
        id: 'c6_m4',
        chapterId: 'chapter_6',
        index: 4,
        name: 'Endboss: Weltengeist-Herz',
        isBoss: true,
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Urgeist-Orakel Sylva entfesselt Runen-Monolithen, Phönix-Brut und den Weltengeist-Leviathan.',
        enemyDeck: buildDeck('cmp_c6_m4', 'Weltengeist-Herz', 'cmd_pm_sylva', 10, [
          ['pm_01', 2, 'quad', 'max'],
          ['pm_03', 2, 'quad', 'max'],
          ['pm_04', 2, 'quad', 'max'],
          ['pm_05', 2, 'quad', 'max'],
          ['hh_10', 1, 'quad', 'max'],
          ['pm_06', 1, 'quad', 'max'],
        ]),
        firstClearReward: {
          gold: 250,
          sp: 120,
          cardDropId: 'pm_02',
          commanderUnlockId: 'cmd_pm_sylva',
        },
      },
    ],
  },
];

export const ALL_CAMPAIGN_MISSIONS: readonly CampaignMission[] = CAMPAIGN_CHAPTERS.flatMap(
  (ch) => ch.missions
);

export function getCampaignMissionById(missionId: string): CampaignMission | undefined {
  return ALL_CAMPAIGN_MISSIONS.find((m) => m.id === missionId);
}

/**
 * Prüft, ob Commander, alle 10 Gegnerkarten sowie eventuelle Drop-/Commander-Belohnungen
 * einer Mission gemäß ReleaseConfig (activeWave, enabledFactions, enabledSkills) erlaubt sind.
 */
export function isMissionAllowedByConfig(
  mission: CampaignMission,
  config: ReleaseConfig,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  registry: SkillRegistry = campaignRegistry
): boolean {
  if (mission.wave > config.activeWave) return false;
  const cardIds = new Set<string>([
    mission.enemyDeck.commanderId,
    ...mission.enemyDeck.cards.map((c) => c.definitionId),
  ]);
  if (mission.firstClearReward.cardDropId) {
    cardIds.add(mission.firstClearReward.cardDropId);
  }
  if (mission.firstClearReward.commanderUnlockId) {
    cardIds.add(mission.firstClearReward.commanderUnlockId);
  }
  for (const id of cardIds) {
    const def = catalogById[id];
    if (!def || !isCardUnlocked(def, catalogById, config, registry)) {
      return false;
    }
  }
  return true;
}

/**
 * Index der ersten Mission, die laut ReleaseConfig gesperrt ist (davor stoppt die Kampagne).
 */
export function getCampaignConfigStopIndex(
  config: ReleaseConfig,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  registry: SkillRegistry = campaignRegistry
): number {
  const stopIdx = ALL_CAMPAIGN_MISSIONS.findIndex(
    (m) => !isMissionAllowedByConfig(m, config, catalogById, registry)
  );
  return stopIdx < 0 ? ALL_CAMPAIGN_MISSIONS.length : stopIdx;
}

export function isMissionBlockedByConfig(
  missionId: string,
  config: ReleaseConfig,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  registry: SkillRegistry = campaignRegistry
): boolean {
  const idx = ALL_CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
  if (idx < 0) return true;
  return idx >= getCampaignConfigStopIndex(config, catalogById, registry);
}

/**
 * Eine Mission ist freigeschaltet, wenn sie (und alle Vorkapitel) laut ReleaseConfig erlaubt sind
 * und die direkt vorhergehende Mission abgeschlossen wurde.
 */
export function isMissionUnlocked(
  missionId: string,
  completedMissionIds: readonly string[],
  config: ReleaseConfig
): boolean {
  const idx = ALL_CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
  if (idx < 0) return false;
  if (isMissionBlockedByConfig(missionId, config)) return false;
  if (idx === 0) return true;
  const prev = ALL_CAMPAIGN_MISSIONS[idx - 1]!;
  return completedMissionIds.includes(prev.id);
}

export function getNextCampaignMission(
  missionId: string,
  config: ReleaseConfig
): CampaignMission | null {
  const idx = ALL_CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
  if (idx < 0 || idx + 1 >= ALL_CAMPAIGN_MISSIONS.length) return null;
  const next = ALL_CAMPAIGN_MISSIONS[idx + 1]!;
  return isMissionBlockedByConfig(next.id, config) ? null : next;
}

export function getMissionActiveSkillIds(
  mission: CampaignMission,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID
): SkillId[] {
  const seen = new Set<SkillId>();
  const cmdDef = catalogById[mission.enemyDeck.commanderId];
  if (cmdDef) {
    for (const s of resolveCardStats(cmdDef, null, mission.enemyDeck.commanderLevel).skills) {
      seen.add(s.id);
    }
  }
  for (const ref of mission.enemyDeck.cards) {
    const def = catalogById[ref.definitionId];
    if (!def) continue;
    for (const s of resolveCardStats(def, ref.fusionTier, ref.level).skills) {
      seen.add(s.id);
    }
  }
  return [...seen];
}

export function getUnseenMissionSkills(
  mission: CampaignMission,
  seenSkillIds: readonly string[],
  config: ReleaseConfig
): SkillId[] {
  return getMissionActiveSkillIds(mission).filter(
    (skillId) => config.enabledSkills.has(skillId) && !seenSkillIds.includes(skillId)
  );
}
