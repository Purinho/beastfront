[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-14)

# 13 – Kinder-UX, Tutorial & Visuelles Redesign

Dieses Dokument spezifiziert die Weiterentwicklung von **Beastfront** für die Kernzielgruppe **10-jährige Kinder** sowie das vollständige **visuelle Redesign** aller Nicht-Karten-Oberflächen, den **interaktiven Story-Prolog**, das **Progressive-Unlock-System** und den **kinderfreundlichen Deckbuilder**.

---

## 1. Zielgruppe (10-jährige Kinder) & Design-Leitlinien

### 1.1 Grundprinzip: Tiefe erhalten, Einstieg spielerisch dosieren
Beastfront besitzt bereits eine taktisch starke Auto-Battler-Engine (38 Skills, `Delay`, `Single`/`Dual`/`Quad`, `BattlegroundEffects`). Damit 10-jährige Kinder nicht von Textwänden, Fachbegriffen und 6 geöffneten Menü-Systemen gleichzeitig erschlagen werden, gelten vier Leitlinien:

1. **Progressive Unlock statt sofortiger Feature-Flut**: Neue Spielsysteme und Fraktionen öffnen sich Schritt für Schritt über den Story-Prolog und die ersten Regionen der Weltkarte (siehe §4).
2. **Anschauliche Begriffe & klare Symbole (bei Erhalt aller internen Engine-IDs)**:
   - Interne Code-Bezeichner (`single` / `dual` / `quad`, `SP`, `Delay`, Skill-IDs) bleiben in `src/engine/` und `SaveData` stabil.
   - Im DE/EN-UI werden sie kindgerecht präsentiert und visuell unterstützt:

| Interner Begriff (`engine`/`data`) | Kindgerechte UI-Darstellung (DE) | Visueller Anker |
| --- | --- | --- |
| `single` / `dual` / `quad` | **Sterne-Entwicklung** (`★ 1 Stern` → `★★ 2 Sterne` → `★★★ 3 Sterne`) | Goldene Sterne statt abstrakter Rauten |
| `Salvage` / `SP` | **Zerlegen** / **Sternenfunken (SP)** *(oder Funken-Icon + `SP`)* | Leuchtender Kristall-Funke |
| `Delay` | **Wartezeit** (Sanduhr mit Ziffer) | Animierte Sanduhr + „Bereit!“-Aufleuchten |
| `BattlegroundEffect (BGE)` | **Regions-Wetter / Arena-Effekt** | Wetter-Banner mit Symbol (Schneesturm, Sonne, Nebel …) |
| `Auto-Salvage Cap` | **Sammlungs-Maximum** („Extra-Karten geben sofort Funken!“) | Funkel-Umwandlungs-Badge |

3. **Kampf-Verständlichkeit**:
   - Standard-Abspieltempo für neue Spielstände startet etwas ruhiger (`0.85×` bzw. sanft gedehnte `1x`-Basisdauer, jederzeit auf `2x` / `Instant` beschleunigbar).
   - **Große Skill-Symbole** auf Karten und im Inspektions-Overlay; **1-Tap auf jedes Skill-Symbol** öffnet eine verständliche **Ein-Satz-Erklärung** mit konkretem Zahlenwert (z. B. *„Blitz-Treffer 3: Schießt 3 Schaden auf einen zufälligen Gegner.“*).
   - **„Du bist dran!“ + Spielzug-Vorschau**: Beim Auswählen einer Handkarte zeigt das Brett direkt am rechten Reihen-Ende eine Vorschau (*„Landet rechts bei deinen Einheiten · Wartezeit 1 Zug“*).
4. **Fehlklick-Schutz**: Lieblingskarten können mit einem **Favoriten-Stern** markiert werden und sind dadurch vor versehentlichem Zerlegen und Auto-Umwandlung geschützt (siehe §5.2).

---

## 2. Visuelles Redesign: Lebendiges Fantasy-Abenteuer

