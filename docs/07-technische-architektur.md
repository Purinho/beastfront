[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 07 – Technische Architektur

## 1. Ausgangsbasis

Aus der Konzeption steht ein moderner, stark typisierter Web-Stack fest, mit dem AI-Agenten wartbaren und testbaren Code erzeugen können:
- **Frontend**: React + TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) + Vite + Tailwind CSS.
- **Animationen**: Framer Motion.
- **Engine-Prinzip**: Komplett vom UI getrennte, reine TypeScript-Kampf-Engine (`src/engine/`), die ausschließlich Daten entgegennimmt, einen Zug deterministisch simuliert und sowohl den neuen Zustand als auch ein strukturiertes `BattleEvent[]`-Log zurückgibt.
- **Skill-Architektur**: Alle Skills werden modular über eine zentrale **Skill-Registry** registriert.
- **Tests**: Vitest für Unit-, Architektur-, Katalog-, Ökonomie- und Kampfsimulations-Tests.

*(Alle verbindlichen TypeScript-Interfaces, `BattleEvent[]`-Payloads, Worker-Protokolle und Testmatrizen sind im Detail in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md) festgelegt.)*

---

## 2. Detaillierte Architektur & Entscheidungen

### 2.1 Festgelegter Tech-Stack

| Schicht | Technologie | Zweck & Begründung |
| --- | --- | --- |
| **Build & Bundler** | **Vite + TypeScript (strict)** | Schneller Dev-Server, ES-Worker-Unterstützung out-of-the-box, strenge Typprüfung |
| **UI & Styling** | **React 18/19 + Tailwind CSS** | Schnelle Komponenten-Entwicklung, Mobile-First-Landscape-Layouts |
| **Animationen** | **Framer Motion** | Deklarative Transitionen, `layout`-Animationen beim sofortigen Nachrücken |
| **App-State** | **Zustand** (`F7.1`) | Leichtgewichtig für Sammlung, Decks, Ökonomie, Audio-Settings und Match-Playback-Queue |
| **Testing** | **Vitest** (`F7.6`) | Ultraschnelle Headless-Tests für Engine, Skills, Datenintegrität und Monte-Carlo-KI (später optional Playwright E2E) |
| **Daten-Validierung** | **Zod** | Laufzeit-Validierung für `localStorage`-Savegames (`SaveDataV1`), Base64/JSON-Deck-Imports und Phase-7-Edge-Function-Payloads |
| **Package Manager** | **`npm`** (`F7.3`) | Standard-Tooling für lokale Entwicklung & CI |

### 2.2 Strikte Engine/UI-Trennung & Event-Protokoll

- **Regel**: Kein Import aus `react`, `framer-motion`, `zustand` oder Browser-Globals (`window`, `document`, `localStorage`, `Math.random`) innerhalb von `src/engine/` oder `src/ai/monteCarlo.ts`. Automatisch abgesichert durch `tests/engine/architecture.test.ts`.
- **Kern-Signaturen (`src/engine/battleEngine.ts`)**:
  - `initBattle(playerDeck, enemyDeck, seed, config, catalogById) -> { state: BattleState; events: BattleEvent[] }`
  - `playTurn(state, action, registry, catalogById) -> { nextState: BattleState; events: BattleEvent[] }`
  - `cloneBattleState(state) -> BattleState`
- **Event-Log-Protokoll (`BattleEvent[]`)**:
  - Jede Zustandsänderung während eines Zuges erzeugt ein typisiertes Event mit `seq` und `turnNumber`: u. a. `MATCH_STARTED`, `TURN_STARTED`, `DELAY_DECREASED`, `CARD_PLAYED`, `CARD_DRAWN`, `CARD_SUMMONED`, `CARD_ACTIVATION_STARTED`, `SKILL_ACTIVATED`, `SKILL_NEGATED`, `SKILL_REFLECTED`, `ATTACK_DECLARED`, `DAMAGE_DEALT`, `HEAL_APPLIED`, `STAT_CHANGED`, `STATUS_APPLIED`, `STATUS_EXPIRED`, `POISON_TICKED`, `BGE_TRIGGERED`, `CARD_DESTROYED`, `FIELD_COMPACTED`, `TURN_ENDED`, `MATCH_ENDED` (exakte Felder siehe [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)).
  - Das UI berechnet keine eigene Spiellogik, sondern spielt `events[]` sequenziell ab und synchronisiert am Zugende gegen `nextState`.
  - Die Monte-Carlo-KI ruft dieselbe Engine mit `config.recordEvents = false` auf (maximaler Durchsatz).

