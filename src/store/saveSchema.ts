import { z } from 'zod';
import {
  getCampaignMissionById,
  getMissionActiveSkillIds,
  type CampaignMission,
} from '@/data/campaign';
import {
  AUTO_SALVAGE_CAP,
  BASE_SALVAGE,
  BOOSTER_COST_GOLD,
  CAMPAIGN_DAILY_REPEAT_LIMIT,
  COMMANDER_DUPLICATE_COMPENSATION_SP,
  COMMANDER_UNLOCK_SP_COST,
  CRAFT_COSTS,
  getCommanderUpgradeCost,
  getDeckableCardCapacity,
  getMatchReward,
  getSalvageValue,
  getTotalBaseCopiesOwned,
  getUpgradeCost,
  MAX_LEVEL_BY_RARITY,
  ONBOARDING_RESOURCES,
} from '@/data/economy';
import {
  ONBOARDING_COMMANDERS,
  ONBOARDING_OWNED_CARDS,
  STARTER_DECK,
} from '@/data/starterDecks';
import { TUTORIAL_DEMO_SKILLS } from '@/data/tutorial';
import type {
  BattleMode,
  CardDefinition,
  DeckCardRef,
  DeckDefinition,
  FusionTier,
  OwnedCardEntry,
  ReleaseConfig,
  SkillId,
  SkillRegistry,
} from '@/engine/types';
import { isCardUnlocked, validateDeck } from '@/engine/validation';
import {
  detectDefaultLocale,
  formatValidationError,
  getCardName,
  translate,
  type SupportedLocale,
} from '@/i18n';

export const SAVE_STORAGE_KEY = 'beastfront.save.v1';
export const MAX_DECK_SLOTS = 5;
export { BOOSTER_COST_GOLD };

export interface PityState {
  packsSinceEpicOrHigher: number;
  packsSinceLegendary: number;
}

export interface CampaignProgress {
  completedMissionIds: string[];
  claimedChapterRewards: string[];
  dailyRepeatsDate?: string;
  dailyRepeatsCount?: number;
}

export interface PlayerStats {
  matchesPlayed: number;
  matchesWon: number;
}

export interface SaveSettings {
  playbackSpeed: 1 | 2 | 0;
  showCombatLog: boolean;
  preferredMode: BattleMode;
  audioMuted: boolean;
  locale: SupportedLocale;
  unlockAllModesForTesting: boolean;
}

export interface PlayerProfileMeta {
  displayName: string;
  avatarId: string;
  unlockedAvatarIds: string[];
}

export interface TutorialProgress {
  completedStep: number;
  skipped: boolean;
  started: boolean;
  selectedUpgradeCardId: string | null;
  seenHints: string[];
  seenSkillIds: SkillId[];
  deckEdited: boolean;
}

export interface SaveDataV1 {
  schemaVersion: 1;
  starterPackClaimed: boolean;
  gold: number;
  sp: number;
  pity: PityState;
  commanders: Record<string, { level: number }>;
  inventory: OwnedCardEntry[];
  decks: DeckDefinition[];
  activeDeckId: string;
  campaignProgress: CampaignProgress;
  tutorial: TutorialProgress;
  stats: PlayerStats;
  settings: SaveSettings;
  profile: PlayerProfileMeta;
  favoriteCardIds: string[];
  pwaHintDismissed: boolean;
  updatedAt: string;
}

const fusionTierSchema = z.enum(['single', 'dual', 'quad']);

export const deckCardRefSchema = z.object({
  definitionId: z.string().min(1),
  fusionTier: fusionTierSchema,
  level: z.number().int().min(1).max(6),
});

export const deckDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  commanderId: z.string().min(1),
  commanderLevel: z.number().int().min(1).max(10),
  cards: z.array(deckCardRefSchema),
});

export const ownedCardEntrySchema = z.object({
  definitionId: z.string().min(1),
  fusionTier: fusionTierSchema,
  level: z.number().int().min(1).max(6),
  count: z.number().int().min(0),
});

