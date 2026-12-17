import { create } from 'zustand';
import { CAMPAIGN_CHAPTERS, type CampaignMission } from '@/data/campaign';
import { CARD_CATALOG_BY_ID, MAIN_CARDS } from '@/data/cards';
import {
  AUTO_SALVAGE_CAP,
  BASE_SALVAGE,
  BOOSTER_COST_GOLD,
  getMatchReward,
  getTotalBaseCopiesOwned,
  rollBoosterPack,
} from '@/data/economy';
import { FACTIONS } from '@/data/factions';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { TUTORIAL_DEMO_SKILLS } from '@/data/tutorial';
import { createSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type {
  DeckCardRef,
  DeckDefinition,
  FactionId,
  FusionTier,
  MainCardDefinition,
  SkillId,
} from '@/engine/types';
import { isCardUnlocked } from '@/engine/validation';
import { getCardName, translate } from '@/i18n';
import {
  addCardToInventory,
  applyCampaignMissionResult,
  applyCardCraft,
  applyCardFusion,
  applyCardSalvage,
  applyCardUpgrade,
  applyCommanderUpgrade,
  applyRegionChestClaim,
  applySurplusSalvage,
  applyTowerFloorResult,
  createInitialSaveData,
  getInventoryCount,
  importDeckCode,
  MAX_DECK_SLOTS,
  parseSaveData,
  SAVE_STORAGE_KEY,
  startTowerRunOnSave,
  type MatchRewardSummary,
  type PityState,
  type PlayerProfileMeta,
  type RegionChestClaimResult,
  type SaveDataV1,
  type SaveSettings,
  type TowerFloorOutcomeSummary,
  type ZeroRewardReason,
} from './saveSchema';

export interface BoosterPullItem {
  card: MainCardDefinition;
  autoSalvagedSp: number | null;
}

const registry = createRegistry();

function persistSave(save: SaveDataV1): SaveDataV1 {
  const stamped: SaveDataV1 = { ...save, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    /* ignore storage quota errors */
  }
  return stamped;
}

function loadOrCreateSave(): SaveDataV1 {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) {
      const parsed = parseSaveData(raw);
      if (parsed.ok) return parsed.data;
    }
  } catch {
    /* ignore storage errors */
  }
  return persistSave(createInitialSaveData());
}