### 2.1 Visuelle Richtung & Grafik-Strategie
> **Verbindlicher Mobile-/Tablet-Querformat-Vertrag:** Alle Layout-, Viewport-, Safe-Area-, Vollbild- und Kartengrößen-Regeln für Smartphones (`<= 520 px` Höhe, z. B. Pixel 8 Pro) und Tablets sind verbindlich in [16-mobile-und-tablet-querformat-ux.md](./16-mobile-und-tablet-querformat-ux.md) festgelegt.

- **Welt-Ästhetik**: Wechsel von der bisherigen nüchtern-grauen Dashboard-Optik hin zu einem **warmen, farbenfrohen Fantasy-Abenteuer-Stil** (orientiert an *Hearthstone* / *Clash Royale*): warme Holz-, Pergament-, Stein- und Gold-Rahmen, lebendige Biome, klare Kontraste und fühlbare Buttons.
- **Karten-Artworks bleiben der Star**: Die bestehenden *Painterly Fantasy TCG*-Artworks (`public/artworks/cards/`) bleiben unverändert erhalten und stehen auf der neuen Bühne noch stärker im Mittelpunkt.
- **Grafik-Strategie für alle neuen Umgebungs-Assets**:
  - **Stilisierte SVG-/Vektor-Illustrationen + CSS-Texturen** (kein schweres Raster-Asset-Bloat für Hintergründe): gestochen scharf auf jedem Handy-, Tablet- und Desktop-Display, geringes Bundle-Gewicht, leicht animierbar (Schatten, Glühwürmchen, Wolken, Rauch, Funken) und flexibel per Thema einfärbbar.
- **Audio**: **Keine Hintergrundmusik**; stattdessen knackige, verspielte Web-Audio-SFX (Pack-Aufreißen, Münz-Klimpern, Truhen-Öffnen, Treffer, Heilung, Emotes, Fanfare), weiterhin jederzeit mit 1 Klick stummschaltbar.

### 2.2 Neuer Haupt-Hub: Das Abenteurer-Lager (Insel-Panorama)
Statt einer schlichten Dashboard-Kachelseite betritt der Spieler nach dem Prolog ein **illustriertes SVG-Abenteurer-Lager / Insel-Panorama** im Querformat (strikte `100dvh`-Einpassung ohne äußeres Scrollen gemäß [docs/16](./16-mobile-und-tablet-querformat-ux.md)):

| Ort im Lager | Ziel-Screen | Visuelles Motiv & Status-Badge |
| --- | --- | --- |
| **Weltkarten-Tisch** *(Zentrum, groß)* | Kampagne (Weltkarte) | Aufgeschlagene Schatzkarte mit Kompass & Fortschritts-Sternen (`X / 198 ★`) |
| **Schmiede & Zelt** | Deckbuilder & Sammlung | Amboss, Kartenstapel, Deck-Stärke-Wappen + roter Warnpunkt bei unvollständigem Deck |
| **Schatzwagen** | Shop & Booster | Bunter Händlerwagen mit glitzernden Booster-Packs & Pity-Zähler |
| **Kolosseum** | PvP-Arena (Freundes-Duell, Live-PvP, Async-Arena) | Kampfring mit Bannern, aktueller Liga & Live-Badge |
| **Prüfungsturm** | Endlos-Gauntlet | Hoher Steinturm am Horizont mit höchstem erklommenem Stockwerk |
| **Trainingsplatz** | Quick Battle / Übungskampf | Übungspuppe & Flaggen für schnelle Test-Matches gegen eigene oder KI-Decks |

- **Top-Leiste**: Spieler-Avatar + Name, **Gold**, **Funken (`SP`)**, aktives Deck-Kurzbadge, Einstellungs-Zahnrad.
- **Gesperrte Orte (Progressive Unlock)**: Noch nicht freigeschaltete Lager-Orte sind bereits sichtbar, aber dezent abgedunkelt mit Schloss-Symbol und klarem Hinweis (*„Öffnet nach Mission 2 in Region 1!“*).
- **Begleiter-Ecke**: Der aktuelle Mentor sitzt am Lagerfeuer/Karten-Tisch und gibt bei Bedarf per Antippen einen kurzen, hilfreichen Tipp.