export const saveDataV1Schema = z.object({
  schemaVersion: z.literal(1),
  starterPackClaimed: z.boolean(),
  gold: z.number().int().min(0),
  sp: z.number().int().min(0),
  pity: z.object({
    packsSinceEpicOrHigher: z.number().int().min(0),
    packsSinceLegendary: z.number().int().min(0),
  }),
  commanders: z.record(z.string(), z.object({ level: z.number().int().min(1).max(10) })),
  inventory: z.array(ownedCardEntrySchema),
  decks: z.array(deckDefinitionSchema).min(1).max(MAX_DECK_SLOTS),
  activeDeckId: z.string().min(1),
  campaignProgress: z.object({
    completedMissionIds: z.array(z.string()),
    claimedChapterRewards: z.array(z.string()),
    dailyRepeatsDate: z.string().optional().default(''),
    dailyRepeatsCount: z.number().int().min(0).optional().default(0),
  }),
  stats: z.object({
    matchesPlayed: z.number().int().min(0),
    matchesWon: z.number().int().min(0),
  }),
  settings: z.object({
    playbackSpeed: z.union([z.literal(1), z.literal(2), z.literal(0)]),
    showCombatLog: z.boolean(),
    preferredMode: z.enum(['standard', 'surge']),
    audioMuted: z.boolean(),
    locale: z.enum(['de', 'en']).optional().default('de'),
    unlockAllModesForTesting: z.boolean().optional().default(false),
  }),
  tutorial: z
    .object({
      completedStep: z.number().int().min(0).max(4),
      skipped: z.boolean(),
      started: z.boolean().optional().default(false),
      selectedUpgradeCardId: z.string().nullable().optional().default(null),
      seenHints: z.array(z.string()),
      seenSkillIds: z.array(z.string()).optional().default([]),
      deckEdited: z.boolean().optional().default(false),
    })
    .optional()
    .default({
      completedStep: 4,
      skipped: false,
      started: true,
      selectedUpgradeCardId: null,
      seenHints: [],
      seenSkillIds: [],
      deckEdited: false,
    }),
  profile: z
    .object({
      displayName: z.string().min(1).max(24),
      avatarId: z.string().min(1),
      unlockedAvatarIds: z.array(z.string()),
    })
    .optional()
    .default({
      displayName: 'Mutiger Dachs',
      avatarId: 'cmd_ib_brann',
      unlockedAvatarIds: ['cmd_ib_brann', 'cmd_sw_nyx', 'cmd_vf_krax'],
    }),
  favoriteCardIds: z.array(z.string()).optional().default([]),
  pwaHintDismissed: z.boolean().optional().default(false),
  updatedAt: z.string().min(1),
});

export function parseSaveData(
  raw: string,
  locale: SupportedLocale = 'de'
): { ok: true; data: SaveDataV1 } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: translate(locale, 'errors.saveInvalidJson') };
  }
  const parsed = saveDataV1Schema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: translate(locale, 'errors.saveInvalidSchema', {
        message: parsed.error.issues[0]?.message ?? translate(locale, 'errors.saveUnknownSchema'),
      }),
    };
  }
  const rawData =
    json && typeof json === 'object' && !Array.isArray(json)
      ? (json as Record<string, unknown>)
      : {};
  const data = parsed.data as SaveDataV1;
  const rawTutorial =
    rawData.tutorial && typeof rawData.tutorial === 'object' && !Array.isArray(rawData.tutorial)
      ? (rawData.tutorial as Record<string, unknown>)
      : null;

  if (!Object.prototype.hasOwnProperty.call(rawData, 'tutorial')) {
    const campaignProgress = data.campaignProgress;
    const hasLegacyProgress =
      data.starterPackClaimed ||
      data.stats.matchesPlayed > 0 ||
      campaignProgress.completedMissionIds.length > 0;
    data.tutorial = {
      completedStep: hasLegacyProgress ? 4 : 0,
      skipped: false,
      started: hasLegacyProgress,
      selectedUpgradeCardId: null,
      seenHints: [],
      seenSkillIds: [],
      deckEdited: hasLegacyProgress,
    };
  } else if (data.tutorial.completedStep > 0 || data.tutorial.skipped) {
    data.tutorial.started = true;
  }

  if (!rawTutorial || !Object.prototype.hasOwnProperty.call(rawTutorial, 'seenSkillIds')) {
    const inferred = new Set<SkillId>();
    if (
      data.tutorial.completedStep >= 1 ||
      data.campaignProgress.completedMissionIds.length > 0
    ) {
      for (const s of TUTORIAL_DEMO_SKILLS) inferred.add(s);
    }
    for (const missionId of data.campaignProgress.completedMissionIds) {
      const m = getCampaignMissionById(missionId);
      if (!m) continue;
      for (const s of getMissionActiveSkillIds(m)) {
        inferred.add(s);
      }
    }
    data.tutorial.seenSkillIds = [...inferred];
  }
  if (!data.decks.some((d) => d.id === data.activeDeckId)) {
    data.activeDeckId = data.decks[0]!.id;
  }
  return { ok: true, data };
}