export interface PlayerStore {
  save: SaveDataV1;
  claimStarterPack(): void;
  setActiveDeck(deckId: string): void;
  createDeck(name?: string): { ok: true; deckId: string } | { ok: false; reason: string };
  duplicateDeck(deckId: string): { ok: true; deckId: string } | { ok: false; reason: string };
  renameDeck(deckId: string, name: string): void;
  deleteDeck(deckId: string): boolean;
  setDeckCommander(deckId: string, commanderId: string): void;
  applyDeckDefinition(deckId: string, nextDeck: DeckDefinition): void;
  addCardToDeck(deckId: string, ref: DeckCardRef): { ok: true } | { ok: false; error: string };
  removeCardFromDeck(deckId: string, slotIndex: number): void;
  importDeck(rawCode: string): { ok: true; deckId: string } | { ok: false; errors: string[] };
  upgradeCard(
    definitionId: string,
    fusionTier: FusionTier,
    level: number
  ): { ok: true; cost: number } | { ok: false; reason: string };
  upgradeCommander(commanderId: string): { ok: true; cost: number } | { ok: false; reason: string };
  fuseCard(
    definitionId: string,
    oldTier: 'single' | 'dual'
  ): { ok: true; nextTier: 'dual' | 'quad' } | { ok: false; reason: string };
  salvageCard(
    definitionId: string,
    fusionTier: FusionTier,
    level: number
  ): { ok: true; spGain: number } | { ok: false; reason: string };
  salvageSurplus(): { salvagedCount: number; totalSpGain: number };
  craftCard(definitionId: string): { ok: true; cost: number } | { ok: false; reason: string };
  openBooster(options?: {
    faction?: FactionId;
    seed?: number;
    count?: 1 | 5;
  }):
    | {
        ok: true;
        cards: MainCardDefinition[];
        pulls: BoosterPullItem[];
        nextPity: PityState;
        totalAutoSalvagedSp: number;
      }
    | { ok: false; reason: string };
  openStandardBooster(
    seed?: number
  ):
    | {
        ok: true;
        cards: MainCardDefinition[];
        pulls: BoosterPullItem[];
        nextPity: PityState;
        totalAutoSalvagedSp: number;
      }
    | { ok: false; reason: string };
  recordMatchResult(params: {
    outcome: 'win' | 'loss' | 'draw';
    endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
    bonusGold?: number;
    bonusSp?: number;
    suppressReward?: boolean;
    zeroRewardReason?: ZeroRewardReason;
  }): MatchRewardSummary;
  recordCampaignResult(params: {
    mission: CampaignMission;
    outcome: 'win' | 'loss' | 'draw';
    endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender';
    playerPlayedTurns: number;
    playerCommanderHp?: number;
    playerCommanderMaxHp?: number;
    playerUnitsLost?: number;
  }): MatchRewardSummary;
  claimRegionChest(
    chapterId: string,
    starThreshold: 8 | 16 | 22
  ): { ok: true; result: RegionChestClaimResult } | { ok: false; reason: string };
  startTowerRun(
    checkpointFloor: number,
    deckId: string
  ): { ok: true } | { ok: false; reason: string };
  updateTowerDeck(cards: readonly DeckCardRef[]): void;
  recordTowerFloorResult(params: {
    outcome: 'win' | 'loss' | 'draw';
    remainingCommanderHp: number;
    defeatedPlayerCards: readonly DeckCardRef[];
  }): TowerFloorOutcomeSummary;
  abandonTowerRun(): void;
  updateSettings(patch: Partial<SaveSettings>): void;
  toggleFavoriteCard(definitionId: string): boolean;
  updateProfile(patch: Partial<PlayerProfileMeta>): void;
  startTutorial(profile: Pick<PlayerProfileMeta, 'displayName' | 'avatarId'>): void;
  skipTutorial(profile: Pick<PlayerProfileMeta, 'displayName' | 'avatarId'>): void;
  endTutorial(): void;
  markHintSeen(hintId: string): void;
  markSkillsSeen(skillIds: readonly SkillId[]): void;
  selectTutorialUpgradeCard(definitionId: string): void;
  completeTutorialStep(step: 1 | 2 | 3 | 4): BoosterPullItem[] | null;
  swapDeckCard(
    deckId: string,
    slotIndex: number,
    ref: DeckCardRef
  ): { ok: true } | { ok: false; reason: string };
  dismissPwaHint(): void;
  exportSaveJson(): string;
  importSaveJson(raw: string): { ok: true } | { ok: false; error: string };
  resetSave(): void;
}

