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
| **Phase 8: Visuelles Redesign & Kinder-UX** *(abgeschlossen – [docs/13](./13-kinder-ux-tutorial-und-redesign.md) & [docs/16](./16-mobile-und-tablet-querformat-ux.md))* | Lebendiges Fantasy-Abenteuer für 10-Jährige (Smartphone-/Tablet-Querformat) | Mobile-Game-Shell (`36–40 px` Statusleiste + Vollbild-Button + `safe-area-inset`), SVG/CSS-**Abenteurer-Lager-Hub**, Hybrid-**3-Zonen-Battle-Arena** (Hand rechts bei `<= 520 px` Höhe, `field`-Kompaktkarte), **6 Biom-Schlachtfelder**, Kampf-Juice, Booster-/Truhen-Spektakel, kindgerechte Begriffe, Favoriten-Stern, `deckPowerScore`-Balken & **Deck-Assistent**; optimiert für Smartphone- & Tablet-Querformat |
| **Phase 9: Interaktiver Story-Prolog & Progressive Unlock** *(implementiert – [docs/13](./13-kinder-ux-tutorial-und-redesign.md) §7)* | Begeisternder Einstieg in 60 Sek. | Namens-/Tier-Avatar-Auswahl mit sechs Porträts, **4 geführte deterministische Lern-Duelle** mit *Professor Uhu* (einmalige Gold-/SP-Belohnungen, Gratis-Starter-Booster & Schmiede-Einweisung), Skip-Pfad, abwärtskompatibler Tutorial-Fortschritt und aus Tutorial/Kampagne abgeleitete Modi-Freischaltungen |
| **Phase 10: 1vs1 Live-PvP & Supabase Realtime** *(implementiert – [docs/15](./15-live-pvp-und-multiplayer.md))* | Echte Live-Duelle gegen Freunde & Online-Gegner | **Supabase Anonymous Auth**, `0002_live_pvp.sql` (`live_rooms`, `matchmaking_queue`) + 4 Edge Functions, **Freundes-Duell** (`BAER-42`, kein Timer), **Online-Matchmaking** (`deckPowerScore` + Elo + ~20 s Bot-Fallback, 25-s-Zündschnur, 45-s-Reconnect), **6 Tier-Emotes** (kein Text-Chat) & Offline-Übungs-Live-Bot |
| **Phase 11: Große Weltkarte, Katalog-Erweiterung & Prüfungsturm** *(geplant – [docs/14](./14-kampagne-weltkarte-und-pruefungsturm.md))* | Wochenlanger Solo-Abenteuer-Umfang | Illustrierte SVG-Weltkarte (**6 Regionen × 11 Stationen = 66 Hauptmissionen**), **3-Sterne-System + Regions-Truhen**, Regions-Wetter, Riesen-Bosse, Taktik-Rätsel, Dialog-Sprechblasen, **6–12 Boss-Karten + 12–18 neue sammelbare Karten**, **Prüfungsturm / Endlos-Gauntlet** |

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
| F8.5 | Umsetzungs-Reihenfolge Redesign & Live-PvP | Nach Abnahme der Konzepte `docs/13`–`15`: **Phase 8 (Visuelles Redesign & Kinder-UX) → Phase 9 (Story-Prolog & Progressive Unlock) → Phase 10 (1vs1 Live-PvP & Supabase Realtime) → Phase 11 (Große Weltkarten-Kampagne 66+4, Katalog & Prüfungsturm)** | 2026-12-11 |

---

## 5. Backlog / Offene Verbesserungen