export function createInitialSaveData(nowIso = new Date().toISOString()): SaveDataV1 {
  return {
    schemaVersion: 1,
    starterPackClaimed: false,
    gold: ONBOARDING_RESOURCES.gold,
    sp: ONBOARDING_RESOURCES.sp,
    pity: {
      packsSinceEpicOrHigher: 0,
      packsSinceLegendary: 0,
    },
    commanders: structuredClone(ONBOARDING_COMMANDERS),
    inventory: ONBOARDING_OWNED_CARDS.map((e) => ({ ...e })),
    decks: [structuredClone(STARTER_DECK)],
    activeDeckId: STARTER_DECK.id,
    campaignProgress: {
      completedMissionIds: [],
      claimedChapterRewards: [],
      dailyRepeatsDate: '',
      dailyRepeatsCount: 0,
    },
    tutorial: {
      completedStep: 0,
      skipped: false,
      started: false,
      selectedUpgradeCardId: null,
      seenHints: [],
      seenSkillIds: [],
      deckEdited: false,
    },
    stats: {
      matchesPlayed: 0,
      matchesWon: 0,
    },
    settings: {
      playbackSpeed: 1,
      showCombatLog: false,
      preferredMode: 'standard',
      audioMuted: false,
      locale: detectDefaultLocale(),
      unlockAllModesForTesting: false,
    },
    profile: {
      displayName: detectDefaultLocale() === 'en' ? 'Brave Badger' : 'Mutiger Dachs',
      avatarId: 'cmd_ib_brann',
      unlockedAvatarIds: ['cmd_ib_brann', 'cmd_sw_nyx', 'cmd_vf_krax'],
    },
    favoriteCardIds: [],
    pwaHintDismissed: false,
    updatedAt: nowIso,
  };
}

export function getInventoryCount(
  inventory: readonly OwnedCardEntry[],
  definitionId: string,
  fusionTier: FusionTier,
  level: number
): number {
  let total = 0;
  for (const entry of inventory) {
    if (
      entry.definitionId === definitionId &&
      entry.fusionTier === fusionTier &&
      entry.level === level &&
      entry.count > 0
    ) {
      total += entry.count;
    }
  }
  return total;
}

export function addCardToInventory(
  inventory: readonly OwnedCardEntry[],
  definitionId: string,
  fusionTier: FusionTier,
  level: number,
  delta: number
): OwnedCardEntry[] {
  const next = inventory.map((e) => ({ ...e }));
  const existing = next.find(
    (e) => e.definitionId === definitionId && e.fusionTier === fusionTier && e.level === level
  );
  if (existing) {
    existing.count += delta;
  } else if (delta > 0) {
    next.push({ definitionId, fusionTier, level, count: delta });
  }
  return next.filter((e) => e.count > 0);
}

/**
 * Wertet genau 1 Kopie einer Karte auf (Single/Dual/Quad) und synchronisiert alle Deck-Referenzen
 * atomar gemäß docs/12 §7.2 (inkl. F7.9 Automatisches Deck-Upgrade).
 */
