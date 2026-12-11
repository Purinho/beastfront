[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 02 – Spielmechanik & Regeln

## 1. Ausgangsbasis

Die Kernmechanik orientiert sich eng am bewährten Spielprinzip von *Tyrant Unleashed* (die vollständig verifizierten Original-Regeln des Vorbilds sind in [00-tu-mechanik-referenz.md](./00-tu-mechanik-referenz.md) dokumentiert; alle detaillierten Skill- und Trigger-Regeln stehen in [09-skill-spezifikation.md](./09-skill-spezifikation.md)):
- **Deck-Aufbau (`F2.6`)**: Exakt **1 Commander** + exakt **10 Hauptkarten** (beliebige Mischung aus Assaults und Structures), max. **2 Kopien** pro Karte (max. **1** bei `Legendary`).
- **Kartenstart & Nachziehen (`F2.8`)**: Beide Spieler ziehen zu Beginn **3 Karten**. Solange Handkarten vorhanden sind, wird pro Zug verpflichtend **1 Karte** ausgespielt und anschließend **1 Karte** nachgezogen (kein Passen, kein Abwerfen, keine Fatigue).
- **Lineare Positionierung (`F2.1`, `F2.3`)**: Ausgespielte Karten reihen sich automatisch von links nach rechts in der passenden Zone (Assaults vorne, Structures hinten) auf; bei jedem Tod rücken rechts stehende Karten derselben Zone sofort nach links auf.
- **Automatisierter Kampf (`F2.2`, `F2.4`)**: Delay-Timer zählen zu Zugbeginn (Upkeep) herunter; bei `Delay === 0` aktivieren nacheinander `Commander → Structures (L→R) → Assaults (L→R)`.

> **Wichtig für die Engine:** Die Kampf-Engine läuft deterministisch (Seeded PRNG) und vollständig durch Unit-Tests abgesichert. Sämtliche Grenzfälle (Zug-Phasen, `instanceId`-Snapshot, `0-Attack` vs. `0-Damage`, `Wall`, `PASS_EMPTY_HAND`, `Surge` und 50-Zug-Limit) sind nachfolgend und in [09-skill-spezifikation.md](./09-skill-spezifikation.md) eindeutig spezifiziert.

---

## 2. Verbindliche Spielregeln

### 2.1 Deck-Aufbau & Deck-Regeln (`F2.6`)
- **Commander**: Exakt **1 Pflichtkarte** pro Deck. Steht ab Zug 1 auf dem Feld (`Delay = 0`), hat keinen Basis-Angriff und agiert ausschließlich über Skills. Fällt der eigene Commander zu irgendeinem Zeitpunkt auf `<= 0 HP`, ist das Match sofort verloren.
- **Karten-Anzahl**: Exakt **10 Hauptkarten** im gültigen Match-Deck (beliebige Mischung aus `Assault` und `Structure`).
- **Kopien-Limit (Duplikate)**: Maximal **2 Kopien** derselben `definitionId` pro Deck — bei Rarität **`Legendary` maximal 1 Kopie** (zählt über alle Fusionsstufen/Level derselben `definitionId` hinweg).
- **Fraktionsmischung**: Fraktionen dürfen frei gemischt werden (keine harten Mali). Decks mit fokussierter Fraktion profitieren stattdessen von fraktionsspezifischen Skills (`factionFilter`, z. B. `Inspire suncrest`) und `Pack`; die Wildcard-Fraktion **Urgeister** (`primordial`) gilt für jeden `factionFilter` als gültiges Ziel (Details in [03-fraktionen-und-skills.md](./03-fraktionen-und-skills.md)).

### 2.2 Kartentypen & Attribute

| Kartentyp | Position | Attribute | Verbindliches Verhalten im Kampf |
| --- | --- | --- | --- |
| **Commander** | Eigener Commander-Slot | `HP`, `Faction`, `Skills[]` | Dauerhaft aktiv (`Delay = 0`), kein direkter Basis-Angriff, wirkt nur über Skills; aktiviert als allererstes; Tod (`<= 0 HP`) = sofortiges Spielende. |
| **Assault (Einheit)** | Vordere Reihe (`assaults[0..N]`) | `Attack`, `HP`, `Delay` (`0–4`, konstant über Tiers/Level), `Faction`, `Skills[]` | Bei `Delay === 0` (und nicht `Jammed`): führt aktive Skills oben→unten aus und greift danach (falls `effectiveAttack > 0`) gegenüber an. |
| **Structure (Gebäude)** | Hintere Reihe (`structures[0..M]`) | `HP`, `Delay` (`0–4`, konstant), `Faction`, `Skills[]` | Kein Basis-Angriff (`Attack = 0`), besitzt niemals `Armor`. Nicht direkt von Assaults angreifbar (Ausnahme: `Wall`-Structure lenkt direkte Commander-Angriffe auf sich um); sonst nur via `Raze`/`Barrage` beschädigbar. |

*Zukünftige Erweiterung (Post-MVP):* **Alpha Dominions** (separater 11. Slot) oder **Battleground Effects (BGEs)** über `BattleConfig.bges[]` (bereits im Datenmodell vorgesehen, `F4.5`).

### 2.3 Spielfeld-Layout, Slot-Logik & Feldgröße (`F2.1`, `F2.3`)
- **Getrennte Reihen (Variante A, `F2.1`):**
  - Jede Seite besitzt eine vordere **Assault-Reihe** (`assaults[0..N]`, L→R) und eine hintere **Structure-Reihe** (`structures[0..M]`, L→R).
  - **Normaler Angriff eines Assaults auf Slot `i`:**
    1. Existiert ein lebender gegnerischer Assault auf `enemyAssaults[i]` → greift diesen an.
    2. Ist `enemyAssaults[i]` leer und existiert mindestens eine lebende gegnerische Structure mit **`Wall`** → Angriff wird auf die **am weitesten links stehende lebende `Wall`-Structure** umgeleitet (`Wall` ist als passiver Skill sofort aktiv, auch wenn `Delay > 0`!).
    3. Andernfalls → greift direkt den **gegnerischen Commander** an.
  - Normale Structures (ohne `Wall`) können niemals direkt von Assaults angegriffen werden; sie erleiden Schaden ausschließlich über `Raze` und `Barrage`.
- **Sofortiges Nachrücken bei Tod (`F2.3`):**
  - Fällt eine Karte auf `<= 0 HP` (egal ob durch `Strike`, `Raze`, Angriff, `Counter`, `Cleave` oder `Poison`), wird sie **sofort** entfernt und alle rechts stehenden Karten derselben Reihe rücken **unmittelbar** um 1 Slot nach links auf (`FIELD_COMPACTED`) — noch mitten in der laufenden Aktivierungsphase.
  - Um zu verhindern, dass eigene Assaults nach einem `Counter`-Tod links von ihnen übersprungen werden, arbeitet die Engine in Phase 3b und 3c zwingend mit einem **`instanceId`-Snapshot** (siehe [09-skill-spezifikation.md](./09-skill-spezifikation.md)).
- **Feldgröße:**
  - Für regulär aus der Hand gespielte Karten gibt es **kein künstliches Slot-Limit `< 10`**, da ein 10-Karten-Deck mit Pflichtzug (`F2.8`) niemals durch ein volles Board in einen Softlock geraten darf.
  - Für **`Summon`** gilt gemäß `F2.9` ein Cap von maximal **`10` eigenen Assaults** (liegt `assaults.length >= 10`, verpufft `Summon`).

### 2.4 Match-Start, `Standard` vs. `Surge` & 4-Phasen-Zugablauf

#### 1. Start-Setup (`initBattle`)
- Deterministische PRNG-Reihenfolge (zwingend für Replays & Server-Validierung):
  1. `player`-Deck mit `shuffleInPlace` mischen und die obersten **3 Karten** auf die `player`-Hand ziehen.
  2. `enemy`-Deck mit `shuffleInPlace` mischen und die obersten **3 Karten** auf die `enemy`-Hand ziehen.
- Beide Commander starten auf dem Feld (`Delay = 0`, volle `HP`), `turnNumber = 1`, `playedTurns = 0`.
- **First-Turn-Balance (`F2.5`, kein `+1 Delay`-Malus):**
  - **`mode: 'standard'`** (Skirmish-Default, Kampagne Standard): `activeSide = 'player'` führt Zug 1 (`turnNumber = 1`) aus.
  - **`mode: 'surge'`** (kompetitives asynchrones PvP, harte Missionen/Brawls): `activeSide = 'enemy'` (Verteidiger) führt **Zug 1 (`turnNumber = 1`)** aus; der Spieler beginnt in **Zug 2 (`turnNumber = 2`)**.
  - **Konkreter Zug-1-Ablauf (auch bei `Surge`):** In Zug 1 liegen zu Beginn noch keine Assaults/Structures auf dem Feld (Upkeep-Delay-Tick hat `0` Ziele). Spielt der Startspieler in Zug 1 eine Karte mit **`Delay 0`**, aktiviert diese regulär noch in Zug 1 (und greift direkt den gegnerischen Commander an); eine Karte mit **`Delay >= 1`** wartet bis zum eigenen Upkeep in Zug 3 (`turnNumber = 3`). Commander-Skills ohne gültiges Ziel (z. B. `Strike` auf leeres Gegnerfeld) verpuffen folgenlos.

#### 2. Erlaubte Zug-Aktionen (`BattleAction`)
- **`PLAY_CARD` (`F2.8`):** Pflichtaktion, solange `activeSide.hand.length > 0`. Freiwilliges Passen oder Abwerfen ist verboten. Erhöht `activeSide.playedTurns += 1`.
- **`PASS_EMPTY_HAND`:** Ausschließlich legal, wenn `activeSide.hand.length === 0` (tritt ab dem 11. eigenen Zug auf, sobald Deck und Hand leer sind; keine Fatigue-Strafe, `F2.7`). Überspringt Phase 2, führt Phase 1, 3 und 4 aber regulär aus und erhöht `activeSide.playedTurns += 1`. *(UI/Auto-Flow darf `PASS_EMPTY_HAND` automatisch auslösen, damit der Spieler keinen leeren Zug manuell bestätigen muss.)*
- **`SURRENDER`:** Beendet das Match sofort zugunsten des Gegners (`endReason = 'surrender'`), führt keine Zugphasen aus und erhöht `playedTurns` **nicht** (relevant für Anti-Insta-Surrender `>= 3` eigene Züge in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)).

