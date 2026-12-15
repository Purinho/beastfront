# AGENTS.md — Projekt-Leitlinien & Wissensstand

Diese Datei dient allen AI-Agenten als zentrale Orientierung für dieses Repository. Sie fasst den **aktuell bekannten Stand**, verbindliche **Architektur-Leitplanken** und den **Arbeitsablauf mit `/docs`** zusammen.

---

## 0. General Instructions
- Always answer concisely.


---

## 1. Projekt-Überblick & Aktuelle Phase

- **Projekt**: **Beastfront** — Rundenbasiertes, taktisches Auto-Battler-Kartenspiel im **Fantasy-Tierwelt-Setting** mit Deckbuilding-Elementen, inspiriert vom Spielprinzip von *Tyrant Unleashed*, als **Mobile-First-WebApp (Querformat-optimiert)** und öffentliches Web-Spiel mit asynchronem PvP.
- **Aktuelle Phase**: **Phase 8 abgeschlossen, Phase 9 & Phase 10 (1vs1 Live-PvP & Supabase Realtime) implementiert (Phase 11 Weltkarte & Prüfungsturm als nächstes)**. Vollständiger 76-Karten-Katalog (`9` Commander + `65` Hauptkarten + `2` Tokens, Welle 1–3 aktiv via `WAVE3_RELEASE_CONFIG`), alle 38 Welle-1–3-Skills, Schlachtfeld-Effekte (`BattlegroundEffect` inkl. kuratierter Quick-Battle-Presets), Monte-Carlo-KI im Web Worker, Mobile-First-3-Zonen-Battle-Arena mit 6 Biom-Kulissen & Web-Audio-SFX, In-App-Tutorial (`TutorialBanner`, `SkillIntroModal`, progressive Unlocks), DE/EN-i18n inkl. Skill-Erklärungen, Deckbuilder (`SaveDataV1`, Dual-/Quad-Fusion, Salvage, Crafting, `deckPowerScore`, Deck-Assistent), Booster (`5×`-Bündel + 3-Phasen-Animation + Pity), PvE-Kampagne (6 Kapitel / 24 Missionen), 3-Säulen-Kolosseum (Online-Live-PvP mit 25-s-Zündschnur & 6 Tier-Emotes, Freundes-Duell `BAER-42`, Asynchrone Arena mit `0001_phase7_pvp.sql` & `0002_live_pvp.sql` + Edge Functions), PWA-Icons und Headless-Balancing-CLI (`npm run sim`) sind implementiert und verifiziert.
- **Urheberrechts- & Eigenständigkeits-Regel**: Nur die Spielmechanik dient als Inspiration. Es werden **keine** geschützten Namen, Lore-Texte, Artworks oder exakten Kartendaten aus *Tyrant Unleashed* übernommen.
- **Sprachkonvention**: Nutzerkommunikation und Dokumentation (`/docs`) erfolgen auf **Deutsch**. Späterer Quellcode, Dateinamen und Code-Bezeichner folgen (sofern nicht anders entschieden) auf **Englisch**.
- **Internationalisierung (i18n)**: Das Spiel-UI ist in **DE + EN** verfügbar (`src/i18n/`, `SupportedLocale`, `settings.locale` im Save, Header-Umschalter). Alle UI-Texte laufen über `useI18n()`/`translate()`; Karten-, Fraktions-, Kampagnen-, Skill- und Statusnamen liegen als Content-Mappings in `src/i18n/content/`. `src/engine/` und `src/ai/` bleiben i18n-frei (nur IDs). Neue Sprachen: `SupportedLocale` + `SUPPORTED_LOCALES` + Save-Schema-Enum erweitern, `locales/<lang>.ts` als `Record<TranslationKey, string>` und Content-Mappings ergänzen; `tests/i18n/i18n.test.ts` prüft Key-/Platzhalter-Parität und Vollständigkeit.

---

## 2. Dokumentations- & Diskussions-Workflow (`/docs`)

