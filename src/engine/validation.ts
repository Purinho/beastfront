import type {
  CardDefinition,
  DeckDefinition,
  LevelStats,
  OwnedCardEntry,
  ReleaseConfig,
  SkillDefinition,
  SkillRegistry,
} from './types';

export type DeckValidationErrorCode =
  | 'INVALID_CARD_COUNT'
  | 'COMMANDER_NOT_OWNED'
  | 'LOCKED_FACTION'
  | 'LOCKED_SKILL'
  | 'LOCKED_CARD'
  | 'DUPLICATE_LIMIT'
  | 'INSUFFICIENT_COPIES'
  | 'TOKEN_NOT_ALLOWED';

export interface DeckValidationResult {
  valid: boolean;
  errors: Array<{ code: DeckValidationErrorCode; cardId: string; detail: string }>;
}

export function getAllLevelStats(card: CardDefinition): LevelStats[] {
  if (card.type === 'commander') return [...card.levels];
  return [...card.tiers.single, ...card.tiers.dual, ...card.tiers.quad];
}

function allSkills(card: CardDefinition): SkillDefinition[] {
  return getAllLevelStats(card).flatMap((l) => [...l.skills]);
}

export function areSkillsUnlocked(
  card: CardDefinition,
  config: ReleaseConfig,
  registry: SkillRegistry
): boolean {
  return allSkills(card).every(
    (s) => config.enabledSkills.has(s.id) && registry.has(s.id)
  );
}

export function isCardUnlocked(
  card: CardDefinition,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry,
  options: { allowToken?: boolean } = {},
  visited: Set<string> = new Set<string>()
): boolean {
  if (card.wave > config.activeWave) return false;
  if (!config.enabledFactions.has(card.faction)) return false;
  if (card.type !== 'commander' && card.tokenOnly === true && options.allowToken !== true) {
    return false;
  }
  visited.add(card.id);
  for (const s of allSkills(card)) {
    if (!config.enabledSkills.has(s.id) || !registry.has(s.id)) return false;
    if (s.factionFilter !== undefined && !config.enabledFactions.has(s.factionFilter)) return false;
    if (s.targetSkillId !== undefined && !config.enabledSkills.has(s.targetSkillId)) return false;
    if (s.evolveToSkillId !== undefined && !config.enabledSkills.has(s.evolveToSkillId)) return false;
    if (s.summonCardId !== undefined) {
      if (visited.has(s.summonCardId)) continue;
      const target = catalogById[s.summonCardId];
      if (!target) return false;
      if (!isCardUnlocked(target, catalogById, config, registry, { allowToken: true }, visited)) {
        return false;
      }
    }
  }
  return true;
}

export function validateDeck(
  deck: DeckDefinition,
  inventory: readonly OwnedCardEntry[],
  commanders: Readonly<Record<string, { level: number }>>,
  catalogById: Readonly<Record<string, CardDefinition>>,
  config: ReleaseConfig,
  registry: SkillRegistry
): DeckValidationResult {
  const errors: DeckValidationResult['errors'] = [];
  const push = (code: DeckValidationErrorCode, cardId: string, detail: string): void => {
    errors.push({ code, cardId, detail });
  };

  const cmd = catalogById[deck.commanderId];
  if (!cmd || cmd.type !== 'commander' || !commanders[deck.commanderId]) {
    push('COMMANDER_NOT_OWNED', deck.commanderId, 'Commander nicht im Besitz');
  } else if (!isCardUnlocked(cmd, catalogById, config, registry)) {
    push('LOCKED_CARD', cmd.id, 'Commander gesperrt');
  }

  if (deck.cards.length !== 10) {
    push('INVALID_CARD_COUNT', deck.id, `Erwartet 10 Karten, gefunden ${deck.cards.length}`);
  }

  const perDef = new Map<string, number>();
  const perRef = new Map<string, number>();
  for (const ref of deck.cards) {
    perDef.set(ref.definitionId, (perDef.get(ref.definitionId) ?? 0) + 1);
    const key = `${ref.definitionId}|${ref.fusionTier}|${ref.level}`;
    perRef.set(key, (perRef.get(key) ?? 0) + 1);
  }

  for (const [defId, count] of perDef) {
    const def = catalogById[defId];
    if (!def || def.type === 'commander') {
      push('LOCKED_CARD', defId, 'Unbekannte Karte');
      continue;
    }
    if (def.tokenOnly === true) {
      push('TOKEN_NOT_ALLOWED', defId, 'Tokens sind nicht deckbar');
      continue;
    }
    const limit = def.rarity === 'legendary' ? 1 : 2;
    if (count > limit) push('DUPLICATE_LIMIT', defId, `Max. ${limit} Kopien, gefunden ${count}`);
    if (!config.enabledFactions.has(def.faction)) {
      push('LOCKED_FACTION', defId, `Fraktion ${def.faction} gesperrt`);
    } else if (!areSkillsUnlocked(def, config, registry)) {
      push('LOCKED_SKILL', defId, 'Enthält gesperrte Skills');
    } else if (!isCardUnlocked(def, catalogById, config, registry)) {
      push('LOCKED_CARD', defId, 'Karte gesperrt');
    }
  }

  for (const [key, count] of perRef) {
    const [defId, tier, level] = key.split('|') as [string, string, string];
    const owned = inventory
      .filter((e) => e.definitionId === defId && e.fusionTier === tier && e.level === Number(level))
      .reduce((sum, e) => sum + e.count, 0);
    if (count > owned) {
      push('INSUFFICIENT_COPIES', defId, `${tier} L${level}: benötigt ${count}, vorhanden ${owned}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