### 2.3 Illustrierte Biom-Schlachtfelder & „Kampf-Juice“
Jede Fraktion/Region besitzt eine eigene **illustrierte SVG-Biom-Arena** als Spielfeld-Bühne (inkl. passender Quick-Battle-Hintergrundwahl):

| Region / Fraktion | Biom-Schlachtfeld | Visuelle Elemente |
| --- | --- | --- |
| **1. Eisenbau** | **Kristall- & Erzmine** | Holzstützen, glimmende Laternen, Steinfliesen |
| **2. Sturmschwinge** | **Sturm-Wolkengipfel** | Schwebende Felsen, ziehende Wolken, Blitzlichter |
| **3. Giftzahn-Klan** | **Nebel-Dschungelsumpf** | Moosige Wurzeln, schimmernde Sporenblasen |
| **4. Tiefschwarm** | **Leuchtende Pilz- & Chitingrotte** | Biolu­mineszenz-Kristalle, Wabenmuster |
| **5. Sonnenhain** | **Goldene Sonnenlichtung** | Warme Lichtstrahlen, Runensteine, Laub |
| **6. Urgeister** | **Sternenkrater & Runentempel** | Schwebende Monolithe, Polarlicht-Himmel |

**Verbindliche Kampf-Juice-Upgrades auf Basis von `BattleEvent[]`:**
- **Fliegende Projektile & Effekt-Spuren**: `SKILL_ACTIVATED` zeichnet sichtbare Geschosse/Lichtbögen (z. B. Blitz, Giftpfeil, Heilungs-Lichtkugel, Schild-Welle) vom Caster zu jedem `targetId`.
- **Aufpoppende Zahlen & Treffer-Feedback**: Große, klar lesbare Floating-Numbers (`-4`, `+3`, `BLOCK!`), kurzes Treffer-Leuchten und sanfter **Screen-Shake** bei harten Treffern (`>= 5` Schaden oder Commander-Treffer; automatisch deaktiviert bei `prefers-reduced-motion: reduce`).
- **Lebendige Commander-Porträts**: Commander reagieren visuell auf Treffer (kurzes Wackeln/Blitzen), Heilung und Sieg/Niederlage; ein pulsierender HP-Balken warnt bei `< 30 % HP`; kurze optionale Mini-Sprechblasen bei Kampfbeginn oder Boss-Fähigkeiten.
- **Kindgerechte Spielzug-Vorschau**:
  - Deutliches **„Du bist dran!“**-Banner zu Beginn von `PLAY_CARD`.
  - Ausgewählte Handkarte hebt sich deutlich an, zeigt direkt nebenan **Ein-Satz-Kurzinfo + Skill-Symbole** und markiert den Ziel-Slot auf dem Feld grün.

### 2.4 Spektakuläre Booster- & Schatztruhen-Öffnung
- **Booster-Opening**: Statt drei schlicht umgedrehter Karten erscheint zuerst ein **illustriertes Booster-Pack** passend zum Typ (Standard-Pack oder Fraktions-Pack). Ein Wisch oder Tipp reißt das Pack mit Lichtblitz auf.
- **Raritäts-Inszenierung**:
  - `Common` / `Rare`: Sanftes Aufleuchten + Funken.
  - `Epic`: Violetter Energie-Wirbel + stärkerer Aufdeck-Impuls.
  - `Legendary`: Goldene Lichtsäule, Konfetti-Partikel und Fanfaren-SFX.
- **Regions-Schatztruhen & Boss-Belohnungen**: Eine geschlossene Holz-/Goldtruhe wackelt, springt auf und wirft Goldmünzen, Sternenfunken, neue Karten oder freigeschaltete Tier-Avatare heraus.