#### 3. Exakte 4-Phasen-Zug-Pipeline (je Zug von `activeSide`)
*(Die vollständige mikroskopische Ausführungsreihenfolge aller Skills, BGEs, Status-Effekte und Reaktionen steht in [09-skill-spezifikation.md](./09-skill-spezifikation.md) Abschnitt 1.)*

1. **Phase 1 – Upkeep (vor dem Ausspielen, `F2.2`):**
   - `Delay -1` auf allen **bereits liegenden** eigenen Karten (`Assault` und `Structure`) mit `Delay > 0`.
   - `Cooldown -1` auf allen bereits liegenden eigenen Karten mit `skillCooldown > 0` (auch wenn `Jammed`).
   - Start-of-Turn-Refreshes (`Evade`, `Absorb`, `Reflect`), `Defiance`-Vorabcheck (vor BGEs/`Inspire`), `Barrier`-Turn-Start, aktive `onTurnStart`-Skills (`Silence`, `Sap`, `Wither` bei `Delay === 0 && !snared`) sowie `onTurnStart`-BGEs.
2. **Phase 2 – Play & Draw (`F2.8`):**
   - Bei `PLAY_CARD`: Gewählte Handkarte wird ans **rechte Ende** der passenden Reihe (`assaults` oder `structures`) mit gedrucktem `Delay` gelegt. Passive Pools (`Evade`, `Absorb`, `Reflect`) werden sofort initialisiert; `onCardSpawn`-BGEs greifen; `On Play:`-Skills lösen sofort aus. Danach zieht `activeSide` **1 Karte** vom Deck nach (bis Handlimit `3`; bei leerem Deck passiert nichts, `F2.7`).
   - Bei `PASS_EMPTY_HAND`: Phase 2 wird übersprungen.