### 2.3 Modulare Skill-Registry & Content-Gating (`enabledSkills` + `enabledFactions`)
Statt einer monolithischen `switch`-Kette in der Kampfschleife:
- Jeder Skill implementiert das einheitliche `SkillHandler`-Interface mit typisierten Lebenszyklus-Hooks (`onTurnStart`, `onPlay`, `onActivate`, `onAttackModify`, `onAttack`, `onDamageDealt`, `onBeforeAttacked`, `onAttacked`, `onDamaged`, `onDeath`, `onAllyDeath`, `onTurnEnd`).
- Eine zentrale Registry (`Map<SkillId, SkillHandler>`) verknüpft Skill-IDs aus den Kartendaten mit ihrer Ausführungslogik.
- Vorteil: Neue Welle-2/3-Skills entstehen als isolierte kleine Datei + Unit-Test, ohne den Engine-Kern umzubauen.

#### Skill- & Fraktions-Freischaltung (`enabledSkills` + `enabledFactions`)
- **Konfigurations-Schicht (`src/data/releaseConfig.ts`):** Zentrale Entwickler-/Release-Konfiguration definiert `activeWave`, `enabledFactions` und `enabledSkills` (Launch: 3 Fraktionen + 11 Starter-Skills; Ausbau ohne Engine-Umbau auf alle 5+1 Fraktionen und Welle-2/3-Skills).
- **Zentrale Ableitungsfunktion (`isCardUnlocked(card, catalogById, config, registry, options?, visited?)`):** Reine TypeScript-Funktion ohne UI-Abhängigkeiten. Eine `CardDefinition` gilt genau dann als freigeschaltet, wenn:
  1. ihre Release-Welle aktiv ist (`card.wave <= config.activeWave`, damit z. B. Welle-2-Commander wie `cmd_ib_torin`/`cmd_sw_veyra` in Welle 1 gesperrt bleiben),
  2. ihre Fraktion (`card.faction`) in `config.enabledFactions` liegt,
  3. `card.tokenOnly !== true` (außer im expliziten internen Prüfmodus `{ allowToken: true }` für rekursive `Summon`-Ziele — Tokens erscheinen nie in Boostern, Sammlung oder Deckbuilder),
  4. jeder ihrer Skills über alle Level/Tiers sowohl in `config.enabledSkills` enthalten **als auch** in der `SkillRegistry` implementiert ist,
  5. falls `factionFilter` gesetzt ist (z. B. `factionFilter: 'suncrest'`), auch `factionFilter` in `config.enabledFactions` liegt,
  6. bei Meta-Skills (`Empower`, `Evolve`) auch `targetSkillId` / `evolveToSkillId` in `config.enabledSkills` liegen, und
  7. bei `Summon` auch die Zielkarte `summonCardId` rekursiv `isCardUnlocked(..., { allowToken: true }, visited) === true` erfüllt (mit Zyklenschutz über ein `visited`-Set).
- **Einheitliche Anwendung:** Sammlung, Deckbuilder, Booster-/Belohnungspools, KI-Deck-Auswahl und Engine-Start-Validator (`validateDeck`) beziehen ihren aktiven Kartenpool ausschließlich über diese Funktion — es gibt keine doppelte manuelle Karten-Whitelist.
- **Robustheit bei Änderung der Release-Config:** Wird ein Skill/eine Fraktion deaktiviert, bleiben gespeicherte Decks erhalten; `validateDeck()` liefert typisierte Fehlercodes (`LOCKED_FACTION`, `LOCKED_SKILL`, `LOCKED_CARD`), sodass der Deckbuilder betroffene Decks klar als vorübergehend gesperrt markiert.

### 2.4 Verbindliche Ordnerstruktur (synchron zu `docs/12`)