export function applyCardUpgrade(
  save: SaveDataV1,
  definitionId: string,
  fusionTier: FusionTier,
  currentLevel: number,
  catalogById: Readonly<Record<string, CardDefinition>>
): { ok: true; nextSave: SaveDataV1; cost: number } | { ok: false; reason: string } {
  const loc = save.settings.locale;
  const card = catalogById[definitionId];
  if (!card || card.type === 'commander' || card.tokenOnly === true) {
    return { ok: false, reason: translate(loc, 'errors.unknownOrNonUpgradable') };
  }
  const cost = getUpgradeCost(card.rarity, currentLevel);
  if (cost === null) {
    return { ok: false, reason: translate(loc, 'errors.maxLevelReached') };
  }
  if (save.sp < cost) {
    return { ok: false, reason: translate(loc, 'errors.notEnoughSp', { cost, sp: save.sp }) };
  }
  const owned = getInventoryCount(save.inventory, definitionId, fusionTier, currentLevel);
  if (owned < 1) {
    return { ok: false, reason: translate(loc, 'errors.noCopyOwned') };
  }

  const newLevel = currentLevel + 1;
  let nextInventory = addCardToInventory(save.inventory, definitionId, fusionTier, currentLevel, -1);
  nextInventory = addCardToInventory(nextInventory, definitionId, fusionTier, newLevel, 1);

  const remainingOld = getInventoryCount(nextInventory, definitionId, fusionTier, currentLevel);
  const newCount = getInventoryCount(nextInventory, definitionId, fusionTier, newLevel);

  const nextDecks: DeckDefinition[] = save.decks.map((deck) => {
    const usedOld = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === fusionTier && r.level === currentLevel
    ).length;
    const usedNew = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === fusionTier && r.level === newLevel
    ).length;

    const deficit = Math.max(0, usedOld - remainingOld);
    const toUpdate = Math.min(
      usedOld,
      Math.max(0, newCount - usedNew),
      Math.max(deficit, usedOld > 0 ? 1 : 0)
    );

    if (toUpdate <= 0) return deck;
    let updatedRemaining = toUpdate;
    const nextCards: DeckCardRef[] = deck.cards.map((ref) => {
      if (
        updatedRemaining > 0 &&
        ref.definitionId === definitionId &&
        ref.fusionTier === fusionTier &&
        ref.level === currentLevel
      ) {
        updatedRemaining -= 1;
        return { ...ref, level: newLevel };
      }
      return ref;
    });
    return { ...deck, cards: nextCards };
  });

  return {
    ok: true,
    cost,
    nextSave: {
      ...save,
      sp: save.sp - cost,
      inventory: nextInventory,
      decks: nextDecks,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Wertet einen Commander um 1 Level auf (Lv 1–10) und synchronisiert deck.commanderLevel
 * über alle Decks hinweg.
 */
export function applyCommanderUpgrade(
  save: SaveDataV1,
  commanderId: string,
  catalogById: Readonly<Record<string, CardDefinition>>
): { ok: true; nextSave: SaveDataV1; cost: number } | { ok: false; reason: string } {
  const loc = save.settings.locale;
  const def = catalogById[commanderId];
  const progress = save.commanders[commanderId];
  if (!def || def.type !== 'commander' || !progress) {
    return { ok: false, reason: translate(loc, 'errors.commanderNotOwned') };
  }
  const cost = getCommanderUpgradeCost(progress.level);
  if (cost === null) {
    return { ok: false, reason: translate(loc, 'errors.commanderMaxLevel') };
  }
  if (save.sp < cost) {
    return { ok: false, reason: translate(loc, 'errors.notEnoughSp', { cost, sp: save.sp }) };
  }

  const nextLevel = progress.level + 1;
  const nextCommanders = {
    ...save.commanders,
    [commanderId]: { level: nextLevel },
  };
  const nextDecks = save.decks.map((deck) =>
    deck.commanderId === commanderId ? { ...deck, commanderLevel: nextLevel } : deck
  );

  return {
    ok: true,
    cost,
    nextSave: {
      ...save,
      sp: save.sp - cost,
      commanders: nextCommanders,
      decks: nextDecks,
      updatedAt: new Date().toISOString(),
    },
  };
}

const deckExportSchema = z.object({
  v: z.literal(1).optional(),
  name: z.string().min(1).max(40),
  commanderId: z.string().min(1),
  commanderLevel: z.number().int().min(1).max(10).optional(),
  cards: z.array(deckCardRefSchema),
});

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function exportDeckCode(deck: DeckDefinition): string {
  const payload = {
    v: 1,
    name: deck.name,
    commanderId: deck.commanderId,
    commanderLevel: deck.commanderLevel,
    cards: deck.cards,
  };
  return toBase64Utf8(JSON.stringify(payload));
}

export function importDeckCode(
  raw: string,
  save: SaveDataV1,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry,
  newDeckId = `deck_${Date.now()}`
): { ok: true; deck: DeckDefinition } | { ok: false; errors: string[] } {
  const loc = save.settings.locale;
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, errors: [translate(loc, 'errors.deckImportEmpty')] };
  }

  let decoded = trimmed;
  if (!trimmed.startsWith('{')) {
    try {
      decoded = fromBase64Utf8(trimmed);
    } catch {
      return { ok: false, errors: [translate(loc, 'errors.deckImportBase64')] };
    }
  }

  let json: unknown;
  try {
    json = JSON.parse(decoded);
  } catch {
    return { ok: false, errors: [translate(loc, 'errors.deckImportJson')] };
  }

  const parsed = deckExportSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) =>
        translate(loc, 'errors.deckImportFormat', {
          path: i.path.join('.') || 'root',
          message: i.message,
        })
      ),
    };
  }

  const data = parsed.data;
  const cmdProgress = save.commanders[data.commanderId];
  const candidate: DeckDefinition = {
    id: newDeckId,
    name: data.name,
    commanderId: data.commanderId,
    commanderLevel: cmdProgress?.level ?? data.commanderLevel ?? 1,
    cards: data.cards,
  };

  const validation = validateDeck(
    candidate,
    save.inventory,
    save.commanders,
    catalogById,
    config,
    registry
  );
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors.map((e) => `${e.cardId}: ${formatValidationError(e, loc)}`),
    };
  }

  return { ok: true, deck: candidate };
}

