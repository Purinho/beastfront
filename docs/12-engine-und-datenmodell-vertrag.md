[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 12 – Technischer Engine- & Datenmodell-Vertrag

Dieses Dokument ist der verbindliche technische Bauplan für **Beastfront** (Phasen 1 bis 5 sowie nahtlose Vorbereitung für Phase 6 und Phase 7). Es definiert Dateigrenzen, TypeScript-Typen (`src/engine/types.ts`), das kanonische `BattleEvent[]`-Protokoll, den serialisierbaren PRNG, die vollständige Skill-Registry, das Web-Worker-Protokoll inkl. Playback-Zustandsautomat, das Savegame- & Match-Recovery-Schema (`SaveDataV1` / `ActiveMatchSnapshot`), das Phase-7-Supabase-Schema und die verbindliche Vitest-Testmatrix.

---

## 1. Modul-Grenzen, Ziel-Dateistruktur & Tooling-Setup (Phase 1)

### 1.1 Ziel-Dateistruktur
```text
/
├── AGENTS.md
├── docs/                          # Konzeption & Verträge (00–12 + README.md)
├── scripts/
│   └── balance-sim.ts             # Headless CLI (Deck A vs. Deck B, npm run sim)
├── src/
│   ├── engine/                    # 0 UI-/DOM-Abhängigkeiten (läuft in Browser, Node & Deno Edge Functions)
│   │   ├── types.ts               # Alle Kern-Interfaces, BattleEvent[], BattleState
│   │   ├── rng.ts                 # Serialisierbarer Mulberry32 PRNG + Seed-Ableitung
│   │   ├── battleEngine.ts        # initBattle, playTurn, cloneBattleState, resolveCardStats
│   │   ├── targeting.ts           # Smart-Random Zielauswahl (Heal, Inspire, Weaken, Snare, ...)
│   │   ├── validation.ts          # isCardUnlocked, validateDeck
│   │   └── skills/
│   │       ├── registry.ts        # SkillRegistry, SkillHandler & Context-Interfaces
│   │       └── wave1/             # 11 Starter-Skill-Handler (je Skill eigene Datei)
│   ├── ai/                        # 0 UI-/DOM-Abhängigkeiten (außer ai.worker.ts-Adapter)
│   │   ├── monteCarlo.ts          # Determinization + zeitbudgetierte/fixe Rollouts
│   │   ├── workerProtocol.ts      # Typisiertes Request/Response-Protokoll
│   │   └── ai.worker.ts           # Web-Worker-Entrypoint
│   ├── data/                      # Stark typisierte TS-Daten (keine UI-Abhängigkeiten)
│   │   ├── factions.ts            # 5+1 Tierwelt-Fraktionen
│   │   ├── commanders.ts          # 9 Commander (Lv 1–10)
│   │   ├── cards.ts               # 65 Hauptkarten + 2 Summon-Tokens (aus docs/10)
│   │   ├── economy.ts             # SP-, Salvage-, Craft-, Booster- & Pity-Tabellen (aus docs/11)
│   │   └── releaseConfig.ts       # enabledFactions, enabledSkills, activeWave
│   ├── store/                     # Zustand-Stores & localStorage-Persistenz
│   │   ├── saveSchema.ts          # SaveDataV1, ActiveMatchSnapshot, Zod-Validation, DeckCardRef-Sync
│   │   ├── useGameStore.ts        # Sammlung, Decks, Gold/SP, Booster, Kampagne, Settings
│   │   └── useBattleStore.ts      # Laufendes Match, Worker-Lifecycle, Event-Playback-Queue
│   ├── components/                # React + Tailwind + Framer Motion UI (Mobile-Landscape)
│   └── pages/                     # Hauptansichten (Home, BattleArena, DeckBuilder, Shop)
└── tests/
    ├── engine/
    │   ├── architecture.test.ts   # Statischer Import-Guard (0 react/dom/Math.random in engine & ai)
    │   ├── rng.test.ts
    │   ├── turnPipeline.test.ts
    │   └── skills.wave1.test.ts
    ├── data/
    │   ├── catalog.test.ts        # 74 Karten + 2 Tokens, Monotonie, konstantes Delay, Wellen-Regeln
    │   └── economy.test.ts        # 25%-Salvage ohne Klippe, Pity, Anti-Surrender, DeckCardRef-Sync
    └── ai/
        └── monteCarlo.test.ts     # Determinismus, Zeitbudget, Surge/Empty-Deck, Skip-Replay
```

### 1.2 Verbindliche Import-Matrix, TypeScript-Konventionen & Tooling
- **Strikte Schichtregel:**
  - `src/engine/**` darf **nur** innerhalb `src/engine/**` importieren (keine Imports aus `react`, `framer-motion`, `zustand`, `src/store`, `src/components`, `src/pages`, oder Globals wie `window`, `document`, `localStorage`, `Math.random`).
  - `src/ai/monteCarlo.ts` darf nur aus `src/engine/**` und `src/data/**` importieren (nur `ai.worker.ts` nutzt `self.onmessage` / `postMessage`).
  - Durchgesetzt durch `tests/engine/architecture.test.ts`.
- **TypeScript (`tsconfig.json`):** `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `moduleResolution: "bundler"`, Pfad-Alias `@/* → ./src/*`.
- **Verbindliche `exactOptionalPropertyTypes: true`-Konvention (vermeidet TS-Fallstricke):**
  1. **Statische Daten-Interfaces (`SkillDefinition`, `MainCardDefinition`)**: Optionale Felder (`value?: number`, `all?: boolean`, `tokenOnly?: boolean`, …) werden bei Nichtverwendung im Objektliteral **vollständig weggelassen** — niemals explizit `undefined` zuweisen (`{ id: 'Wall' }`, nicht `{ id: 'Wall', value: undefined }`).
  2. **Dynamische Laufzeit-, Event- & Protokoll-Typen (`BattleEvent`, `BattleCardInstance`, `AiWorkerRequest`, `ActiveMatchSnapshot`)**: Nutzen statt optionaler `?`-Felder konsequent **explizites `T | null`** (z. B. `skillId: SkillId | null`, `expiresAfterTurn: number | null`, `fusionTier: FusionTier | null`). Dadurch bleiben dynamische Objekterzeugung und JSON-Serialisierung unter `exactOptionalPropertyTypes: true` fehlerfrei und schlüsselstabil.
  3. **`skillCooldowns`**: Abgelaufene Cooldowns werden über `delete card.skillCooldowns[skillId]` entfernt (nicht auf `undefined` gesetzt).
- **Vite (`vite.config.ts`):** `worker: { format: 'es' }` für TypeScript-Web-Worker.
- **`package.json`-Skripte (`npm`):** `dev`, `build`, `typecheck` (`tsc --noEmit`), `lint`, `test` (`vitest run`), `test:watch`, `sim` (`npx tsx scripts/balance-sim.ts`).

---

## 2. Deterministischer PRNG (`src/engine/rng.ts`)

Der PRNG hält **keinen versteckten Closure-Zustand**, sondern speichert seinen aktuellen 32-Bit-Integer direkt in `BattleState.rngState`. Damit bleiben `playTurn()`-Aufrufe rein funktional, klonbar (für Monte Carlo) und JSON-serialisierbar (für Replays, Reload-Recovery & Supabase Edge Functions).

```ts
/** FNV-1a Hash für String- oder Zahlen-Seeds → initialer 32-Bit-Zustand (ungleich 0). */
export function createSeed(input: string | number): number;

/** Deterministische Seed-Ableitung für KI-Zug (z. B. PvP-Verifikation & Replays). */
export function deriveAiSeed(matchSeed: number, turnNumber: number): number;

/** Deterministische Seed-Ableitung je Rollout und Handkarten-Kandidat. */
export function deriveRolloutSeed(baseSeed: number, handIndex: number, rolloutIndex: number): number;

/** Mulberry32 Schritt: mutiert rng.rngState und liefert [0, 1). */
export function nextFloat(rng: { rngState: number }): number;

/** Gleichverteilte Ganzzahl in [0, maxExclusive). */
export function nextInt(rng: { rngState: number }, maxExclusive: number): number;

/** Fisher-Yates-Shuffle in-place über nextInt. */
export function shuffleInPlace<T>(items: T[], rng: { rngState: number }): T[];

/** Wählt deterministisch ein Element aus nicht-leerem Array. */
export function pickRandom<T>(items: readonly T[], rng: { rngState: number }): T;
```

---

## 3. Vollständiger TypeScript-Typ-Vertrag (`src/engine/types.ts`)

### 3.1 Basis-Typen, Skill-IDs & Status-Arten
```ts
export type FactionId =
  | 'ironburrow'   // Eisenbau ★
  | 'stormwing'    // Sturmschwinge ★
  | 'venomfang'    // Giftzahn-Klan ★
  | 'hollowhive'   // Tiefschwarm
  | 'suncrest'     // Sonnenhain
  | 'primordial';  // Urgeister (Wildcard: zählt für alle factionFilter)

export type CardType = 'commander' | 'assault' | 'structure';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type FusionTier = 'single' | 'dual' | 'quad';
export type PlayerSide = 'player' | 'enemy';
export type BattleMode = 'standard' | 'surge';
export type StalemateRule = 'draw' | 'attacker_loss';
export type SkillWave = 1 | 2 | 3;
export type AiDifficulty = 'easy' | 'medium' | 'hard';

export type SkillTrigger =
  | 'onActivate'
  | 'onPlay'
  | 'onDeath'
  | 'onAttack'
  | 'onDamageDealt'
  | 'onDamaged'
  | 'onAttacked'
  | 'onTurnStart'
  | 'onTurnEnd'
  | 'passive';

export type SkillId =
  // Welle 1 (11 Starter)
  | 'Strike' | 'Heal' | 'Armor' | 'Ward' | 'Inspire'
  | 'Pierce' | 'Feast' | 'Poison' | 'Raze' | 'Counter' | 'Wall'
  // Welle 2 (12 Ausbau)
  | 'Enfeeble' | 'Weaken' | 'Snare' | 'Acid' | 'Berserk'
  | 'Cleave' | 'Frenzy' | 'Defiance' | 'Pack' | 'Evade' | 'Mend' | 'Fortify'
  // Welle 3 (15 Experten)
  | 'Harmony' | 'Unleash' | 'Absorb' | 'Barrier' | 'Reflect'
  | 'Vengeance' | 'Summon' | 'Empower' | 'Silence' | 'Wither'
  | 'Sap' | 'Cripple' | 'Curse' | 'Barrage' | 'Venom';

export type BattleStatusKind =
  | 'poison'
  | 'inspire'
  | 'ward'
  | 'barrier'
  | 'enfeeble'
  | 'weaken'
  | 'snare'
  | 'acid'
  | 'unleash'
  | 'empower'
  | 'silence'
  | 'sap'
  | 'wither'
  | 'cripple'
  | 'curse';
```

### 3.2 Kartendefinitionen & Decks
```ts
export interface SkillDefinition {
  id: SkillId;
  trigger?: SkillTrigger;            // Weglassen = defaultTrigger aus SkillRegistry
  value?: number;                    // X (Stärke oder Ladungen pro Zug)
  targetCount?: number;              // N (Default 1)
  all?: boolean;                     // ALL
  factionFilter?: FactionId;         // Y (kanonische FactionId, z. B. 'suncrest' oder 'ironburrow'; weglassen = alle)
  cooldown?: number;                 // C (nur nach erfolgreicher Aktivierung)
  summonCardId?: string;             // CARD_ID (Summon, z. B. 'tok_spark', 'tok_larva')
  targetSkillId?: SkillId;           // S (Empower)
  evolveToSkillId?: SkillId;         // S2 (Evolve, Post-Welle-3)
}

export interface LevelStats {
  level: number;
  attack: number;                    // 0 bei Commander & Structure
  hp: number;
  skills: readonly SkillDefinition[];
}

export interface MainCardDefinition {
  id: string;
  name: string;
  type: 'assault' | 'structure';
  faction: FactionId;
  rarity: Rarity;
  wave: SkillWave;
  delay: number;                     // Konstant über alle Tiers/Level
  tokenOnly?: boolean;               // true für tok_spark, tok_larva (nie sammelbar/in Boostern)
  tiers: {
    single: readonly LevelStats[];   // Common 3, Rare 4, Epic 5, Legendary 6 (Token: je 1 Eintrag in single/dual/quad)
    dual: readonly LevelStats[];
    quad: readonly LevelStats[];
  };
}

export interface CommanderDefinition {
  id: string;
  name: string;
  type: 'commander';
  faction: FactionId;
  rarity: 'legendary';
  wave: SkillWave;
  levels: readonly LevelStats[];     // Exakt 10 Einträge (Lv 1–10)
}

export type CardDefinition = MainCardDefinition | CommanderDefinition;

export interface DeckCardRef {
  definitionId: string;
  fusionTier: FusionTier;
  level: number;
}

export interface DeckDefinition {
  id: string;
  name: string;
  commanderId: string;
  commanderLevel: number;            // Bei gespeicherten Decks automatisch synchron zu SaveDataV1.commanders[id].level
  cards: readonly DeckCardRef[];     // Exakt 10 im gültigen Match-Deck
}
```

### 3.3 Kampf-Laufzeitmodell & Engine-Signaturen
```ts
export interface TimedModifier {
  amount: number;
  expiresAfterTurn: number;          // Läuft ab in End of Turn wenn <= state.turnNumber
}

export interface TimedChargeModifier {
  remaining: number;                 // Verbleibende Ladungen (z. B. Silence); verfällt bei <= 0 oder <= turnNumber
  expiresAfterTurn: number;
}

export interface TimedSkillModifier {
  skillId: SkillId;                  // Ziel-Skill für Empower [S] X
  amount: number;
  expiresAfterTurn: number;          // expiresAfterTurn = currentTurn + 1
}

export interface SnaredWindow {
  startsOnTurn: number;              // Standard-Snare = currentTurn + 1; Reflect-Snare (F9.1) = currentTurn + 2
  expiresAfterTurn: number;          // Läuft ab in End of Turn wenn <= state.turnNumber
}

export interface CardStatusState {
  poison: number;                    // Stackbar; Decay Math.floor(poison / 2) am eigenen Zugende
  inspire: TimedModifier[];            // expiresAfterTurn = currentTurn
  enfeeble: TimedModifier[];         // expiresAfterTurn = currentTurn (Reflect-Enfeeble = currentTurn + 1)
  ward: TimedModifier[];          // expiresAfterTurn = currentTurn + 1
  weaken: TimedModifier[];           // expiresAfterTurn = currentTurn + 1 (Reflect-Weaken = currentTurn)
  barrierWard: TimedModifier[];   // Ward aus Barrier (eigener Zug = currentTurn + 1; defensiv im Gegnerzug = currentTurn)
  empower: TimedSkillModifier[];     // Empower [S] X (Welle 3, currentTurn + 1)
  silence: TimedChargeModifier[];    // Silence X (Welle 3, currentTurn + 1; pro blockiertem freundl. Skill -1)
  sap: TimedModifier[];         // Sap X (Welle 3, currentTurn + 1)
  snaredWindow: SnaredWindow | null; // Aktiv in Phase 3 wenn turnNumber in [startsOnTurn..expiresAfterTurn] (F9.1)
  unleashUntilTurn: number | null;  // expiresAfterTurn = currentTurn
  acidDebuff: number;           // Höchster Wert; entfernt in End of Turn wenn !hasAttackedThisTurn
  crippleAttackPenalty: number;       // Permanent (Welle 3; reduziert nur permanentAttackBonus, nie baseAttack)
  crippleHpPenalty: number;           // Permanent (Welle 3; reduziert nur permanentMaxHpBonus, nie baseMaxHp)
  cripplePool: number;                // Verbleibende Unterdrückung künftiger permanenter Boni (Welle 3)
  curseBonus: number;                 // Permanent (Welle 3)
  witherPool: number;               // Permanent, baut sich 1:1 gegen Heal/MaxHP-Bonus ab (Welle 3)
  absorbRemaining: number;           // Pro-Zug-Pool (Welle 3, Refresht in Upkeep)
  evadeRemaining: number;            // Pro-Zug-Ladungen (Welle 2, Refresht in Upkeep)
  reflectRemaining: number;          // Pro-Zug-Ladungen (Welle 3, Refresht in Upkeep)
}

export interface BattleCardInstance {
  instanceId: string;
  definitionId: string;
  name: string;
  type: CardType;
  faction: FactionId;
  owner: PlayerSide;
  fusionTier: FusionTier | null;     // null bei Commander (Summon-Tokens erben fusionTier des Beschwörers gemäß F10.1)
  level: number;
  baseAttack: number;
  permanentAttackBonus: number;
  baseMaxHp: number;                 // Unveränderliche Grund-HP (Cripple senkt maxHp nie unter baseMaxHp)
  permanentMaxHpBonus: number;       // Kumulierte permanente Max-HP-Boni (Fortify, Vengeance)
  currentHp: number;
  maxHp: number;                     // Effektive Max-HP: baseMaxHp + Math.max(0, permanentMaxHpBonus - crippleHpPenalty)
  currentDelay: number;
  hasActivatedThisTurn: boolean;     // Reset zu Zugbeginn (für Inspire-Smart-Targeting)
  hasEverActivated: boolean;         // Für Defiance (erste Aktivierung)
  defianceEligibleThisTurn: boolean;    // In Upkeep vor Inspire geprüft (Welle 2)
  hasAttackedThisTurn: boolean;      // Reset zu Zugbeginn (für Acid-Abbau bei Nicht-Angreifen)
  summonedThisTurn: boolean;         // Verhindert rückwirkende Aktivierung beschworener Tokens
  summonUsed: boolean;               // Summon ist einmalig je Karten-Instanz (Welle 3)
  skillCooldowns: Partial<Record<SkillId, number>>;
  skills: SkillDefinition[];
  statuses: CardStatusState;
}

export interface SideState {
  commander: BattleCardInstance;
  assaults: BattleCardInstance[];    // Slots 0..N (L→R)
  structures: BattleCardInstance[];  // Slots 0..M (L→R)
  hand: BattleCardInstance[];        // Max. 3 Karten
  deck: BattleCardInstance[];        // Verdeckter Nachziehstapel
  playedTurns: number;               // Für Anti-Insta-Surrender (>= 3 eigene Züge)
}

export interface BattlegroundEffect {
  id: string;
  name: string;
  scope: 'activeSide' | 'both';      // Wirkt pro Zug nur auf activeSide oder auf beide Seiten
  skill: SkillDefinition;
}

export interface BattleConfig {
  mode: BattleMode;                  // 'standard' (Player Z1) | 'surge' (Enemy Z1)
  stalemateRule: StalemateRule;      // 'draw' (Skirmish) | 'attacker_loss' (Kampagne/PvP)
  maxTurns: number;                  // Default: 50
  recordEvents: boolean;             // false in Monte-Carlo-Rollouts
  bges: readonly BattlegroundEffect[];
}

export interface BattleState {
  turnNumber: number;                // Startet bei 1, max. 50
  activeSide: PlayerSide;
  rngState: number;
  nextInstanceSeq: number;
  winner: PlayerSide | 'draw' | null;
  endReason: 'commander_defeated' | 'stalemate_limit' | 'surrender' | null;
  config: BattleConfig;
  sides: Record<PlayerSide, SideState>;
}

export type BattleAction =
  | { type: 'PLAY_CARD'; side: PlayerSide; handIndex: number }
  | { type: 'PASS_EMPTY_HAND'; side: PlayerSide } // Nur erlaubt wenn hand.length === 0
  | { type: 'SURRENDER'; side: PlayerSide };

export interface TurnResult {
  nextState: BattleState;
  events: BattleEvent[];
}
```

**Kernfunktionen (`src/engine/battleEngine.ts`):**
- `resolveCardStats(def: CardDefinition, ref: DeckCardRef | { level: number }): LevelStats`
- `initBattle(playerDeck, enemyDeck, seed, config, catalogById): { state: BattleState; events: BattleEvent[] }`
- `playTurn(state: BattleState, action: BattleAction, registry: SkillRegistry, catalogById): TurnResult`
- `cloneBattleState(state: BattleState): BattleState` *(schneller struktureller Klon ohne `JSON.parse` für Monte-Carlo-Rollouts)*

---

## 4. Kanonischer `BattleEvent[]`-Vertrag (Engine → UI)

Jedes Event trägt `seq: number` und `turnNumber: number`. Alle optionalen Werte nutzen explizites `T | null` (`exactOptionalPropertyTypes`-sicher). Bei `config.recordEvents === false` gibt `playTurn` ein leeres Array `[]` zurück.

```ts
export type BattleEvent =
  | { seq: number; turnNumber: number; type: 'MATCH_STARTED'; mode: BattleMode; startingSide: PlayerSide }
  | { seq: number; turnNumber: number; type: 'TURN_STARTED'; side: PlayerSide }
  | { seq: number; turnNumber: number; type: 'BGE_TRIGGERED'; bgeId: string; skillId: SkillId; targetIds: string[] }
  | { seq: number; turnNumber: number; type: 'DELAY_DECREASED'; side: PlayerSide; instanceId: string; oldDelay: number; newDelay: number }
  | { seq: number; turnNumber: number; type: 'CARD_PLAYED'; side: PlayerSide; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { seq: number; turnNumber: number; type: 'CARD_DRAWN'; side: PlayerSide; instanceId: string; definitionId: string; remainingDeckCount: number }
  | { seq: number; turnNumber: number; type: 'CARD_SUMMONED'; side: PlayerSide; sourceId: string; instanceId: string; definitionId: string; zone: 'assault' | 'structure'; slotIndex: number; delay: number }
  | { seq: number; turnNumber: number; type: 'CARD_ACTIVATION_STARTED'; side: PlayerSide; instanceId: string; zone: CardType; isFrenzy: boolean }
  | { seq: number; turnNumber: number; type: 'SKILL_ACTIVATED'; sourceId: string; skillId: SkillId; value: number; targetIds: string[] }
  | { seq: number; turnNumber: number; type: 'SKILL_NEGATED'; sourceId: string; targetId: string; skillId: SkillId; reason: 'evade' | 'silence'; remainingCharges: number }
  | { seq: number; turnNumber: number; type: 'SKILL_REFLECTED'; originalSourceId: string; reflectorId: string; newTargetId: string; skillId: SkillId; remainingCharges: number }
  | { seq: number; turnNumber: number; type: 'ATTACK_DECLARED'; attackerId: string; originalTargetId: string; actualTargetId: string; redirectedByWall: boolean; effectiveAttack: number }
  | { seq: number; turnNumber: number; type: 'DAMAGE_DEALT'; sourceId: string; targetId: string; cause: 'attack' | 'skill' | 'counter' | 'cleave'; skillId: SkillId | null; rawAmount: number; blockedByArmor: number; blockedByWard: number; blockedByAbsorb: number; pierced: number; finalAmount: number; remainingHp: number }
  | { seq: number; turnNumber: number; type: 'HEAL_APPLIED'; sourceId: string; targetId: string; cause: 'heal' | 'feast' | 'mend' | 'refresh'; amount: number; blockedByWither: number; newHp: number; maxHp: number }
  | { seq: number; turnNumber: number; type: 'STAT_CHANGED'; sourceId: string; targetId: string; skillId: SkillId; attackDelta: number; maxHpDelta: number; currentHpDelta: number; blockedByWither: number; permanent: boolean; newAttack: number; newHp: number; newMaxHp: number }
  | { seq: number; turnNumber: number; type: 'STATUS_APPLIED'; sourceId: string; targetId: string; status: BattleStatusKind; skillId: SkillId | null; amount: number; expiresAfterTurn: number | null }
  | { seq: number; turnNumber: number; type: 'STATUS_EXPIRED'; targetId: string; status: BattleStatusKind }
  | { seq: number; turnNumber: number; type: 'POISON_TICKED'; targetId: string; damage: number; remainingHp: number; newPoison: number }
  | { seq: number; turnNumber: number; type: 'CARD_DESTROYED'; side: PlayerSide; instanceId: string; zone: CardType; slotIndex: number }
  | { seq: number; turnNumber: number; type: 'FIELD_COMPACTED'; side: PlayerSide; zone: 'assault' | 'structure'; orderedInstanceIds: string[] }
  | { seq: number; turnNumber: number; type: 'TURN_ENDED'; side: PlayerSide }
  | { seq: number; turnNumber: number; type: 'MATCH_ENDED'; winner: PlayerSide | 'draw'; reason: 'commander_defeated' | 'stalemate_limit' | 'surrender'; playerPlayedTurns: number };
```

---

## 5. Skill-Registry, Context-Interfaces & Release-Config-Vertrag

### 5.1 Context- & `SkillHandler`-Interfaces (`src/engine/skills/registry.ts`)
```ts
export interface SkillExecutionContext {
  state: BattleState;
  catalogById: Readonly<Record<string, CardDefinition>>;
  registry: SkillRegistry;
  emit(event: Omit<BattleEvent, 'seq' | 'turnNumber'>): void;
  dealSkillDamage(source: BattleCardInstance, target: BattleCardInstance, rawAmount: number, skillId: SkillId): number;
  applyHeal(source: BattleCardInstance, target: BattleCardInstance, amount: number, cause: 'heal' | 'feast' | 'mend' | 'refresh'): number;
  summonCard(source: BattleCardInstance, definitionId: string): BattleCardInstance | null; // Nutzt token.tiers[source.fusionTier ?? 'single'][0]
  destroyIfDead(target: BattleCardInstance): boolean;
}

export interface AttackModifyContext extends SkillExecutionContext {
  extraAttackDamage: number;
  extraPierce: number;
}

export interface DamageContext extends SkillExecutionContext {
  finalDamage: number;
  cause: 'attack' | 'skill' | 'counter' | 'cleave';
}

export interface AttackReactionContext extends SkillExecutionContext {
  effectiveAttack: number;
  finalDamage: number;
}

export interface SkillHandler {
  id: SkillId;
  wave: SkillWave;
  defaultTrigger: SkillTrigger;
  onTurnStart?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
  onPlay?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
  onActivate?(ctx: SkillExecutionContext, caster: BattleCardInstance, def: SkillDefinition): void;
  onAttackModify?(ctx: AttackModifyContext, attacker: BattleCardInstance, defender: BattleCardInstance, def: SkillDefinition): void;
  onAttack?(ctx: AttackReactionContext, attacker: BattleCardInstance, defender: BattleCardInstance, def: SkillDefinition): void;
  onDamageDealt?(ctx: DamageContext, attacker: BattleCardInstance, defender: BattleCardInstance, def: SkillDefinition): void;
  onBeforeAttacked?(ctx: SkillExecutionContext, defender: BattleCardInstance, attacker: BattleCardInstance, def: SkillDefinition): void;
  onAttacked?(ctx: AttackReactionContext, defender: BattleCardInstance, attacker: BattleCardInstance, def: SkillDefinition): void;
  onDamaged?(ctx: DamageContext, victim: BattleCardInstance, source: BattleCardInstance, def: SkillDefinition): void;
  onDeath?(ctx: SkillExecutionContext, deadCard: BattleCardInstance, def: SkillDefinition): void;
  onAllyDeath?(ctx: SkillExecutionContext, allyWithSkill: BattleCardInstance, deadAlly: BattleCardInstance, def: SkillDefinition): void;
  onTurnEnd?(ctx: SkillExecutionContext, card: BattleCardInstance, def: SkillDefinition): void;
}

export type SkillRegistry = ReadonlyMap<SkillId, SkillHandler>;

export interface ReleaseConfig {
  activeWave: SkillWave;
  enabledFactions: ReadonlySet<FactionId>;
  enabledSkills: ReadonlySet<SkillId>;
}
```

### 5.2 `isCardUnlocked()` & `validateDeck()` (`src/engine/validation.ts`)
- **`isCardUnlocked(card, catalogById, config, registry, options?: { allowToken?: boolean }, visited = new Set())`:**
  1. **Wellen-Check:** Gilt `card.wave <= config.activeWave`? *(Verhindert, dass Welle-2-Commander mit reinen Welle-1-Skills wie `cmd_ib_torin` oder `cmd_sw_veyra` bereits in Welle 1 freigeschaltet werden.)*
  2. **Fraktions-Check:** Liegt `card.faction` in `config.enabledFactions`?
  3. **Token-Schutz:** Falls `card.type !== 'commander' && card.tokenOnly === true`: gibt `false` zurück, **außer** `options?.allowToken === true` (Tokens gelangen niemals in Booster, Sammlung oder Deckbuilder, werden aber als rekursives `Summon`-Prüfziel sauber geprüft!).
  4. **Skill- & Registry-Check:** Ist jeder Skill `s` auf jedem Level/Tier von `card` sowohl in `config.enabledSkills` enthalten **als auch** in `registry.has(s.id)` registriert?
  5. **Fraktionsfilter-Check (`factionFilter`):** Falls `s.factionFilter` gesetzt ist (z. B. `'suncrest'`), liegt `s.factionFilter` ebenfalls in `config.enabledFactions`?
  6. **Meta-Skill-Check:** Liegen `s.targetSkillId` / `s.evolveToSkillId` (falls gesetzt) in `config.enabledSkills`?
  7. **Rekursiver `Summon`-Check:** Falls `s.summonCardId` gesetzt ist: Zyklusschutz über `visited`, Zielkarte aus `catalogById` holen und rekursiv `isCardUnlocked(summonedCard, catalogById, config, registry, { allowToken: true }, visited)` prüfen.
- **`validateDeck(deck, inventory, commanders, catalogById, config, registry): DeckValidationResult`:**
  ```ts
  export type DeckValidationErrorCode =
    | 'INVALID_CARD_COUNT'      // !== 10 Hauptkarten
    | 'COMMANDER_NOT_OWNED'
    | 'LOCKED_FACTION'
    | 'LOCKED_SKILL'
    | 'LOCKED_CARD'
    | 'DUPLICATE_LIMIT'         // > 2 Kopien bzw. > 1 bei Legendary
    | 'INSUFFICIENT_COPIES'     // DeckCardRef übersteigt inventory.count
    | 'TOKEN_NOT_ALLOWED';

  export interface DeckValidationResult {
    valid: boolean;
    errors: Array<{ code: DeckValidationErrorCode; cardId: string; detail: string }>;
  }
  ```

---

## 6. Web-Worker-, Monte-Carlo-KI- & Playback-Vertrag (`src/ai/` & `useBattleStore.ts`)

### 6.1 Typisiertes Worker-Protokoll (`src/ai/workerProtocol.ts`)
```ts
export type AiWorkerRequest =
  | {
      type: 'CHOOSE_MOVE';
      requestId: number;
      state: BattleState;
      side: PlayerSide;
      difficulty: AiDifficulty;
      timeBudgetMs: number;          // Lokal: 80 / 200 / 400; PvP/Tests: Infinity
      maxRollouts: number | null;    // Lokal: 18 / 60 / 240; PvP: 60 (deterministisch)
      seed: number;
    }
  | {
      type: 'SKIP_MATCH';
      requestId: number;
      state: BattleState;
      playerDifficulty: AiDifficulty;// Default: 'hard'
      enemyDifficulty: AiDifficulty;
      skipBudgetMsPerTurn: number;   // Default: 40 ms
      skipMaxRolloutsPerTurn: number;// Default: 24 (oder 60 im PvP-Fix-Modus)
      fixedEnemyRollouts: number | null; // Nicht-null im PvP für bitgenaue Replays
      seed: number;
    }
  | {
      type: 'CANCEL';
      requestId: number;
    };

export type AiWorkerResponse =
  | {
      type: 'MOVE_CHOSEN';
      requestId: number;
      chosenAction: BattleAction;    // PLAY_CARD oder PASS_EMPTY_HAND (kein magisches -1)
      rolloutsCompleted: number;
      winRatesByHandIndex: number[];
      elapsedMs: number;
    }
  | {
      type: 'MATCH_SKIPPED';
      requestId: number;
      finalState: BattleState;
      actionsTaken: BattleAction[];  // Wird an BattleReplayPayload.actions[] angehängt!
      elapsedMs: number;
    }
  | { type: 'CANCELLED'; requestId: number }
  | { type: 'ERROR'; requestId: number; message: string };
```

### 6.2 `BattlePlaybackPhase`-Zustandsautomat & Race-Condition-Garantien (`useBattleStore.ts`)
```ts
export type BattlePlaybackPhase =
  | 'idle'
  | 'awaiting_player_input'
  | 'ai_thinking'
  | 'playing_events'
  | 'skipping'
  | 'match_over';
```
- **Stale-Response-Drop**: Der Store verwaltet `nextRequestId: number` und `pendingAiRequestId: number | null`. Eingehende Worker-Nachrichten mit `res.requestId !== pendingAiRequestId` werden still verworfen.
- **Auto-Battle & Skip**:
  - `Auto-Battle` AUS während `phase === 'ai_thinking'` für `side === 'player'` → `pendingAiRequestId = null`, sendet `CANCEL`, wechselt sofort zu `awaiting_player_input`.
  - `Skip` aus jedem aktiven Zustand → `phase = 'skipping'`, flusht Event-Queue auf `currentState`, sendet `SKIP_MATCH`, hängt `actionsTaken` an das laufende `ActiveMatchSnapshot.replay.actions` an und wechselt nach Abschluss direkt in `match_over`.
  - **Watchdog-Fallback**: Bei `worker.onerror` oder Timeout (`timeBudgetMs + 1500 ms`) wird der Worker neu gestartet und der Zug einmalig synchron über `chooseMove(state, side, { timeBudgetMs: 100, maxRollouts: 15 })` berechnet.
- **Determinization & Fast-Paths (`src/ai/monteCarlo.ts`)**:
  - Fast-Path `hand.length === 0` (`PASS_EMPTY_HAND`) und `hand.length === 1` (`handIndex: 0`) in `0 ms`.
  - Deduplizierung identischer Handkarten (`definitionId + fusionTier + level`) vor den Rollouts.
  - `determinizeState` poolt `opp.hand ∪ opp.deck`, mischt per `shuffleInPlace()`, verteilt `opp.hand.length` zurück und mischt `own.deck` (funktioniert identisch in `Standard`, `Surge` Zug 1 und bei leerem Deck).
  - Schwierigkeitsprofile (`easy`: `80 ms / 18 / ε=0.25`, `medium`: `200 ms / 60 / ε=0.08`, `hard`: `400 ms / 240 / ε=0.0`, alle `ε`-Rolls über Seeded PRNG; Details siehe [05-ki-gegner-und-simulation.md](./05-ki-gegner-und-simulation.md)).

---

## 7. Savegame-, Match-Recovery-, `DeckCardRef`-Sync- & Supabase-Vertrag

### 7.1 `SaveDataV1` (`localStorage` Key: `beastfront.save.v1`)
```ts
export interface OwnedCardEntry {
  definitionId: string;
  fusionTier: FusionTier;
  level: number;
  count: number;
}

export interface PityState {
  packsSinceEpicOrHigher: number;    // Garantiert Epic+ beim 8. Pack (Wert >= 7 vor Öffnung)
  packsSinceLegendary: number;       // Garantiert Legendary beim 25. Pack (Wert >= 24 vor Öffnung)
}

export interface CampaignProgress {
  completedMissionIds: string[];     // Phase 6 (in Phase 5 initial [])
  claimedChapterRewards: string[];   // Phase 6 (in Phase 5 initial [])
}

export interface PlayerStats {
  matchesPlayed: number;
  matchesWon: number;
}

export interface SaveDataV1 {
  schemaVersion: 1;
  starterPackClaimed: boolean;       // Verhindert doppeltes Onboarding-Startpaket
  gold: number;
  sp: number;
  pity: PityState;
  commanders: Record<string, { level: number }>;
  inventory: OwnedCardEntry[];
  decks: DeckDefinition[];           // Max. 5 gespeicherte Deck-Slots im MVP (MAX_DECK_SLOTS = 5)
  activeDeckId: string;
  campaignProgress: CampaignProgress;
  stats: PlayerStats;
  settings: {
    playbackSpeed: 1 | 2 | 0;        // 1x, 2x, Instant
    showCombatLog: boolean;
    preferredMode: BattleMode;
    audioMuted: boolean;             // Phase 6 (initial true/false)
  };
  updatedAt: string;                 // ISO-8601 für Cloud-Sync-Konfliktvergleich (Phase 7)
}
```

### 7.2 Atomarer `DeckCardRef`-Sync & Softlock-Schutz (`src/store/saveSchema.ts`)
1. **Upgrade einer Karte** `(defId, tier, oldLv) → (defId, tier, newLv)`:
   - Für jedes gespeicherte Deck unabhängig: zähle `usedOld` (Anzahl Referenzen auf alte Stufe) und `usedNew` (auf neue Stufe).
   - `remainingOld = getInventoryCount(defId, tier, oldLv)`, `newCount = getInventoryCount(defId, tier, newLv)`.
   - Zwingendes Defizit: `deficit = Math.max(0, usedOld - remainingOld)`.
   - Verbindliche Sync-Anzahl (`F7.9` Automatisches Deck-Upgrade): `toUpdate = Math.min(usedOld, newCount - usedNew, Math.max(deficit, usedOld > 0 ? 1 : 0))` — ersetzt genau `toUpdate` passende Einträge atomar auf `newLv`.
   - Beispiel 1 (2 Decks teilen sich `1× ib_01 Single L1`): `remainingOld = 0` → beide Decks erhalten automatisch `Single L2`.
   - Beispiel 2 (1 Deck enthält `2× ib_01 Single L1`, 1 Kopie wird auf `L2` geupgradet): `deficit = 1` → exakt `1` Eintrag im Deck wird `Single L2`, der zweite bleibt `Single L1`.
2. **Fusion (`2× (defId, oldTier, maxLv) → 1× (defId, newTier, 1)`)**:
   - **Pre-Fusion-Prüfung**: Der Store liefert `getAffectedDecksByFusion(defId, oldTier, maxLv)` zurück, damit das UI vor Bestätigung klar warnt, falls ein Deck von `10` auf `9` Karten fällt.
   - Für jedes gespeicherte Deck unabhängig: `deficit = Math.max(0, usedOld - remainingOld)` (`0`, `1` oder `2`).
     - `deficit === 1`: ersetzt `1` Referenz durch `(defId, newTier, 1)`.
     - `deficit === 2`: ersetzt die **erste** Referenz durch `(defId, newTier, 1)` und **entfernt** die zweite Referenz (Deck hat `9/10` Karten → `validateDeck()` markiert `INVALID_CARD_COUNT`).
     - `deficit === 0 && usedOld > 0 && usedNew < newCount`: ersetzt `1` Referenz auf die neue Fusionsstufe (`F7.9` Auto-Upgrade aktiv).
3. **Commander-Level-Up**: Aktualisiert `commanders[commanderId].level = newLevel` und synchronisiert gleichzeitig `deck.commanderLevel = newLevel` in allen Decks mit `deck.commanderId === commanderId`.
4. **Doppelter Anti-Softlock-Schutz (Salvage & Fusion):**
   - **Deck-Referenz-Schutz**: Kopien, deren Zerlegen `remainingCount < maxDeckUsage(defId, tier, level)` unterschreiten würde, sind gegen versehentliches Salvagen gesperrt (erst nach Entfernen aus dem Deck zerlegbar).
   - **Mindest-10-Karten-Invariante (`deckableCardCapacity >= 10`)**: Unabhängig von Deck-Zuordnungen blockieren **sowohl `canSalvageCard()` als auch `canFuseCard()`** jede Aktion, welche die Summe decklegaler freigeschalteter Hauptkarten im Inventar (`sum über alle freigeschalteten defId von min(totalCopies(defId), rarity === 'legendary' ? 1 : 2)`) unter **`10`** drücken würde (da auch eine Fusion `2× Single → 1× Dual` die spielbare Kartenanzahl um `1` reduziert).

### 7.3 Browser-Refresh Match-Recovery (`beastfront.activeMatch.v1`) & `BattleReplayPayload`
```ts
export interface BattleReplayPayload {
  schemaVersion: 1;
  seed: number;
  config: BattleConfig;
  aiMode: 'local_timed' | 'deterministic_fixed_rollouts';
  fixedEnemyRollouts: number | null; // 60 im PvP-Modus, null bei lokalem Zeitbudget
  playerDeck: DeckDefinition;
  enemyDeck: DeckDefinition;
  actions: BattleAction[];
}

export interface ActiveMatchSnapshot {
  schemaVersion: 1;
  matchId: string;
  startedAt: string;                 // ISO-8601
  matchType: 'quick_battle' | 'campaign' | 'pvp';
  missionId: string | null;
  pvpMatchId: string | null;
  aiDifficulty: AiDifficulty;
  replay: BattleReplayPayload;
}
```
- Nach jedem abgeschlossenen Zug wird `beastfront.activeMatch.v1` mit dem aktualisierten `replay.actions[]` persistiert (~1–3 KB).
- Beim App-Start / Browser-Refresh erkennt `useBattleStore` den Snapshot, fragt den Nutzer („Laufendes Match fortsetzen / Aufgeben“) und rekonstruiert den exakten `BattleState` (inkl. `rngState`) deterministisch über `initBattle()` + `playTurn(..., recordEvents: false)` für alle gespeicherten `actions[]`.
- Bei Match-Ende wird `beastfront.activeMatch.v1` atomar zusammen mit der Gold-/SP-Gutschrift gelöscht (verhindert Doppel-Belohnungen durch Refresh).

### 7.4 Phase-7-Supabase-Schema & Edge-Function-Vertrag

```sql
-- 1. Spielerprofile & Cloud-Save
CREATE TABLE public.profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name        text NOT NULL CHECK (char_length(display_name) BETWEEN 3 AND 24),
  rating              integer NOT NULL DEFAULT 1000,
  save_data           jsonb NOT NULL,
  save_schema_version integer NOT NULL DEFAULT 1,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Öffentliche Ranglisten-View (exponiert niemals save_data)
CREATE VIEW public.leaderboard_public AS
  SELECT id, display_name, rating FROM public.profiles;

-- 2. PvP-Saisons & BGE-Konfiguration
CREATE TABLE public.seasons (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz NOT NULL,
  bges       jsonb NOT NULL DEFAULT '[]'::jsonb,
  mode       text NOT NULL DEFAULT 'surge' CHECK (mode IN ('standard', 'surge')),
  is_active  boolean NOT NULL DEFAULT false
);

-- 3. Eingereichte Verteidigungs-Decks (serverseitig validiert)
CREATE TABLE public.defense_decks (
  user_id          uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  deck_snapshot    jsonb NOT NULL,
  deck_power_score integer NOT NULL,
  wave             smallint NOT NULL DEFAULT 1,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 4. Asynchrone PvP-Matches (Seed & Decks bei Start eingefroren)
CREATE TABLE public.pvp_matches (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id             text NOT NULL REFERENCES public.seasons(id),
  attacker_id           uuid NOT NULL REFERENCES public.profiles(id),
  defender_id           uuid NOT NULL REFERENCES public.profiles(id),
  seed                  integer NOT NULL,
  config                jsonb NOT NULL,
  attacker_deck         jsonb NOT NULL,
  defender_deck         jsonb NOT NULL,
  status                text NOT NULL CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
  winner                text CHECK (winner IN ('player', 'enemy', 'draw')),
  attacker_rating_delta integer,
  reward_gold           integer NOT NULL DEFAULT 0,
  reward_sp             integer NOT NULL DEFAULT 0,
  created_at            timestamptz NOT NULL DEFAULT now(),
  completed_at          timestamptz
);

-- 5. Verifizierte Replays
CREATE TABLE public.match_replays (
  match_id    uuid PRIMARY KEY REFERENCES public.pvp_matches(id) ON DELETE CASCADE,
  payload     jsonb NOT NULL,
  turn_count  smallint NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
```

- **Edge Functions (Deno, teilen direkt `src/engine/` & `src/ai/monteCarlo.ts`)**:
  - `POST /functions/v1/import-local-save`: Validiert `SaveDataV1` per Zod + Plausibilitätscheck und migriert lokalen Stand einmalig nach `profiles.save_data`.
  - `POST /functions/v1/upload-defense-deck`: Validiert `DeckDefinition` gegen `profiles.save_data` + `validateDeck()` und schreibt `defense_decks`.
  - `POST /functions/v1/start-pvp-match`: Wählt Gegner (Rating-Band + Anti-Farming-Cooldown), erzeugt serverseitigen `seed`, friert Decks + Saison-`BattleConfig` ein (`status = 'pending'`).
  - `POST /functions/v1/submit-pvp-replay`: Re-simuliert das gesamte Match mit `battleEngine.ts` + deterministischer Server-Gegner-KI (`deriveAiSeed(seed, turnNumber)`, `fixedEnemyRollouts = 60`, `F5.6`), lehnt `enemy`-Surrender ab, speichert `match_replays` und aktualisiert `pvp_matches` + `profiles` (Angreifer-Elo `K = 32`/`24`, Offline-Verteidiger `K = 4`, Floor `800`, `F4.8b`) atomar.

---

## 8. Verbindliche Vitest-Testmatrix (Definition of Done Phase 1–5)

| Testsuite | Verbindliche Prüfpunkte |
| --- | --- |
| `tests/engine/architecture.test.ts` | Prüft alle `.ts`-Dateien in `src/engine/` und `src/ai/` (ohne `ai.worker.ts`) auf `0` Imports/Zugriffe von `react`, `framer-motion`, `zustand`, `window`, `document`, `localStorage`, `Math.random`. |
| `tests/engine/rng.test.ts` | Gleicher Seed liefert identische Sequenzen; `deriveAiSeed`/`deriveRolloutSeed` kollisionsfrei & deterministisch; `shuffleInPlace` permutationsvollständig; JSON-Roundtrip von `rngState` setzt Sequenz exakt fort. |
| `tests/data/catalog.test.ts` | Exakt `9` Commander + `65` Hauptkarten + `2` Summon-Tokens (`Single`/`Dual`/`Quad`-Tiers); konstantes `Delay`; Monotonie `Single L1..Max <= Dual L1..Max <= Quad L1..Max`; `0` Armor auf Structures; Welle-1-Karten nutzen nur Welle-1-Skills; `isCardUnlocked()` prüft `card.wave <= config.activeWave` (`cmd_ib_torin`/`cmd_sw_veyra` in Welle 1 gesperrt), `tokenOnly` (nie im Booster, aber gültig via `{ allowToken: true }` für `Summon`) und `factionFilter` (z. B. `'suncrest'` gesperrt in Welle 1). |
| `tests/data/economy.test.ts` | Alle SP-Kurven, `BaseSalvage`, `getSalvageValue(rarity, tier, level)` (deterministisch ohne 4. Parameter) ohne Fusions-Klippe auf jeder Stufe; Pity-Trigger exakt bei Pack `8` und `25` (inkl. gleichzeitiger Reset bei Pack `25`); Anti-Insta-Surrender `0` Belohnung bei `< 3` eigenen Zügen; `DeckCardRef`-Sync (2 Decks auf 1 Kopie, `2×` selbe Karte in 1 Deck, Fusion `2→1` auf `9/10`, Commander-Sync) & `deckableCardCapacity >= 10` Schutz (Salvage + Fusion); `ActiveMatchSnapshot`-Reload-Roundtrip. |
| `tests/engine/turnPipeline.test.ts` | `Upkeep` vor `Play`; `Delay 0` sofort aktiv vs. `Delay 1` wartet; `Commander → Structures → Assaults`; `instanceId`-Snapshot (kein Überspringen von `A1` nach `Counter`-Tod von `A0` + sofortiges Nachrücken); `Summon` (`summonedThisTurn`) greift nicht rückwirkend an; `PASS_EMPTY_HAND`; `50`-Zug-Limit; `Standard` vs. `Surge`; Reproduzierbarkeit über `BattleReplayPayload`. |
| `tests/engine/skills.wave1.test.ts` | Sämtliche Einzelfälle aller `11` Starter-Skills gemäß `docs/09` (`0-Attack ≠ 0-Damage`, `Counter` vor `Feast`, `Feast` nur gegen Assaults, `Poison` ignoriert Schutz/Enfeeble + `floor(p/2)`, `Wall` nur gegen direkte Angriffe, `Raze` vs. `Strike`, exakte `BattleEvent[]`-Payloads ohne `undefined`-Werte). |
| `tests/ai/monteCarlo.test.ts` | Deterministisch bei festem Seed (inkl. `easy`/`medium` mit `epsilon`); wählt bei 1-Zug-Lethal zuverlässig die gewinnende Handkarte; hält `maxRollouts`/Zeitbudget ein; `Surge` Zug 1 & leeres/fast leeres Deck ohne Fehler; `SKIP_MATCH` liefert vollständige `actionsTaken` zur exakten Replay-Rekonstruktion. |