```text
/
├── AGENTS.md                  # Zentrale Agenten-Leitlinien (F8.2)
├── docs/                      # Konzeption & Detail-Verträge (00–12 + README.md)
├── scripts/
│   └── balance-sim.ts         # Headless Balancing-CLI (Deck A vs. Deck B, npm run sim)
├── src/
│   ├── engine/                # Reine Spiellogik (0 UI-/DOM-Abhängigkeiten)
│   │   ├── types.ts           # Kern-Interfaces, BattleState, BattleEvent[]
│   │   ├── rng.ts             # Serialisierbarer Mulberry32 PRNG + Seed-Ableitung
│   │   ├── battleEngine.ts    # initBattle, playTurn, cloneBattleState, resolveCardStats
│   │   ├── targeting.ts       # Smart-Random Zielauswahl (Heal, Inspire, Weaken, Snare, ...)
│   │   ├── validation.ts      # isCardUnlocked, validateDeck
│   │   └── skills/            # Skill-Registry & modulare Skill-Handler (wave1/, ...)
│   ├── ai/                    # Monte-Carlo-KI & Web Worker
│   │   ├── monteCarlo.ts      # Determinization + zeitbudgetierte/fixe Rollouts
│   │   ├── workerProtocol.ts  # Typisiertes Request/Response-Protokoll
│   │   └── ai.worker.ts       # Web-Worker-Entrypoint
│   ├── data/                  # Stark typisierte TS-Kartendaten & Ökonomie-Tabellen
│   │   ├── factions.ts        # 5+1 Tierwelt-Fraktionen
│   │   ├── commanders.ts      # 9 Commander (Lv 1–10)
│   │   ├── cards.ts           # 65 Hauptkarten + 2 Summon-Tokens
│   │   ├── economy.ts         # SP-, Salvage-, Craft-, Booster- & Pity-Tabellen
│   │   └── releaseConfig.ts   # enabledFactions, enabledSkills, activeWave
│   ├── store/                 # Zustand-Stores & localStorage-Persistenz
│   │   ├── saveSchema.ts      # SaveDataV1, ActiveMatchSnapshot, Zod-Validation, DeckCardRef-Sync
│   │   ├── useGameStore.ts    # Sammlung, Decks, Gold/SP, Booster, Kampagne, Settings
│   │   └── useBattleStore.ts  # Laufendes Match, Worker-Lifecycle, Event-Playback-Queue
│   ├── components/            # React + Tailwind + Framer Motion UI (Mobile-Landscape)
│   └── pages/                 # Hauptansichten (Home, BattleArena, DeckBuilder, Shop)
└── tests/
    ├── engine/                # architecture, rng, turnPipeline, skills.wave1
    ├── data/                  # catalog (74 Karten + 2 Tokens), economy
    └── ai/                    # monteCarlo (Determinismus, Zeitbudget, Surge/Empty-Deck)
```

### 2.5 Datenmodell-Überblick (High-Level)
- **Statische Definition (`CardDefinition = MainCardDefinition | CommanderDefinition`)**: `id`, `name`, `type`, `faction`, `rarity`, `wave`, `delay` (konstant über alle Tiers/Level), `tokenOnly?`, 9-Parameter-`SkillDefinition[]`, Level-/Fusions-Tabellen (`single`, `dual`, `quad` bzw. `levels` `Lv 1–10` bei Commandern).
- **Sammlung, Decks & Persistenz (`SaveDataV1`, Key `beastfront.save.v1`)**:
  - `OwnedCardEntry`: `{ definitionId, fusionTier, level, count }` (Auto-Salvage-Cap `8` Basiskopien, `4` bei `Legendary`).
  - `commanders`: `Record<string, { level: number }>` (einzigartig `Lv 1–10`).
  - `DeckCardRef`: `{ definitionId, fusionTier, level }` (max. `5` Deck-Slots im MVP) mit atomarem `syncDecksAfterMutation`-Algorithmus bei Upgrade, Fusion (`2→1`) und Commander-Level-Up sowie Anti-Softlock-Invariante (`deckableCardCapacity >= 10` für Salvage **und** Fusion).
  - `campaignProgress`, `pity`, `stats`, `starterPackClaimed`, `settings` (`playbackSpeed`, `showCombatLog`, `preferredMode`, `audioMuted`).
  - **Match-Recovery bei Browser-Refresh**: Separater `localStorage`-Key `beastfront.activeMatch.v1` speichert `ActiveMatchSnapshot` (kompaktes `BattleReplayPayload` ~1–3 KB) und rekonstruiert das laufende Match nach Reload deterministisch ohne Doppel-Belohnungs-Exploit.
- **Kampf-Laufzeitinstanz (`BattleCardInstance`)**: `instanceId`, `definitionId`, `fusionTier`, `level`, `owner`, `baseAttack`, `permanentAttackBonus`, `baseMaxHp`, `permanentMaxHpBonus`, `currentHp`, `maxHp`, `currentDelay`, `hasActivatedThisTurn`, `hasEverActivated`, `defianceEligibleThisTurn`, `hasAttackedThisTurn`, `summonedThisTurn`, `summonUsed`, `skillCooldowns`, `skills[]`, `statuses` (`poison`, `inspire`, `enfeeble`, `ward`, `weaken`, `barrierWard`, `empower`, `silence`, `sap`, `snaredWindow`, `unleashUntilTurn`, `acidDebuff`, `crippleAttackPenalty`, `crippleHpPenalty`, `cripplePool`, `curseBonus`, `witherPool`, `absorbRemaining`, `evadeRemaining`, `reflectRemaining`).