// ---------------------------------------------------------------------------
// Phase 6A: Dual-/Quad-Fusion, Manuelles & Überschuss-Salvage, Direkt-Crafting
// ---------------------------------------------------------------------------

export interface FusionAffectedDeck {
  deckId: string;
  deckName: string;
  dropsBelowTen: boolean;
}

export function getMaxDeckUsage(
  decks: readonly DeckDefinition[],
  definitionId: string,
  fusionTier: FusionTier,
  level: number
): { maxUsed: number; deckNames: string[] } {
  let maxUsed = 0;
  const deckNames: string[] = [];
  for (const deck of decks) {
    const used = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === fusionTier && r.level === level
    ).length;
    if (used > 0) deckNames.push(deck.name);
    if (used > maxUsed) maxUsed = used;
  }
  return { maxUsed, deckNames };
}

export function getAffectedDecksByFusion(
  save: SaveDataV1,
  definitionId: string,
  oldTier: 'single' | 'dual',
  maxLevel: number
): FusionAffectedDeck[] {
  const ownedOld = getInventoryCount(save.inventory, definitionId, oldTier, maxLevel);
  const remainingOld = Math.max(0, ownedOld - 2);
  const affected: FusionAffectedDeck[] = [];
  for (const deck of save.decks) {
    const usedOld = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === oldTier && r.level === maxLevel
    ).length;
    if (usedOld <= 0) continue;
    const deficit = Math.max(0, usedOld - remainingOld);
    if (deficit > 0) {
      affected.push({
        deckId: deck.id,
        deckName: deck.name,
        dropsBelowTen: deficit >= 2 && deck.cards.length === 10,
      });
    }
  }
  return affected;
}

export function canFuseCard(
  save: SaveDataV1,
  definitionId: string,
  oldTier: 'single' | 'dual',
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
):
  | { ok: true; nextTier: 'dual' | 'quad'; maxLevel: number; affectedDecks: FusionAffectedDeck[] }
  | { ok: false; reason: string } {
  const loc = save.settings.locale;
  const card = catalogById[definitionId];
  if (!card || card.type === 'commander' || card.tokenOnly === true) {
    return { ok: false, reason: translate(loc, 'errors.cardNotFusable') };
  }
  const maxLevel = MAX_LEVEL_BY_RARITY[card.rarity];
  const owned = getInventoryCount(save.inventory, definitionId, oldTier, maxLevel);
  if (owned < 2) {
    return {
      ok: false,
      reason: translate(loc, 'errors.fuseNeedTwo', {
        name: getCardName(card.id, card.name, loc),
        tier: oldTier,
        level: maxLevel,
        owned,
      }),
    };
  }
  const nextTier: 'dual' | 'quad' = oldTier === 'single' ? 'dual' : 'quad';
  let sim = addCardToInventory(save.inventory, definitionId, oldTier, maxLevel, -2);
  sim = addCardToInventory(sim, definitionId, nextTier, 1, 1);
  if (getDeckableCardCapacity(sim, catalogById, config, registry) < 10) {
    return {
      ok: false,
      reason: translate(loc, 'errors.antiSoftlockFusion'),
    };
  }
  return {
    ok: true,
    nextTier,
    maxLevel,
    affectedDecks: getAffectedDecksByFusion(save, definitionId, oldTier, maxLevel),
  };
}

/**
 * Fusioniert 2× (oldTier Max-Lv) -> 1× (nextTier L1) für 0 Gold / 0 SP
 * und synchronisiert alle betroffenen DeckCardRefs atomar gemäß docs/12 §7.2.
 */