3. **Phase 3 – Activation (`F2.4`, strikte Hierarchie):**
   - **3a Commander** (`Delay = 0`): Alle Activation-Skills oben → unten.
   - **3b Structures** (`instanceId`-Snapshot L→R): Je Karte mit `alive && delay === 0 && !snared && !summonedThisTurn` alle Activation-Skills oben → unten.
   - **3c Assaults** (`instanceId`-Snapshot L→R): Je Karte mit `alive && delay === 0 && !snared && !summonedThisTurn` vollständig **(i) Activation-Skills (oben→unten) → (ii) Basis-Angriff (nur bei `effectiveAttack > 0`) → (iii) Reaktionen & `Frenzy`**, bevor der nächste Assault im Snapshot folgt.
4. **Phase 4 – End of Turn:**
   - `Refresh` (Post-Welle-3) → `Poison`-Schaden auf `activeSide` (ignoriert Schutz & `Enfeeble`, Zerfall `Math.floor(poison / 2)`, sofortiger Tod bei `<= 0 HP`) → `Acid`-Abbau bei `!hasAttackedThisTurn` → Ablauf aller temporären Effekte mit `expiresAfterTurn <= state.turnNumber` (auf **beiden** Seiten) → Reset von Zug-Flags (`hasActivatedThisTurn`, `hasAttackedThisTurn`, `summonedThisTurn`, `defianceEligibleThisTurn`) → `onTurnEnd`-BGEs.
   - Abschließende **Siegprüfung & 50-Zug-Limit-Prüfung**, danach `turnNumber += 1` und Seitenwechsel.