### 2.6 Persistenz & Phase-7-Supabase-Architektur (`F7.4`)

#### Phase 5–6 (Client-only MVP & Meta-Game)
- Lokale Persistenz über `localStorage` (`beastfront.save.v1` + `beastfront.activeMatch.v1`) mit expliziter `schemaVersion: 1`, Zod-Validierung beim Laden sowie manuellem JSON-Backup-Export/Import und Deck-Code-Sharing (Base64/JSON).

#### Phase 7 (Supabase-Backend für Cloud-Save & Asynchrones PvP)
- **Kern-Vorteil der reinen TS-Engine**: Dieselbe `src/engine/battleEngine.ts` + `src/ai/monteCarlo.ts` (0 DOM-Abhängigkeiten) läuft unverändert in **Supabase Edge Functions (Deno)** zur serverseitigen Anti-Cheat-Validierung.
- **Postgres-Tabellenschema (5 Kern-Tabellen, exakte SQL-Definition in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md))**:
  1. **`profiles`**: `id` (`auth.users.id`), `display_name`, `rating` (Default `1000`), `save_data` (`jsonb`, `SaveDataV1`), `save_schema_version`, `created_at`, `updated_at`.
  2. **`seasons`**: `id` (z. B. `'2027-s01'`), `name`, `starts_at`, `ends_at`, `bges` (`jsonb` `BattlegroundEffect[]`), `mode` (`'standard' | 'surge'`), `is_active`.
  3. **`defense_decks`**: `user_id`, `deck_snapshot` (`jsonb` `DeckDefinition`), `deck_power_score`, `wave`, `updated_at`. Hochgeladen und gegen `profiles.save_data` + `validateDeck()` über Edge Function `upload-defense-deck` validiert.
  4. **`pvp_matches`**: `id`, `season_id`, `attacker_id`, `defender_id`, `seed` *(serverseitig generiert!)*, `config` (`jsonb`), `attacker_deck`, `defender_deck` *(beide bei Match-Start eingefroren)*, `status` (`'pending' | 'verified' | 'rejected' | 'expired'`), `winner`, `attacker_rating_delta`, `reward_gold`, `reward_sp`, `created_at`, `completed_at`.
  5. **`match_replays`**: `match_id`, `payload` (`jsonb` `BattleReplayPayload`), `turn_count`, `created_at`.
- **Row-Level Security (RLS) Grundprinzip**:
  - **Öffentliche Rangliste**: Nur über eine Read-Only-View `leaderboard_public (id, display_name, rating)` exponiert (kein Zugriff auf fremde `save_data`).
  - **`profiles`**: Nutzer liest eigenes Profil (`auth.uid() = id`) und darf nur `display_name` ändern; `rating`, PvP-Belohnungen und autoritative `save_data`-Updates laufen über Edge Functions (`service_role`).
  - **`seasons`**: `SELECT` öffentlich; Schreibzugriff nur `service_role`.
  - **`defense_decks`**: `SELECT` für authentifizierte Nutzer (oder gekapselt in Matchmaking-Edge-Function); Schreibzugriff nur via `upload-defense-deck` (`service_role`) nach Besitz-/Deck-Prüfung.
  - **`pvp_matches` & `match_replays`**: `SELECT` nur für Beteiligte (`auth.uid() = attacker_id OR auth.uid() = defender_id`); `INSERT`/`UPDATE` **ausschließlich** über `service_role` in Edge Functions.
- **2-Schritt-Edge-Function-Validierungsfluss (Anti-Cheat gegen Seed-Grinding & Gegner-Manipulation)**:
  1. **`POST /functions/v1/start-pvp-match`**: Authentifiziert Angreifer via JWT, wählt gültigen Gegner im Rating-Band (mit Anti-Farming-Sperre gegen wiederholtes Farmen desselben Verteidigers), validiert `attacker_deck` gegen `profiles.save_data`, erzeugt serverseitigen `seed`, speichert `pvp_matches` mit `status = 'pending'` und eingefrorenen Deck-Snapshots + Saison-`BattleConfig`, und liefert `{ matchId, seed, config, enemyDeck, defenderMeta }` zurück.
  2. **Lokale Ausführung + `POST /functions/v1/submit-pvp-replay`**: Der Client spielt das Match lokal (auch Auto-Battle/Skip erlaubt) und sendet `matchId` + `BattleReplayPayload` (Spieler-Aktionen). Die Edge Function lädt den `pending`-Eintrag, lehnt `SURRENDER` für `side: 'enemy'` kategorisch ab, simuliert das gesamte Match serverseitig mit `battleEngine.ts` und **deterministischer Server-Gegner-KI** (`deriveAiSeed(seed, turnNumber)` + festes `fixedEnemyRollouts = 60` statt Wall-Clock-Zeitbudget, siehe `F5.6`), prüft Legalität jeder Spieler-Aktion sowie Übereinstimmung von `winner`, schreibt `match_replays`, berechnet Elo-Delta (Angreifer `K = 32`/`24`, **Offline-Verteidiger `K = 4`, Floor `800`** gemäß `F4.8b`) + Gold/SP (inkl. Anti-Insta-Surrender `playedTurns >= 3`) und aktualisiert `pvp_matches` (`status = 'verified'`) sowie `profiles` in einer Transaktion.