---

## 3. Wechselnde Begleiter & Interaktiver Story-Prolog (Tutorial)

### 3.1 Begleiter-System
- **Haupt-Mentor (Prolog & Hub)**: **Professor Uhu** (eine freundliche, etwas schusselige Gelehrten-Eule mit Messingbrille) begleitet die Kinder durch den Story-Prolog, erklärt neue Lager-Orte beim ersten Öffnen und gibt Tipps im Hub.
- **Fraktions-Begleiter (Weltkarte)**: Jede der 6 Kampagnen-Regionen hat einen eigenen charmanten Tier-Begleiter (z. B. Meister Barto der Dachs in *Eisenbau*, Kiki der Flinkfuchs in *Sturmschwinge*, Zischel die grüne Viper-Späherin im *Giftzahn-Klan* usw.), der in 2–3 kurzen Sprechblasen durch die Region führt.

### 3.2 Die ersten 60 Sekunden (First-Launch-Flow)
Kein trockener Info-Dialog und kein ausgelagertes Mock-Popup außerhalb des Spiels:
1. **Willkommens-Szene (`WelcomePage`)**: Professor Uhu begrüßt den Spieler unter dem klaren Spieltitel **Beastfront**; **1-Klick-Auswahl** aus **6 gut erkennbaren Starter-Tier-Avataren** + **Spielername** (mit witzigem Namens-Generator als Vorschlag, z. B. *„Mutiger Dachs“*, sofort editierbar).
   - *Für erfahrene Tester/Spieler:* Ein dezenter Link **„Schon Profi? Tutorial überspringen“** legt direkt den Start-Spielstand an und öffnet das Abenteurer-Lager (`HubPage`, Basis-Modi frei).
2. **Sofortiger Sprung in den echten Einführungskampf (`BattleArena`)**: Ohne Umweg startet der geführte Demo-Kampf direkt in der echten `BattleArena`.

### 3.3 Echter In-App-Walkthrough & Hybrid-Führung (4 Start-Schritte)
Statt einer isolierten Mock-Ansicht (`PrologPage`) führt ein leichtgewichtiges **In-App-Spotlight-/Coachmark-System** (Professor Uhu) direkt durch die **echten Spiel-UIs** — mit **Hybrid-Führung** (strikte Spotlight-Führung während der 4 Start-Schritte, danach weiche Erstbesuchs-Coachmarks) und einem **jederzeit erreichbaren „Tutorial beenden“-Button**:

| Start-Schritt | Echte UI & Lernziel | Geführte Interaktion | Belohnung |
| --- | --- | --- | --- |
| **Schritt 1 (`0 → 1`): Echter Demo-Kampf** | `BattleArena`: Handkarte wählen, ganz rechts ausspielen, `Wartezeit (Delay)`, Assault vs. Structure & **5 Basis-Skills** (`Armor`, `Wall`, `Ward`, `Heal`, `Strike`) | Deterministisches 4-Karten-Mini-Deck (`seed = 10`, Starthand `[ib_01, ib_03, sw_02]`) gegen schwache Übungspuppe (`cmd_ib_torin` Lv 1 + `1× ib_01`). Die empfohlene Karte leuchtet golden; Tooltip-Tipp direkt auf dem Brett. | `+50 Gold`, `+20 SP`, Basis-Skills in `seenSkillIds`, Freigabe **Lager + Schatzwagen** |
| **Schritt 2 (`1 → 2`): Schatzwagen** | `HubPage` → `ShopPage`: Erstes Booster-Pack im echten Shop | Im Lager leuchtet nur der Schatzwagen; dort öffnet der Spieler **1 Gratis-Starter-Booster (0 Gold)** mit Pack-Aufreißen & Karten-Aufdecken. | **3 Starter-Booster-Karten**, Freigabe **Schmiede** |
| **Schritt 3 (`2 → 3`): Schmiede** | `HubPage` → `DeckBuilderPage`: Karte aufwerten & Deck anpassen | Im echten Deckbuilder **1× Karte mit SP aufwerten (`Lv 1 → 2`)** und **1× Karte ins 10er-Deck tauschen** (`deckEdited = true`, `10/10` gültig). | `+50 Gold`, Freigabe **Kampagne (K1) & Trainingsplatz** |
| **Schritt 4 (`3 → 4`): Kampagnen-Start** | `CampaignPage`: Missions-Auswahl, Briefing & erste echte Kampagnen-Schlacht | Spotlight auf **Kapitel 1 – Mission 1 (`Grenzposten`)** inkl. Erklärung der Missions-Infos. Mit dem Start der Mission endet der Pflicht-Start-Pfad. | Start der **Kampagnen-Skill-Schule** |