export const usePlayerStore = create<PlayerStore>((set, get) => {
  const commit = (next: SaveDataV1): void => {
    set({ save: persistSave(next) });
  };

  return {
    save: loadOrCreateSave(),

    claimStarterPack() {
      const { save } = get();
      if (save.starterPackClaimed) return;
      commit({ ...save, starterPackClaimed: true });
    },

    startTutorial(profile) {
      const { save } = get();
      const unlockedAvatarIds = save.profile.unlockedAvatarIds.includes(profile.avatarId)
        ? save.profile.unlockedAvatarIds
        : [...save.profile.unlockedAvatarIds, profile.avatarId];
      const ownedCmd = save.commanders[profile.avatarId];
      const decks = ownedCmd
        ? save.decks.map((d) =>
            d.id === save.activeDeckId
              ? { ...d, commanderId: profile.avatarId, commanderLevel: ownedCmd.level }
              : d
          )
        : save.decks;
      commit({
        ...save,
        starterPackClaimed: true,
        decks,
        profile: { ...save.profile, ...profile, unlockedAvatarIds },
        tutorial: {
          ...save.tutorial,
          started: true,
          skipped: false,
          completedStep: 0,
        },
      });
    },

    skipTutorial(profile) {
      const { save } = get();
      const unlockedAvatarIds = save.profile.unlockedAvatarIds.includes(profile.avatarId)
        ? save.profile.unlockedAvatarIds
        : [...save.profile.unlockedAvatarIds, profile.avatarId];
      const ownedCmd = save.commanders[profile.avatarId];
      const decks = ownedCmd
        ? save.decks.map((d) =>
            d.id === save.activeDeckId
              ? { ...d, commanderId: profile.avatarId, commanderLevel: ownedCmd.level }
              : d
          )
        : save.decks;
      commit({
        ...save,
        starterPackClaimed: true,
        decks,
        profile: { ...save.profile, ...profile, unlockedAvatarIds },
        tutorial: {
          ...save.tutorial,
          completedStep: 4,
          skipped: true,
          started: true,
        },
      });
    },

    endTutorial() {
      const { save } = get();
      commit({
        ...save,
        starterPackClaimed: true,
        tutorial: {
          ...save.tutorial,
          started: true,
          completedStep: 4,
          skipped: true,
        },
      });
    },

    markHintSeen(hintId) {
      const { save } = get();
      if (save.tutorial.seenHints.includes(hintId)) return;
      commit({
        ...save,
        tutorial: {
          ...save.tutorial,
          seenHints: [...save.tutorial.seenHints, hintId],
        },
      });
    },

    markSkillsSeen(skillIds) {
      const { save } = get();
      const missing = skillIds.filter((id) => !save.tutorial.seenSkillIds.includes(id));
      if (missing.length === 0) return;
      commit({
        ...save,
        tutorial: {
          ...save.tutorial,
          seenSkillIds: [...save.tutorial.seenSkillIds, ...missing],
        },
      });
    },

    selectTutorialUpgradeCard(definitionId) {
      const { save } = get();
      const activeDeck =
        save.decks.find((deck) => deck.id === save.activeDeckId) ?? save.decks[0]!;
      const isAvailable = activeDeck.cards.some(
        (card) =>
          card.definitionId === definitionId &&
          card.fusionTier === 'single' &&
          card.level === 1 &&
          getInventoryCount(save.inventory, card.definitionId, 'single', 1) > 0
      );
      if (!isAvailable) return;
      commit({
        ...save,
        tutorial: { ...save.tutorial, selectedUpgradeCardId: definitionId },
      });
    },

    completeTutorialStep(step) {
      const { save } = get();
      if (
        !save.tutorial.started ||
        save.tutorial.skipped ||
        step !== save.tutorial.completedStep + 1
      ) {
        return null;
      }

      let gold = save.gold;
      let sp = save.sp;
      let inventory = save.inventory;
      let pity = save.pity;
      let seenSkillIds = save.tutorial.seenSkillIds;
      let pulls: BoosterPullItem[] = [];

      if (step === 1) {
        gold += 50;
        sp += 20;
        seenSkillIds = [...new Set([...seenSkillIds, ...TUTORIAL_DEMO_SKILLS])];
      }
      if (step === 2) {
        const pool = MAIN_CARDS.filter((card) =>
          isCardUnlocked(card, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)
        );
        const rolled = rollBoosterPack({
          pool,
          pity: save.pity,
          rng: { rngState: createSeed('beastfront-prolog-starter-booster-v1') },
        });
        pity = rolled.nextPity;
        pulls = rolled.cards.map((card) => {
          if (getTotalBaseCopiesOwned(card.id, inventory) >= AUTO_SALVAGE_CAP[card.rarity]) {
            const autoSalvagedSp = BASE_SALVAGE[card.rarity];
            sp += autoSalvagedSp;
            return { card, autoSalvagedSp };
          }
          inventory = addCardToInventory(inventory, card.id, 'single', 1, 1);
          return { card, autoSalvagedSp: null };
        });
      }
      if (step === 3) {
        gold += 50;
      }

      commit({
        ...save,
        gold,
        sp,
        inventory,
        pity,
        tutorial: {
          ...save.tutorial,
          completedStep: step,
          seenSkillIds,
        },
      });
      return pulls;
    },

    setActiveDeck(deckId) {
      const { save } = get();
      if (!save.decks.some((d) => d.id === deckId)) return;
      commit({ ...save, activeDeckId: deckId });
    },

    createDeck(name) {
      const { save } = get();
      const loc = save.settings.locale;
      if (save.decks.length >= MAX_DECK_SLOTS) {
        return { ok: false, reason: translate(loc, 'errors.maxDecksReached', { max: MAX_DECK_SLOTS }) };
      }
      const active = save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
      const id = `deck_${Date.now()}_${save.decks.length + 1}`;
      const newDeck: DeckDefinition = {
        id,
        name: name?.trim() || translate(loc, 'deckbuilder.defaultDeckName', { index: save.decks.length + 1 }),
        commanderId: active.commanderId,
        commanderLevel: save.commanders[active.commanderId]?.level ?? active.commanderLevel,
        cards: [],
      };
      commit({ ...save, decks: [...save.decks, newDeck], activeDeckId: id });
      return { ok: true, deckId: id };
    },

    duplicateDeck(deckId) {
      const { save } = get();
      const loc = save.settings.locale;
      if (save.decks.length >= MAX_DECK_SLOTS) {
        return { ok: false, reason: translate(loc, 'errors.maxDecksReached', { max: MAX_DECK_SLOTS }) };
      }
      const src = save.decks.find((d) => d.id === deckId);
      if (!src) return { ok: false, reason: translate(loc, 'errors.deckNotFound') };
      const id = `deck_${Date.now()}_${save.decks.length + 1}`;
      const copySuffix = loc === 'en' ? '(Copy)' : '(Kopie)';
      const copy: DeckDefinition = {
        ...structuredClone(src),
        id,
        name: `${src.name} ${copySuffix}`.slice(0, 40),
      };
      commit({ ...save, decks: [...save.decks, copy], activeDeckId: id });
      return { ok: true, deckId: id };
    },

    renameDeck(deckId, name) {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return;
      const { save } = get();
      commit({
        ...save,
        decks: save.decks.map((d) => (d.id === deckId ? { ...d, name: trimmed } : d)),
      });
    },

    deleteDeck(deckId) {
      const { save } = get();
      if (save.decks.length <= 1) return false;
      const remaining = save.decks.filter((d) => d.id !== deckId);
      if (remaining.length === save.decks.length) return false;
      const activeDeckId =
        save.activeDeckId === deckId ? remaining[0]!.id : save.activeDeckId;
      commit({ ...save, decks: remaining, activeDeckId });
      return true;
    },

    setDeckCommander(deckId, commanderId) {
      const { save } = get();
      const cmd = save.commanders[commanderId];
      if (!cmd) return;
      commit({
        ...save,
        decks: save.decks.map((d) =>
          d.id === deckId ? { ...d, commanderId, commanderLevel: cmd.level } : d
        ),
      });
    },

    applyDeckDefinition(deckId, nextDeck) {
      const { save } = get();
      commit({
        ...save,
        tutorial:
          save.tutorial.started && !save.tutorial.deckEdited
            ? { ...save.tutorial, deckEdited: true }
            : save.tutorial,
        decks: save.decks.map((d) =>
          d.id === deckId
            ? {
                ...d,
                commanderId: nextDeck.commanderId,
                commanderLevel: nextDeck.commanderLevel,
                cards: nextDeck.cards.map((c) => ({ ...c })),
              }
            : d
        ),
      });
    },

    addCardToDeck(deckId, ref) {
      const { save } = get();
      const loc = save.settings.locale;
      const deck = save.decks.find((d) => d.id === deckId);
      if (!deck) return { ok: false, error: translate(loc, 'errors.deckNotFound') };
      if (deck.cards.length >= 10) return { ok: false, error: translate(loc, 'errors.deckFull') };
      const def = CARD_CATALOG_BY_ID[ref.definitionId];
      if (!def || def.type === 'commander' || def.tokenOnly === true) {
        return { ok: false, error: translate(loc, 'errors.cardNotDeckable') };
      }
      if (!isCardUnlocked(def, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)) {
        return { ok: false, error: translate(loc, 'errors.cardLockedInWave') };
      }
      const limit = def.rarity === 'legendary' ? 1 : 2;
      const sameDefCount = deck.cards.filter((c) => c.definitionId === ref.definitionId).length;
      if (sameDefCount >= limit) {
        return {
          ok: false,
          error: translate(loc, 'errors.duplicateLimit', {
            limit,
            name: getCardName(def.id, def.name, loc),
          }),
        };
      }
      const usedExact = deck.cards.filter(
        (c) =>
          c.definitionId === ref.definitionId &&
          c.fusionTier === ref.fusionTier &&
          c.level === ref.level
      ).length;
      const owned = getInventoryCount(save.inventory, ref.definitionId, ref.fusionTier, ref.level);
      if (usedExact >= owned) {
        return { ok: false, error: translate(loc, 'errors.allCopiesInDeck') };
      }
      commit({
        ...save,
        tutorial:
          save.tutorial.started && !save.tutorial.deckEdited
            ? { ...save.tutorial, deckEdited: true }
            : save.tutorial,
        decks: save.decks.map((d) =>
          d.id === deckId ? { ...d, cards: [...d.cards, { ...ref }] } : d
        ),
      });
      return { ok: true };
    },

    removeCardFromDeck(deckId, slotIndex) {
      const { save } = get();
      commit({
        ...save,
        decks: save.decks.map((d) => {
          if (d.id !== deckId) return d;
          const cards = d.cards.filter((_, i) => i !== slotIndex);
          return { ...d, cards };
        }),
      });
    },

    importDeck(rawCode) {
      const { save } = get();
      const loc = save.settings.locale;
      if (save.decks.length >= MAX_DECK_SLOTS) {
        return { ok: false, errors: [translate(loc, 'errors.maxDeckSlotsReached', { max: MAX_DECK_SLOTS })] };
      }
      const res = importDeckCode(
        rawCode,
        save,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry,
        `deck_${Date.now()}_${save.decks.length + 1}`
      );
      if (!res.ok) return res;
      commit({
        ...save,
        decks: [...save.decks, res.deck],
        activeDeckId: res.deck.id,
      });
      return { ok: true, deckId: res.deck.id };
    },

    upgradeCard(definitionId, fusionTier, level) {
      const res = applyCardUpgrade(get().save, definitionId, fusionTier, level, CARD_CATALOG_BY_ID);
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, cost: res.cost };
    },

    upgradeCommander(commanderId) {
      const res = applyCommanderUpgrade(get().save, commanderId, CARD_CATALOG_BY_ID);
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, cost: res.cost };
    },

    fuseCard(definitionId, oldTier) {
      const res = applyCardFusion(
        get().save,
        definitionId,
        oldTier,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, nextTier: res.nextTier };
    },

    salvageCard(definitionId, fusionTier, level) {
      const res = applyCardSalvage(
        get().save,
        definitionId,
        fusionTier,
        level,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, spGain: res.spGain };
    },

    salvageSurplus() {
      const res = applySurplusSalvage(
        get().save,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (res.salvagedCount > 0) commit(res.nextSave);
      return { salvagedCount: res.salvagedCount, totalSpGain: res.totalSpGain };
    },

    craftCard(definitionId) {
      const res = applyCardCraft(
        get().save,
        definitionId,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, cost: res.cost };
    },

    openBooster(options = {}) {
      const { save } = get();
      const loc = save.settings.locale;
      const faction = options.faction;
      const packCount = options.count ?? 1;
      if (faction !== undefined) {
        if (FACTIONS[faction].isWildcard || !ACTIVE_RELEASE_CONFIG.enabledFactions.has(faction)) {
          return { ok: false, reason: translate(loc, 'errors.noFactionBooster') };
        }
      }
      const unitCost =
        faction !== undefined ? BOOSTER_COST_GOLD.faction : BOOSTER_COST_GOLD.standard;
      const totalCost = unitCost * packCount;
      if (save.gold < totalCost) {
        return { ok: false, reason: translate(loc, 'errors.notEnoughGold', { cost: totalCost }) };
      }
      const pool = MAIN_CARDS.filter(
        (c) =>
          isCardUnlocked(c, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry) &&
          (faction === undefined || c.faction === faction)
      );
      const rngSeed =
        options.seed !== undefined
          ? createSeed(options.seed)
          : createSeed(`${Date.now()}_${save.pity.packsSinceLegendary}_${save.gold}_${faction ?? 'std'}_${packCount}`);
      const rngBox = { rngState: rngSeed };

      let curPity = save.pity;
      let nextInventory = save.inventory;
      let spGain = 0;
      const cards: MainCardDefinition[] = [];
      const pulls: BoosterPullItem[] = [];

      for (let p = 0; p < packCount; p++) {
        const rolled = rollBoosterPack({
          pool,
          pity: curPity,
          rng: rngBox,
        });
        curPity = rolled.nextPity;
        for (const c of rolled.cards) {
          cards.push(c);
          const cap = AUTO_SALVAGE_CAP[c.rarity];
          if (getTotalBaseCopiesOwned(c.id, nextInventory) >= cap) {
            const autoSp = BASE_SALVAGE[c.rarity];
            spGain += autoSp;
            pulls.push({ card: c, autoSalvagedSp: autoSp });
          } else {
            nextInventory = addCardToInventory(nextInventory, c.id, 'single', 1, 1);
            pulls.push({ card: c, autoSalvagedSp: null });
          }
        }
      }

      commit({
        ...save,
        gold: save.gold - totalCost,
        sp: save.sp + spGain,
        pity: curPity,
        inventory: nextInventory,
      });
      return { ok: true, cards, pulls, nextPity: curPity, totalAutoSalvagedSp: spGain };
    },

    openStandardBooster(seed) {
      return get().openBooster(seed !== undefined ? { seed } : {});
    },

    recordMatchResult(params) {
      const { save } = get();
      const base = getMatchReward(params);
      const suppressed = params.suppressReward === true;
      const totalGold = suppressed ? 0 : base.gold + (params.bonusGold ?? 0);
      const totalSp = suppressed ? 0 : base.sp + (params.bonusSp ?? 0);
      const reason: ZeroRewardReason | undefined =
        totalGold === 0 && totalSp === 0
          ? params.zeroRewardReason ?? 'early_surrender'
          : undefined;
      commit({
        ...save,
        gold: save.gold + totalGold,
        sp: save.sp + totalSp,
        stats: {
          matchesPlayed: save.stats.matchesPlayed + 1,
          matchesWon: save.stats.matchesWon + (params.outcome === 'win' ? 1 : 0),
        },
      });
      return {
        gold: totalGold,
        sp: totalSp,
        isFirstClear: false,
        cardDropId: null,
        cardDropAutoSalvagedSp: null,
        unlockedCommanderId: null,
        commanderDuplicateSp: 0,
        ...(reason ? { zeroRewardReason: reason } : {}),
      };
    },

    recordCampaignResult(params) {
      const res = applyCampaignMissionResult(get().save, params, CARD_CATALOG_BY_ID);
      commit(res.nextSave);
      return res.reward;
    },

    claimRegionChest(chapterId, starThreshold) {
      const chapter = CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId);
      if (!chapter) return { ok: false, reason: 'Chapter not found' };
      const res = applyRegionChestClaim(
        get().save,
        chapter,
        starThreshold,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true, result: res.result };
    },

    startTowerRun(checkpointFloor, deckId) {
      const res = startTowerRunOnSave(
        get().save,
        checkpointFloor,
        deckId,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG
      );
      if (!res.ok) return res;
      commit(res.nextSave);
      return { ok: true };
    },

    updateTowerDeck(cards) {
      const { save } = get();
      if (!save.towerProgress.activeRun) return;
      commit({
        ...save,
        towerProgress: {
          ...save.towerProgress,
          activeRun: {
            ...save.towerProgress.activeRun,
            activeDeckCards: [...cards],
          },
        },
      });
    },

    recordTowerFloorResult(params) {
      const res = applyTowerFloorResult(
        get().save,
        params,
        CARD_CATALOG_BY_ID,
        ACTIVE_RELEASE_CONFIG,
        registry
      );
      commit(res.nextSave);
      return res.summary;
    },

    abandonTowerRun() {
      const { save } = get();
      if (!save.towerProgress.activeRun) return;
      commit({
        ...save,
        towerProgress: {
          ...save.towerProgress,
          activeRun: null,
        },
      });
    },

    updateSettings(patch) {
      const { save } = get();
      commit({
        ...save,
        settings: { ...save.settings, ...patch },
      });
    },

    toggleFavoriteCard(definitionId) {
      const { save } = get();
      const exists = save.favoriteCardIds.includes(definitionId);
      const next = exists
        ? save.favoriteCardIds.filter((id) => id !== definitionId)
        : [...save.favoriteCardIds, definitionId];
      commit({
        ...save,
        favoriteCardIds: next,
      });
      return !exists;
    },

    updateProfile(patch) {
      const { save } = get();
      commit({
        ...save,
        profile: { ...save.profile, ...patch },
      });
    },

    swapDeckCard(deckId, slotIndex, ref) {
      const { save } = get();
      const loc = save.settings.locale;
      const deck = save.decks.find((candidate) => candidate.id === deckId);
      if (!deck || !deck.cards[slotIndex]) {
        return { ok: false, reason: translate(loc, 'errors.deckNotFound') };
      }

      const def = CARD_CATALOG_BY_ID[ref.definitionId];
      if (!def || def.type === 'commander' || def.tokenOnly === true) {
        return { ok: false, reason: translate(loc, 'errors.cardNotDeckable') };
      }
      if (!isCardUnlocked(def, CARD_CATALOG_BY_ID, ACTIVE_RELEASE_CONFIG, registry)) {
        return { ok: false, reason: translate(loc, 'errors.cardLockedInWave') };
      }

      const remainingCards = deck.cards.filter((_, index) => index !== slotIndex);
      const limit = def.rarity === 'legendary' ? 1 : 2;
      if (remainingCards.filter((card) => card.definitionId === ref.definitionId).length >= limit) {
        return {
          ok: false,
          reason: translate(loc, 'errors.duplicateLimit', {
            limit,
            name: getCardName(def.id, def.name, loc),
          }),
        };
      }
      const usedExact = remainingCards.filter(
        (card) =>
          card.definitionId === ref.definitionId &&
          card.fusionTier === ref.fusionTier &&
          card.level === ref.level
      ).length;
      if (
        usedExact >= getInventoryCount(save.inventory, ref.definitionId, ref.fusionTier, ref.level)
      ) {
        return { ok: false, reason: translate(loc, 'errors.allCopiesInDeck') };
      }

      commit({
        ...save,
        tutorial:
          save.tutorial.started && !save.tutorial.deckEdited
            ? { ...save.tutorial, deckEdited: true }
            : save.tutorial,
        decks: save.decks.map((candidate) =>
          candidate.id === deckId
            ? {
                ...candidate,
                cards: candidate.cards.map((card, index) => (index === slotIndex ? { ...ref } : card)),
              }
            : candidate
        ),
      });
      return { ok: true };
    },

    dismissPwaHint() {
      const { save } = get();
      if (save.pwaHintDismissed) return;
      commit({
        ...save,
        pwaHintDismissed: true,
      });
    },

    exportSaveJson() {
      return JSON.stringify(get().save, null, 2);
    },

    importSaveJson(raw) {
      const parsed = parseSaveData(raw, get().save.settings.locale);
      if (!parsed.ok) return parsed;
      commit(parsed.data);
      return { ok: true };
    },

    resetSave() {
      commit(createInitialSaveData());
    },
  };
});
