import { CARD_CATALOG_BY_ID } from '@/data/cards';
import type { StoryMood } from '@/data/campaignStory';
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

export type CampaignAct = 1 | 2 | 3;
export type CampaignPathType = 'main' | 'return_act2' | 'return_act3';
export type CampaignNodeKind = 'battle' | 'puzzle' | 'weather' | 'miniboss' | 'boss';

export interface StoryDialogueLine {
  speakerId: string;
  textKey: string;
  mood?: StoryMood;
}

export interface InBattleBark {
  trigger: 'battle_start' | 'low_hp' | 'boss_phase' | 'victory';
  speakerId: string;
  textKey: string;
  mood?: StoryMood;
}

export interface PuzzleMissionConfig {
  playerDeck: DeckDefinition;
  fixedPlayerHandOrder: string[];
  fixedEnemyActions?: number[];
  startingEnemyCommanderHp: number;
  startingEnemyField?: DeckCardRef[];
  startingPlayerField?: DeckCardRef[];
  maxTurnsToWin: number;
  hintTextKey: string;
}

export interface BossEncounterConfig {
  bossTitleKey: string;
  startingEnemyField?: DeckCardRef[];
  bonusCommanderHp?: number;
}

export interface CampaignStoryMeta {
  act: CampaignAct;
  pathType: CampaignPathType;
  briefingTextKey: string;
  unlockRequirementMissionIds?: string[];
  preDialogue?: StoryDialogueLine[];
  postDialogue?: StoryDialogueLine[];
  inBattleBarks?: InBattleBark[];
  codexUnlockIds?: string[];
}

export interface Star3Challenge {
  type: 'no_losses' | 'max_turns';
  maxTurns?: number;
}

export interface CampaignReward {
  gold: number;
  sp: number;
  cardDropId?: string;
  commanderUnlockId?: string;
}

export interface RegionChestReward {
  id: string;
  starThreshold: 8 | 16 | 22;
  gold: number;
  sp: number;
  boosterCount: number;
  boosterType: 'standard' | 'faction';
  guaranteedCardId: string;
  unlockAvatarId?: string;
}

export interface CampaignMission {
  id: string;
  chapterId: string;
  index: number;
  name: string;
  isBoss: boolean;
  nodeKind: CampaignNodeKind;
  act: CampaignAct;
  pathType: CampaignPathType;
  wave: SkillWave;
  mode: BattleMode;
  difficulty: AiDifficulty;
  bgeId?: string;
  summary: string;
  enemyDeck: DeckDefinition;
  firstClearReward: CampaignReward;
  star3Challenge: Star3Challenge;
  puzzle?: PuzzleMissionConfig;
  boss?: BossEncounterConfig;
  story: CampaignStoryMeta;
}