- **Verhalten bei „Tutorial beenden“**: Jederzeit in der Uhu-Leiste (oder in den Einstellungen) auswählbar. Blendet alle Spotlights, Erstbesuchs-Coachmarks und In-Battle-Skill-Pausen sofort aus und gibt den **Basis-Hub** (Lager, Kampagne K1, Schmiede-Basis, Shop Standard-Booster, Trainingsplatz) frei; die regulären Kampagnen-Unlocks (`Fusion`, `Salvage`, `Quad-Fusion`, `PvP-Arena`, weitere Kapitel) laufen normal weiter.

### 3.4 Kampagne als Skill-Schule & Konfig-Stopp-Gate
- **Kombi-Skill-Vermittlung (`tutorial.seenSkillIds`)**:
  1. **Vor dem Kampf (`CampaignPage`)**: Enthält eine Mission noch ungesehene aktive Skills, zeigt das Missions-Detail eine kompakte Box **„Neue Fähigkeiten in dieser Mission“** mit Namen und 1-Satz-Erklärung.
  2. **Im Kampf (`BattleArena`)**: Beim allerersten Auftauchen (passiver Skill auf ausgespielter/beschworener Karte) bzw. ersten Auslösen (`SKILL_ACTIVATED`) eines noch nicht in `seenSkillIds` gespeicherten Skills pausiert der Kampf einmalig mit einem kompakten Professor-Uhu-Overlay (**max. 2 neue Skill-Pausen pro Kampf** gegen Popup-Überflutung).
  - Sobald alle laut `ACTIVE_RELEASE_CONFIG.enabledSkills` freigeschalteten Skills in `seenSkillIds` gespeichert sind (oder das Tutorial beendet wurde), entfallen die Skill-Hinweise automatisch.
- **Didaktische Kampagnen-Entzerrung (Option A)**: Nach den 5 Demo-Skills führt K1 pro Mission höchstens 1 neuen Gegner-Skill ein (`c1_m1`: `0` neue Gegner-Skills, `c1_m2`: `Raze`, `c1_m3`: `Counter`, `c1_m4`: `Pierce`), K2 `Inspire`, K3 `Poison` + `Feast`, K4–K5 je 1–3 Welle-2-Skills und K6 gleichmäßig `4 + 4 + 4 + 3 = 15` Welle-3-Skills über alle 4 Missionen.
- **Striktes `ReleaseConfig`-Stopp-Gate**: `isMissionAllowedByConfig()` prüft neben `mission.wave <= config.activeWave` jede beteiligte Karte (`enemyDeck.commanderId`, alle `enemyDeck.cards`, `cardDropId`, `commanderUnlockId`) per `isCardUnlocked()`. Sobald eine Mission auch nur einen laut Konfig gesperrten Skill oder eine gesperrte Fraktion enthält, stoppt die lineare Kampagne exakt vor dieser Mission (`isMissionBlockedByConfig`).

---

## 4. Progressive Unlock (Stufenweise Freischaltung)