Der zentrale Einstiegspunkt der Projektspezifikation ist [docs/README.md](./docs/README.md), der auf die Mechanik-Referenz (`00`) sowie zwölf Detail-Dokumente (`01` bis `12`) verweist (inkl. [docs/12-engine-und-datenmodell-vertrag.md](./docs/12-engine-und-datenmodell-vertrag.md) als verbindlichem Code-Vertrag für Phase 1–5):

1. **Vor jeder Entscheidung prüfen**: Bevor Design- oder Implementierungsdetails festgelegt werden, immer zuerst die zugehörige Datei in `/docs` lesen — insbesondere den Abschnitt **Getroffene Entscheidungen**.
2. **Nichts eigenmächtig vorwegnehmen**: Offene Diskussionspunkte (`Fx.y` in den Detail-Dokumenten) dürfen nicht stillschweigend vom Agenten entschieden werden. Bei Unklarheiten aktiv Rücksprache halten.
3. **Entscheidungen dokumentieren**: Sobald der Nutzer eine offene Frage entschieden hat, wird das Ergebnis in der Tabelle **Getroffene Entscheidungen** des jeweiligen Dokuments (mit Datum) festgehalten und bei Bedarf der Status in [docs/README.md](./docs/README.md) aktualisiert.
4. **Living Documentation**: Spätere Regel-, Skill- oder Architekturänderungen werden immer zeitnah in den passenden `/docs`-Dateien nachgeführt, damit Spezifikation und Code konsistent bleiben.

---

## 3. Festgelegtes Spielprinzip & Kernregeln (Stand: 2026-12-10)

Alle wesentlichen Spielregeln, Skills, Kartenwerte und Ökonomie-Kurven sind in `docs/00`–`docs/11` entschieden (Details siehe jeweilige Tabelle **Getroffene Entscheidungen** sowie `docs/09`–`11`):

- **Deck-Aufbau & Limits**: Exakt **1 Commander + 10 Karten** (`Assault` und `Structure`), **max. 2 Kopien pro Karte** (max. **1 bei `Legendary`**), **4 Raritäten** (`Common`, `Rare`, `Epic`, `Legendary`), **5 Tierwelt-Hauptfraktionen + 1 Wildcard-Fraktion** (*Starter-Trio:* **Eisenbau** / *Ironburrow*, **Sturmschwinge** / *Stormwing*, **Giftzahn-Klan** / *Venomfang*; *Weitere:* **Tiefschwarm** / *Hollowhive*, **Sonnenhain** / *Suncrest* [Elche, Wisente, Eulen, Kraniche]; *Wildcard:* **Urgeister** / *Primordial* — analog *Progenitor*).
- **Kartenkatalog (`docs/10`)**: Gesamt-Zielkatalog **9 Commander + 65 Hauptkarten = 74 Karten + 2 Summon-Tokens** (`tok_spark`, `tok_larva`; Welle 1 zum Launch: **3 Commander + 24 Karten** über das Starter-Trio); **Delay bleibt über alle Fusionen konstant**; Commander sind einzigartig (**`Lv 1–10` per SP**, nicht in Boostern).
- **Kartentypen**:
  - **Commander**: Steht ab Start auf dem Feld, hat HP und Skills. Fällt er auf `<= 0 HP`, ist das Match verloren.
  - **Assault (Einheiten)**: Besitzen `Attack`, `HP`, `Delay` und Fähigkeiten.
  - **Structure (Gebäude)**: Stehen hinten (`Attack = 0`), nicht direkt durch Assaults angreifbar (nur via `Siege`/`Mortar`; `Wall`-Structures fangen Commander-Angriffe ab).