### 2.5 Siegbedingungen & Exaktes 50-Zug-Limit (`F2.7`)
- **Sofortiger Sieg bei Commander-Tod:** Fällt ein Commander zu irgendeinem Zeitpunkt mitten in einer Phase auf `<= 0 HP`, endet das Match **sofort** (keine weiteren Skills, Angriffe oder End-of-Turn-Ticks werden mehr ausgeführt; `endReason = 'commander_defeated'`, `MATCH_ENDED`). *(Theoretischer Sonderfall, falls ein künftiger globaler Effekt beide Commander atomar gleichzeitig auf `<= 0 HP` senkt: Ergebnis folgt `config.stalemateRule`.)*
- **Exaktes 50-Zug-Limit (`config.maxTurns = 50`):**
  - `turnNumber` startet bei `1` und umfasst exakt **50 Züge insgesamt** (25 Züge pro Seite: Züge `1, 3, ..., 49` für Startseite; `2, 4, ..., 50` für Gegenseite).
  - Der Stalemate-Check greift **erst am Ende von Phase 4 des 50. Zuges** — und **nach** der Commander-Siegprüfung (ein Commander-Kill im 50. Zug, inkl. durch einen Tod/Effekt im 50. Zug, wertet regulär als Sieg!).
  - Leben nach Abschluss von Phase 4 in Zug `50` noch beide Commander (`> 0 HP`), endet das Match mit `endReason = 'stalemate_limit'`:
    - `stalemateRule: 'draw'` (Quick Battle / Skirmish) → `winner = 'draw'`.
    - `stalemateRule: 'attacker_loss'` (PvE-Kampagne & asynchrones PvP) → `winner = 'enemy'` (Verteidiger gewinnt; `'player'` ist stets der Angreifer).

---

## 3. Diskussionspunkte (Historisch – vollständig entschieden)

*(Sämtliche Spielmechanik- und Regel-Entscheidungen `F2.1`–`F2.9` sind vollständig abgeschlossen — siehe Abschnitt 4.)*

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F2.1 | Structure-Reihe & Angreifbarkeit | **TU-Original (Variante A)**: Eigene hintere Structure-Reihe; normale Structures nur via `Raze`/`Barrage` angreifbar, `Wall`-Structures fangen Commander-Angriffe ab | 2026-12-09 |
| F2.2 | Delay-Reduktion im Ausspielzug | **TU-Upkeep-Modell**: `Delay -1` für bereits liegende Karten zu Zugbeginn *vor* dem Ausspielen (`Delay 0` sofort aktiv, `Delay >= 1` ab nächstem eigenem Zug) | 2026-12-09 |
| F2.3 | Nachrücken bei Tod | **TU-Original**: Sofortiges Nachrücken nach jedem Einzel-Kill (auch mitten in der Angriffsphase) | 2026-12-09 |
| F2.4 | Aktivierungsreihenfolge | **TU-Original**: `Commander` → `Structures (L→R)` → `Assaults (L→R)`, je Karte Skills oben→unten, dann Angriff (bei `effectiveAttack > 0`) | 2026-12-09 |
| F2.5 | First-Turn-Balance | **Modus-Flag `mode: 'standard' \| 'surge'`** (kein `+1 Delay`; `surge` = Verteidiger spielt zuerst) | 2026-12-09 |
| F2.6 | Deckgröße & Duplikat-Limit | **Exakt 1 Commander + 10 Karten**; **max. 2 Kopien pro Karte (max. 1 bei `Legendary`)** | 2026-12-09 |
| F2.7 | Leeres Deck & Rundenlimit | **Kein Fatigue-Schaden**; **50 Züge insgesamt** (25 pro Seite; `draw` im Skirmish, `attacker_loss` in Kampagne/PvP) | 2026-12-09 |
| F2.8 | Passen / Abwerfen | **TU-Original**: Pflichtzug (1 Karte/Zug solange Handkarten vorhanden), kein Passen, kein Abwerfen | 2026-12-09 |
| F2.9 | Maximale Feldgröße bei `Summon` | Gespielte Karten ohne Cap; **`Summon` bei max. `10` eigenen Assaults deckeln** (schützt Mobile-Landscape-Layout) | 2026-12-10 |