Der Freischalt-Zustand wird **deterministisch aus `save.tutorial` und `save.campaignProgress.completedMissionIds`** sowie der aktiven `ReleaseConfig` abgeleitet (kein zweiter fehleranfälliger State). Bestehende Spielstände mit abgeschlossenen Kampagnenmissionen sind automatisch passend freigeschaltet; optional erlaubt der Einstellungs-Schalter *(„Alle Modi sofort freischalten“)* Eltern/Testern jederzeit freien Zugriff. Solange das Tutorial aktiv ist, erscheinen an neu freigeschalteten Systemen beim ersten Besuch **weiche Erstbesuchs-Coachmarks**.

| Meilenstein | Freigeschaltete Features & Bereiche |
| --- | --- |
| **Start-Schritt 1 (`completedStep === 0`)** | Nur geführter Demo-Kampf in der echten `BattleArena` (keine Ablenkung durch Menüs) |
| **Nach Demo-Kampf (`completedStep >= 1`)** | **Abenteurer-Lager (`HubPage`)** + **Schatzwagen (`ShopPage`, Standard-Booster)** |
| **Nach Gratis-Booster (`completedStep >= 2`)** | **Schmiede (`DeckBuilderPage`, Aufwerten & Deckbau)** |
| **Nach Schmiede (`completedStep >= 3` oder „Tutorial beenden“)** | **Kampagne (Region 1: Eisenbau)** + **Trainingsplatz (`QuickBattleSetup`)** |
| **Region 1 – Station 3 (`c1_m3`) geschafft** | **Sterne-Entwicklung (`Dual-Fusion`)** + **Deck-Assistent** (+ weicher Erstbesuchs-Coachmark) |
| **Region 1 – Boss (`c1_m4`) geschafft** | **Region 2 (`chapter_2`)**, **Zerlegen (`Salvage`)**, **Direkt-Crafting**, **Favoriten-Stern** + **`Quad-Fusion`** (+ weicher Erstbesuchs-Coachmark) |
| **Region 2 – Station 1 (`c2_m1`) geschafft** | **Kolosseum (`PvP-Arena`)** + **Fraktions-Booster** (+ weiche Erstbesuchs-Coachmarks) |
| **Region 2 – Boss (`c2_m4`) / Region 4 – Boss (`c4_m4`) geschafft** | **Region 3 & 4** nach `c2_m4`, **Region 5 & 6** nach `c4_m4` (zusätzlich strikt durch `isMissionBlockedByConfig` nach `ReleaseConfig` begrenzt) |

---

## 5. Kinderfreundlicher Deckbuilder & Datenmodell-Erweiterungen

### 5.1 Deck-Assistent & Deck-Stärke-Anzeige
Viele 10-Jährige möchten Karten sammeln und schnell spielen, ohne sofort mathematische Deck-Optimierung betreiben zu müssen.
- **Deck-Stärke-Anzeige (im Deckbuilder & vor dem Match)**:
  - Zeigt den einheitlichen **`deckPowerScore`** (identische Formel wie für das Live-PvP-Matchmaking in [15-live-pvp-und-multiplayer.md](./15-live-pvp-und-multiplayer.md)) als greifbare Gesamtzahl (z. B. `Stärke 420`).
  - Darunter **3 verständliche Balken** (je 1–5 Punkte): **Angriff**, **Schutz**, **Tempo** (abgeleitet aus durchschnittlichem Attack, HP/Armor/Wall/Heal und Delay-Kurve).
- **Ein-Klick-Deck-Assistent**:
  - **„Mein Deck verbessern“**: Analysiert die eigene Sammlung und tauscht nach einer klaren, deterministischen Heuristik bis zu 3 schwächere Karten gegen stärkere im Besitz befindliche Karten (mit Vorher/Nachher-Vorschau zum Bestätigen).
  - **„Baue mir ein Fraktions-Deck“**: Wählt automatisch einen passenden Commander und die 10 stärksten verfügbaren Karten der gewählten Fraktion + passende Urgeister-Wildcards, respektiert dabei Kopien-Limits und `isCardUnlocked()`.