- **4-Phasen-Zug- & Kampf-Pipeline (`docs/09`)**:
  - Beide Spieler starten mit **3 Handkarten**; Modus-Flag `standard` vs. `surge` (Verteidiger beginnt).
  - **1. Upkeep**: `Delay -1` für bereits liegende eigene Karten (`Delay > 0`) *vor* dem Ausspielen; Start-of-Turn-Effekte.
  - **2. Play**: Pflichtzug (**1 Karte** ganz rechts ausspielen, **1 nachziehen** bis Handlimit 3; kein Passen/Abwerfen, kein Fatigue-Schaden).
  - **3. Activation**: Strikte Reihenfolge `Commander → Structures (L→R) → Assaults (L→R)` über `instanceId`-Snapshot (verhindert Index-Sprung bei `Counter`-Tod + sofortigem Nachrücken), Skills oben→unten, danach Angriff bei `effectiveAttack > 0`; **sofortiges Nachrücken nach links** bei jedem Einzel-Kill.
  - **4. End of Turn**: `Poison`-Schaden (defensiv `When attacked`, ignoriert Schutz & `Enfeeble`, Decay `Math.floor(poison / 2)`), Ablauf temporärer Effekte über `expiresAfterTurn <= state.turnNumber`, **50-Zug-Limit** insgesamt.
- **Starter-Skills & Content-Gating**: **11 Starter-Skills** (`Strike`, `Heal` [Assaults], `Armor`, `Ward` [Per-Hit], `Inspire`, `Pierce`, `Feast` [klassisches Heal-Feast nur gegen Assaults nach `Counter`], `Poison` [defensiv], `Raze`, `Counter`, `Wall`; kein `Cleanse`) mit TU Smart-Random Targeting; übrige Welle-2/3-Skills/Fraktionen werden über zentrale Entwickler-/Release-Konfiguration (`activeWave`, `enabledSkills`, `enabledFactions`) mit automatischer Karten-Ableitung `isCardUnlocked()` (inkl. `card.wave <= config.activeWave`, `tokenOnly` & `factionFilter`) freigeschaltet.
- **Meta-Game & Ökonomie (`docs/11`)**: 2-Währungen-Modell (**Gold** + **SP**), **Onboarding-Startpaket** (`200 Gold`, `40 SP`, `3` Starter-Commander `Lv 1`, `15` Welle-1-Startkarten inkl. Starter-Deck *Drei-Klauen-Vorhut* + `5` Reserve), **max. 5 Deck-Slots**, **25 %-Salvage ohne Fusions-Klippe**, Anti-Softlock-Invariante `deckableCardCapacity >= 10` (für Salvage **und** Fusion), Pity-Booster (`8` Epic+ / `25` Legendary), Anti-Insta-Surrender (`>= 3` eigene Züge), Browser-Refresh-Recovery über `ActiveMatchSnapshot` (`beastfront.activeMatch.v1`). **Phase 5 (MVP)** enthält Quick Battle + Deckbuilder (`localStorage` `SaveDataV1`, `DeckCardRef`-Sync, Deck-Import/-Export, `BattleConfig.bges[]`) + Gold/SP-Belohnungen, Standard-Booster, Single-Leveln & Balancing-CLI; **Phase 6** schaltet Dual-/Quad-Fusion, Salvage, Crafting, Fraktions-Booster & PvE-Kampagne frei; **Phase 7** asynchrones Supabase-PvP.
- **KI & UI**: **Monte-Carlo-KI direkt ab Anfang im Web Worker** (max. `400 ms` Zeitbudget), Auto-Battle, Skip, Balancing-CLI; dunkles warmes Fantasy-UI (Mobile-First Querformat), SVG-Platzhalter im MVP, `1x/2x/Instant`-Playback + einklappbares Kampflog.

---

## 4. Geplanter Tech-Stack & Architektur-Leitplanken (ab Phase 1)

### Festgelegter Tech-Stack
- **Frontend & UI**: React, TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Vite, Tailwind CSS
- **Animationen**: Framer Motion
- **State-Management**: Zustand
- **Daten-Validierung**: Zod (`localStorage`-Savegames, Deck-Imports, Phase-7-Payloads)
- **Testing**: Vitest (strikte Testpflicht für jede Engine-Regel & jeden Skill; später optional Playwright E2E)
- **Daten & Tooling**: Stark typisierte TypeScript-Kartendaten (`src/data/`), Package Manager `npm`
- **Persistenz, Backend & Hosting**: MVP lokal mit `localStorage` (`beastfront.save.v1` + `beastfront.activeMatch.v1`); später **Supabase** (Postgres, Auth, RLS, Edge Functions für serverseitige `battleEngine.ts`-PvP-Validierung); Hosting auf **Vercel** oder **Cloudflare Pages**