| ID | Bereich | Beschreibung | Betroffene Stellen | Erfasst am |
| --- | --- | --- | --- | --- |
| **B1** | Ökonomie & PvP-Arena | **✅ Umgesetzt (2026-12-14) – Revanche- & Farming-Schlupfloch geschlossen:** Schnellkampf (`quick_battle`) auf reinen Trainingsmodus (`0 Gold / 0 SP`, `zeroRewardReason: 'training_mode'`) umgestellt; PvE-Kampagnen-Wiederholungen auf max. `3` belohnte Durchgänge pro Kalendertag gedeckelt (`CAMPAIGN_DAILY_REPEAT_LIMIT = 3`, ab 4. Wiederholung `campaign_repeat_limit`); PvP-Arena blendet Revanche nach **Sieg** komplett aus (Anti-Win-Trading) und erlaubt Revanche nur nach **Niederlage** (ohne wiederholten Trostpreis bei erneuter Revanche-Niederlage, voller Gewinn bei Sieg). | `src/data/economy.ts`, `src/store/saveSchema.ts`, `src/store/usePlayerStore.ts`, `src/store/useArenaStore.ts`, `src/store/useBattleStore.ts`, `src/pages/BattleArena.tsx`, `src/pages/CampaignPage.tsx`, `docs/11-oekonomie-und-progression.md` | 2026-12-12 |
| **B2** | i18n & Skill-Benennung | **✅ Umgesetzt (2026-12-14) – Skill `Mark` → `Curse` / „Fluch“:** Da das Spiel noch nicht live ist, wurden neben DE-Anzeigenamen (**„Fluch“**, Status **„Verflucht“** / *Cursed*) und Kartenumbenennungen (`hh_09` *Fluch-Mantis* → **„Bann-Mantis“** / *Spellban Mantis*, `vf_12` *Mal-Hyäne* → **„Fluch-Hyäne“** / *Cursefang Hyena*) auch alle internen Skill-/Status-IDs konsistent auf **`Curse`** / **`curse`** / **`curseBonus`** umbenannt. | `src/engine/`, `src/data/cards.generated.ts`, `src/i18n/content/`, `docs/09-skill-spezifikation.md`, `docs/10-karten-design-und-katalog.md` | 2026-12-13 |
| **B3** | Karten-Design & Artworks | **✅ Umgesetzt (2026-12-14) – `sw_10` differenziert:** `sw_10` *Klingen-Luchs* (`Blade Lynx`) in **„Sturm-Gepard“** (*Storm Cheetah*) umbenannt (`sw_02` *Klippen-Luchs* bleibt), altes Luchs-Artwork für `sw_10` deaktiviert (`AVAILABLE_CARD_ARTWORKS`) und in `docs/artworks-status.md` als `rework-hd` (Priorität 1) zur Neugenerierung vorgemerkt. | `docs/10-karten-design-und-katalog.md`, `src/data/cards.generated.ts`, `src/i18n/content/cards.en.ts`, `src/data/artworks.ts`, `docs/artworks-status.md` | 2026-12-13 |
| **B4** | Kampf-Engine / UX-Klarheit | **✅ Umgesetzt (2026-12-14) – `Absorb`-Pool & `BLOCK!`-Feedback:** Kein Engine-Bug (passiver `Absorb 2`-Pool greift korrekt ab Ausspielen auch bei `Delay 3`; Rest `1` war bereits 1× verbrauchter Pool). Anzeige geschärft: Restkapazität als `X/Y übrig` (`Absorb`/`Evade`/`Reflect`) im Modal und Tooltip, `BLOCK!`-Popup statt `-0` bei vollständig geblocktem Schaden sowie präzise Log-Einträge (`log.damageBlocked`, `log.damageDealtAbsorbed`). | `src/store/useBattleStore.ts`, `src/components/BattleCard.tsx`, `src/components/CardFrame.tsx`, `src/components/CardDetailModal.tsx` | 2026-12-13 |
| **B5** | UI / Battle Arena | **✅ Umgesetzt (2026-12-14):** Volle, mehrzeilig umbrechende Titelanzeige im `CardDetailModal`-Header (breiteres Modal `max-w-[580px] tall-landscape:max-w-[620px]`) und 2-zeiliger Namensumbruch (`line-clamp-2 break-words`) auf `CardFrame` in `size="detail"` und `"shop"`. | `src/components/CardDetailModal.tsx`, `src/components/CardFrame.tsx` | 2026-12-13 |
| **B7** | UI/UX Mobile Deckbau | **✅ Umgesetzt (2026-12-14):** Kompakte `<select>`-Filter-Dropdowns (inline auf `lg:tall-landscape`, im 2-Spalten-Dropdown-Popover auf `compact-landscape`/schmaleren Screens) statt mehrzeiliger Chip-Buttons. | `src/pages/DeckBuilderPage.tsx` | 2026-12-13 |
| **B8** | Meta-Game / Shop | **✅ Umgesetzt (2026-12-14) – `5×` Multi-Booster + 3-Phasen-Öffnungsanimation:** Festes `5×`-Bündel (`500 Gold` Standard / `650 Gold` Fraktion, `15` Karten mit atomarer sequenzieller Pity- & Auto-Salvage-Auswertung) plus 3-stufige Framer-Motion-Öffnungsanimation (Pack-Glühen + Abreißstreifen + Lichtblitz + `packRip`-SFX → gestaffeltes Austeilen ins `1×3`/`5×3`-Grid mit verstecktem Rarity-Schimmer → 3D-`rotateY`-Flip + `epicReveal`/`legendaryFanfare`-SFX + `55 ms`-Aufdeck-Welle mit Instant-Skip). | `src/pages/ShopPage.tsx`, `src/store/usePlayerStore.ts`, `src/audio/sfx.ts` | 2026-12-13 |
| **B9** | Onboarding / Tutorial & Kampagne | **✅ Umgesetzt (2026-12-14) – In-App-Tutorial statt separatem Popup + Kampagnen-Skill-Lernen & Konfig-Stopp (Spezifikation festgelegt in `docs/13` F13.9/F13.10):** `PrologPage` entfällt zugunsten eines echten In-App-Walkthroughs (`WelcomePage` → deterministischer Demo-Kampf in `BattleArena` [vermittelt `Armor`, `Wall`, `Ward`, `Heal`, `Strike`] → Gratis-Booster in `ShopPage` → Aufwerten + Decktausch in `DeckBuilderPage` → `CampaignPage`). Orientierung am TU-Tutorial-Overlay: kompaktes Uhu-Mentor-Banner direkt über dem echten UI mit hervorgehobenem Zielbereich, Hybrid-Führung (Start-Pfad strikt, danach weiche Erstbesuchs-Coachmarks) und jederzeitiger „Tutorial beenden“-Option (schaltet Basis-Hub frei, Kampagnen-Unlocks laufen normal weiter). Kampagnen-Skill-Schule per Kombi-Modell (`seenSkillIds`, Vorab-Briefing + max. 2 In-Battle-Skill-Pausen pro Kampf), Option-A-Entzerrung in K1 & K6 sowie striktes `ReleaseConfig`-Stopp-Gate via `isCardUnlocked()` (`isMissionBlockedByConfig`). | `src/data/tutorial.ts`, `src/data/campaign.ts`, `src/data/progression.ts`, `src/store/saveSchema.ts`, `src/store/usePlayerStore.ts`, `src/store/useBattleStore.ts`, `src/components/TutorialOverlay.tsx`, `docs/13-kinder-ux-tutorial-und-redesign.md` | 2026-12-14 |
| **B10** | UI/UX Deckbau | **✅ Umgesetzt (2026-12-14):** Einheitliches Oben/Unten-Layout auf allen 3 Zielgeräten (Desktop, Pixel 8 Pro, iPad Mini): Oben schlanke 1-Zeilen-Deck-Steuerleiste (`⋯`-Menü, `deckPowerScore`, `Assistent ✨`, Spielen-CTA) über einer vollbreiten **1-reihigen `10×1`-Deck-Zeile** (Commander links + 10 überlappungsfreie Deck-Karten; auf `compact-landscape` ohne Namen mit Artwork/Delay/Skill-Icons/`ATK`/`HP`, auf `tall-landscape` mit 1-zeiligem Namen); unten vollbreite Sammlung mit getrennten Tabs (*Einheiten* / *Anführer* / *Alle*), kompakten Filter-Dropdowns (B7) sowie horizontaler Karten-Schiene auf Smartphone bzw. Multi-Spalten-Grid auf Tablet/Desktop (`1 Tap` = Details/Leveln, `+` = ins Deck, Drag & Drop zwischen Sammlung und Deck). | `src/pages/DeckBuilderPage.tsx`, `src/components/CardFrame.tsx`, `docs/16-mobile-und-tablet-querformat-ux.md` | 2026-12-14 |
| **B11** | UI / Kampf-Playback | **✅ Umgesetzt (2026-12-15) – Sequenzielles Event-basiertes Kampf-Playback (kein vorzeitiger Endstand):** `playTurn` zeichnet über `PlayTurnOptions.recordSnapshots` pro `BattleEvent` einen geklonten Zwischen-Snapshot (`eventSnapshots`) auf (inkl. unverändertem Vor-Treffer-`Absorb` auf `ATTACK_DECLARED` und initialen Passiv-Pools auf `CARD_PLAYED`). `useBattleStore` hält während `playing_events` einen separaten `displayState` und `activatingCardId` und schreitet die `PlaybackStep[]`-Queue Event für Event ab (inkl. eigenem Delay für `CARD_ACTIVATION_STARTED` und `FIELD_COMPACTED`, sofortigem Flush bei `speed === 0` / `skip()` sowie Übergabe in `BattleArena` und `BattleFxOverlay`), bevor am Zugende auf `result.nextState` synchronisiert wird. | `src/engine/types.ts`, `src/engine/combat.ts`, `src/engine/battleEngine.ts`, `src/store/useBattleStore.ts`, `src/pages/BattleArena.tsx`, `src/components/BattleFxOverlay.tsx`, `tests/engine/playbackSnapshots.test.ts`, `tests/store/battlePlayback.test.ts` | 2026-12-15 |