### 5.2 Fehlklick-Schutz (Favoriten-Stern)
- Jede Karte in der Sammlung erhält einen **Favoriten-Stern** (`favoriteCardIds: string[]`, bezogen auf `definitionId` oder Karten-Eintrag).
- Favorisierte Karten:
  - können im Karten-Modal **nicht versehentlich zerlegt** werden (Button blockiert mit Hinweis *„Geschützt durch Favoriten-Stern“*),
  - werden beim Sammel-Zerlegen („Überschuss zerlegen“) und bei automatischer Auswahl als Fusionsmaterial übersprungen bzw. erfordern eine explizite Bestätigung.

### 5.3 Abwärtskompatible `SaveData`-Erweiterungen
Alle neuen Felder werden über Zod-Defaults abwärtskompatibel an `SaveDataV1` angehängt (bestehende `beastfront.save.v1`-Spielstände bleiben gültig; Versionserhöhung nur optional bei strukturellem Umbau):

```ts
export interface PlayerProfileMeta {
  displayName: string;          // 3–20 Zeichen, Standard z. B. "Mutiger Dachs"
  avatarId: string;             // Freigeschaltetes Tier-Porträt (z. B. "avatar_badger")
  unlockedAvatarIds: string[];  // Aus Prolog, Regions-Truhen & Turm
}

export interface TutorialProgress {
  completedStep: number;        // 0..4 (4 = Start-Pfad komplett)
  skipped: boolean;             // Aktiv beendet / übersprungen
  started: boolean;             // Name/Avatar bestätigt; In-App-Tutorial läuft
  selectedUpgradeCardId: string | null; // Optional für Start-Schritt 3
  seenHints: string[];          // Bereits gezeigte Erstbesuchs-Coachmarks (z. B. "hint_dual_fusion")
  seenSkillIds: SkillId[];      // Bereits im Demo-Kampf oder der Kampagne gelernte Skills
  deckEdited: boolean;          // Deck-Anpassung in Schritt 3 bestätigt
}

export interface TowerProgress {
  currentFloor: number;         // Aktuelles Stockwerk im laufenden Run (>= 1)
  highestFloor: number;         // Bestmarke über alle Runs
  activeRunDeckId: string | null;
}

// Ergänzungen an SaveData:
// - profile: PlayerProfileMeta
// - tutorial: TutorialProgress
// - favoriteCardIds: string[]
// - missionStars: Record<string, 1 | 2 | 3>
// - claimedRegionChests: string[]          // z. B. ["r1_10", "r1_20"]
// - towerProgress: TowerProgress
// - settings.unlockAllModesForTesting: boolean (Zod-Default: false)
```

---

