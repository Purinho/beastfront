[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 08 – Roadmap & Entwicklungsprozess

## 1. Ausgangsbasis

Die Umsetzung erfolgt streng modular und schichtweise (Engine-First / TDD), sodass jeder Baustein isoliert durch Vitest und TypeScript-Checks abgesichert ist, bevor die nächste Schicht darauf aufsetzt:
1. Workspace, Vite/React/TS/Tailwind/Vitest-Grundgerüst & statischen Architektur-Guard (`tests/engine/architecture.test.ts`) anlegen.
2. Datenmodell (`types.ts`), vollständigen 74-Karten-Katalog (+ 2 Summon-Tokens) und `ReleaseConfig` (Welle 1: 3 Commander + 24 Karten) inklusive Daten-Tests implementieren.
3. Headless Kampf-Engine (`battleEngine.ts`, Mulberry32-PRNG, 11 Welle-1-Skill-Handler, `BattleEvent[]`) isoliert bauen & mit Vitest absichern.
4. Mobile-First-Landscape Battle-Arena-UI & Framer-Motion-Event-Playback auf das `BattleEvent[]`-Protokoll aufsetzen.
5. Monte-Carlo-KI (Web Worker), Auto-Battle/Skip, Deckbuilder (`localStorage` `SaveDataV1`), MVP-Ökonomie (Gold/SP, Standard-Booster + Pity, Single-Leveln) & Balancing-CLI (`npm run sim`) ergänzen.
6. Meta-Game-Vollausbau (Dual-/Quad-Fusion, Salvage, Crafting, Fraktions-Booster, PvE-Kampagne, Welle-2/3-Skills, Audio/Artworks) und anschließend optional Phase 7 (Supabase-Cloud-Save, asynchrones PvP & BGE-Saisons).

---

## 2. Phasenplan, Qualitäts-Gates & Arbeitsprozess

### 2.1 Verbindlicher Phasenplan & Meilensteine

| Phase | Ziel | Konkrete Ergebnisse / Akzeptanzkriterien (Definition of Done) |
| --- | --- | --- |
| **Phase 0: Konzeption & Audit** *(abgeschlossen)* | Vollständige Spezifikation & Audit in `docs/00`–`12` | Alle Kernfragen geklärt, Power-Budget & Ökonomie rechnerisch geprüft, TypeScript-Vertrag (`docs/12`) & offene Fein-Entscheidungen konsolidiert |
| **Phase 1: Setup & Leitplanken** | Sauberes Projektgerüst + CI-Guards | Vite (`worker.format = 'es'`) + React + TS (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) + Tailwind + Zustand + Zod + Vitest (`npm`); `AGENTS.md` aktiv; `tests/engine/architecture.test.ts` grün |
| **Phase 2: Datenmodell & Kartenkatalog** | Typen, 74-Karten-Katalog & Ökonomie-Tabellen | `src/engine/types.ts`, `validation.ts` (`isCardUnlocked` mit `tokenOnly` + `factionFilter`, `validateDeck`), `SkillRegistry`-Skelett, `src/data/` (5+1 Fraktionen, 9 Commander, 65 Hauptkarten + 2 Tokens, `economy.ts`, `releaseConfig.ts`); `catalog.test.ts` & `economy.test.ts` grün |
| **Phase 3: Headless Battle Engine** | Vollständig getestete Kampf-Logik | `rng.ts` (Mulberry32 + `deriveAiSeed`/`deriveRolloutSeed`), 4-Phasen-Pipeline (`instanceId`-Snapshot, `expiresAfterTurn`, `Standard`/`Surge`, 50-Zug-Limit), 11 Welle-1-Skill-Handler, vollständiges `BattleEvent[]`-Protokoll & `BattleReplayPayload`; `rng.test.ts`, `turnPipeline.test.ts`, `skills.wave1.test.ts` grün |
| **Phase 4: Battle-Arena-UI** | Spielbares Match im Browser | Mobile-First-Landscape Arena (inkl. Hochformat-Rotate-Overlay), Touch-Interaktion (Tap-Vorschau + 2. Tap/Drag), sequenzielles Framer-Motion-Event-Playback (`1x / 2x / Instant` + `layout`-Nachrücken), einklappbares Text-Kampflog, `ActiveMatchSnapshot`-Reload-Recovery (`beastfront.activeMatch.v1`), SVG-Karten-Platzhalter |
| **Phase 5: KI, Deckbuilder & MVP-Ökonomie (MVP-Abschluss)** | Taktischer Gegner, Decks & Start-Progression | Monte-Carlo-KI im Web Worker (`easy`/`medium`/`hard`, max. `400 ms`, `requestId`-Stale-Drop, Watchdog-Fallback), **Auto-Battle** & **Skip** (`SKIP_MATCH` mit Replay-Integrität), Deckbuilder (`localStorage` `SaveDataV1`, Base64/JSON Import/Export, atomarer `DeckCardRef`-Sync), Onboarding-Startpaket, Gold/SP-Belohnungen (inkl. Anti-Insta-Surrender `>= 3` Züge), **Standard-Booster (`100 Gold`, Pity `8`/`25`)**, **Single-Leveln** (Hauptkarten & Commander), Balancing-CLI (`npm run sim`); `monteCarlo.test.ts` grün |
| **Phase 6: Meta-Game, Welle 2/3 & Polish** | Langzeitmotivation, Kampagne & Feinschliff | **Dual-/Quad-Fusion** (inkl. Pre-Fusion-Deck-Warnung & `deckableCardCapacity >= 10`), **manuelles & Auto-Salvage** (25 % ohne Fusions-Klippe + Deck- & Mindest-10-Karten-Schutz), **Direkt-Crafting**, **Fraktions-Booster (`130 Gold`)**, **PvE-Kampagne** (`campaignProgress`), Welle-2/3-Skills (`enabledSkills`/`enabledFactions`), Fantasy-Tierwelt-Artworks, Web-Audio-SFX, optional Playwright E2E |
| **Phase 7: Online, Cloud-Save & Asynchrones PvP** *(optional)* | Community- & Ranglisten-Funktionen | **Supabase** (Auth, Postgres `profiles`/`seasons`/`defense_decks`/`pvp_matches`/`match_replays`, RLS), `localStorage → Cloud`-Migration + Konflikt-Dialog, 2-Schritt-Edge-Functions (`start-pvp-match` & `submit-pvp-replay` mit serverseitiger `battleEngine.ts` + deterministischer `fixedEnemyRollouts`-KI), Saisons & aktive `BattleConfig.bges[]` |

### 2.2 Phasen-übergreifende Qualitäts-Gates (vor Abschluss jeder Phase)
Jede Phase (ab Phase 1) gilt erst als abgeschlossen, wenn alle 4 Befehle lokal und in CI fehlerfrei (`exit 0`) durchlaufen:
1. `npm run typecheck` (`tsc --noEmit` unter `strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes`)
2. `npm run lint` (ESLint ohne Fehler)
3. `npm run test` (`vitest run` — inkl. `architecture.test.ts` und aller bis dahin relevanten Suiten aus `docs/12` §8)
4. `npm run build` (`vite build` inklusive ES-Web-Worker-Bundle)

### 2.3 AI-Agenten-Workflow (VS Code / Antigravity)

Verbindliche Regeldatei ist **`AGENTS.md`** im Repository-Root (`F8.2`):
1. **Strikte Architektur-Grenze**: Code in `src/engine/` und `src/ai/monteCarlo.ts` darf niemals UI-Bibliotheken (`react`, `framer-motion`, `zustand`) oder Browser-DOM-APIs (`window`, `document`, `localStorage`, `Math.random`) importieren (`tests/engine/architecture.test.ts`).
2. **Skill-Registry-Pflicht**: Neue Fähigkeiten werden ausschließlich als modulare `SkillHandler`-Dateien unter `src/engine/skills/` mit eigenen Vitest-Tests implementiert.
3. **Engine-First / TDD (`F8.3`)**: Jede neue Regel und jeder Skill wird zuerst in der Engine + Vitest verifiziert, bevor UI-Animationen darauf aufbauen.
4. **Living Documentation**: Regel-, Datenmodell- oder Ökonomieänderungen während der Implementierung werden zeitnah in den passenden Dateien unter `/docs` sowie in `AGENTS.md` (z. B. exakte Build-/Test-Befehle ab Phase 1) nachgezogen.

### 2.4 Risiken & Gegenmaßnahmen

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| **Scope Creep** | Frühzeitiges Verzetteln in Welle-2/3-Skills, Fusionen & Supabase | Striktes Phasen-Gating: Phase 1–5 = MVP mit 11 Welle-1-Skills; Fusion/Kampagne erst Phase 6; Supabase erst Phase 7 |
| **Unklare Regel-Grenzfälle** | Widersprüchliche Engine-Implementierungen bei Nachrücken / Delay / Targeting | Sämtliche Pipeline-Invarianten (`instanceId`-Snapshot, `expiresAfterTurn`, `0-Attack ≠ 0-Damage`) vor Phase 1 in `docs/02`, `docs/09` & `docs/12` festgezogen |
| **Animations- & Worker-Desync** | UI zeigt falsche HP/Slots oder verarbeitet veraltete KI-Antworten nach Auto/Skip | Strikte Event-Queue + `Instant`-Sync am Zugende + monotone `requestId` (Stale-Response-Drop) + Worker-Watchdog-Fallback (`docs/05` §2.3) |
| **KI blockiert Browser-UI / langsames Skip** | Ruckeln bei 60 FPS oder 12 s Wartezeit bei Skip | ES-Web-Worker mit `<= 400 ms` Budget pro Zug; eigener `SKIP_MATCH`-Pfad mit `40 ms`/Zug (`maxRollouts = 24`) |
| **Balancing-Sackgasse** | Einzelne Karten/Combos dominieren Welle 1 | Power-Budget-Audit vor Phase 1 (`docs/10`) + Headless-Balancing-CLI (`npm run sim`) direkt ab Phase 5 |
| **PvP-Manipulation (Phase 7)** | Seed-Grinding oder gefälschte Gegnerzüge im Client | Serverseitiger Seed + eingefrorene Decks bei `start-pvp-match`; `submit-pvp-replay` verifiziert mit derselben `battleEngine.ts` + deterministischem `fixedEnemyRollouts` |

---

## 3. Diskussionspunkte (Historisch)

*(Alle Grundsatzfragen `F8.1`–`F8.4` sind entschieden — siehe §4. Die Go-Voraussetzungen aus `F8.4` sind vollständig erfüllt; sobald der Nutzer die gesammelten offenen Fein-Entscheidungen aus dem Dokumentations-Audit bestätigt, startet unmittelbar Phase 1.)*

- ~~**F8.1 – Reihenfolge nach dem MVP**~~ → Entschieden (siehe §4).
- ~~**F8.2 – AI-Workflow-Konfiguration**~~ → Entschieden: `AGENTS.md` (siehe §4).
- ~~**F8.3 – Qualitätsanspruch / Tests**~~ → Entschieden: Strikte Vitest-Testpflicht (siehe §4).
- ~~**F8.4 – Einstiegspunkt für die Umsetzung**~~ → Voraussetzungen erfüllt (`docs/00`–`12` abgeschlossen).

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F8.1 | Priorität nach Phase 4 | **Battle Arena → Deckbuilder & Monte-Carlo-KI → Salvage/Quad-Fusion & PvE-Kampagne → Supabase-PvP** | 2026-12-09 |
| F8.2 | Regeldateien für AI-Agenten | **`AGENTS.md` als zentrale Agenten-Regel** | 2026-12-09 |
| F8.3 | Test-Pflicht für Engine-Änderungen | **Strikte Vitest-Testpflicht** für jede neue Engine-Regel und jeden Skill | 2026-12-09 |
| F8.4 | Go-Kriterium für Phase 1 | **Start von Phase 1 (Vite-Projekt-Setup), sobald Spielname (`F1.1`) und die 5+1 Fantasy-Tierwelt-Fraktionsnamen (`F3.2`) kurz skizziert sind** *(erfüllt; zusätzlich vollständiger Vertrag in `docs/09`–`12` fertiggestellt)* | 2026-12-09 |