export function applyCardFusion(
  save: SaveDataV1,
  definitionId: string,
  oldTier: 'single' | 'dual',
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { ok: true; nextSave: SaveDataV1; nextTier: 'dual' | 'quad' } | { ok: false; reason: string } {
  const check = canFuseCard(save, definitionId, oldTier, catalogById, config, registry);
  if (!check.ok) return check;

  const { nextTier, maxLevel } = check;
  let nextInventory = addCardToInventory(save.inventory, definitionId, oldTier, maxLevel, -2);
  nextInventory = addCardToInventory(nextInventory, definitionId, nextTier, 1, 1);

  const remainingOld = getInventoryCount(nextInventory, definitionId, oldTier, maxLevel);
  const newCount = getInventoryCount(nextInventory, definitionId, nextTier, 1);

  const nextDecks: DeckDefinition[] = save.decks.map((deck) => {
    const usedOld = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === oldTier && r.level === maxLevel
    ).length;
    if (usedOld <= 0) return deck;
    const usedNew = deck.cards.filter(
      (r) => r.definitionId === definitionId && r.fusionTier === nextTier && r.level === 1
    ).length;

    const deficit = Math.max(0, usedOld - remainingOld);
    const nextCards: DeckCardRef[] = [];

    if (deficit >= 2) {
      let replaced = false;
      let toDrop = deficit - 1;
      for (const ref of deck.cards) {
        const match =
          ref.definitionId === definitionId &&
          ref.fusionTier === oldTier &&
          ref.level === maxLevel;
        if (match && !replaced) {
          replaced = true;
          nextCards.push({ definitionId, fusionTier: nextTier, level: 1 });
        } else if (match && toDrop > 0) {
          toDrop -= 1;
        } else {
          nextCards.push(ref);
        }
      }
      return { ...deck, cards: nextCards };
    }

    const shouldUpgrade = deficit === 1 || (deficit === 0 && usedNew < newCount);
    let replaced = !shouldUpgrade;
    for (const ref of deck.cards) {
      const match =
        ref.definitionId === definitionId &&
        ref.fusionTier === oldTier &&
        ref.level === maxLevel;
      if (match && !replaced) {
        replaced = true;
        nextCards.push({ definitionId, fusionTier: nextTier, level: 1 });
      } else {
        nextCards.push(ref);
      }
    }
    return { ...deck, cards: nextCards };
  });

  return {
    ok: true,
    nextTier,
    nextSave: {
      ...save,
      inventory: nextInventory,
      decks: nextDecks,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function canSalvageCard(
  save: SaveDataV1,
  definitionId: string,
  fusionTier: FusionTier,
  level: number,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { ok: true; spGain: number; requiresConfirm: boolean } | { ok: false; reason: string } {
  const loc = save.settings.locale;
  const card = catalogById[definitionId];
  if (!card || card.type === 'commander' || card.tokenOnly === true) {
    return { ok: false, reason: translate(loc, 'errors.cardNotSalvageable') };
  }
  if (save.favoriteCardIds.includes(definitionId)) {
    return { ok: false, reason: translate(loc, 'errors.salvageFavoriteProtected') };
  }
  const owned = getInventoryCount(save.inventory, definitionId, fusionTier, level);
  if (owned < 1) {
    return { ok: false, reason: translate(loc, 'errors.noCopyOwned') };
  }
  const usage = getMaxDeckUsage(save.decks, definitionId, fusionTier, level);
  if (owned - 1 < usage.maxUsed) {
    return {
      ok: false,
      reason: translate(loc, 'errors.salvageInUse', { decks: usage.deckNames.join(', ') }),
    };
  }
  const sim = addCardToInventory(save.inventory, definitionId, fusionTier, level, -1);
  if (getDeckableCardCapacity(sim, catalogById, config, registry) < 10) {
    return {
      ok: false,
      reason: translate(loc, 'errors.antiSoftlockSalvage'),
    };
  }
  const spGain = getSalvageValue(card.rarity, fusionTier, level);
  const requiresConfirm =
    card.rarity === 'epic' || card.rarity === 'legendary' || fusionTier !== 'single';
  return { ok: true, spGain, requiresConfirm };
}

export function applyCardSalvage(
  save: SaveDataV1,
  definitionId: string,
  fusionTier: FusionTier,
  level: number,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { ok: true; nextSave: SaveDataV1; spGain: number } | { ok: false; reason: string } {
  const check = canSalvageCard(save, definitionId, fusionTier, level, catalogById, config, registry);
  if (!check.ok) return check;
  const nextInventory = addCardToInventory(save.inventory, definitionId, fusionTier, level, -1);
  return {
    ok: true,
    spGain: check.spGain,
    nextSave: {
      ...save,
      sp: save.sp + check.spGain,
      inventory: nextInventory,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function applySurplusSalvage(
  save: SaveDataV1,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { nextSave: SaveDataV1; salvagedCount: number; totalSpGain: number } {
  let current = save;
  let salvagedCount = 0;
  let totalSpGain = 0;

  const singleL1Ids = [
    ...new Set(
      save.inventory
        .filter((e) => e.fusionTier === 'single' && e.level === 1 && e.count > 0)
        .map((e) => e.definitionId)
    ),
  ];

  for (const defId of singleL1Ids) {
    if (current.favoriteCardIds.includes(defId)) continue;
    const def = catalogById[defId];
    if (!def || def.type === 'commander' || def.tokenOnly === true) continue;
    const cap = AUTO_SALVAGE_CAP[def.rarity];
    while (
      getTotalBaseCopiesOwned(defId, current.inventory) > cap &&
      getInventoryCount(current.inventory, defId, 'single', 1) > 0
    ) {
      const res = applyCardSalvage(current, defId, 'single', 1, catalogById, config, registry);
      if (!res.ok) break;
      current = res.nextSave;
      salvagedCount += 1;
      totalSpGain += res.spGain;
    }
  }

  return { nextSave: current, salvagedCount, totalSpGain };
}

export function canCraftCard(
  save: SaveDataV1,
  definitionId: string,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { ok: true; cost: number } | { ok: false; reason: string } {
  const loc = save.settings.locale;
  const card = catalogById[definitionId];
  if (!card || (card.type !== 'commander' && card.tokenOnly === true)) {
    return { ok: false, reason: translate(loc, 'errors.unknownOrNonCraftable') };
  }
  if (!isCardUnlocked(card, catalogById, config, registry)) {
    return { ok: false, reason: translate(loc, 'errors.cardLockedInWave') };
  }
  if (card.type === 'commander') {
    if (save.commanders[definitionId]) {
      return { ok: false, reason: translate(loc, 'errors.commanderAlreadyOwned') };
    }
    const cost = COMMANDER_UNLOCK_SP_COST;
    if (save.sp < cost) {
      return { ok: false, reason: translate(loc, 'errors.notEnoughSp', { cost, sp: save.sp }) };
    }
    return { ok: true, cost };
  }
  const totalBase = getTotalBaseCopiesOwned(definitionId, save.inventory);
  const cap = AUTO_SALVAGE_CAP[card.rarity];
  if (totalBase >= cap) {
    return { ok: false, reason: translate(loc, 'errors.autoSalvageCapReached', { cap }) };
  }
  const cost = CRAFT_COSTS[card.rarity];
  if (save.sp < cost) {
    return { ok: false, reason: translate(loc, 'errors.notEnoughSp', { cost, sp: save.sp }) };
  }
  return { ok: true, cost };
}

export function applyCardCraft(
  save: SaveDataV1,
  definitionId: string,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): { ok: true; nextSave: SaveDataV1; cost: number } | { ok: false; reason: string } {
  const check = canCraftCard(save, definitionId, catalogById, config, registry);
  if (!check.ok) return check;
  const card = catalogById[definitionId]!;
  if (card.type === 'commander') {
    return {
      ok: true,
      cost: check.cost,
      nextSave: {
        ...save,
        sp: save.sp - check.cost,
        commanders: { ...save.commanders, [definitionId]: { level: 1 } },
        updatedAt: new Date().toISOString(),
      },
    };
  }
  return {
    ok: true,
    cost: check.cost,
    nextSave: {
      ...save,
      sp: save.sp - check.cost,
      inventory: addCardToInventory(save.inventory, definitionId, 'single', 1, 1),
      updatedAt: new Date().toISOString(),
    },
  };
}

export type ZeroRewardReason =
  | 'early_surrender'
  | 'training_mode'
  | 'campaign_repeat_limit'
  | 'pvp_rematch_loss';

export interface MatchRewardSummary {
  gold: number;
  sp: number;
  isFirstClear: boolean;
  cardDropId: string | null;
  cardDropAutoSalvagedSp: number | null;
  unlockedCommanderId: string | null;
  commanderDuplicateSp: number;
  zeroRewardReason?: ZeroRewardReason | undefined;
}

/**
 * Rechnet ein Kampagnen-Match gemäß docs/11 §7 ab:
 * Erstabschluss-Rewards + Karten-Drops + Commander-Freischaltung (bzw. 150 SP Duplikat-Ersatz);
 * Wiederholungen gewähren max. CAMPAIGN_DAILY_REPEAT_LIMIT (3) reguläre Belohnungen pro Tag.
 */
export function applyCampaignMissionResult(
  save: SaveDataV1,
  params: {
    mission: CampaignMission;
    outcome: 'win' | 'loss' | 'draw';
    endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
  },
  catalogById: Readonly<Record<string, CardDefinition>>,
  todayDate = new Date().toISOString().slice(0, 10)
): { nextSave: SaveDataV1; reward: MatchRewardSummary } {
  const { mission, outcome, endReason, playerPlayedTurns } = params;
  const alreadyCompleted = save.campaignProgress.completedMissionIds.includes(mission.id);

  if (outcome !== 'win' || alreadyCompleted) {
    const base = getMatchReward({ outcome, endReason, playerPlayedTurns });
    const isEarlySurrender =
      endReason === 'surrender' && playerPlayedTurns < 3 && base.gold === 0 && base.sp === 0;

    if (alreadyCompleted) {
      const prevDate = save.campaignProgress.dailyRepeatsDate ?? '';
      const prevCount = prevDate === todayDate ? (save.campaignProgress.dailyRepeatsCount ?? 0) : 0;
      const limitReached = prevCount >= CAMPAIGN_DAILY_REPEAT_LIMIT;
      const grantsRepeatReward = !limitReached && (base.gold > 0 || base.sp > 0);
      const gold = grantsRepeatReward ? base.gold : 0;
      const sp = grantsRepeatReward ? base.sp : 0;
      const zeroRewardReason: ZeroRewardReason | undefined = isEarlySurrender
        ? 'early_surrender'
        : limitReached
          ? 'campaign_repeat_limit'
          : undefined;

      return {
        reward: {
          gold,
          sp,
          isFirstClear: false,
          cardDropId: null,
          cardDropAutoSalvagedSp: null,
          unlockedCommanderId: null,
          commanderDuplicateSp: 0,
          ...(zeroRewardReason ? { zeroRewardReason } : {}),
        },
        nextSave: {
          ...save,
          gold: save.gold + gold,
          sp: save.sp + sp,
          campaignProgress: {
            ...save.campaignProgress,
            dailyRepeatsDate: todayDate,
            dailyRepeatsCount: grantsRepeatReward ? prevCount + 1 : prevCount,
          },
          stats: {
            matchesPlayed: save.stats.matchesPlayed + 1,
            matchesWon: save.stats.matchesWon + (outcome === 'win' ? 1 : 0),
          },
          updatedAt: new Date().toISOString(),
        },
      };
    }

    return {
      reward: {
        gold: base.gold,
        sp: base.sp,
        isFirstClear: false,
        cardDropId: null,
        cardDropAutoSalvagedSp: null,
        unlockedCommanderId: null,
        commanderDuplicateSp: 0,
        ...(isEarlySurrender ? { zeroRewardReason: 'early_surrender' as const } : {}),
      },
      nextSave: {
        ...save,
        gold: save.gold + base.gold,
        sp: save.sp + base.sp,
        stats: {
          matchesPlayed: save.stats.matchesPlayed + 1,
          matchesWon: save.stats.matchesWon + 0,
        },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  let nextInventory = save.inventory;
  let nextCommanders = save.commanders;
  let extraSp = 0;
  let cardDropId: string | null = null;
  let cardDropAutoSalvagedSp: number | null = null;
  let unlockedCommanderId: string | null = null;
  let commanderDuplicateSp = 0;

  if (mission.firstClearReward.cardDropId) {
    const dropDef = catalogById[mission.firstClearReward.cardDropId];
    if (dropDef && dropDef.type !== 'commander') {
      cardDropId = dropDef.id;
      const cap = AUTO_SALVAGE_CAP[dropDef.rarity];
      if (getTotalBaseCopiesOwned(dropDef.id, nextInventory) >= cap) {
        const autoSp = BASE_SALVAGE[dropDef.rarity];
        extraSp += autoSp;
        cardDropAutoSalvagedSp = autoSp;
      } else {
        nextInventory = addCardToInventory(nextInventory, dropDef.id, 'single', 1, 1);
      }
    }
  }

  if (mission.firstClearReward.commanderUnlockId) {
    const cmdId = mission.firstClearReward.commanderUnlockId;
    if (nextCommanders[cmdId]) {
      extraSp += COMMANDER_DUPLICATE_COMPENSATION_SP;
      commanderDuplicateSp = COMMANDER_DUPLICATE_COMPENSATION_SP;
    } else {
      nextCommanders = { ...nextCommanders, [cmdId]: { level: 1 } };
      unlockedCommanderId = cmdId;
    }
  }

  const totalGold = mission.firstClearReward.gold;
  const totalSp = mission.firstClearReward.sp + extraSp;

  return {
    reward: {
      gold: totalGold,
      sp: totalSp,
      isFirstClear: true,
      cardDropId,
      cardDropAutoSalvagedSp,
      unlockedCommanderId,
      commanderDuplicateSp,
    },
    nextSave: {
      ...save,
      gold: save.gold + totalGold,
      sp: save.sp + totalSp,
      commanders: nextCommanders,
      inventory: nextInventory,
      campaignProgress: {
        ...save.campaignProgress,
        completedMissionIds: [...save.campaignProgress.completedMissionIds, mission.id],
      },
      stats: {
        matchesPlayed: save.stats.matchesPlayed + 1,
        matchesWon: save.stats.matchesWon + 1,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}