## 6. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F13.1 | Komplexitäts-Strategie für 10-Jährige | **Progressive Unlock + anschaulichere Begriffe/Symbole** (Sterne-Entwicklung, Funken, Sanduhr; volle Engine-Tiefe bleibt intern erhalten) | 2026-12-11 |
| F13.2 | Tutorial-Aufbau & erste 60 Sekunden | **1-Klick-Name/Avatar → direkter Einstieg in interaktiven Story-Prolog (4 kurze geführte Mini-Duelle inkl. Booster & Schmiede)**; Überspringen-Option für Profis | 2026-12-11 |
| F13.3 | Visuelle Richtung | **Lebendiges Fantasy-Abenteuer** (warm, farbenfroh, Holz/Gold/Pergament); Karten-Artworks bleiben unverändert im Fokus | 2026-12-11 |
| F13.4 | Grafik-Strategie neuer Umgebungen | **Stilisierte SVG-/Vektor-Illustrationen + CSS-Texturen** für Hub, Weltkarte, 6 Biom-Arenen, Begleiter & Packs | 2026-12-11 |
| F13.5 | Hub-Layout | **Illustriertes Abenteurer-Lager / Insel-Panorama** mit anklickbaren Orten (Weltkarte, Schmiede, Schatzwagen, Kolosseum, Prüfungsturm, Trainingsplatz) | 2026-12-11 |
| F13.6 | Begleiter-System | **1 Haupt-Mentor (Professor Uhu) für Prolog & Hub + eigene Fraktions-Begleiter** in den 6 Regionen | 2026-12-11 |
| F13.7 | Visuelle & Audio-Upgrades | **6 Biom-Arenen, Projektile/Shake/Floating Numbers, lebendige Commander-Porträts, Spielzug-Vorschau, Booster-/Truhen-Spektakel**; **keine Hintergrundmusik**, nur knackige SFX (stummschaltbar) | 2026-12-11 |
| F13.8 | Kinder-UX im Deckbuilder & Kampf | **Deck-Assistent + Deck-Stärke-Balken (`deckPowerScore`), Favoriten-Stern als Fehlklick-Schutz, langsameres Einstiegs-Tempo & antippbare Skill-Symbole mit Ein-Satz-Erklärung** | 2026-12-11 |
| F13.9 | In-App-Tutorial statt separatem Popup (Backlog B9) | **Echter In-App-Walkthrough** (`WelcomePage` → deterministischer Demo-Kampf in `BattleArena` [lehrt `Armor`, `Wall`, `Ward`, `Heal`, `Strike`] → `ShopPage` Gratis-Booster → `DeckBuilderPage` Aufwerten & Decktausch → `CampaignPage`), **Hybrid-Führung** (Start-Pfad strikt, danach weiche Erstbesuchs-Coachmarks), jederzeitiger **„Tutorial beenden“**-Button (schaltet Basis-Hub frei; Kampagnen-Unlocks laufen normal weiter) | 2026-12-14 |
| F13.10 | Kampagne als Skill-Schule & Konfig-Stopp (Backlog B9) | **Kombi-Skill-Lernen (`seenSkillIds`)**: Vorab-Briefing auf `CampaignPage` + einmalige In-Battle-Pause in `BattleArena` (max. 2 neue Skills pro Kampf) bis alle aktiven Skills bekannt sind; **Option-A-Entzerrung** (K1 & K6); **striktes `ReleaseConfig`-Stopp-Gate** via `isCardUnlocked()` auf allen Missions- und Belohnungskarten (`isMissionBlockedByConfig`) | 2026-12-14 |

## 7. Aktueller Implementierungsstand (Stand: 2026-12-14)

- Neue Spielstände beginnen mit der Namens- und Tier-Avatar-Auswahl auf `WelcomePage` (inkl. „Tutorial überspringen“) und wechseln danach ohne separates Mock-Popup direkt in den geführten 4-schrittigen In-App-Walkthrough (`BattleArena`-Demo-Kampf → `ShopPage` Gratis-Booster → `DeckBuilderPage` Leveln + Tausch → `CampaignPage`), jederzeit abbrechbar via „Tutorial beenden“.
- `tutorial.seenSkillIds` und `tutorial.deckEdited` erweitern `SaveDataV1` abwärtskompatibel per Zod-Defaults; Legacy-Spielstände leiten bereits gesehene Skills automatisch aus `completedMissionIds` ab.
- Freischaltungen werden ohne separaten Unlock-Speicher aus Tutorial- und Kampagnenfortschritt sowie `ACTIVE_RELEASE_CONFIG` abgeleitet (`completedStep >= 1` → Lager + Shop; `>= 2` → Schmiede; `>= 3` / „Tutorial beenden“ → Kampagne K1 + Quick Battle; `c1_m3` → Dual-Fusion + Deck-Assistent; `c1_m4` → K2, Salvage, Crafting, Favoriten-Stern, Quad-Fusion; `c2_m1` → Arena + Fraktions-Booster; `c2_m4` → K3–K4; `c4_m4` → K5–K6), zusätzlich strikt begrenzt durch `isMissionBlockedByConfig()`.
