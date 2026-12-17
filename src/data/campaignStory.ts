import type { FactionId } from '@/engine/types';

export type StoryMood = 'neutral' | 'happy' | 'alert' | 'determined';

export interface SpeakerProfile {
  id: string;
  faction: FactionId | 'neutral';
  portraitCardId?: string;
  fallbackEmoji: string;
}

export interface CodexEntryDef {
  id: string;
  chapterId: string;
  order: number;
}

export const STORY_SPEAKERS: Readonly<Record<string, SpeakerProfile>> = {
  prof_uhu: {
    id: 'prof_uhu',
    faction: 'suncrest',
    portraitCardId: 'sc_02',
    fallbackEmoji: '🦉',
  },
  comp_barto: {
    id: 'comp_barto',
    faction: 'ironburrow',
    portraitCardId: 'ib_01',
    fallbackEmoji: '🦡',
  },
  comp_kira: {
    id: 'comp_kira',
    faction: 'stormwing',
    portraitCardId: 'sw_01',
    fallbackEmoji: '🦊',
  },
  comp_vex: {
    id: 'comp_vex',
    faction: 'venomfang',
    portraitCardId: 'vf_01',
    fallbackEmoji: '🐍',
  },
  comp_krag: {
    id: 'comp_krag',
    faction: 'hollowhive',
    portraitCardId: 'hh_06',
    fallbackEmoji: '🪲',
  },
  comp_lina: {
    id: 'comp_lina',
    faction: 'suncrest',
    portraitCardId: 'sc_09',
    fallbackEmoji: '🦉',
  },
  comp_aurelius: {
    id: 'comp_aurelius',
    faction: 'primordial',
    portraitCardId: 'pm_01',
    fallbackEmoji: '🦊',
  },
  cmd_ib_brann: {
    id: 'cmd_ib_brann',
    faction: 'ironburrow',
    portraitCardId: 'cmd_ib_brann',
    fallbackEmoji: '🐻',
  },
  cmd_ib_torin: {
    id: 'cmd_ib_torin',
    faction: 'ironburrow',
    portraitCardId: 'cmd_ib_torin',
    fallbackEmoji: '🐢',
  },
  cmd_sw_nyx: {
    id: 'cmd_sw_nyx',
    faction: 'stormwing',
    portraitCardId: 'cmd_sw_nyx',
    fallbackEmoji: '🐆',
  },
  cmd_sw_veyra: {
    id: 'cmd_sw_veyra',
    faction: 'stormwing',
    portraitCardId: 'cmd_sw_veyra',
    fallbackEmoji: '🦅',
  },
  cmd_vf_krax: {
    id: 'cmd_vf_krax',
    faction: 'venomfang',
    portraitCardId: 'cmd_vf_krax',
    fallbackEmoji: '🐍',
  },
  cmd_vf_malakor: {
    id: 'cmd_vf_malakor',
    faction: 'venomfang',
    portraitCardId: 'cmd_vf_malakor',
    fallbackEmoji: '🐺',
  },
  cmd_hh_skarr: {
    id: 'cmd_hh_skarr',
    faction: 'hollowhive',
    portraitCardId: 'cmd_hh_skarr',
    fallbackEmoji: '🕷️',
  },
  cmd_sc_oron: {
    id: 'cmd_sc_oron',
    faction: 'suncrest',
    portraitCardId: 'cmd_sc_oron',
    fallbackEmoji: '🦌',
  },
  cmd_pm_sylva: {
    id: 'cmd_pm_sylva',
    faction: 'primordial',
    portraitCardId: 'cmd_pm_sylva',
    fallbackEmoji: '✨',
  },
  npc_ib_grumm: {
    id: 'npc_ib_grumm',
    faction: 'ironburrow',
    portraitCardId: 'ib_04',
    fallbackEmoji: '🛡️',
  },
  npc_sw_falk: {
    id: 'npc_sw_falk',
    faction: 'stormwing',
    portraitCardId: 'sw_04',
    fallbackEmoji: '🦅',
  },
  npc_vf_zora: {
    id: 'npc_vf_zora',
    faction: 'venomfang',
    portraitCardId: 'vf_04',
    fallbackEmoji: '🐗',
  },
  npc_hh_vorak: {
    id: 'npc_hh_vorak',
    faction: 'hollowhive',
    portraitCardId: 'hh_03',
    fallbackEmoji: '🪲',
  },
  npc_sc_tarek: {
    id: 'npc_sc_tarek',
    faction: 'suncrest',
    portraitCardId: 'sc_04',
    fallbackEmoji: '🦌',
  },
  npc_pr_solon: {
    id: 'npc_pr_solon',
    faction: 'primordial',
    portraitCardId: 'pm_03',
    fallbackEmoji: '🗿',
  },
};

export const CODEX_ENTRIES: readonly CodexEntryDef[] = [
  // Region 1
  { id: 'codex_r1_mines', chapterId: 'chapter_1', order: 1 },
  { id: 'codex_r1_tremors', chapterId: 'chapter_1', order: 2 },
  { id: 'codex_cmd_brann', chapterId: 'chapter_1', order: 3 },
  { id: 'codex_cmd_torin', chapterId: 'chapter_1', order: 4 },
  { id: 'codex_r1_anchor', chapterId: 'chapter_1', order: 5 },
  // Region 2
  { id: 'codex_r2_cliffs', chapterId: 'chapter_2', order: 6 },
  { id: 'codex_r2_winds', chapterId: 'chapter_2', order: 7 },
  { id: 'codex_cmd_nyx', chapterId: 'chapter_2', order: 8 },
  { id: 'codex_cmd_veyra', chapterId: 'chapter_2', order: 9 },
  { id: 'codex_r2_anchor', chapterId: 'chapter_2', order: 10 },
  // Region 3
  { id: 'codex_r3_mire', chapterId: 'chapter_3', order: 11 },
  { id: 'codex_r3_shard', chapterId: 'chapter_3', order: 12 },
  { id: 'codex_cmd_krax', chapterId: 'chapter_3', order: 13 },
  { id: 'codex_cmd_malakor', chapterId: 'chapter_3', order: 14 },
  { id: 'codex_r3_anchor', chapterId: 'chapter_3', order: 15 },
  // Region 4
  { id: 'codex_r4_grotto', chapterId: 'chapter_4', order: 16 },
  { id: 'codex_r4_spores', chapterId: 'chapter_4', order: 17 },
  { id: 'codex_cmd_skarr', chapterId: 'chapter_4', order: 18 },
  { id: 'codex_r4_anchor', chapterId: 'chapter_4', order: 19 },
  // Region 5
  { id: 'codex_r5_grove', chapterId: 'chapter_5', order: 20 },
  { id: 'codex_r5_shadows', chapterId: 'chapter_5', order: 21 },
  { id: 'codex_cmd_oron', chapterId: 'chapter_5', order: 22 },
  { id: 'codex_r5_anchor', chapterId: 'chapter_5', order: 23 },
  // Region 6
  { id: 'codex_r6_crater', chapterId: 'chapter_6', order: 24 },
  { id: 'codex_r6_echo', chapterId: 'chapter_6', order: 25 },
  { id: 'codex_cmd_sylva', chapterId: 'chapter_6', order: 26 },
  { id: 'codex_r6_epilogue', chapterId: 'chapter_6', order: 27 },
];