### Verbindliche Architektur-Regeln für die spätere Implementierung
1. **Strikte Trennung von Engine und UI**: Code in `src/engine/` und `src/ai/` darf **keine** Abhängigkeiten zu `react`, `framer-motion` oder Browser-DOM-APIs (`window`, `document`) enthalten.
2. **Event-Log-Schnittstelle**: Die Engine arbeitet rein datenbasiert (`GameState + Action -> { nextState, events }`). Das React-UI berechnet keine eigene Kampffolgen-Logik, sondern spielt das zurückgegebene `BattleEvent[]`-Log visuell ab.
3. **Determinismus**: In der Engine ist kein direktes `Math.random()` erlaubt. Zufallsereignisse müssen über einen **Seeded PRNG** laufen, damit Tests, Replays und Monte-Carlo-Simulationen reproduzierbar bleiben.
4. **Modulare Skill-Registry**: Alle Kartenfähigkeiten werden datengetrieben über eine zentrale Skill-Registry (`src/engine/skills/`) registriert — keine monolithischen `switch`-Blöcke quer durch die Kampf-Schleife.
5. **Engine-First & Test-Absicherung**: Regeln und Skills werden zuerst isoliert in der Engine implementiert und mit Vitest-Tests abgesichert, bevor UI-Komponenten oder Animationen darauf aufbauen.

### Geplante Ziel-Ordnerstruktur (nach Projekt-Setup)
```text
/
├── AGENTS.md              # Diese Leitlinien
├── docs/                  # Konzeption & Detail-Spezifikationen (Anker: docs/README.md)
├── scripts/               # Headless Balancing-CLI (balance-sim.ts)
├── src/
│   ├── engine/            # Reine TypeScript-Kampf-Engine (types, battleEngine, rng, targeting, validation, skills/)
│   ├── ai/                # Gegner-KI (Monte-Carlo, Worker-Protokoll, Web Worker)
│   ├── data/              # Fraktionen, Commander, Karten-Definitionen, Ökonomie, Release-Config
│   ├── i18n/              # Übersetzungen (locales/, content/), useI18n-Hook
│   ├── store/             # Persistenz (localStorage), Sammlung, Decks, Playback-State
│   ├── components/        # UI-Komponenten (BattleArena, CardView, DeckBuilder)
│   └── pages/             # Hauptansichten
└── tests/                 # Vitest-Testsuiten (engine/, data/, ai/)
```

---

## 5. Build-, Lint- & Test-Befehle

- `npm run dev` — Vite Dev-Server starten
- `npm run typecheck` — TypeScript-Typprüfung (`tsc --noEmit`)
- `npm run lint` — ESLint über alle `.ts`/`.tsx`-Dateien
- `npm run test` / `npm run test:watch` — Vitest-Testsuiten (`engine/`, `data/`, `ai/`)
- `npm run build` — Typprüfung + Produktions-Build (`dist/`)
- `node scripts/gen-cards.mjs` — Regeneriert `src/data/cards.generated.ts` aus `docs/10-karten-design-und-katalog.md`
- `npm run sim -- --deckA starter --deckB ironburrow --games 50 --rollouts 20` — Headless-Balancing-Simulation zwischen zwei Decks starten
- **Standard-Verifikation (kein automatischer Browser-/Geräte-Check)**: Die automatische Qualitäts-Pipeline umfasst ausschließlich `npm run typecheck`, `npm run lint`, `npm run test` und `npm run build`. Live-Browser- oder Mehrgeräte-UI-Tests werden **nicht** automatisch ausgeführt, sondern nur auf explizite Anforderung des Nutzers.
- **Pre-Push-Pflichtprüfung**: Vor jedem `git push` alle getrackten Inhalte auf Secrets, Tokens, `.env`/Key-Dateien, lokale Benutzerpfade, private E-Mails und Build-Artefakte (`dist/`, `node_modules/`) prüfen.