export interface CampaignChapter {
  id: string;
  index: number;
  name: string;
  faction: FactionId;
  companionId: string;
  bgeId: string;
  wave: SkillWave;
  subtitle: string;
  chests: readonly RegionChestReward[];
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

function buildPuzzleDeck(
  id: string,
  name: string,
  commanderId: string,
  commanderLevel: number,
  specs: readonly [string, FusionTier, number][]
): { deck: DeckDefinition; order: string[] } {
  const cards: DeckCardRef[] = specs.map(([definitionId, fusionTier, level]) => ({
    definitionId,
    fusionTier,
    level,
  }));
  return {
    deck: { id, name, commanderId, commanderLevel, cards },
    order: cards.map((c) => c.definitionId),
  };
}

function line(speakerId: string, textKey: string, mood: StoryMood = 'neutral'): StoryDialogueLine {
  return { speakerId, textKey, mood };
}

function bark(
  trigger: InBattleBark['trigger'],
  speakerId: string,
  textKey: string,
  mood: StoryMood = 'determined'
): InBattleBark {
  return { trigger, speakerId, textKey, mood };
}

// Prebuild puzzle player decks
const puzC1M2 = buildPuzzleDeck('puz_c1_m2', 'Stollen-Durchbruch', 'cmd_ib_brann', 1, [
  ['ib_02', 'dual', 1],
  ['ib_14', 'single', 3],
  ['sw_02', 'single', 1],
  ['ib_01', 'single', 1],
]);
const puzC1M6 = buildPuzzleDeck('puz_c1_m6', 'Runen-Amboss', 'cmd_ib_brann', 1, [
  ['sw_01', 'dual', 1],
  ['ib_02', 'dual', 1],
  ['sw_02', 'dual', 1],
  ['ib_01', 'single', 1],
]);
const puzC2M2 = buildPuzzleDeck('puz_c2_m2', 'Windbrücke', 'cmd_sw_nyx', 1, [
  ['sw_14', 'single', 3],
  ['sw_06', 'single', 3],
  ['sw_01', 'single', 3],
  ['sw_02', 'single', 1],
]);
const puzC2M6 = buildPuzzleDeck('puz_c2_m6', 'Blitzpfad', 'cmd_sw_nyx', 2, [
  ['sw_01', 'single', 3],
  ['sw_06', 'single', 3],
  ['sw_03', 'single', 1],
  ['sw_02', 'single', 1],
]);
const puzC3M2 = buildPuzzleDeck('puz_c3_m2', 'Treibsand-Furt', 'cmd_vf_krax', 1, [
  ['sw_01', 'dual', 1],
  ['vf_07', 'single', 3],
  ['vf_02', 'single', 2],
  ['vf_01', 'single', 1],
]);
const puzC3M6 = buildPuzzleDeck('puz_c3_m6', 'Schlangennest', 'cmd_vf_krax', 2, [
  ['vf_01', 'single', 1],
  ['sw_06', 'single', 3],
  ['vf_07', 'single', 3],
  ['vf_06', 'single', 1],
]);
const puzC4M2 = buildPuzzleDeck('puz_c4_m2', 'Waben-Labyrinth', 'cmd_hh_skarr', 1, [
  ['sw_01', 'dual', 1],
  ['hh_07', 'dual', 1],
  ['hh_01', 'single', 2],
  ['hh_02', 'single', 1],
]);
const puzC4M6 = buildPuzzleDeck('puz_c4_m6', 'Schwarm-Falle', 'cmd_hh_skarr', 2, [
  ['hh_06', 'single', 2],
  ['sw_06', 'single', 3],
  ['vf_10', 'single', 1],
  ['hh_01', 'single', 1],
]);
const puzC5M2 = buildPuzzleDeck('puz_c5_m2', 'Licht-Spiegel', 'cmd_sc_oron', 2, [
  ['sw_01', 'dual', 1],
  ['sc_02', 'single', 3],
  ['sc_06', 'single', 2],
  ['sc_01', 'single', 2],
]);
const puzC5M6 = buildPuzzleDeck('puz_c5_m6', 'Runenkreis', 'cmd_sc_oron', 2, [
  ['sc_02', 'dual', 3],
  ['sw_06', 'single', 3],
  ['sc_07', 'single', 1],
  ['sc_06', 'single', 2],
]);
const puzC6M2 = buildPuzzleDeck('puz_c6_m2', 'Schwebende Monolithe', 'cmd_pm_sylva', 2, [
  ['pm_07', 'dual', 3],
  ['sw_06', 'single', 3],
  ['sw_12', 'single', 2],
  ['pm_01', 'single', 1],
]);
const puzC6M6 = buildPuzzleDeck('puz_c6_m6', 'Konvergenz-Tor', 'cmd_pm_sylva', 3, [
  ['pm_01', 'quad', 3],
  ['sw_06', 'single', 3],
  ['sw_13', 'quad', 3],
  ['pm_03', 'single', 1],
]);

export const CAMPAIGN_CHAPTERS: readonly CampaignChapter[] = [
  // =========================================================================
  // REGION 1: Steinkamm-Minen (Eisenbau · 8 Hauptpfad + 2 Akt-2 + 2 Akt-3 = 12)
  // =========================================================================
  {
    id: 'chapter_1',
    index: 1,
    name: 'R1: Steinkamm-Minen',
    faction: 'ironburrow',
    companionId: 'comp_barto',
    bgeId: 'bge_iron_ward',
    wave: 1,
    subtitle: 'Eisenbau · Defensive Bollwerke & Panzerung',
    chests: [
      {
        id: 'r1_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'ib_14',
      },
      {
        id: 'r1_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'faction',
        guaranteedCardId: 'ib_06',
        unlockAvatarId: 'ib_01',
      },
      {
        id: 'r1_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'faction',
        guaranteedCardId: 'ib_08',
      },
    ],
    missions: [
      {
        id: 'c1_m1',
        chapterId: 'chapter_1',
        index: 1,
        name: 'Grenzposten',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Erste Patrouille aus Schilddachsen, Palisaden und Bastions-Schreinen.',
        enemyDeck: buildDeck('cmp_c1_m1', 'Grenzposten', 'cmd_ib_brann', 1, [
          ['ib_01', 4, 'single', 1],
          ['ib_03', 4, 'single', 1],
          ['ib_05', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 80, sp: 30, cardDropId: 'ib_02' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m1.briefing',
          preDialogue: [
            line('prof_uhu', 'c1_m1.pre.1', 'alert'),
            line('comp_barto', 'c1_m1.pre.2', 'alert'),
            line('prof_uhu', 'c1_m1.pre.3', 'neutral'),
            line('comp_barto', 'c1_m1.pre.4', 'determined'),
          ],
          postDialogue: [
            line('comp_barto', 'c1_m1.post.1', 'neutral'),
            line('prof_uhu', 'c1_m1.post.2', 'determined'),
            line('comp_barto', 'c1_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r1_mines'],
        },
      },
      {
        id: 'c1_m2',
        chapterId: 'chapter_1',
        index: 2,
        name: 'Eingestürzter Stollen',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Taktik-Rätsel: Durchbrich die Schildreihe mit Verheeren in 3 Zügen.',
        enemyDeck: buildDeck('cmp_c1_m2', 'Eingestürzter Stollen', 'cmd_ib_brann', 1, [
          ['ib_05', 4, 'single', 1],
          ['ib_03', 4, 'single', 1],
          ['ib_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 90, sp: 35, cardDropId: 'ib_05' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC1M2.deck,
          fixedPlayerHandOrder: puzC1M2.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 4,
          startingEnemyField: [{ definitionId: 'ib_03', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c1_m2.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m2.briefing',
        },
      },
      {
        id: 'c1_m3',
        chapterId: 'chapter_1',
        index: 3,
        name: 'Eisenbau-Bollwerk',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        bgeId: 'bge_iron_ward',
        summary: 'Wetter-Duell: Runensteine verleihen allen Einheiten Schutz 1.',
        enemyDeck: buildDeck('cmp_c1_m3', 'Eisenbau-Bollwerk', 'cmd_ib_brann', 2, [
          ['ib_01', 2, 'single', 2],
          ['ib_02', 2, 'single', 2],
          ['ib_03', 2, 'single', 2],
          ['ib_04', 2, 'single', 1],
          ['ib_05', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 100, sp: 40, cardDropId: 'ib_04' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_barto', 'c1_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c1_m4',
        chapterId: 'chapter_1',
        index: 4,
        name: 'Das Eisentor',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Miniboss Schildwache Grumm riegelt den Hauptschacht ab.',
        enemyDeck: buildDeck('cmp_c1_m4', 'Das Eisentor', 'cmd_ib_brann', 3, [
          ['ib_01', 2, 'single', 2],
          ['ib_02', 2, 'single', 2],
          ['ib_03', 2, 'single', 2],
          ['ib_04', 2, 'single', 2],
          ['ib_07', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 115, sp: 45, cardDropId: 'ib_06' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        boss: {
          bossTitleKey: 'c1_m4.bossTitle',
          bonusCommanderHp: 6,
          startingEnemyField: [{ definitionId: 'ib_03', fusionTier: 'single', level: 1 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m4.briefing',
          preDialogue: [
            line('npc_ib_grumm', 'c1_m4.pre.1', 'alert'),
            line('comp_barto', 'c1_m4.pre.2', 'alert'),
            line('npc_ib_grumm', 'c1_m4.pre.3', 'determined'),
            line('prof_uhu', 'c1_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_ib_grumm', 'c1_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_ib_grumm', 'c1_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_barto', 'c1_m4.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('npc_ib_grumm', 'c1_m4.post.1', 'alert'),
            line('prof_uhu', 'c1_m4.post.2', 'neutral'),
            line('npc_ib_grumm', 'c1_m4.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r1_tremors'],
        },
      },
      {
        id: 'c1_m5',
        chapterId: 'chapter_1',
        index: 5,
        name: 'Tiefenschacht',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Nervöse Patrouillen mit Erz-Maulwürfen und Schnappschildkröten.',
        enemyDeck: buildDeck('cmp_c1_m5', 'Tiefenschacht', 'cmd_ib_brann', 3, [
          ['ib_14', 2, 'single', 2],
          ['ib_02', 2, 'single', 2],
          ['ib_04', 2, 'single', 2],
          ['ib_05', 2, 'single', 2],
          ['ib_06', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 110, sp: 45, cardDropId: 'ib_14' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m5.briefing',
        },
      },
      {
        id: 'c1_m6',
        chapterId: 'chapter_1',
        index: 6,
        name: 'Der Runen-Amboss',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Taktik-Rätsel: Zerschmettere Palisade und Wache in maximal 3 Zügen.',
        enemyDeck: buildDeck('cmp_c1_m6', 'Der Runen-Amboss', 'cmd_ib_brann', 2, [
          ['ib_05', 4, 'single', 1],
          ['ib_01', 4, 'single', 1],
          ['ib_03', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 115, sp: 50, cardDropId: 'ib_03' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC1M6.deck,
          fixedPlayerHandOrder: puzC1M6.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 4,
          startingEnemyField: [{ definitionId: 'ib_03', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c1_m6.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m6.briefing',
        },
      },
      {
        id: 'c1_m7',
        chapterId: 'chapter_1',
        index: 7,
        name: 'Vorhof der Bastion',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        bgeId: 'bge_iron_ward',
        summary: 'Surge-Wetter-Elite: Branns Vorhut im vollen Schutz des Bollwerks.',
        enemyDeck: buildDeck('cmp_c1_m7', 'Vorhof der Bastion', 'cmd_ib_brann', 4, [
          ['ib_01', 2, 'single', 3],
          ['ib_04', 2, 'single', 3],
          ['ib_06', 2, 'single', 2],
          ['ib_07', 2, 'single', 2],
          ['ib_14', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 125, sp: 55, cardDropId: 'ib_01' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m7.briefing',
        },
      },
      {
        id: 'c1_m8',
        chapterId: 'chapter_1',
        index: 8,
        name: 'Hallen des Steinkamms',
        isBoss: true,
        nodeKind: 'boss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        bgeId: 'bge_iron_ward',
        summary: 'Regions-Boss Bärenhauptmann Brann samt Runenpanzer-Grizzly.',
        enemyDeck: buildDeck('cmp_c1_m8', 'Hallen des Steinkamms', 'cmd_ib_brann', 4, [
          ['ib_03', 2, 'single', 3],
          ['ib_04', 2, 'single', 3],
          ['ib_05', 2, 'single', 3],
          ['ib_06', 2, 'single', 2],
          ['ib_07', 1, 'single', 2],
          ['ib_08', 1, 'single', 1],
        ]),
        firstClearReward: { gold: 150, sp: 65, cardDropId: 'ib_07' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c1_m8.bossTitle',
          bonusCommanderHp: 12,
          startingEnemyField: [{ definitionId: 'ib_03', fusionTier: 'single', level: 2 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c1_m8.briefing',
          preDialogue: [
            line('cmd_ib_brann', 'c1_m8.pre.1', 'alert'),
            line('prof_uhu', 'c1_m8.pre.2', 'alert'),
            line('cmd_ib_brann', 'c1_m8.pre.3', 'determined'),
            line('comp_barto', 'c1_m8.pre.4', 'alert'),
            line('cmd_ib_brann', 'c1_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_ib_brann', 'c1_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_ib_brann', 'c1_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_ib_brann', 'c1_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_ib_brann', 'c1_m8.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_ib_brann', 'c1_m8.post.1', 'neutral'),
            line('prof_uhu', 'c1_m8.post.2', 'alert'),
            line('comp_barto', 'c1_m8.post.3', 'alert'),
            line('prof_uhu', 'c1_m8.post.4', 'determined'),
            line('cmd_ib_brann', 'c1_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_brann'],
        },
      },
      // R1 Akt-2 Rückkehr
      {
        id: 'c1_r2_1',
        chapterId: 'chapter_1',
        index: 9,
        name: 'Die verriegelte Tiefenkammer',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_iron_ward',
        summary: 'Rückkehr-Gefecht: Granit-Widder und Festungs-Dachse sichern die Tiefenkammer.',
        enemyDeck: buildDeck('cmp_c1_r2_1', 'Die verriegelte Tiefenkammer', 'cmd_ib_torin', 6, [
          ['ib_09', 3, 'dual', 2],
          ['ib_15', 3, 'dual', 2],
          ['ib_06', 2, 'dual', 2],
          ['ib_10', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 160, sp: 70, cardDropId: 'ib_15' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c3_m8'],
          briefingTextKey: 'c1_r2_1.briefing',
          preDialogue: [
            line('comp_barto', 'c1_r2_1.pre.1', 'alert'),
            line('prof_uhu', 'c1_r2_1.pre.2', 'alert'),
            line('comp_barto', 'c1_r2_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c1_r2_2',
        chapterId: 'chapter_1',
        index: 10,
        name: 'Prüfung des Veterans',
        isBoss: true,
        nodeKind: 'boss',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_iron_ward',
        summary: 'Rückkehr-Boss Bastionsmeister Torin samt Uralter Bären-Zitadelle.',
        enemyDeck: buildDeck('cmp_c1_r2_2', 'Prüfung des Veterans', 'cmd_ib_torin', 7, [
          ['ib_09', 2, 'dual', 'max'],
          ['ib_10', 2, 'dual', 'max'],
          ['ib_15', 2, 'dual', 'max'],
          ['ib_08', 2, 'dual', 'max'],
          ['ib_11', 2, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 200,
          sp: 90,
          cardDropId: 'ib_10',
          commanderUnlockId: 'cmd_ib_torin',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c1_r2_2.bossTitle',
          bonusCommanderHp: 18,
          startingEnemyField: [{ definitionId: 'ib_11', fusionTier: 'dual', level: 2 }],
        },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c1_r2_1'],
          briefingTextKey: 'c1_r2_2.briefing',
          preDialogue: [
            line('cmd_ib_torin', 'c1_r2_2.pre.1', 'determined'),
            line('prof_uhu', 'c1_r2_2.pre.2', 'determined'),
            line('cmd_ib_torin', 'c1_r2_2.pre.3', 'alert'),
            line('cmd_ib_torin', 'c1_r2_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_ib_torin', 'c1_r2_2.bark.start', 'determined'),
            bark('low_hp', 'cmd_ib_torin', 'c1_r2_2.bark.lowHp', 'alert'),
            bark('victory', 'cmd_ib_torin', 'c1_r2_2.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_ib_torin', 'c1_r2_2.post.1', 'neutral'),
            line('comp_barto', 'c1_r2_2.post.2', 'happy'),
            line('cmd_ib_torin', 'c1_r2_2.post.3', 'determined'),
            line('prof_uhu', 'c1_r2_2.post.4', 'happy'),
          ],
          codexUnlockIds: ['codex_cmd_torin'],
        },
      },
      // R1 Akt-3 Rückkehr
      {
        id: 'c1_r3_1',
        chapterId: 'chapter_1',
        index: 11,
        name: 'Bebende Grundfeste',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_iron_ward',
        summary: 'Rückkehr-Gefecht: Schmiede-Kolosse und Runen-Bastionen schützen den Erd-Anker.',
        enemyDeck: buildDeck('cmp_c1_r3_1', 'Bebende Grundfeste', 'cmd_ib_brann', 8, [
          ['ib_12', 2, 'quad', 2],
          ['ib_16', 2, 'quad', 2],
          ['ib_10', 2, 'quad', 2],
          ['ib_15', 2, 'quad', 2],
          ['ib_13', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 190, sp: 85, cardDropId: 'ib_16' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_m8'],
          briefingTextKey: 'c1_r3_1.briefing',
          preDialogue: [
            line('comp_barto', 'c1_r3_1.pre.1', 'alert'),
            line('cmd_ib_brann', 'c1_r3_1.pre.2', 'determined'),
            line('prof_uhu', 'c1_r3_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c1_r3_2',
        chapterId: 'chapter_1',
        index: 12,
        name: 'Schmiede des Erd-Ankers',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_iron_ward',
        summary: 'Härtetest gegen die volle Macht Eisenbaus mit Titanen-Bär und Schmiede-Koloss.',
        enemyDeck: buildDeck('cmp_c1_r3_2', 'Schmiede des Erd-Ankers', 'cmd_ib_torin', 9, [
          ['ib_12', 2, 'quad', 3],
          ['ib_16', 2, 'quad', 3],
          ['ib_11', 2, 'quad', 3],
          ['ib_13', 2, 'quad', 3],
          ['ib_08', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 240, sp: 110, cardDropId: 'ib_13' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c1_r3_2.bossTitle',
          bonusCommanderHp: 22,
          startingEnemyField: [{ definitionId: 'ib_16', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c1_r3_1'],
          briefingTextKey: 'c1_r3_2.briefing',
          preDialogue: [
            line('cmd_ib_torin', 'c1_r3_2.pre.1', 'determined'),
            line('cmd_ib_brann', 'c1_r3_2.pre.2', 'determined'),
            line('comp_barto', 'c1_r3_2.pre.3', 'happy'),
            line('prof_uhu', 'c1_r3_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_ib_brann', 'c1_r3_2.bark.start', 'determined'),
            bark('boss_phase', 'cmd_ib_torin', 'c1_r3_2.bark.bossPhase', 'alert'),
            bark('victory', 'comp_barto', 'c1_r3_2.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('comp_barto', 'c1_r3_2.post.1', 'happy'),
            line('cmd_ib_brann', 'c1_r3_2.post.2', 'determined'),
            line('cmd_ib_torin', 'c1_r3_2.post.3', 'neutral'),
            line('prof_uhu', 'c1_r3_2.post.4', 'happy'),
          ],
          codexUnlockIds: ['codex_r1_anchor'],
        },
      },
    ],
  },

  // =========================================================================
  // REGION 2: Wolkenklippen (Sturmschwinge · 8 Hauptpfad + 2 Akt-2 + 2 Akt-3 = 12)
  // =========================================================================
  {
    id: 'chapter_2',
    index: 2,
    name: 'R2: Wolkenklippen',
    faction: 'stormwing',
    companionId: 'comp_kira',
    bgeId: 'bge_storm_fury',
    wave: 1,
    subtitle: 'Sturmschwinge · Tempo & Direktschaden',
    chests: [
      {
        id: 'r2_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'sw_14',
      },
      {
        id: 'r2_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'faction',
        guaranteedCardId: 'sw_06',
        unlockAvatarId: 'sw_01',
      },
      {
        id: 'r2_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'faction',
        guaranteedCardId: 'sw_08',
      },
    ],
    missions: [
      {
        id: 'c2_m1',
        chapterId: 'chapter_2',
        index: 1,
        name: 'Gipfelpass',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Schnelle Delay-0-Späher unter Deckung von Wind-Spähtürmen.',
        enemyDeck: buildDeck('cmp_c2_m1', 'Gipfelpass', 'cmd_sw_nyx', 3, [
          ['sw_01', 2, 'single', 2],
          ['sw_02', 2, 'single', 2],
          ['sw_03', 2, 'single', 2],
          ['sw_14', 2, 'single', 2],
          ['sw_04', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 90, sp: 35, cardDropId: 'sw_02' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m1.briefing',
          preDialogue: [
            line('comp_kira', 'c2_m1.pre.1', 'alert'),
            line('prof_uhu', 'c2_m1.pre.2', 'alert'),
            line('comp_kira', 'c2_m1.pre.3', 'neutral'),
            line('comp_kira', 'c2_m1.pre.4', 'determined'),
          ],
          postDialogue: [
            line('comp_kira', 'c2_m1.post.1', 'happy'),
            line('prof_uhu', 'c2_m1.post.2', 'determined'),
            line('comp_kira', 'c2_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r2_cliffs'],
        },
      },
      {
        id: 'c2_m2',
        chapterId: 'chapter_2',
        index: 2,
        name: 'Windbrücke',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'easy',
        summary: 'Taktik-Rätsel: Überrenne die schnelle Vorhut in max. 2 Zügen.',
        enemyDeck: buildDeck('cmp_c2_m2', 'Windbrücke', 'cmd_sw_nyx', 2, [
          ['sw_03', 4, 'single', 1],
          ['sw_01', 4, 'single', 1],
          ['sw_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 95, sp: 40, cardDropId: 'sw_14' },
        star3Challenge: { type: 'max_turns', maxTurns: 2 },
        puzzle: {
          playerDeck: puzC2M2.deck,
          fixedPlayerHandOrder: puzC2M2.order,
          fixedEnemyActions: [0, 0],
          startingEnemyCommanderHp: 3,
          startingEnemyField: [{ definitionId: 'sw_01', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 2,
          hintTextKey: 'c2_m2.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m2.briefing',
        },
      },
      {
        id: 'c2_m3',
        chapterId: 'chapter_2',
        index: 3,
        name: 'Sturmfront',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        bgeId: 'bge_storm_fury',
        summary: 'Wetter-Duell: Sturmfront gewährt jeder Einheit zu Zugbeginn Ansporn 1.',
        enemyDeck: buildDeck('cmp_c2_m3', 'Sturmfront', 'cmd_sw_nyx', 4, [
          ['sw_01', 2, 'single', 3],
          ['sw_02', 2, 'single', 3],
          ['sw_03', 2, 'single', 2],
          ['sw_04', 2, 'single', 2],
          ['sw_05', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 105, sp: 45, cardDropId: 'sw_04' },
        star3Challenge: { type: 'max_turns', maxTurns: 9 },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_kira', 'c2_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c2_m4',
        chapterId: 'chapter_2',
        index: 4,
        name: 'Der Wolkengrat',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Miniboss Windwächter Falk verteidigt den schmalen Grat.',
        enemyDeck: buildDeck('cmp_c2_m4', 'Der Wolkengrat', 'cmd_sw_nyx', 4, [
          ['sw_02', 2, 'single', 3],
          ['sw_03', 2, 'single', 3],
          ['sw_04', 2, 'single', 3],
          ['sw_05', 2, 'single', 2],
          ['sw_06', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 120, sp: 50, cardDropId: 'sw_05' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c2_m4.bossTitle',
          bonusCommanderHp: 8,
          startingEnemyField: [{ definitionId: 'sw_03', fusionTier: 'single', level: 2 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m4.briefing',
          preDialogue: [
            line('npc_sw_falk', 'c2_m4.pre.1', 'alert'),
            line('comp_kira', 'c2_m4.pre.2', 'alert'),
            line('npc_sw_falk', 'c2_m4.pre.3', 'determined'),
            line('prof_uhu', 'c2_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_sw_falk', 'c2_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_sw_falk', 'c2_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_kira', 'c2_m4.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('npc_sw_falk', 'c2_m4.post.1', 'alert'),
            line('prof_uhu', 'c2_m4.post.2', 'neutral'),
            line('npc_sw_falk', 'c2_m4.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r2_winds'],
        },
      },
      {
        id: 'c2_m5',
        chapterId: 'chapter_2',
        index: 5,
        name: 'Donnerklippe',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Blitz-Wiesel und Belagerungs-Katapulte halten den Grat unter Dauerfeuer.',
        enemyDeck: buildDeck('cmp_c2_m5', 'Donnerklippe', 'cmd_sw_nyx', 4, [
          ['sw_02', 2, 'single', 3],
          ['sw_04', 2, 'single', 3],
          ['sw_05', 2, 'single', 3],
          ['sw_06', 2, 'single', 2],
          ['sw_07', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 125, sp: 50, cardDropId: 'sw_06' },
        star3Challenge: { type: 'max_turns', maxTurns: 9 },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m5.briefing',
        },
      },
      {
        id: 'c2_m6',
        chapterId: 'chapter_2',
        index: 6,
        name: 'Blitzpfad',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Taktik-Rätsel: Durchschlage die Panzerung in maximal 2 Zügen.',
        enemyDeck: buildDeck('cmp_c2_m6', 'Blitzpfad', 'cmd_sw_nyx', 3, [
          ['sw_03', 4, 'single', 1],
          ['sw_01', 4, 'single', 1],
          ['sw_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 125, sp: 55, cardDropId: 'sw_03' },
        star3Challenge: { type: 'max_turns', maxTurns: 2 },
        puzzle: {
          playerDeck: puzC2M6.deck,
          fixedPlayerHandOrder: puzC2M6.order,
          fixedEnemyActions: [0, 0],
          startingEnemyCommanderHp: 3,
          startingEnemyField: [{ definitionId: 'ib_01', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 2,
          hintTextKey: 'c2_m6.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m6.briefing',
        },
      },
      {
        id: 'c2_m7',
        chapterId: 'chapter_2',
        index: 7,
        name: 'Vorhof des Donnerhorsts',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        bgeId: 'bge_storm_fury',
        summary: 'Surge-Wetter-Elite: Die Ehrenwache des Horsts greift im Sturzflug an.',
        enemyDeck: buildDeck('cmp_c2_m7', 'Vorhof des Donnerhorsts', 'cmd_sw_nyx', 5, [
          ['sw_01', 2, 'single', 3],
          ['sw_04', 2, 'single', 3],
          ['sw_06', 2, 'single', 3],
          ['sw_07', 2, 'single', 2],
          ['sw_14', 2, 'single', 3],
        ]),
        firstClearReward: { gold: 135, sp: 60, cardDropId: 'sw_01' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m7.briefing',
        },
      },
      {
        id: 'c2_m8',
        chapterId: 'chapter_2',
        index: 8,
        name: 'Donnerhorst',
        isBoss: true,
        nodeKind: 'boss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        bgeId: 'bge_storm_fury',
        summary: 'Regions-Boss Sturmjägerin Nyx mit dem Himmelsfürst-Greif.',
        enemyDeck: buildDeck('cmp_c2_m8', 'Donnerhorst', 'cmd_sw_nyx', 5, [
          ['sw_03', 2, 'single', 3],
          ['sw_04', 2, 'single', 3],
          ['sw_05', 2, 'single', 3],
          ['sw_06', 2, 'single', 2],
          ['sw_07', 1, 'single', 2],
          ['sw_08', 1, 'single', 1],
        ]),
        firstClearReward: { gold: 165, sp: 75, cardDropId: 'sw_07' },
        star3Challenge: { type: 'max_turns', maxTurns: 9 },
        boss: {
          bossTitleKey: 'c2_m8.bossTitle',
          bonusCommanderHp: 14,
          startingEnemyField: [{ definitionId: 'sw_03', fusionTier: 'single', level: 2 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c2_m8.briefing',
          preDialogue: [
            line('cmd_sw_nyx', 'c2_m8.pre.1', 'alert'),
            line('prof_uhu', 'c2_m8.pre.2', 'alert'),
            line('cmd_sw_nyx', 'c2_m8.pre.3', 'determined'),
            line('comp_kira', 'c2_m8.pre.4', 'alert'),
            line('cmd_sw_nyx', 'c2_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_sw_nyx', 'c2_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_sw_nyx', 'c2_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_sw_nyx', 'c2_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_sw_nyx', 'c2_m8.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_sw_nyx', 'c2_m8.post.1', 'alert'),
            line('prof_uhu', 'c2_m8.post.2', 'alert'),
            line('comp_kira', 'c2_m8.post.3', 'determined'),
            line('cmd_sw_nyx', 'c2_m8.post.4', 'determined'),
            line('prof_uhu', 'c2_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_nyx'],
        },
      },
      // R2 Akt-2 Rückkehr
      {
        id: 'c2_r2_1',
        chapterId: 'chapter_2',
        index: 9,
        name: 'Sturm-Warte',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_storm_fury',
        summary: 'Rückkehr-Gefecht: Wolken-Bussarde und Orkan-Falken sichern die Warte.',
        enemyDeck: buildDeck('cmp_c2_r2_1', 'Sturm-Warte', 'cmd_sw_veyra', 6, [
          ['sw_09', 3, 'dual', 2],
          ['sw_15', 3, 'dual', 2],
          ['sw_06', 2, 'dual', 2],
          ['sw_10', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 165, sp: 75, cardDropId: 'sw_15' },
        star3Challenge: { type: 'max_turns', maxTurns: 9 },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c3_m8'],
          briefingTextKey: 'c2_r2_1.briefing',
          preDialogue: [
            line('comp_kira', 'c2_r2_1.pre.1', 'alert'),
            line('prof_uhu', 'c2_r2_1.pre.2', 'alert'),
            line('comp_kira', 'c2_r2_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c2_r2_2',
        chapterId: 'chapter_2',
        index: 10,
        name: 'Prüfung der Himmelsspäherin',
        isBoss: true,
        nodeKind: 'boss',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_storm_fury',
        summary: 'Rückkehr-Boss Himmelsspäherin Veyra prüft Tempo und Präzision.',
        enemyDeck: buildDeck('cmp_c2_r2_2', 'Prüfung der Himmelsspäherin', 'cmd_sw_veyra', 7, [
          ['sw_09', 2, 'dual', 'max'],
          ['sw_10', 2, 'dual', 'max'],
          ['sw_15', 2, 'dual', 'max'],
          ['sw_08', 2, 'dual', 'max'],
          ['sw_11', 2, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 205,
          sp: 95,
          cardDropId: 'sw_10',
          commanderUnlockId: 'cmd_sw_veyra',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c2_r2_2.bossTitle',
          bonusCommanderHp: 18,
          startingEnemyField: [{ definitionId: 'sw_09', fusionTier: 'dual', level: 2 }],
        },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c2_r2_1'],
          briefingTextKey: 'c2_r2_2.briefing',
          preDialogue: [
            line('cmd_sw_veyra', 'c2_r2_2.pre.1', 'neutral'),
            line('prof_uhu', 'c2_r2_2.pre.2', 'alert'),
            line('cmd_sw_veyra', 'c2_r2_2.pre.3', 'determined'),
            line('cmd_sw_veyra', 'c2_r2_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_sw_veyra', 'c2_r2_2.bark.start', 'determined'),
            bark('low_hp', 'cmd_sw_veyra', 'c2_r2_2.bark.lowHp', 'alert'),
            bark('victory', 'cmd_sw_veyra', 'c2_r2_2.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_sw_veyra', 'c2_r2_2.post.1', 'neutral'),
            line('comp_kira', 'c2_r2_2.post.2', 'happy'),
            line('cmd_sw_veyra', 'c2_r2_2.post.3', 'determined'),
            line('prof_uhu', 'c2_r2_2.post.4', 'happy'),
          ],
          codexUnlockIds: ['codex_cmd_veyra'],
        },
      },
      // R2 Akt-3 Rückkehr
      {
        id: 'c2_r3_1',
        chapterId: 'chapter_2',
        index: 11,
        name: 'Zerrissene Wolken',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_storm_fury',
        summary: 'Rückkehr-Gefecht: Äther-Harpyien und Mörser-Schwingen sichern die Blitz-Säulen.',
        enemyDeck: buildDeck('cmp_c2_r3_1', 'Zerrissene Wolken', 'cmd_sw_nyx', 8, [
          ['sw_12', 2, 'quad', 2],
          ['sw_16', 2, 'quad', 2],
          ['sw_10', 2, 'quad', 2],
          ['sw_15', 2, 'quad', 2],
          ['sw_13', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 195, sp: 90, cardDropId: 'sw_16' },
        star3Challenge: { type: 'max_turns', maxTurns: 9 },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_m8'],
          briefingTextKey: 'c2_r3_1.briefing',
          preDialogue: [
            line('comp_kira', 'c2_r3_1.pre.1', 'alert'),
            line('cmd_sw_nyx', 'c2_r3_1.pre.2', 'determined'),
            line('prof_uhu', 'c2_r3_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c2_r3_2',
        chapterId: 'chapter_2',
        index: 12,
        name: 'Prüfung des Sturm-Ankers',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_storm_fury',
        summary: 'Im Auge des Sturms erwacht der Sturm-Anker gegen Sturm-Felsadler und Äther-Harpyien.',
        enemyDeck: buildDeck('cmp_c2_r3_2', 'Prüfung des Sturm-Ankers', 'cmd_sw_veyra', 9, [
          ['sw_12', 2, 'quad', 3],
          ['sw_16', 2, 'quad', 3],
          ['sw_11', 2, 'quad', 3],
          ['sw_13', 2, 'quad', 3],
          ['sw_08', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 245, sp: 115, cardDropId: 'sw_13' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c2_r3_2.bossTitle',
          bonusCommanderHp: 22,
          startingEnemyField: [{ definitionId: 'sw_16', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c2_r3_1'],
          briefingTextKey: 'c2_r3_2.briefing',
          preDialogue: [
            line('cmd_sw_veyra', 'c2_r3_2.pre.1', 'determined'),
            line('cmd_sw_nyx', 'c2_r3_2.pre.2', 'determined'),
            line('comp_kira', 'c2_r3_2.pre.3', 'happy'),
            line('prof_uhu', 'c2_r3_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_sw_nyx', 'c2_r3_2.bark.start', 'determined'),
            bark('boss_phase', 'cmd_sw_veyra', 'c2_r3_2.bark.bossPhase', 'alert'),
            bark('victory', 'comp_kira', 'c2_r3_2.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('comp_kira', 'c2_r3_2.post.1', 'happy'),
            line('cmd_sw_nyx', 'c2_r3_2.post.2', 'determined'),
            line('cmd_sw_veyra', 'c2_r3_2.post.3', 'neutral'),
            line('prof_uhu', 'c2_r3_2.post.4', 'happy'),
          ],
          codexUnlockIds: ['codex_r2_anchor'],
        },
      },
    ],
  },

  // =========================================================================
  // REGION 3: Giftmoos-Sumpf (Giftzahn-Klan · 8 Hauptpfad + 2 Akt-2 + 2 Akt-3 = 12)
  // =========================================================================
  {
    id: 'chapter_3',
    index: 3,
    name: 'R3: Giftmoos-Sumpf',
    faction: 'venomfang',
    companionId: 'comp_vex',
    bgeId: 'bge_mire_decay',
    wave: 1,
    subtitle: 'Giftzahn-Klan · Lebensraub & Gift',
    chests: [
      {
        id: 'r3_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'vf_14',
      },
      {
        id: 'r3_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'faction',
        guaranteedCardId: 'vf_06',
        unlockAvatarId: 'vf_01',
      },
      {
        id: 'r3_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'faction',
        guaranteedCardId: 'vf_08',
      },
    ],
    missions: [
      {
        id: 'c3_m1',
        chapterId: 'chapter_3',
        index: 1,
        name: 'Wurzelpfad',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Vipern, Moor-Kröten und Dornenwälle belauern jeden Schritt.',
        enemyDeck: buildDeck('cmp_c3_m1', 'Wurzelpfad', 'cmd_vf_krax', 4, [
          ['vf_01', 2, 'single', 3],
          ['vf_02', 2, 'single', 3],
          ['vf_03', 2, 'single', 3],
          ['vf_14', 2, 'single', 3],
          ['vf_04', 2, 'single', 3],
        ]),
        firstClearReward: { gold: 100, sp: 40, cardDropId: 'vf_02' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m1.briefing',
          preDialogue: [
            line('comp_vex', 'c3_m1.pre.1', 'neutral'),
            line('prof_uhu', 'c3_m1.pre.2', 'alert'),
            line('comp_vex', 'c3_m1.pre.3', 'alert'),
            line('comp_vex', 'c3_m1.pre.4', 'determined'),
          ],
          postDialogue: [
            line('comp_vex', 'c3_m1.post.1', 'neutral'),
            line('prof_uhu', 'c3_m1.post.2', 'determined'),
            line('comp_vex', 'c3_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r3_mire'],
        },
      },
      {
        id: 'c3_m2',
        chapterId: 'chapter_3',
        index: 2,
        name: 'Treibsand-Furt',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Taktik-Rätsel: Schlage hart genug zu, bevor das Gift der Vipern wirkt.',
        enemyDeck: buildDeck('cmp_c3_m2', 'Treibsand-Furt', 'cmd_vf_krax', 3, [
          ['vf_05', 4, 'single', 1],
          ['vf_01', 4, 'single', 1],
          ['vf_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 105, sp: 45, cardDropId: 'vf_14' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC3M2.deck,
          fixedPlayerHandOrder: puzC3M2.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 8,
          startingEnemyField: [{ definitionId: 'vf_01', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c3_m2.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m2.briefing',
        },
      },
      {
        id: 'c3_m3',
        chapterId: 'chapter_3',
        index: 3,
        name: 'Sumpfnebel',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        bgeId: 'bge_mire_decay',
        summary: 'Wetter-Duell: Sumpfnebel entkräftet zufällige Ziele am Zugbeginn.',
        enemyDeck: buildDeck('cmp_c3_m3', 'Sumpfnebel', 'cmd_vf_krax', 5, [
          ['vf_01', 2, 'single', 3],
          ['vf_03', 2, 'single', 3],
          ['vf_04', 2, 'single', 3],
          ['vf_05', 2, 'single', 3],
          ['vf_07', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 115, sp: 50, cardDropId: 'vf_05' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_vex', 'c3_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c3_m4',
        chapterId: 'chapter_3',
        index: 4,
        name: 'Die Nebelfurt',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Miniboss Moorhüterin Zora verteidigt die letzte Brücke.',
        enemyDeck: buildDeck('cmp_c3_m4', 'Die Nebelfurt', 'cmd_vf_krax', 5, [
          ['vf_01', 2, 'single', 4],
          ['vf_04', 2, 'single', 3],
          ['vf_05', 2, 'single', 3],
          ['vf_06', 2, 'single', 2],
          ['vf_07', 2, 'single', 2],
        ]),
        firstClearReward: { gold: 130, sp: 55, cardDropId: 'vf_04' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        boss: {
          bossTitleKey: 'c3_m4.bossTitle',
          bonusCommanderHp: 10,
          startingEnemyField: [{ definitionId: 'vf_03', fusionTier: 'single', level: 2 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m4.briefing',
          preDialogue: [
            line('npc_vf_zora', 'c3_m4.pre.1', 'alert'),
            line('comp_vex', 'c3_m4.pre.2', 'alert'),
            line('npc_vf_zora', 'c3_m4.pre.3', 'determined'),
            line('prof_uhu', 'c3_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_vf_zora', 'c3_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_vf_zora', 'c3_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_vex', 'c3_m4.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('npc_vf_zora', 'c3_m4.post.1', 'alert'),
            line('prof_uhu', 'c3_m4.post.2', 'alert'),
            line('npc_vf_zora', 'c3_m4.post.3', 'neutral'),
          ],
        },
      },
      {
        id: 'c3_m5',
        chapterId: 'chapter_3',
        index: 5,
        name: 'Giftmoos-Senke',
        isBoss: false,
        nodeKind: 'battle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Starkes Rudel mit Dual-Wölfen, Alpha-Schattenwölfen und Skorpionen.',
        enemyDeck: buildDeck('cmp_c3_m5', 'Giftmoos-Senke', 'cmd_vf_krax', 5, [
          ['vf_02', 2, 'dual', 1],
          ['vf_04', 2, 'single', 4],
          ['vf_05', 2, 'single', 4],
          ['vf_06', 2, 'single', 3],
          ['vf_07', 2, 'single', 3],
        ]),
        firstClearReward: { gold: 135, sp: 60, cardDropId: 'vf_06' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m5.briefing',
        },
      },
      {
        id: 'c3_m6',
        chapterId: 'chapter_3',
        index: 6,
        name: 'Schlangennest',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Taktik-Rätsel: Umgehe die Konter-Falle in maximal 3 Zügen.',
        enemyDeck: buildDeck('cmp_c3_m6', 'Schlangennest', 'cmd_vf_krax', 4, [
          ['vf_05', 4, 'single', 1],
          ['vf_01', 4, 'single', 1],
          ['vf_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 140, sp: 60, cardDropId: 'vf_01' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC3M6.deck,
          fixedPlayerHandOrder: puzC3M6.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 5,
          startingEnemyField: [{ definitionId: 'ib_04', fusionTier: 'single', level: 2 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c3_m6.hint',
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m6.briefing',
        },
      },
      {
        id: 'c3_m7',
        chapterId: 'chapter_3',
        index: 7,
        name: 'Schwarzer Tümpel',
        isBoss: false,
        nodeKind: 'weather',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        bgeId: 'bge_mire_decay',
        summary: 'Surge-Wetter-Elite: Krax’ Leibgarde stürmt aus dem dichten Sumpfnebel.',
        enemyDeck: buildDeck('cmp_c3_m7', 'Schwarzer Tümpel', 'cmd_vf_krax', 6, [
          ['vf_02', 2, 'dual', 1],
          ['vf_04', 2, 'dual', 1],
          ['vf_06', 2, 'single', 3],
          ['vf_07', 2, 'single', 3],
          ['vf_14', 2, 'dual', 1],
        ]),
        firstClearReward: { gold: 150, sp: 65, cardDropId: 'vf_03' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m7.briefing',
        },
      },
      {
        id: 'c3_m8',
        chapterId: 'chapter_3',
        index: 8,
        name: 'Herz des Moores',
        isBoss: true,
        nodeKind: 'boss',
        act: 1,
        pathType: 'main',
        wave: 1,
        mode: 'surge',
        difficulty: 'medium',
        bgeId: 'bge_mire_decay',
        summary: 'Akt-1-Wendepunkt: Sumpffürst Krax mit der Klingen-Mantikore.',
        enemyDeck: buildDeck('cmp_c3_m8', 'Herz des Moores', 'cmd_vf_krax', 6, [
          ['vf_03', 2, 'dual', 1],
          ['vf_04', 2, 'dual', 1],
          ['vf_05', 1, 'dual', 1],
          ['vf_06', 2, 'single', 3],
          ['vf_07', 2, 'single', 3],
          ['vf_08', 1, 'single', 2],
        ]),
        firstClearReward: { gold: 185, sp: 85, cardDropId: 'vf_07' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c3_m8.bossTitle',
          bonusCommanderHp: 16,
          startingEnemyField: [{ definitionId: 'vf_03', fusionTier: 'dual', level: 1 }],
        },
        story: {
          act: 1,
          pathType: 'main',
          briefingTextKey: 'c3_m8.briefing',
          preDialogue: [
            line('cmd_vf_krax', 'c3_m8.pre.1', 'alert'),
            line('prof_uhu', 'c3_m8.pre.2', 'alert'),
            line('cmd_vf_krax', 'c3_m8.pre.3', 'determined'),
            line('comp_vex', 'c3_m8.pre.4', 'alert'),
            line('cmd_vf_krax', 'c3_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_vf_krax', 'c3_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_vf_krax', 'c3_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_vf_krax', 'c3_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_vf_krax', 'c3_m8.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('comp_vex', 'c3_m8.post.1', 'alert'),
            line('prof_uhu', 'c3_m8.post.2', 'alert'),
            line('cmd_vf_krax', 'c3_m8.post.3', 'alert'),
            line('prof_uhu', 'c3_m8.post.4', 'determined'),
            line('cmd_vf_krax', 'c3_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_r3_shard', 'codex_cmd_krax'],
        },
      },
      // R3 Akt-2 Rückkehr
      {
        id: 'c3_r2_1',
        chapterId: 'chapter_3',
        index: 9,
        name: 'Versunkener Altar',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_mire_decay',
        summary: 'Rückkehr-Gefecht: Moderkrokodile und Säure-Kobras am Wurzel-Altar.',
        enemyDeck: buildDeck('cmp_c3_r2_1', 'Versunkener Altar', 'cmd_vf_malakor', 6, [
          ['vf_09', 3, 'dual', 2],
          ['vf_15', 3, 'dual', 2],
          ['vf_10', 2, 'dual', 2],
          ['vf_07', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 170, sp: 75, cardDropId: 'vf_15' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c3_m8'],
          briefingTextKey: 'c3_r2_1.briefing',
          preDialogue: [
            line('comp_vex', 'c3_r2_1.pre.1', 'alert'),
            line('prof_uhu', 'c3_r2_1.pre.2', 'alert'),
            line('comp_vex', 'c3_r2_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c3_r2_2',
        chapterId: 'chapter_3',
        index: 10,
        name: 'Prüfung des Blutrufers',
        isBoss: true,
        nodeKind: 'boss',
        act: 2,
        pathType: 'return_act2',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_mire_decay',
        summary: 'Rückkehr-Boss Blutrufer Malakor mit Blutzahn-Alpha und Tollwut-Keilern.',
        enemyDeck: buildDeck('cmp_c3_r2_2', 'Prüfung des Blutrufers', 'cmd_vf_malakor', 7, [
          ['vf_09', 2, 'dual', 'max'],
          ['vf_10', 2, 'dual', 'max'],
          ['vf_15', 2, 'dual', 'max'],
          ['vf_08', 2, 'dual', 'max'],
          ['vf_11', 2, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 210,
          sp: 95,
          cardDropId: 'vf_10',
          commanderUnlockId: 'cmd_vf_malakor',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c3_r2_2.bossTitle',
          bonusCommanderHp: 18,
          startingEnemyField: [{ definitionId: 'vf_10', fusionTier: 'dual', level: 2 }],
        },
        story: {
          act: 2,
          pathType: 'return_act2',
          unlockRequirementMissionIds: ['c3_r2_1'],
          briefingTextKey: 'c3_r2_2.briefing',
          preDialogue: [
            line('cmd_vf_malakor', 'c3_r2_2.pre.1', 'neutral'),
            line('prof_uhu', 'c3_r2_2.pre.2', 'determined'),
            line('cmd_vf_malakor', 'c3_r2_2.pre.3', 'alert'),
            line('cmd_vf_malakor', 'c3_r2_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_vf_malakor', 'c3_r2_2.bark.start', 'determined'),
            bark('low_hp', 'cmd_vf_malakor', 'c3_r2_2.bark.lowHp', 'alert'),
            bark('victory', 'cmd_vf_malakor', 'c3_r2_2.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_vf_malakor', 'c3_r2_2.post.1', 'neutral'),
            line('comp_vex', 'c3_r2_2.post.2', 'happy'),
            line('cmd_vf_malakor', 'c3_r2_2.post.3', 'determined'),
            line('prof_uhu', 'c3_r2_2.post.4', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_malakor'],
        },
      },
      // R3 Akt-3 Rückkehr
      {
        id: 'c3_r3_1',
        chapterId: 'chapter_3',
        index: 11,
        name: 'Vergiftete Quelle',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_mire_decay',
        summary: 'Rückkehr-Gefecht: Schatten-Schakale und Fluch-Hyänen an der Uralten Quelle.',
        enemyDeck: buildDeck('cmp_c3_r3_1', 'Vergiftete Quelle', 'cmd_vf_krax', 8, [
          ['vf_12', 2, 'quad', 2],
          ['vf_16', 2, 'quad', 2],
          ['vf_10', 2, 'quad', 2],
          ['vf_15', 2, 'quad', 2],
          ['vf_13', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 200, sp: 90, cardDropId: 'vf_16' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_m8'],
          briefingTextKey: 'c3_r3_1.briefing',
          preDialogue: [
            line('comp_vex', 'c3_r3_1.pre.1', 'alert'),
            line('cmd_vf_krax', 'c3_r3_1.pre.2', 'determined'),
            line('prof_uhu', 'c3_r3_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c3_r3_2',
        chapterId: 'chapter_3',
        index: 12,
        name: 'Prüfung des Moor-Ankers',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_mire_decay',
        summary: 'Entfache den Moor-Anker gegen Gift-Basilisken und Blutzahn-Alphas.',
        enemyDeck: buildDeck('cmp_c3_r3_2', 'Prüfung des Moor-Ankers', 'cmd_vf_malakor', 9, [
          ['vf_12', 2, 'quad', 3],
          ['vf_16', 2, 'quad', 3],
          ['vf_11', 2, 'quad', 3],
          ['vf_13', 2, 'quad', 3],
          ['vf_08', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 250, sp: 115, cardDropId: 'vf_13' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c3_r3_2.bossTitle',
          bonusCommanderHp: 22,
          startingEnemyField: [{ definitionId: 'vf_16', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c3_r3_1'],
          briefingTextKey: 'c3_r3_2.briefing',
          preDialogue: [
            line('cmd_vf_malakor', 'c3_r3_2.pre.1', 'determined'),
            line('cmd_vf_krax', 'c3_r3_2.pre.2', 'determined'),
            line('comp_vex', 'c3_r3_2.pre.3', 'happy'),
            line('prof_uhu', 'c3_r3_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_vf_krax', 'c3_r3_2.bark.start', 'determined'),
            bark('boss_phase', 'cmd_vf_malakor', 'c3_r3_2.bark.bossPhase', 'alert'),
            bark('victory', 'comp_vex', 'c3_r3_2.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('cmd_vf_krax', 'c3_r3_2.post.1', 'happy'),
            line('comp_vex', 'c3_r3_2.post.2', 'happy'),
            line('cmd_vf_malakor', 'c3_r3_2.post.3', 'neutral'),
            line('prof_uhu', 'c3_r3_2.post.4', 'determined'),
          ],
          codexUnlockIds: ['codex_r3_anchor'],
        },
      },
    ],
  },

  // =========================================================================
  // REGION 4: Kristall-Grotte (Tiefschwarm · 8 Hauptpfad + 2 Akt-3 = 10)
  // =========================================================================
  {
    id: 'chapter_4',
    index: 4,
    name: 'R4: Kristall-Grotte',
    faction: 'hollowhive',
    companionId: 'comp_krag',
    bgeId: 'bge_spore_mist',
    wave: 2,
    subtitle: 'Tiefschwarm · Kontrolle & Schwächung',
    chests: [
      {
        id: 'r4_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'hh_11',
      },
      {
        id: 'r4_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'faction',
        guaranteedCardId: 'hh_06',
        unlockAvatarId: 'hh_06',
      },
      {
        id: 'r4_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'faction',
        guaranteedCardId: 'hh_08',
      },
    ],
    missions: [
      {
        id: 'c4_m1',
        chapterId: 'chapter_4',
        index: 1,
        name: 'Eingangsschacht',
        isBoss: false,
        nodeKind: 'battle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Enfeeble- und Weaken-Schwärme am Eingang der Kristall-Grotte.',
        enemyDeck: buildDeck('cmp_c4_m1', 'Eingangsschacht', 'cmd_hh_skarr', 4, [
          ['hh_01', 2, 'dual', 1],
          ['hh_02', 2, 'dual', 1],
          ['hh_03', 2, 'dual', 1],
          ['hh_05', 2, 'dual', 1],
          ['hh_11', 2, 'dual', 1],
        ]),
        firstClearReward: { gold: 120, sp: 50, cardDropId: 'hh_01' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m1.briefing',
          preDialogue: [
            line('comp_krag', 'c4_m1.pre.1', 'alert'),
            line('prof_uhu', 'c4_m1.pre.2', 'alert'),
            line('comp_krag', 'c4_m1.pre.3', 'determined'),
            line('comp_krag', 'c4_m1.pre.4', 'neutral'),
          ],
          postDialogue: [
            line('comp_krag', 'c4_m1.post.1', 'neutral'),
            line('prof_uhu', 'c4_m1.post.2', 'determined'),
            line('comp_krag', 'c4_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r4_grotto'],
        },
      },
      {
        id: 'c4_m2',
        chapterId: 'chapter_4',
        index: 2,
        name: 'Waben-Labyrinth',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Taktik-Rätsel: Schwäche den Schwarm und brich in max. 3 Zügen durch.',
        enemyDeck: buildDeck('cmp_c4_m2', 'Waben-Labyrinth', 'cmd_hh_skarr', 3, [
          ['hh_05', 4, 'single', 1],
          ['hh_01', 4, 'single', 1],
          ['hh_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 130, sp: 55, cardDropId: 'hh_11' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC4M2.deck,
          fixedPlayerHandOrder: puzC4M2.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 6,
          startingEnemyField: [{ definitionId: 'hh_01', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c4_m2.hint',
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m2.briefing',
        },
      },
      {
        id: 'c4_m3',
        chapterId: 'chapter_4',
        index: 3,
        name: 'Sporen-Nebel',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        bgeId: 'bge_spore_mist',
        summary: 'Wetter-Duell: Sporen-Nebel schwächt zufällige Einheiten zu Zugbeginn.',
        enemyDeck: buildDeck('cmp_c4_m3', 'Sporen-Nebel', 'cmd_hh_skarr', 5, [
          ['hh_01', 2, 'dual', 2],
          ['hh_03', 2, 'dual', 2],
          ['hh_04', 2, 'dual', 2],
          ['hh_05', 2, 'dual', 2],
          ['hh_12', 2, 'dual', 1],
        ]),
        firstClearReward: { gold: 140, sp: 60, cardDropId: 'hh_04' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_krag', 'c4_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c4_m4',
        chapterId: 'chapter_4',
        index: 4,
        name: 'Der Sporen-Tunnel',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Miniboss Chitin-Wächter Vorak mit Netz-Weberinnen und Säure-Skarabäen.',
        enemyDeck: buildDeck('cmp_c4_m4', 'Der Sporen-Tunnel', 'cmd_hh_skarr', 6, [
          ['hh_02', 2, 'dual', 2],
          ['hh_03', 2, 'dual', 2],
          ['hh_04', 2, 'dual', 2],
          ['hh_06', 2, 'dual', 2],
          ['hh_12', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 155, sp: 70, cardDropId: 'hh_12' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        boss: {
          bossTitleKey: 'c4_m4.bossTitle',
          bonusCommanderHp: 12,
          startingEnemyField: [{ definitionId: 'hh_03', fusionTier: 'dual', level: 2 }],
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m4.briefing',
          preDialogue: [
            line('npc_hh_vorak', 'c4_m4.pre.1', 'alert'),
            line('comp_krag', 'c4_m4.pre.2', 'alert'),
            line('npc_hh_vorak', 'c4_m4.pre.3', 'determined'),
            line('prof_uhu', 'c4_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_hh_vorak', 'c4_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_hh_vorak', 'c4_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_krag', 'c4_m4.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('npc_hh_vorak', 'c4_m4.post.1', 'alert'),
            line('prof_uhu', 'c4_m4.post.2', 'alert'),
            line('npc_hh_vorak', 'c4_m4.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r4_spores'],
        },
      },
      {
        id: 'c4_m5',
        chapterId: 'chapter_4',
        index: 5,
        name: 'Leuchtpilz-Halle',
        isBoss: false,
        nodeKind: 'battle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Nebel-Krähen, Schatten-Hornissen und Sporen-Pilze unter blassen Kuppeln.',
        enemyDeck: buildDeck('cmp_c4_m5', 'Leuchtpilz-Halle', 'cmd_hh_skarr', 6, [
          ['hh_03', 2, 'dual', 3],
          ['hh_05', 2, 'dual', 3],
          ['hh_06', 2, 'dual', 3],
          ['hh_07', 2, 'dual', 2],
          ['hh_12', 2, 'dual', 3],
        ]),
        firstClearReward: { gold: 165, sp: 75, cardDropId: 'hh_05' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m5.briefing',
        },
      },
      {
        id: 'c4_m6',
        chapterId: 'chapter_4',
        index: 6,
        name: 'Schwarm-Falle',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'hard',
        summary: 'Taktik-Rätsel: Schmelze die gepanzerte Front in max. 3 Zügen.',
        enemyDeck: buildDeck('cmp_c4_m6', 'Schwarm-Falle', 'cmd_hh_skarr', 5, [
          ['hh_05', 4, 'single', 1],
          ['hh_01', 4, 'single', 1],
          ['hh_03', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 170, sp: 80, cardDropId: 'hh_03' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC4M6.deck,
          fixedPlayerHandOrder: puzC4M6.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 4,
          startingEnemyField: [{ definitionId: 'ib_06', fusionTier: 'single', level: 2 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c4_m6.hint',
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m6.briefing',
        },
      },
      {
        id: 'c4_m7',
        chapterId: 'chapter_4',
        index: 7,
        name: 'Waben-Bastion',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_spore_mist',
        summary: 'Surge-Wetter-Elite: Skarrs Leibgarde schwärmt im dichten Sporen-Nebel.',
        enemyDeck: buildDeck('cmp_c4_m7', 'Waben-Bastion', 'cmd_hh_skarr', 7, [
          ['hh_04', 2, 'dual', 3],
          ['hh_06', 2, 'dual', 3],
          ['hh_07', 2, 'dual', 3],
          ['hh_11', 2, 'dual', 3],
          ['hh_12', 2, 'dual', 3],
        ]),
        firstClearReward: { gold: 185, sp: 85, cardDropId: 'hh_07' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m7.briefing',
        },
      },
      {
        id: 'c4_m8',
        chapterId: 'chapter_4',
        index: 8,
        name: 'Das Kristall-Herz',
        isBoss: true,
        nodeKind: 'boss',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_spore_mist',
        summary: 'Regions-Boss Schwarmmutter Skarr mit Grab-Tarantel und Nebel-Krähen.',
        enemyDeck: buildDeck('cmp_c4_m8', 'Das Kristall-Herz', 'cmd_hh_skarr', 7, [
          ['hh_03', 2, 'dual', 'max'],
          ['hh_04', 2, 'dual', 'max'],
          ['hh_06', 2, 'dual', 'max'],
          ['hh_07', 2, 'dual', 'max'],
          ['hh_05', 1, 'dual', 'max'],
          ['hh_08', 1, 'dual', 'max'],
        ]),
        firstClearReward: {
          gold: 210,
          sp: 95,
          cardDropId: 'hh_06',
          commanderUnlockId: 'cmd_hh_skarr',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c4_m8.bossTitle',
          bonusCommanderHp: 18,
          startingEnemyField: [{ definitionId: 'hh_03', fusionTier: 'dual', level: 3 }],
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c4_m8.briefing',
          preDialogue: [
            line('cmd_hh_skarr', 'c4_m8.pre.1', 'alert'),
            line('prof_uhu', 'c4_m8.pre.2', 'alert'),
            line('cmd_hh_skarr', 'c4_m8.pre.3', 'determined'),
            line('comp_krag', 'c4_m8.pre.4', 'alert'),
            line('cmd_hh_skarr', 'c4_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_hh_skarr', 'c4_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_hh_skarr', 'c4_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_hh_skarr', 'c4_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_hh_skarr', 'c4_m8.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('cmd_hh_skarr', 'c4_m8.post.1', 'neutral'),
            line('prof_uhu', 'c4_m8.post.2', 'alert'),
            line('comp_krag', 'c4_m8.post.3', 'determined'),
            line('cmd_hh_skarr', 'c4_m8.post.4', 'determined'),
            line('prof_uhu', 'c4_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_skarr'],
        },
      },
      // R4 Akt-3 Rückkehr
      {
        id: 'c4_r3_1',
        chapterId: 'chapter_4',
        index: 9,
        name: 'Erlöschende Ader',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_spore_mist',
        summary: 'Rückkehr-Gefecht: Kristall-Skorpione und Bann-Mantisse sichern die Ader.',
        enemyDeck: buildDeck('cmp_c4_r3_1', 'Erlöschende Ader', 'cmd_hh_skarr', 8, [
          ['hh_09', 2, 'quad', 2],
          ['hh_13', 2, 'quad', 2],
          ['hh_06', 2, 'quad', 2],
          ['hh_12', 2, 'quad', 2],
          ['hh_10', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 205, sp: 95, cardDropId: 'hh_13' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_m8'],
          briefingTextKey: 'c4_r3_1.briefing',
          preDialogue: [
            line('comp_krag', 'c4_r3_1.pre.1', 'alert'),
            line('cmd_hh_skarr', 'c4_r3_1.pre.2', 'determined'),
            line('prof_uhu', 'c4_r3_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c4_r3_2',
        chapterId: 'chapter_4',
        index: 10,
        name: 'Prüfung des Kristall-Ankers',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_spore_mist',
        summary: 'Erwecke den Kristall-Anker gegen Seuchen-Königinnen und Kristall-Skorpione.',
        enemyDeck: buildDeck('cmp_c4_r3_2', 'Prüfung des Kristall-Ankers', 'cmd_hh_skarr', 9, [
          ['hh_09', 2, 'quad', 3],
          ['hh_13', 2, 'quad', 3],
          ['hh_07', 2, 'quad', 3],
          ['hh_10', 2, 'quad', 3],
          ['hh_08', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 255, sp: 120, cardDropId: 'hh_09' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c4_r3_2.bossTitle',
          bonusCommanderHp: 22,
          startingEnemyField: [{ definitionId: 'hh_13', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c4_r3_1'],
          briefingTextKey: 'c4_r3_2.briefing',
          preDialogue: [
            line('cmd_hh_skarr', 'c4_r3_2.pre.1', 'determined'),
            line('comp_krag', 'c4_r3_2.pre.2', 'happy'),
            line('prof_uhu', 'c4_r3_2.pre.3', 'determined'),
            line('cmd_hh_skarr', 'c4_r3_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_hh_skarr', 'c4_r3_2.bark.start', 'determined'),
            bark('boss_phase', 'comp_krag', 'c4_r3_2.bark.bossPhase', 'alert'),
            bark('victory', 'cmd_hh_skarr', 'c4_r3_2.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('comp_krag', 'c4_r3_2.post.1', 'happy'),
            line('cmd_hh_skarr', 'c4_r3_2.post.2', 'determined'),
            line('prof_uhu', 'c4_r3_2.post.3', 'happy'),
            line('comp_krag', 'c4_r3_2.post.4', 'neutral'),
          ],
          codexUnlockIds: ['codex_r4_anchor'],
        },
      },
    ],
  },

  // =========================================================================
  // REGION 5: Goldene Lichtung (Sonnenhain · 8 Hauptpfad + 2 Akt-3 = 10)
  // =========================================================================
  {
    id: 'chapter_5',
    index: 5,
    name: 'R5: Goldene Lichtung',
    faction: 'suncrest',
    companionId: 'comp_lina',
    bgeId: 'bge_grove_mend',
    wave: 2,
    subtitle: 'Sonnenhain · Fraktions-Synergie & Buffs',
    chests: [
      {
        id: 'r5_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'sc_11',
      },
      {
        id: 'r5_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'faction',
        guaranteedCardId: 'sc_06',
        unlockAvatarId: 'sc_02',
      },
      {
        id: 'r5_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'faction',
        guaranteedCardId: 'sc_08',
      },
    ],
    missions: [
      {
        id: 'c5_m1',
        chapterId: 'chapter_5',
        index: 1,
        name: 'Sonnenpfad',
        isBoss: false,
        nodeKind: 'battle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Kraniche, Bernstein-Eulen und Runenbäume stärken ihre Formation.',
        enemyDeck: buildDeck('cmp_c5_m1', 'Sonnenpfad', 'cmd_sc_oron', 5, [
          ['sc_01', 2, 'dual', 2],
          ['sc_02', 2, 'dual', 2],
          ['sc_03', 2, 'dual', 2],
          ['sc_11', 2, 'dual', 2],
          ['sc_04', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 130, sp: 55, cardDropId: 'sc_01' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m1.briefing',
          preDialogue: [
            line('comp_lina', 'c5_m1.pre.1', 'happy'),
            line('prof_uhu', 'c5_m1.pre.2', 'happy'),
            line('comp_lina', 'c5_m1.pre.3', 'alert'),
            line('comp_lina', 'c5_m1.pre.4', 'determined'),
          ],
          postDialogue: [
            line('comp_lina', 'c5_m1.post.1', 'happy'),
            line('prof_uhu', 'c5_m1.post.2', 'determined'),
            line('comp_lina', 'c5_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r5_grove'],
        },
      },
      {
        id: 'c5_m2',
        chapterId: 'chapter_5',
        index: 2,
        name: 'Licht-Spiegel',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'medium',
        summary: 'Taktik-Rätsel: Überwältige die heilende Reihe in max. 3 Zügen.',
        enemyDeck: buildDeck('cmp_c5_m2', 'Licht-Spiegel', 'cmd_sc_oron', 4, [
          ['sc_05', 4, 'single', 1],
          ['sc_01', 4, 'single', 1],
          ['sc_03', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 140, sp: 60, cardDropId: 'sc_11' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC5M2.deck,
          fixedPlayerHandOrder: puzC5M2.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 8,
          startingEnemyField: [{ definitionId: 'sc_03', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c5_m2.hint',
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m2.briefing',
        },
      },
      {
        id: 'c5_m3',
        chapterId: 'chapter_5',
        index: 3,
        name: 'Lebensquell',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'hard',
        bgeId: 'bge_grove_mend',
        summary: 'Wetter-Duell: Lebensquell heilt alle verletzten Einheiten am Zugbeginn.',
        enemyDeck: buildDeck('cmp_c5_m3', 'Lebensquell', 'cmd_sc_oron', 6, [
          ['sc_01', 2, 'dual', 3],
          ['sc_03', 2, 'dual', 3],
          ['sc_04', 2, 'dual', 3],
          ['sc_05', 2, 'dual', 2],
          ['sc_12', 2, 'dual', 2],
        ]),
        firstClearReward: { gold: 155, sp: 65, cardDropId: 'sc_12' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_lina', 'c5_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c5_m4',
        chapterId: 'chapter_5',
        index: 4,
        name: 'Die Runenbrücke',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Miniboss Geweih-Hüter Tarek fordert eine ehrenhafte Prüfung.',
        enemyDeck: buildDeck('cmp_c5_m4', 'Die Runenbrücke', 'cmd_sc_oron', 6, [
          ['sc_02', 2, 'dual', 3],
          ['sc_04', 2, 'dual', 3],
          ['sc_06', 2, 'dual', 2],
          ['sc_07', 2, 'dual', 2],
          ['sc_12', 2, 'dual', 3],
        ]),
        firstClearReward: { gold: 170, sp: 75, cardDropId: 'sc_05' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        boss: {
          bossTitleKey: 'c5_m4.bossTitle',
          bonusCommanderHp: 14,
          startingEnemyField: [{ definitionId: 'sc_03', fusionTier: 'dual', level: 2 }],
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m4.briefing',
          preDialogue: [
            line('npc_sc_tarek', 'c5_m4.pre.1', 'neutral'),
            line('comp_lina', 'c5_m4.pre.2', 'alert'),
            line('npc_sc_tarek', 'c5_m4.pre.3', 'determined'),
            line('prof_uhu', 'c5_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_sc_tarek', 'c5_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_sc_tarek', 'c5_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_lina', 'c5_m4.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('npc_sc_tarek', 'c5_m4.post.1', 'neutral'),
            line('prof_uhu', 'c5_m4.post.2', 'alert'),
            line('npc_sc_tarek', 'c5_m4.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r5_shadows'],
        },
      },
      {
        id: 'c5_m5',
        chapterId: 'chapter_5',
        index: 5,
        name: 'Alte Eichen',
        isBoss: false,
        nodeKind: 'battle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Sonnen-Wisente, Goldfeder-Kraniche und Sonnenhorn-Hirsche im Gleichschritt.',
        enemyDeck: buildDeck('cmp_c5_m5', 'Alte Eichen', 'cmd_sc_oron', 7, [
          ['sc_04', 2, 'dual', 'max'],
          ['sc_05', 2, 'dual', 'max'],
          ['sc_06', 2, 'dual', 3],
          ['sc_07', 2, 'dual', 3],
          ['sc_12', 2, 'dual', 'max'],
        ]),
        firstClearReward: { gold: 180, sp: 80, cardDropId: 'sc_04' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m5.briefing',
        },
      },
      {
        id: 'c5_m6',
        chapterId: 'chapter_5',
        index: 6,
        name: 'Runenkreis',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'standard',
        difficulty: 'hard',
        summary: 'Taktik-Rätsel: Durchbrich Wall und Heiler in maximal 3 Zügen.',
        enemyDeck: buildDeck('cmp_c5_m6', 'Runenkreis', 'cmd_sc_oron', 5, [
          ['sc_05', 4, 'single', 1],
          ['sc_01', 4, 'single', 1],
          ['sc_03', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 185, sp: 85, cardDropId: 'sc_07' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC5M6.deck,
          fixedPlayerHandOrder: puzC5M6.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 3,
          startingEnemyField: [{ definitionId: 'sc_03', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c5_m6.hint',
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m6.briefing',
        },
      },
      {
        id: 'c5_m7',
        chapterId: 'chapter_5',
        index: 7,
        name: 'Sonnentor',
        isBoss: false,
        nodeKind: 'weather',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_grove_mend',
        summary: 'Surge-Wetter-Elite: Die Ehrenwache des Hains im vollen Lebensquell.',
        enemyDeck: buildDeck('cmp_c5_m7', 'Sonnentor', 'cmd_sc_oron', 7, [
          ['sc_02', 2, 'dual', 'max'],
          ['sc_06', 2, 'dual', 'max'],
          ['sc_07', 2, 'dual', 'max'],
          ['sc_11', 2, 'dual', 'max'],
          ['sc_12', 2, 'dual', 'max'],
        ]),
        firstClearReward: { gold: 195, sp: 90, cardDropId: 'sc_02' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m7.briefing',
        },
      },
      {
        id: 'c5_m8',
        chapterId: 'chapter_5',
        index: 8,
        name: 'Herz der Lichtung',
        isBoss: true,
        nodeKind: 'boss',
        act: 2,
        pathType: 'main',
        wave: 2,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_grove_mend',
        summary: 'Akt-2-Finale: Hainwächter Oron mit Sonnen-Wisenten und dem Alteiche-Elch.',
        enemyDeck: buildDeck('cmp_c5_m8', 'Herz der Lichtung', 'cmd_sc_oron', 8, [
          ['sc_02', 2, 'dual', 'max'],
          ['sc_04', 2, 'dual', 'max'],
          ['sc_05', 1, 'dual', 'max'],
          ['sc_06', 2, 'quad', 1],
          ['sc_07', 2, 'quad', 1],
          ['sc_08', 1, 'quad', 1],
        ]),
        firstClearReward: {
          gold: 225,
          sp: 105,
          cardDropId: 'sc_06',
          commanderUnlockId: 'cmd_sc_oron',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c5_m8.bossTitle',
          bonusCommanderHp: 20,
          startingEnemyField: [{ definitionId: 'sc_03', fusionTier: 'dual', level: 3 }],
        },
        story: {
          act: 2,
          pathType: 'main',
          briefingTextKey: 'c5_m8.briefing',
          preDialogue: [
            line('cmd_sc_oron', 'c5_m8.pre.1', 'neutral'),
            line('prof_uhu', 'c5_m8.pre.2', 'determined'),
            line('cmd_sc_oron', 'c5_m8.pre.3', 'alert'),
            line('comp_lina', 'c5_m8.pre.4', 'alert'),
            line('cmd_sc_oron', 'c5_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_sc_oron', 'c5_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_sc_oron', 'c5_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_sc_oron', 'c5_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_sc_oron', 'c5_m8.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('comp_lina', 'c5_m8.post.1', 'alert'),
            line('prof_uhu', 'c5_m8.post.2', 'alert'),
            line('cmd_sc_oron', 'c5_m8.post.3', 'determined'),
            line('prof_uhu', 'c5_m8.post.4', 'determined'),
            line('cmd_sc_oron', 'c5_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_oron'],
        },
      },
      // R5 Akt-3 Rückkehr
      {
        id: 'c5_r3_1',
        chapterId: 'chapter_5',
        index: 9,
        name: 'Verdunkelter Hain',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_grove_mend',
        summary: 'Rückkehr-Gefecht: Kronen-Kraniche und Dämmerungs-Eulen halten die Krone.',
        enemyDeck: buildDeck('cmp_c5_r3_1', 'Verdunkelter Hain', 'cmd_sc_oron', 8, [
          ['sc_09', 2, 'quad', 2],
          ['sc_13', 2, 'quad', 2],
          ['sc_06', 2, 'quad', 2],
          ['sc_12', 2, 'quad', 2],
          ['sc_10', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 210, sp: 100, cardDropId: 'sc_13' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_m8'],
          briefingTextKey: 'c5_r3_1.briefing',
          preDialogue: [
            line('comp_lina', 'c5_r3_1.pre.1', 'alert'),
            line('cmd_sc_oron', 'c5_r3_1.pre.2', 'determined'),
            line('prof_uhu', 'c5_r3_1.pre.3', 'determined'),
          ],
        },
      },
      {
        id: 'c5_r3_2',
        chapterId: 'chapter_5',
        index: 10,
        name: 'Prüfung des Sonnen-Ankers',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'return_act3',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_grove_mend',
        summary: 'Entzünde das fünfte Licht gegen Sonnen-Elch Patriarchen und Kronen-Kraniche.',
        enemyDeck: buildDeck('cmp_c5_r3_2', 'Prüfung des Sonnen-Ankers', 'cmd_sc_oron', 9, [
          ['sc_09', 2, 'quad', 3],
          ['sc_13', 2, 'quad', 3],
          ['sc_07', 2, 'quad', 3],
          ['sc_10', 2, 'quad', 3],
          ['sc_08', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 260, sp: 125, cardDropId: 'sc_09' },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c5_r3_2.bossTitle',
          bonusCommanderHp: 22,
          startingEnemyField: [{ definitionId: 'sc_13', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'return_act3',
          unlockRequirementMissionIds: ['c5_r3_1'],
          briefingTextKey: 'c5_r3_2.briefing',
          preDialogue: [
            line('cmd_sc_oron', 'c5_r3_2.pre.1', 'determined'),
            line('comp_lina', 'c5_r3_2.pre.2', 'happy'),
            line('prof_uhu', 'c5_r3_2.pre.3', 'determined'),
            line('cmd_sc_oron', 'c5_r3_2.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_sc_oron', 'c5_r3_2.bark.start', 'determined'),
            bark('boss_phase', 'comp_lina', 'c5_r3_2.bark.bossPhase', 'alert'),
            bark('victory', 'comp_lina', 'c5_r3_2.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('cmd_sc_oron', 'c5_r3_2.post.1', 'happy'),
            line('comp_lina', 'c5_r3_2.post.2', 'determined'),
            line('prof_uhu', 'c5_r3_2.post.3', 'happy'),
            line('cmd_sc_oron', 'c5_r3_2.post.4', 'neutral'),
          ],
          codexUnlockIds: ['codex_r5_anchor'],
        },
      },
    ],
  },

  // =========================================================================
  // REGION 6: Sternenkrater (Urgeister · 8 Hauptpfad = 8)
  // =========================================================================
  {
    id: 'chapter_6',
    index: 6,
    name: 'R6: Sternenkrater',
    faction: 'primordial',
    companionId: 'comp_aurelius',
    bgeId: 'bge_star_echo',
    wave: 3,
    subtitle: 'Urgeister · Konvergenz & Finale',
    chests: [
      {
        id: 'r6_chest_8',
        starThreshold: 8,
        gold: 120,
        sp: 40,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'pm_07',
      },
      {
        id: 'r6_chest_16',
        starThreshold: 16,
        gold: 200,
        sp: 80,
        boosterCount: 1,
        boosterType: 'standard',
        guaranteedCardId: 'pm_08',
        unlockAvatarId: 'pm_01',
      },
      {
        id: 'r6_chest_22',
        starThreshold: 22,
        gold: 350,
        sp: 150,
        boosterCount: 2,
        boosterType: 'standard',
        guaranteedCardId: 'pm_09',
      },
    ],
    missions: [
      {
        id: 'c6_m1',
        chapterId: 'chapter_6',
        index: 1,
        name: 'Der Kraterrand',
        isBoss: false,
        nodeKind: 'battle',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Aurelius prüft die fünf Anker gegen Äther-Kirins, Behemoths und Runen-Bastionen.',
        enemyDeck: buildDeck('cmp_c6_m1', 'Der Kraterrand', 'cmd_pm_sylva', 7, [
          ['pm_01', 3, 'quad', 1],
          ['pm_02', 3, 'quad', 1],
          ['ib_12', 2, 'quad', 1],
          ['sc_06', 2, 'quad', 1],
        ]),
        firstClearReward: { gold: 165, sp: 75, cardDropId: 'pm_01' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m1.briefing',
          preDialogue: [
            line('comp_aurelius', 'c6_m1.pre.1', 'neutral'),
            line('prof_uhu', 'c6_m1.pre.2', 'alert'),
            line('comp_aurelius', 'c6_m1.pre.3', 'alert'),
            line('comp_aurelius', 'c6_m1.pre.4', 'determined'),
          ],
          postDialogue: [
            line('comp_aurelius', 'c6_m1.post.1', 'happy'),
            line('prof_uhu', 'c6_m1.post.2', 'determined'),
            line('comp_aurelius', 'c6_m1.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r6_crater'],
        },
      },
      {
        id: 'c6_m2',
        chapterId: 'chapter_6',
        index: 2,
        name: 'Schwebende Monolithe',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'standard',
        difficulty: 'hard',
        summary: 'Taktik-Rätsel: Nutze Stille und Sperrfeuer gegen reflektierende Chimären.',
        enemyDeck: buildDeck('cmp_c6_m2', 'Schwebende Monolithe', 'cmd_pm_sylva', 5, [
          ['pm_03', 4, 'single', 1],
          ['pm_01', 4, 'single', 1],
          ['pm_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 175, sp: 80, cardDropId: 'pm_07' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC6M2.deck,
          fixedPlayerHandOrder: puzC6M2.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 5,
          startingEnemyField: [{ definitionId: 'pm_04', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c6_m2.hint',
        },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m2.briefing',
        },
      },
      {
        id: 'c6_m3',
        chapterId: 'chapter_6',
        index: 3,
        name: 'Sternen-Echo',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_star_echo',
        summary: 'Wetter-Duell: Sternen-Echo feuert zu Zugbeginn 1 Blitz-Schaden ab.',
        enemyDeck: buildDeck('cmp_c6_m3', 'Sternen-Echo', 'cmd_pm_sylva', 8, [
          ['pm_07', 3, 'quad', 2],
          ['pm_08', 2, 'quad', 2],
          ['hh_09', 3, 'quad', 2],
          ['vf_12', 2, 'quad', 2],
        ]),
        firstClearReward: { gold: 185, sp: 85, cardDropId: 'pm_08' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m3.briefing',
          inBattleBarks: [bark('battle_start', 'comp_aurelius', 'c6_m3.bark.start', 'alert')],
        },
      },
      {
        id: 'c6_m4',
        chapterId: 'chapter_6',
        index: 4,
        name: 'Der Sternenpfad',
        isBoss: false,
        nodeKind: 'miniboss',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Miniboss Echo-Wächter Solon mit Runen-Monolithen, Chimären und Patriarchen.',
        enemyDeck: buildDeck('cmp_c6_m4', 'Der Sternenpfad', 'cmd_pm_sylva', 8, [
          ['pm_03', 2, 'quad', 2],
          ['pm_04', 2, 'quad', 2],
          ['sc_09', 2, 'quad', 2],
          ['sc_10', 2, 'quad', 2],
          ['sw_12', 2, 'quad', 2],
        ]),
        firstClearReward: { gold: 200, sp: 95, cardDropId: 'pm_03' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        boss: {
          bossTitleKey: 'c6_m4.bossTitle',
          bonusCommanderHp: 18,
          startingEnemyField: [{ definitionId: 'pm_03', fusionTier: 'quad', level: 2 }],
        },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m4.briefing',
          preDialogue: [
            line('npc_pr_solon', 'c6_m4.pre.1', 'neutral'),
            line('comp_aurelius', 'c6_m4.pre.2', 'determined'),
            line('npc_pr_solon', 'c6_m4.pre.3', 'alert'),
            line('prof_uhu', 'c6_m4.pre.4', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'npc_pr_solon', 'c6_m4.bark.start', 'determined'),
            bark('low_hp', 'npc_pr_solon', 'c6_m4.bark.lowHp', 'alert'),
            bark('victory', 'comp_aurelius', 'c6_m4.bark.victory', 'neutral'),
          ],
          postDialogue: [
            line('npc_pr_solon', 'c6_m4.post.1', 'neutral'),
            line('prof_uhu', 'c6_m4.post.2', 'determined'),
            line('npc_pr_solon', 'c6_m4.post.3', 'alert'),
          ],
          codexUnlockIds: ['codex_r6_echo'],
        },
      },
      {
        id: 'c6_m5',
        chapterId: 'chapter_6',
        index: 5,
        name: 'Splitterfeld',
        isBoss: false,
        nodeKind: 'battle',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        summary: 'Seuchen-Königinnen, Funken-Phönixe und Krater-Drachen verteidigen den Ring.',
        enemyDeck: buildDeck('cmp_c6_m5', 'Splitterfeld', 'cmd_pm_sylva', 9, [
          ['pm_04', 2, 'quad', 3],
          ['pm_05', 2, 'quad', 3],
          ['pm_09', 2, 'quad', 3],
          ['hh_10', 2, 'quad', 3],
          ['ib_13', 2, 'quad', 3],
        ]),
        firstClearReward: { gold: 215, sp: 100, cardDropId: 'pm_04' },
        star3Challenge: { type: 'no_losses' },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m5.briefing',
        },
      },
      {
        id: 'c6_m6',
        chapterId: 'chapter_6',
        index: 6,
        name: 'Konvergenz-Tor',
        isBoss: false,
        nodeKind: 'puzzle',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'standard',
        difficulty: 'hard',
        summary: 'Taktik-Rätsel: Durchbrich die Astral-Schildkröte in maximal 3 Zügen.',
        enemyDeck: buildDeck('cmp_c6_m6', 'Konvergenz-Tor', 'cmd_pm_sylva', 6, [
          ['pm_03', 4, 'single', 1],
          ['pm_01', 4, 'single', 1],
          ['pm_02', 2, 'single', 1],
        ]),
        firstClearReward: { gold: 220, sp: 105, cardDropId: 'pm_05' },
        star3Challenge: { type: 'max_turns', maxTurns: 3 },
        puzzle: {
          playerDeck: puzC6M6.deck,
          fixedPlayerHandOrder: puzC6M6.order,
          fixedEnemyActions: [0, 0, 0],
          startingEnemyCommanderHp: 3,
          startingEnemyField: [{ definitionId: 'pm_08', fusionTier: 'single', level: 1 }],
          maxTurnsToWin: 3,
          hintTextKey: 'c6_m6.hint',
        },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m6.briefing',
        },
      },
      {
        id: 'c6_m7',
        chapterId: 'chapter_6',
        index: 7,
        name: 'Schwelle des Herzens',
        isBoss: false,
        nodeKind: 'weather',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_star_echo',
        summary: 'Surge-Wetter-Elite: Alle sechs Gefährten halten die Barriere vor dem Finale offen.',
        enemyDeck: buildDeck('cmp_c6_m7', 'Schwelle des Herzens', 'cmd_pm_sylva', 9, [
          ['pm_02', 2, 'quad', 4],
          ['pm_05', 2, 'quad', 4],
          ['pm_08', 2, 'quad', 4],
          ['pm_09', 2, 'quad', 4],
          ['sw_13', 2, 'quad', 4],
        ]),
        firstClearReward: { gold: 235, sp: 115, cardDropId: 'pm_09' },
        star3Challenge: { type: 'max_turns', maxTurns: 10 },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m7.briefing',
          preDialogue: [
            line('comp_barto', 'c6_m7.pre.1', 'happy'),
            line('comp_kira', 'c6_m7.pre.2', 'happy'),
            line('comp_vex', 'c6_m7.pre.3', 'neutral'),
            line('comp_krag', 'c6_m7.pre.4', 'determined'),
            line('prof_uhu', 'c6_m7.pre.5', 'determined'),
          ],
        },
      },
      {
        id: 'c6_m8',
        chapterId: 'chapter_6',
        index: 8,
        name: 'Das Weltengeist-Herz',
        isBoss: true,
        nodeKind: 'boss',
        act: 3,
        pathType: 'main',
        wave: 3,
        mode: 'surge',
        difficulty: 'hard',
        bgeId: 'bge_star_echo',
        summary: 'Großes Finale: Weltengeist Sylva entfesselt Monolithe, Phönixe, Drachen und den Leviathan.',
        enemyDeck: buildDeck('cmp_c6_m8', 'Das Weltengeist-Herz', 'cmd_pm_sylva', 10, [
          ['pm_01', 2, 'quad', 'max'],
          ['pm_03', 2, 'quad', 'max'],
          ['pm_04', 1, 'quad', 'max'],
          ['pm_05', 2, 'quad', 'max'],
          ['pm_09', 1, 'quad', 'max'],
          ['hh_10', 1, 'quad', 'max'],
          ['pm_06', 1, 'quad', 'max'],
        ]),
        firstClearReward: {
          gold: 300,
          sp: 150,
          cardDropId: 'pm_02',
          commanderUnlockId: 'cmd_pm_sylva',
        },
        star3Challenge: { type: 'no_losses' },
        boss: {
          bossTitleKey: 'c6_m8.bossTitle',
          bonusCommanderHp: 28,
          startingEnemyField: [
            { definitionId: 'pm_08', fusionTier: 'quad', level: 4 },
            { definitionId: 'pm_03', fusionTier: 'quad', level: 4 },
          ],
        },
        story: {
          act: 3,
          pathType: 'main',
          briefingTextKey: 'c6_m8.briefing',
          preDialogue: [
            line('cmd_pm_sylva', 'c6_m8.pre.1', 'alert'),
            line('prof_uhu', 'c6_m8.pre.2', 'determined'),
            line('cmd_pm_sylva', 'c6_m8.pre.3', 'alert'),
            line('comp_aurelius', 'c6_m8.pre.4', 'neutral'),
            line('cmd_pm_sylva', 'c6_m8.pre.5', 'determined'),
          ],
          inBattleBarks: [
            bark('battle_start', 'cmd_pm_sylva', 'c6_m8.bark.start', 'determined'),
            bark('low_hp', 'cmd_pm_sylva', 'c6_m8.bark.lowHp', 'alert'),
            bark('boss_phase', 'cmd_pm_sylva', 'c6_m8.bark.bossPhase', 'determined'),
            bark('victory', 'cmd_pm_sylva', 'c6_m8.bark.victory', 'happy'),
          ],
          postDialogue: [
            line('cmd_pm_sylva', 'c6_m8.post.1', 'happy'),
            line('comp_aurelius', 'c6_m8.post.2', 'happy'),
            line('cmd_pm_sylva', 'c6_m8.post.3', 'neutral'),
            line('prof_uhu', 'c6_m8.post.4', 'happy'),
            line('prof_uhu', 'c6_m8.post.5', 'determined'),
          ],
          codexUnlockIds: ['codex_cmd_sylva', 'codex_r6_epilogue'],
        },
      },
    ],
  },
];

export const ALL_CAMPAIGN_MISSIONS: readonly CampaignMission[] = CAMPAIGN_CHAPTERS.flatMap(
  (ch) => ch.missions
);

export const MAIN_CAMPAIGN_MISSIONS: readonly CampaignMission[] = ALL_CAMPAIGN_MISSIONS.filter(
  (m) => m.pathType === 'main'
);

const MISSION_BY_ID: Readonly<Record<string, CampaignMission>> = Object.fromEntries(
  ALL_CAMPAIGN_MISSIONS.map((m) => [m.id, m])
);

export function getCampaignMissionById(missionId: string): CampaignMission | undefined {
  return MISSION_BY_ID[missionId];
}

export function getMissionPrerequisites(mission: CampaignMission): readonly string[] {
  if (mission.story.unlockRequirementMissionIds) {
    return mission.story.unlockRequirementMissionIds;
  }
  const mainIdx = MAIN_CAMPAIGN_MISSIONS.findIndex((m) => m.id === mission.id);
  if (mainIdx > 0) {
    return [MAIN_CAMPAIGN_MISSIONS[mainIdx - 1]!.id];
  }
  return [];
}

/**
 * Prüft, ob Commander, alle 10 Gegnerkarten sowie eventuelle Drop-/Commander-Belohnungen
 * (und Rätselkarten) einer Mission gemäß ReleaseConfig erlaubt sind.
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
  if (mission.puzzle) {
    cardIds.add(mission.puzzle.playerDeck.commanderId);
    for (const c of mission.puzzle.playerDeck.cards) cardIds.add(c.definitionId);
    for (const f of mission.puzzle.startingEnemyField ?? []) cardIds.add(f.definitionId);
    for (const f of mission.puzzle.startingPlayerField ?? []) cardIds.add(f.definitionId);
  }
  if (mission.boss) {
    for (const f of mission.boss.startingEnemyField ?? []) cardIds.add(f.definitionId);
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
 * Index der ersten Hauptpfad-Mission, die laut ReleaseConfig gesperrt ist (davor stoppt die Kampagne).
 */
export function getCampaignConfigStopIndex(
  config: ReleaseConfig,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  registry: SkillRegistry = campaignRegistry
): number {
  const stopIdx = MAIN_CAMPAIGN_MISSIONS.findIndex(
    (m) => !isMissionAllowedByConfig(m, config, catalogById, registry)
  );
  return stopIdx < 0 ? MAIN_CAMPAIGN_MISSIONS.length : stopIdx;
}

export function isMissionBlockedByConfig(
  missionId: string,
  config: ReleaseConfig,
  catalogById: Readonly<Record<string, CardDefinition>> = CARD_CATALOG_BY_ID,
  registry: SkillRegistry = campaignRegistry
): boolean {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return true;
  if (mission.pathType === 'main') {
    const idx = MAIN_CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
    if (idx < 0) return true;
    return idx >= getCampaignConfigStopIndex(config, catalogById, registry);
  }
  if (!isMissionAllowedByConfig(mission, config, catalogById, registry)) return true;
  for (const reqId of getMissionPrerequisites(mission)) {
    if (isMissionBlockedByConfig(reqId, config, catalogById, registry)) {
      return true;
    }
  }
  return false;
}

/**
 * Eine Mission ist freigeschaltet, wenn sie laut ReleaseConfig erlaubt ist
 * und alle Vorgänger-Stationen (linearer Hauptpfad oder Rückkehr-Voraussetzungen) abgeschlossen wurden.
 */
export function isMissionUnlocked(
  missionId: string,
  completedMissionIds: readonly string[],
  config: ReleaseConfig
): boolean {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return false;
  if (isMissionBlockedByConfig(missionId, config)) return false;
  const reqs = getMissionPrerequisites(mission);
  return reqs.every((reqId) => completedMissionIds.includes(reqId));
}

export function getNextCampaignMission(
  missionId: string,
  config: ReleaseConfig
): CampaignMission | null {
  const mission = MISSION_BY_ID[missionId];
  if (!mission) return null;
  if (mission.pathType === 'main') {
    const idx = MAIN_CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
    if (idx < 0 || idx + 1 >= MAIN_CAMPAIGN_MISSIONS.length) return null;
    const next = MAIN_CAMPAIGN_MISSIONS[idx + 1]!;
    return isMissionBlockedByConfig(next.id, config) ? null : next;
  }
  const chapter = CAMPAIGN_CHAPTERS.find((c) => c.id === mission.chapterId);
  if (!chapter) return null;
  const followUp = chapter.missions.find(
    (m) =>
      m.pathType === mission.pathType &&
      getMissionPrerequisites(m).includes(mission.id)
  );
  if (!followUp) return null;
  return isMissionBlockedByConfig(followUp.id, config) ? null : followUp;
}

export function getChapterStarStats(
  chapter: CampaignChapter,
  missionStars: Readonly<Record<string, 1 | 2 | 3>>
): { earned: number; maxMain: number; maxTotal: number } {
  let earned = 0;
  let mainCount = 0;
  for (const m of chapter.missions) {
    earned += missionStars[m.id] ?? 0;
    if (m.pathType === 'main') mainCount += 1;
  }
  return {
    earned,
    maxMain: mainCount * 3,
    maxTotal: chapter.missions.length * 3,
  };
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
  if (mission.puzzle) {
    for (const ref of mission.puzzle.playerDeck.cards) {
      const def = catalogById[ref.definitionId];
      if (!def) continue;
      for (const s of resolveCardStats(def, ref.fusionTier, ref.level).skills) {
        seen.add(s.id);
      }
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