- **Migrationspfad `localStorage (SaveDataV1) → Cloud-Account`**:
  1. Spieler meldet sich erstmals an (Magic Link / E-Mail / OAuth via Supabase Auth).
  2. Client validiert lokales `beastfront.save.v1` lokal via Zod und prüft, ob bereits ein Cloud-`profiles`-Eintrag existiert.
  3. **Erst-Migration (kein Cloud-Save vorhanden)**: Edge Function `import-local-save` prüft `SaveDataV1` gegen Katalog, `ReleaseConfig` und Plausibilitätsgrenzen und speichert ihn als initialen Cloud-Stand.
  4. **Konfliktfall (Cloud-Save und lokaler Stand weichen ab)**: Kein stilles Überschreiben — expliziter **Konflikt-Dialog** im UI (Vergleich Gold, SP, Kartenanzahl, `updatedAt`: *Cloud übernehmen* vs. *Lokal übernehmen*) plus automatischer lokaler JSON-Backup-Download vor jeder Überschreibung.
  5. **Guest-/Offline-Modus (`F7.8`)**: Lokales Quick Battle & Kampagne bleiben dauerhaft ohne Login spielbar; Cloud-Sync und PvP-Arena erfordern einen Account (einmalige `localStorage → Cloud`-Migration mit Konflikt-Dialog bei Login).

### 2.7 Hosting & Qualitätssicherung
- **Hosting (`F7.5`)**: Statische Auslieferung auf **Vercel** oder **Cloudflare Pages** (im MVP komplett kostenlos; ab Phase 7 Anbindung an Supabase-Projekt über Umgebungsvariablen `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
- **CI-Pipeline**: Automatischer Check bei jedem Push (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`).

---

## 3. Diskussionspunkte (Historisch – vollständig entschieden)

*(Sämtliche Architektur-, Persistenz- und Sync-Entscheidungen `F7.1`–`F7.9` sind vollständig abgeschlossen — siehe Abschnitt 4.)*

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F7.1 | UI/App State-Management | **Zustand** | 2026-12-09 |
| F7.2 | Karten-Datenformat (TS vs. JSON) | **Stark typisierte TypeScript-Dateien** (`src/data/`) | 2026-12-09 |
| F7.3 | Package Manager | **`npm`** | 2026-12-09 |
| F7.4 | Langfristige Backend-Wahl | **Supabase** (Postgres + Auth + Edge Functions für serverseitige `battleEngine.ts`-PvP-Validierung; MVP startet lokal mit `localStorage`) | 2026-12-09 |
| F7.5 | Hosting-Plattform | **Vercel oder Cloudflare Pages** | 2026-12-09 |
| F7.6 | Test-Strategie (Vitest / Playwright) | **Vitest** (Engine, Skills, KI) ab Phase 1; später optional **Playwright** (E2E) | 2026-12-09 |
| F7.7 | Skill-Freischaltung / Content-Gating | Zentrale Entwickler-/Release-Konfiguration (`enabledSkills` + `enabledFactions`) + rekursive Karten-Ableitung `isCardUnlocked()` über alle Spielbereiche | 2026-12-09 |
| F7.8 | Cloud-Account-Pflicht & Offline-Modus (Phase 7) | **Lokales Spielen bleibt dauerhaft ohne Login möglich** + einmalige `localStorage → Cloud`-Migration mit Konflikt-Dialog bei Login | 2026-12-10 |
| F7.9 | `DeckCardRef`-Auto-Upgrade bei Ersatzkopien | **Automatisches Deck-Upgrade**: Nach Level-Up zieht das Deck automatisch auf die neue höhere Stufe nach | 2026-12-10 |
