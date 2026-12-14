[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 06 – UI/UX & Visuelles Design

## 1. Ausgangsbasis

- **React + Tailwind CSS + Framer Motion**: Schnelles, komponentenbasiertes Bauen von Karten-Layouts, responsive Grids, Modals und flüssigen 2D-Animationen.
- **Mobile-First im Querformat (Landscape, `F1.3` / `F6.1`)**: Entworfen für Smartphone-Querformat (`667×375` bis `932×430 px`), touch-optimiert ohne Hover-Zwang, responsive skalierend bis Desktop (`16:9`, `max-w-[1400px]`).
- **Event-basiertes UI-Playback**: Die Kampf-Engine berechnet einen Zug rein datenbasiert und liefert ein `BattleEvent[]`-Protokoll zurück ([12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)). Die `BattleArena`-Komponente berechnet keine eigene Kampffolgen-Logik, sondern spielt diese Events sequenziell visuell ab.

---

## 2. Informationsarchitektur & Vollständige Screen-Flows

### 2.1 Übersicht aller 8 Screens & Modals

```text
[Erststart-Onboarding] ──► [1. Home / Hub]
                              ├──► [2. Match-Setup (Quick Battle / Kampagne* / Arena**)]
                              │        └──► [3. Battle Arena] ──► [4. Ergebnis-Screen]
                              ├──► [5. Deckbuilder & Sammlung] ◄──► [6. Karten-Detail / Upgrade / Fusion* / Salvage* / Craft*]
                              ├──► [7. Shop & Booster-Opening]
                              └──► [8. Einstellungen & Save-Backup]
(* ab Phase 6, ** ab Phase 7)
```

1. **Home / Hub & Erststart-Onboarding**:
   - **Top-Bar**: Aktuelle Ressourcen (**Gold**, **SP**), aktives Deck-Kurzprofil, Icon für **Einstellungen & Save-Backup**.
   - **Hauptbereich**: Aktives Deck (Commander-Emblem, Name, Validitäts-Badge), prominenter Primär-CTA **„Quick Battle“**, Kacheln für **Deckbuilder & Sammlung**, **Shop / Booster**, **Kampagne** *(ab Phase 6)* und **Arena (PvP)** *(ab Phase 7)*.
   - **Erststart-Onboarding**: Existiert noch kein `beastfront.save.v1`, erscheint ein kompaktes Willkommens-Overlay mit Übersicht des Startpakets (`3 Commander Lv 1`, `15 Karten` inkl. fertigem 10-Karten-Starter-Deck, `200 Gold`, `40 SP`) und zwei Direkt-Buttons: **„Erstes Match starten“** oder **„2 Starter-Booster im Shop öffnen“**.
2. **Match-Setup (Quick Battle / Kampagne / Arena)**:
   - **Quick Battle (Phase 5)**: Auswahl des eigenen aktiven Decks (nur valide Decks wählbar), Wahl des KI-Gegner-Decks (3 kuratierte Fraktions-Starter-Decks oder Spiegelmatch gegen ein eigenes Deck), KI-Schwierigkeit (`Leicht` / `Mittel` / `Schwer`) und Modus (`Standard` / `Surge`).
   - **Kampagne (Phase 6)**: Kapitel-Leiste (`Kapitel 1–6`, automatisch über `ReleaseConfig` gefiltert), Missions-Knoten mit Erstabschluss-Häkchen, Gegner-Commander, Modus (`Standard` / `Surge`), BGE-Hinweis und Erstabschluss-Belohnungen.
   - **Arena (Phase 7)**: Eigenes Verteidigungs-Deck-Snapshot setzen/aktualisieren, aktuelle Liga & Elo-Rating, Saison-Countdown + aktives BGE, `3` zugeloste Gegner-Decks mit Rating-Vorschau.
3. **Battle Arena (Vollbild-Querformat)**:
   - Ablenkungsfreies Spielfeld (Details siehe Abschnitt 2.2) mit Geschwindigkeitskontrolle (`1x / 2x / Instant`), `Auto`, `Skip`, einklappbarem `Log`-Drawer und `Menü / Aufgeben`.
   - **Aufgabe-Dialog & Anti-Surrender-Warnung**: Beim Klick auf „Aufgeben“ vor dem 3. eigenen Zug (`playedTurns < 3`) weist der Bestätigungs-Dialog explizit darauf hin: *„Aufgabe vor deinem 3. Zug gewährt 0 Gold und 0 SP. Wirklich aufgeben?“*
4. **Ergebnis-Screen (Victory / Defeat / Draw)**:
   - Match-Statistik (gespielte Züge, Rest-HP beider Commander, Gesamtschaden, Grund des Match-Endes).
   - Belohnungs-Leiste (`+Gold`, `+SP`, ggf. Kampagnen-Erstabschluss-Drop / Commander-Freischaltung / Elo-Delta oder Anti-Surrender-Hinweis bei `< 3` Zügen).
   - Direkt-Aktionen: **„Revanche“**, **„Deck bearbeiten“**, **„Zurück zum Hub“** (bzw. „Nächste Mission“ in der Kampagne).
5. **Deckbuilder & Sammlung**:
   - **Querformat-Split**: Links (`~60%`) filterbare Kartensammlung als kompaktes Grid; rechts (`~40%`) aktives Deck (Commander-Slot oben, 10 kompakte Karten-Slots, Delay-Kurven-Histogramm `0–4`, Fraktions-Verteilung).
   - **Deck-Slots**: Bis zu **5 gespeicherte Decks**, Umbenennen, Duplizieren, Löschen (mind. 1 Deck bleibt immer bestehen), **Base64-/JSON-Import & -Export**.
   - **Filter & Sortierung**: Fraktion, Kartentyp (`Commander` / `Assault` / `Structure`), Rarität, Delay (`0–4`), Skill-Tags, Besitzstatus (`Im Besitz` / `Alle freigeschalteten inkl. Craftbar` ab Phase 6), Volltextsuche; Sortierung nach Delay, Attack, HP, Rarität oder Level.
   - **Verbindliche Fehler- & Warnzustände**:
     1. *Unvollständiges Deck (`< 10` Karten):* Zähler rot (`8/10`), Match-Start blockiert mit Hinweis *„Noch X Karten erforderlich“*.
     2. *Kopien-Limit (`> 2`, bzw. `> 1` bei `Legendary`):* Hinzufügen blockiert + Toast-Hinweis.
     3. *Fehlende Inventar-Kopie (nach Fusion/Änderung in anderem Deck):* Betroffener Slot im Deck rot markiert (*„Kopie nicht mehr verfügbar“*), Match-Start blockiert bis zur Korrektur.
     4. *Gesperrte Karte nach `ReleaseConfig`-Änderung (`isCardUnlocked() === false`):* Deck erhält ein sichtbares **Schloss-Badge („Gesperrte Karten enthalten“)**, betroffene Slots sind ausgegraut markiert und lassen sich per 1-Tap entfernen/ersetzen; Match-Start ist blockiert.
     5. *Fehlerhafter Deck-Import (Base64/JSON):* Zeigt exakte Fehlerliste (Syntaxfehler, unbekannte ID, gesperrte Welle, nicht im Besitz befindliche Karten) statt stillem Abbruch.
6. **Karten-Detail-, Upgrade-, Fusion-, Salvage- & Craft-Modal**:
   - Große Kartenansicht links (Artwork/SVG-Emblem, Fraktion, Raritäts-Badge, Tier-Anzeige `Single` / `Dual ◆◆` / `Quad ◆◆◆◆`, Delay, Stats, alle Skills inkl. Keyword-Erklärung); Aktions-Tabs rechts:
     - **Leveln (ab Phase 5)**: Zeigt Stat-Diffs (`ATK`, `HP`, Skill-Stufen), SP-Kosten und „Aufwerten“-Button (deaktiviert bei zu wenig SP oder auf `Max-Lv`). Commander zeigen `Lv 1–10`-Leiter.
     - **Fusion (ab Phase 6)**: Aktiv ab `>= 2` Kopien auf `Max-Lv` (`Single Max → Dual L1`, `Dual Max → Quad L1`), zeigt `0 Gold / 0 SP`-Kosten und Vorher/Nachher-Vorschau. Blockiert mit klarer Begründung, falls die Fusion die **Anti-Softlock-Invariante (`< 10` spielbare Karten im Inventar)** verletzen würde; warnt, wenn eine beteiligte Kopie aus einem anderen Deck entfernt wird.
     - **Zerlegen / Salvage (ab Phase 6)**: Zeigt exakten `SP`-Ertrag (`getSalvageValue()`). Blockiert mit konkretem Grund bei **Deck-Schutz** (listet betroffene Deck-Namen) oder **Anti-Softlock-Grenze (`< 10` spielbare Karten)**. Sicherheits-Abfrage bei `Epic`, `Legendary`, `Dual` oder `Quad`.
     - **Craften (ab Phase 6)**: Erlaubt Herstellen jeder freigeschalteten Karte (`20 / 60 / 180 / 480 SP`, Welle-2/3-Commander `400 SP`); blockiert, falls die Karte bereits am Auto-Salvage-Cap (`8` bzw. `4` Basiskopien) liegt.
7. **Shop & Booster-Opening**:
   - **Phase 5**: **Standard-Booster (`100 Gold`)** mit permanenter **Pity-Anzeige** (*„Garantierte Epic+ in max. X Packs · Garantierte Legendary in max. Y Packs“*).
   - **Phase 6**: Zusätzlich **Fraktions-Booster (`130 Gold`)** für die aktivierten Hauptfraktionen (Wildcard-Fraktion *Urgeister* nur über Standard-Booster, Kampagne & Crafting) sowie „Überschuss zerlegen“-Sammelbutton (wandelt Alt-Überbestände aus Phase 5 oberhalb `8`/`4` Basiskopien mit 1 Klick in `SP` um).
   - **Opening-Sequenz**: Nach Kauf erscheinen `3` verdeckte Kartenrücken → Einzel-Tap zum Aufdecken oder Button **„Alle aufdecken“** → Karten drehen sich mit Raritäts-Lichtschein um (`Common` Grau, `Rare` Blau, `Epic` Violett, `Legendary` Gold); bei Auto-Salvage-Cap erscheint direkt der Badge *„Auto-Salvage → +X SP“*; Direkt-Button **„Noch ein Pack öffnen“** bei ausreichend Gold.
8. **Einstellungen & Save-Backup (Modal)**:
   - Standard-Geschwindigkeit (`1x / 2x / Instant`), Kampflog-Standardzustand, bevorzugter Quick-Battle-Modus (`Standard / Surge`), Audio-Mute/Lautstärke *(ab Phase 6)*.
   - **Lokales Backup**: „Spielstand exportieren (JSON)“, „Spielstand importieren (JSON)“ mit Schema-Prüfung (`SaveDataV1`) und Bestätigung, sowie „Spielstand zurücksetzen“ (doppelte Bestätigung).

---

## 3. Aufbau der Battle Arena (Mobile-First Querformat)

### 3.1 Querformat-Layout & Safe-Areas
Im Smartphone-Querformat ist die vertikale Höhe knapp (`360–430 px`). Daher stehen die **Commander seitlich links** statt als eigene hohe Kopf-/Fußzeile, und `100dvh` sowie `env(safe-area-inset-*)` verhindern Abschneiden durch Notch/Adressleiste:

```text
+---------------------------------------------------------------------------------+
| [Gegner-Cmd]  | Gegner-Structures (hinten): [S0] [S1] [S2]     | [Zug 4] [Menü] |
|  HP 34 · Sk.  | Gegner-Assaults   (vorne):  [A0] [A1] [A2] [A3]| Deck:6  Hand:3 |
|---------------+------------------------------------------------+----------------|
| [Spieler-Cmd] | Spieler-Assaults  (vorne):  [A0] [A1] [A2]     | [1x/2x/Inst]   |
|  HP 34 · Sk.  | Spieler-Structures(hinten): [S0] [S1]          | [Auto] [Skip]  |
|---------------+------------------------------------------------+ [Log]          |
| [Inspektions-Leiste / Status]      | Hand: [Karte 1] [Karte 2] [Karte 3]        |
+---------------------------------------------------------------------------------+
```

- **Mobile Landscape (`< 1024px`)**: Kampflog öffnet als seitliches Slide-Over-Drawer von rechts (`300px` breit), damit das Spielfeld maximal breit bleibt. Bei `> 5` Karten in einer Reihe skaliert die Kartenbreite dynamisch (`clamp`) bzw. ermöglicht sanftes horizontales Scrollen ohne Umbruch.
- **Desktop (`>= 1024px`, 16:9)**: Das Kampflog kann optional dauerhaft rechts angedockt bleiben; Hover zeigt zusätzlich eine kompakte Detail-Vorschau ohne Klick.

### 3.2 Hochformat-Hinweis (Portrait-Rotate-Overlay)
- Erkennt der Browser auf schmalen Touch-Geräten (`max-width: 767px` und `orientation: portrait`) das Hochformat:
  - **In Hub, Deckbuilder & Shop**: Ein unaufdringliches Top-Banner empfiehlt das Drehen ins Querformat; die Screens bleiben aber auch vertikal nutzbar.
  - **In der Battle Arena**: Ein zentriertes **Rotate-Overlay** (*„Bitte Gerät ins Querformat drehen“* mit animiertem Dreh-Icon) erscheint automatisch — gemäß `F6.7` **entlassbar** mit einem kleinen **„Trotzdem im Hochformat spielen“-Fallback** für Barrierefreiheit und Splitscreen.

### 3.3 Touch-Interaktion ohne Hover (Zwei-Stufen-Play)
Versehentliches Ausspielen durch einen einzigen Finger-Tap muss ausgeschlossen sein. Touch und Maus nutzen dasselbe eindeutige Zwei-Stufen-Modell:
- **Handkarte inspizieren (1. Tap)**: Die Handkarte hebt sich an (`translateY(-14px)`, goldener Fokus-Rahmen) und zeigt in der kompakten Inspektions-Leiste (oder Popover direkt daneben) volle Skill-Texte, Delay, Stats und Fraktion. Ein Tap auf eine andere Handkarte wechselt die Auswahl; ein Tap ins Leere hebt sie auf.
- **Handkarte ausspielen (2. Tap oder Drag-Up)**:
  - **2. Tap** auf die bereits ausgewählte Handkarte (bzw. Tap auf den eingeblendeten **„Spielen“**-Chip über der Karte) **oder**
  - **Drag-Up** über eine klare Auslöse-Schwelle (`> 48px` nach oben in die Spielfeld-Zone mit grünem Drop-Highlight am rechten Reihen-Ende)
  löst `PLAY_CARD` aus.
- **Feldkarten & Commander inspizieren**: Einfacher **Tap** (oder Desktop-Hover nach `200ms`) auf jede Karte auf dem Feld öffnet das schwebende **Karten-Inspektions-Overlay** (aktuelle HP/Max-HP, modifizierter Attack, Rest-Delay, aktive Status-Effekte inkl. Restdauer/Ablaufzug, Skill-Erklärungen).
- **Touch-Targets**: Alle Bedienelemente (`Speed`, `Auto`, `Skip`, `Log`, `Menü`, Filter-Chips) erfüllen mindestens **`44×44 px`**.

### 3.4 Kampf-Abbruch & Page-Reload-Recovery
- Nach jedem abgeschlossenen Zug persistiert `useBattleStore` ein leichtes **`ActiveMatchSnapshot`** (`beastfront.activeMatch.v1` in `localStorage` — enthält `seed`, `config`, `playerDeck`, `enemyDeck`, `actions[]`, `matchType`, optional `missionId`) und löscht es sofort bei `MATCH_ENDED`.
- Wird die Seite versehentlich neu geladen oder ein mobiler Browser-Tab im Hintergrund entladen, erkennt die App beim Start das offene Snapshot, rekonstruiert den exakten Zug deterministisch über `initBattle + actions.forEach(playTurn)` und bietet einen Dialog: **„Laufendes Match fortsetzen“** oder **„Match aufgeben“** (unter regulärer Anti-Surrender-Prüfung).

---

## 4. Kartendarstellung, Farbwelt & Asset-Strategie

### 4.1 Informationen auf der kompakten Feldkarte
- **Fraktions-Rahmenfarbe & Fraktions-Symbol** (Farbe + eindeutige Form für Farbenblinde).
- **Raritäts-Indikator** (Edelstein/Akzent: `Common` Stein-Grau, `Rare` Saphir-Blau, `Epic` Amethyst-Violett, `Legendary` Sonnengold) und **Fusions-/Level-Badge** (`Lv 3`, `Dual ◆◆`, `Quad ◆◆◆◆`).
- **Artwork-Ausschnitt** (im MVP stilisierte SVG-Embleme + Tailwind-Gradients, `F6.3`).
- **Delay-Badge** (oben rechts, deutlich sichtbar solange `currentDelay > 0`, Sanduhr-Icon + Zahl; bei `0` ausgeblendet).
- **Attack-Wert** (Schwert-Icon unten links, bei `Structure` & `Commander` ausgeblendet; grün bei `Inspire`-Buff, rot bei `Weaken`/`Acid`-Debuff) und **HP-Wert** (Herz/Schild-Icon unten rechts + dünner HP-Balken).
- **Skill-Icons** (kompakte Symbole mit Zahlenwert, z. B. Schwert-Blitz `3` für `Strike 3`, Herz `2` für `Heal 2`; voller Text im Inspektions-Overlay).
- **Status-Marker** (kompakte Badges am Kartenrand: grüner Tropfen `Poison`, blauer Schild `Ward`, roter Pfeil-hoch `Inspire`, lila Riss `Enfeeble`, grauer Pfeil-runter `Weaken`, Eis/Netz `Snare`).

### 4.2 Dunkles, warmes Fantasy-UI & Fraktions-Farbpalette (`F6.2`)
Basis-Hintergrund ist ein warmes, dunkles Natur-Steingrau (`#1C1917` / `#292524`, Pergament-Text `#F5F5F4`, Gold-Akzente `#D97706`). Jede Fraktion besitzt eine kontrastreiche Primärfarbe **plus** ein unverwechselbares SVG-Emblem:

| Fraktion | Primär- & Akzentfarbe | SVG-Emblem (Farbenblind-Code) |
| --- | --- | --- |
| **Eisenbau** (*Ironburrow*) ★ | Stahlblau `#64748B` / Bronze `#C28840` | Schild / Bärentatze |
| **Sturmschwinge** (*Stormwing*) ★ | Sturmcyan `#0EA5E9` / Gold `#F59E0B` | Schwinge / Blitz |
| **Giftzahn-Klan** (*Venomfang*) ★ | Giftgrün `#22C55E` / Karmesin `#DC2626` | Reißzahn / Tropfen |
| **Tiefschwarm** (*Hollowhive*) | Violett `#A855F7` / Säure-Lime `#84CC16` | Wabe / Skarabäus |
| **Sonnenhain** (*Suncrest*) | Sonnengold `#EAB308` / Smaragd `#10B981` | Geweih / Sonne |
| **Urgeister** (*Primordial*) | Opal-Türkis `#2DD4BF` / Silber `#E2E8F0` | Runen-Kristall / Stern |

### 4.3 Artwork-Strategie (`F6.3` & `F6.8`)
- **Phase 4–5 (MVP)**: Einheitliche, hochkontrastige **SVG-Fraktions- & Tier-Embleme + Tailwind-Gradients** als Fallback für noch nicht illustrierte Karten (`src/data/artworks.ts`).
- **Verbindlicher Artwork-Stil & Overlay-Architektur (`F6.8`)**:
  - **Stil A (*Painterly Fantasy TCG*)**: Klassische, detailreiche digitale Ölmalerei mit dramatischer Beleuchtung, **absolut ohne Text, Zahlen, Buchstaben, Rahmen oder UI-Elemente**; Ablage unter `public/artworks/cards/<cardId>.jpg` (Stil-Tests unter `public/artworks/style-tests/`). Alle Namen, Werte, Skills und Raritäts-Rahmen werden einheitlich über `src/components/CardFrame.tsx` drübergelegt.
  - **Verbindliches Seitenverhältnis (`5:6` / `4:5` bzw. `3:4` Hochformat)**: Jedes Karten-Artwork muss im **Hochformat** passend zum Kartenrahmen erzeugt werden (niemals Querformat `4:3`/`16:9`), damit Motive bei `object-cover` links/rechts nicht abgeschnitten werden (bei den frühen Testläufen z. B. `sw_01` *Flinkfuchs-Späher* und `sw_07` *Donner-Schwinge* nach Reset im Hochformat neu generieren).
  - **Zentrierte Komposition & Safe-Zone**: Die zentrale Figur (*Assault*, *Structure* oder *Commander*) muss kompakt im **mittleren Sichtbereich** platziert sein (**mind. `~18 %` Luft oben** für Name/Level/Delay und **mind. `~22 %` Luft unten** für Skill-Zeile, Attack/HP-Plakette und HP-Balken), damit das `CardFrame`-Overlay keine wesentlichen Motivteile überdeckt.
- **Phase 6+ (Polish)**: Sukzessive Ausstattung aller 76 Karten im selben Stil-Prompt (später optional Optimierung als WebP).

---

## 5. Event-basiertes Animationssystem (`BattleEvent[]` → Framer Motion)

Die Playback-Queue mappt exakt auf die in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md#4-kanonischer-battleevent-vertrag-engine--ui) definierten `BattleEvent`-Typen:

| `BattleEvent.type` | Visuelle Animation (`1x` Basisdauer) |
| --- | --- |
| `MATCH_STARTED` / `TURN_STARTED` | Kompaktes Banner „Dein Zug“ / „Gegnerzug“ (`250ms`) |
| `DELAY_DECREASED` | Delay-Badge pulsiert; bei `newDelay === 0` kurzes goldenes „Bereit“-Aufleuchten (`180ms`) |
| `CARD_PLAYED` / `CARD_DRAWN` | Karte gleitet flüssig in den neuen Reihen-Slot bzw. in die Hand (`260ms`) |
| `CARD_ACTIVATION_STARTED` | Aktiver goldener Fokus-Rahmen um die handelnde Karte (`100ms`) |
| `SKILL_ACTIVATED` | Kurzes Aufleuchten des Casters + Effekt-Linie/Partikel zu allen `targetIds[]` (`220ms`) |
| `ATTACK_DECLARED` | Angreifer ruckt Richtung `actualTargetId` (`y: ±16px`); bei `redirectedByWall: true` blinkt die abfangende `Wall`-Structure kurz auf (`220ms`) |
| `DAMAGE_DEALT` | Ziel wackelt + Floating Number `-{finalAmount}` (bei `blockedByArmor`/`blockedByWard > 0` kurzes Schild-Badge, bei `pierced > 0` Durchbruch-Icon; `240ms`) |
| `HEAL_APPLIED` | Grüne Floating Number `+{amount}` + weiches Auffüllen des HP-Balkens (`200ms`) |
| `STATUS_APPLIED` / `STATUS_EXPIRED` | Status-Badge poppt auf bzw. verblasst (`150ms`) |
| `POISON_TICKED` | Grüner Gift-Impuls + Floating `-{damage}` + Aktualisierung des Gift-Stacks (`200ms`) |
| `CARD_DESTROYED` + `FIELD_COMPACTED` | Karte zerfällt/verblasst (`220ms`), verbleibende Karten gleiten via Framer Motion `layout`-Prop geschmeidig nach links (`200ms`) |
| `TURN_ENDED` | Kurzer Phasen-Übergang / Reset aktiver Karten-Highlights (`100ms`) |
| `BGE_TRIGGERED` / `STAT_CHANGED` / `CARD_SUMMONED` / `SKILL_NEGATED` / `SKILL_REFLECTED` *(Welle 2/3 & BGE)* | Globales BGE-Banner, Stat-Badge-Aufleuchten (`+ATK`/`+HP`), Token-Einflug, Schild-/Spiegel-Icon über dem Ziel (`180–240ms`) |
| `MATCH_ENDED` | Kurze Dramatik-Pause (`400ms`), danach Übergang zum Ergebnis-Screen |

- **Geschwindigkeits-Kontrolle (`F6.4`, `SaveDataV1.settings.playbackSpeed`)**:
  - `1x` (`1`): Alle Animationen in Standarddauer (gut lesbar für Einsteiger).
  - `2x` (`2`): Halbe Animationsdauer (flott für geübte Spieler).
  - `Instant` (`0`): Überspringt Einzel-Animationen, aktualisiert das Board sofort auf den neuen Zug-Endzustand und schreibt alle Events vollständig ins Kampflog.
- **`Auto` & `Skip`**:
  - `Auto`: Lässt die eigene Monte-Carlo-KI (im Web Worker) automatisch die eigenen Handkarten ausspielen, während die Events im gewählten Tempo abgespielt werden.
  - `Skip`: Bricht laufende Animationen ab, berechnet das verbleibende Match im Worker/Engine-Loop ohne Playback-Verzögerung zu Ende und springt direkt zum Ergebnis-Screen.

---

## 6. PWA, Audio & Barrierefreiheit

- **PWA-Manifest (`manifest.webmanifest`)**:
  - `name: "Beastfront"`, `short_name: "Beastfront"`, `display: "standalone"`, `orientation: "landscape"`, `theme_color: "#1C1917"`, `background_color: "#1C1917"`, Icons `192×192` & `512×512` (inkl. `maskable`).
  - App-Shell-Caching (ab Phase 5/6) erlaubt komplettes Offline-Spielen der lokalen Modi; in Phase 7 zeigt die Arena bei Offline-Status ein klares Hinweis-Banner statt stummer Netzwerkfehler.
- **Audio (`F6.6`)**: Im MVP (Phase 4–5) bewusst stumm; ab Phase 6 (Polish) optionale leichte Web-Audio-SFX (Karten-Play, Treffer, Heilung, Booster-Reveal, Sieg) mit prominentem Mute-Toggle.
- **Barrierefreiheit**:
  - Hohe Kontraste (`>= 4.5:1`) bei allen Zahlen (`Attack`, `HP`, `Delay`) und Texten.
  - Fraktionen, Raritäten und Status-Effekte sind niemals *nur* farblich codiert, sondern immer zusätzlich mit eindeutigem Symbol und Text-Tooltip versehen.
  - Einklappbares **Text-Kampflog (`F6.5`)** dokumentiert jede Aktion, jeden Skill-Treffer und jede Schadensreduktion (`Armor` / `Ward` / `Pierce`) nachvollziehbar.
  - Respektiert `prefers-reduced-motion: reduce` (wechselt auf dezente Fade-Übergänge statt starker Shake-/Lunge-Effekte).

---

## 7. Diskussionspunkte (Historisch – vollständig entschieden)

*(Sämtliche UI/UX-Entscheidungen `F6.1`–`F6.8` sind vollständig abgeschlossen — siehe Abschnitt 8.)*

---

## 8. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F6.1 | Primäres Layout (Desktop vs. Mobile) | **Mobile-First im Querformat (Landscape)**, touch-optimiert (Zwei-Stufen-Tap/Drag statt Hover), responsive auf Desktop | 2026-12-09 |
| F6.2 | UI-Theme (Dark vs. Light) | **Dunkles, warmes Fantasy-UI (Dark Mode mit Natur-/Fraktions-Akzenten)** | 2026-12-09 |
| F6.3 | Artwork-Strategie (MVP vs. später) | **MVP mit sauberen SVG-Emblemen/Icons & Fraktionsfarben**; echte Fantasy-Tierwelt-Artworks ab Phase 6 | 2026-12-09 |
| F6.4 | Animations-Umfang & Speed-Controls | **Slide-/Lunge-/Floating-Number-Animationen** (Framer Motion `layout` beim sofortigen Nachrücken) + **`1x / 2x / Instant`-Schalter** | 2026-12-09 |
| F6.5 | Text-Kampflog in der Arena | **Ja — ein-/ausklappbares Text-Kampflog** direkt in der Arena | 2026-12-09 |
| F6.6 | Audio / Soundeffekte | **Erst in der Polish-Phase (Phase 6)** (nicht im MVP) | 2026-12-09 |
| F6.7 | Hochformat-Verhalten in Battle Arena | **Entlassbares Rotate-Overlay** mit „Trotzdem im Hochformat spielen“-Fallback (Barrierefreiheit & Splitscreen) | 2026-12-10 |
| F6.8 | Artwork-Stil, Seitenverhältnis & Komposition | **Stil A (*Painterly Fantasy TCG*)** ohne Text/Rahmen; Overlay über `CardFrame.tsx`; zwingend **Hochformat (`3:4` / `4:5` / `5:6`)** sowie **zentrierte Figur mit Safe-Zone (`~18 %` oben / `~22 %` unten)** | 2026-12-11 |
| F6.9 | Abenteuer-Redesign & Kinder-UX | Neugestaltung aller Nicht-Karten-Flächen als **lebendiges Fantasy-Abenteuer** (Abenteurer-Lager-Hub, stilisierte SVG-/CSS-Biom-Arenen, Kampf-Juice, Booster-/Truhen-Spektakel, Story-Prolog & Kinder-UX; Details in [13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md)) | 2026-12-11 |
| F6.10 | Mobile- & Tablet-Querformat-Vertrag | **100 % Querformat-First** mit Höhen-Breakpoints (`max-height: 520px` = `compact-landscape` vs. `min-height: 521px` = `tall-landscape`), Hybrid-3-Zonen-Arena (Hand rechts auf Handys, Hand unten auf Tablets/Desktop), `field`-Kompaktkarte ohne winzigen Text, echter Mobile-Game-Shell (`36–40 px`) und **Pixel 8 Pro (`915×350`/`915×412`)** als Referenz-Viewport (siehe [16-mobile-und-tablet-querformat-ux.md](./16-mobile-und-tablet-querformat-ux.md)) | 2026-12-11 |
