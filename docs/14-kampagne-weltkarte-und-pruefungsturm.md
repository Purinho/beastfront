[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-17)

# 14 – Große Weltkarten-Kampagne, Story, Katalog-Erweiterung & Prüfungsturm

Dieses Dokument erweitert die ursprüngliche 24-Missionen-Kampagne ([11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md) §6) zu einer **3-Akt-Abenteuer-Weltkarte mit 64 Stationen (48 Hauptpfad-Stationen über 6 Regionen + 16 freischaltbare Rückkehr-Stationen)**, durchgehender Rahmenhandlung (*„Der Riss im Sternenkrater“*), optionalem **Reise-Tagebuch / Kodex**, **3-Sterne-System**, **Taktik-Rätseln**, **Regions-Bossen** (ausschließlich mit regulären Karten), **+18 neuen sammelbaren Hauptkarten** und dem **Prüfungsturm** als fokussiertem Solo-Endgame.

---

## 1. Schutz bestehender Lern-, Tutorial- & Gating-Systeme (Verbindliche Leitplanken)

Die erweiterte Kampagne vergrößert Story-Umfang und Spieltiefe, ohne bestehende Einstiegs-, Progressions- oder Schwierigkeitsmechanismen aus [13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md) aufzuweichen:

1. **4-Schritte-In-App-Walkthrough bleibt unverändert**:
   - Der verpflichtende Einstieg bleibt der 4-Schritte-In-App-Walkthrough aus [13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md) §3.3 (`Demo-Kampf` → `Schatzwagen / Gratis-Booster` → `Schmiede` → `Kampagnen-Start c1_m1`).
   - Eine separate „4-Stationen-Prolog-Insel“ auf der Weltkarte existiert nicht und wird nicht eingeführt.
2. **Kampagne als didaktische Skill-Schule (`Welle 1 → 2 → 3`)**:
   - Nach den 5 Demo-Skills (`Armor`, `Wall`, `Ward`, `Heal`, `Strike`) führt **Akt 1** (Hauptpfade Region 1–3) ausschließlich die restlichen 6 Welle-1-Skills ein (in Region 1 weiterhin maximal 1 neuer Gegner-Skill pro Station).
   - **Akt 2** (Hauptpfade Region 4–5 sowie die Akt-2-Rückkehr-Pfade in Region 1–3) führt schrittweise die 12 Welle-2-Skills ein.
   - **Akt 3** (Hauptpfad Region 6 sowie die Akt-3-Rückkehr-Pfade in Region 1–5) führt schrittweise die 15 Welle-3-Skills ein.
   - `SkillIntroModal` (maximal **2 neue Skill-Pausen pro Kampf**) und `tutorial.seenSkillIds` bleiben unverändert aktiv.
3. **Verhältnis zu `ReleaseConfig` & Shop-Boostern**:
   - `isMissionAllowedByConfig()` bleibt das globale Entwickler-/Release-Stopp-Gate für sämtliche Hauptpfad- und Rückkehr-Stationen.
   - Shop-Booster und Crafting enthalten weiterhin alle laut `ACTIVE_RELEASE_CONFIG` freigeschalteten Karten ohne zusätzliche Kampagnen-Sperre; die schrittweise Skill- und Schwierigkeits-Steuerung erfolgt gezielt über die Gegner-Decks der Kampagne (ergänzt um garantierte Erst-Drops und Truhen-Belohnungen).
4. **Frühe Progressive Feature-Unlocks (Pacing aus `docs/13` §4 bleibt erhalten)**:
   - `Dual-Fusion` + `Deck-Assistent`: nach **Region 1 – Station 3 (`c1_m3`)**
   - `Salvage`, `Direkt-Crafting`, `Favoriten-Stern` + `Quad-Fusion`: nach **Region 1 – Miniboss (`c1_m4`)**
   - `Kolosseum (PvP)` + `Fraktions-Booster`: nach **Region 1 – Boss (`c1_m8`)**
   - `Prüfungsturm`: nach **Region 2 – Boss (`c2_m8`)**
   - **Abwärtskompatibilität**: Bestehende `SaveData`-Fortschritte (`c1_m1`–`c6_m4`) bleiben gültig bzw. werden bei der Migration deterministisch auf die entsprechenden Hauptpfad-Stationen abgebildet.

---

## 2. Große Weltkarte: 3 Akte, 6 Regionen & Rückkehr-Pfade (64 Stationen)

### 2.1 Regions-Übersicht (48 Hauptpfad + 16 Rückkehr = 64 Stationen)

Die Weltkarte ist als zusammenhängende SVG-Abenteuerkarte mit begehbarem Hauptpfad, Brücken, Boss-Festungen, freischaltbaren Seitenpfaden und 3 Schatztruhen je Region gestaltet. Durch **Rückkehr-Pfade** wachsen auch die drei Einstiegs-Reiche in Akt 2 und Akt 3 mit der Story mit und führen späte Fraktions-Karten sowie deren Welle-2/3-Skills erst dann ein, wenn der Spieler dafür bereit ist:

| Region | Fraktion & Biom | Fraktions-Begleiter | Hauptpfad (Akte) | Rückkehr Akt 2 (W2) | Rückkehr Akt 3 (W3) | Gesamt |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **R1: Steinkamm-Minen** | **Eisenbau** *(Mine)* | *Meister Barto* (Dachs) | 8 (`Akt 1`, W1) | 2 (`c1_r2_1`–`2`) | 2 (`c1_r3_1`–`2`) | **12** |
| **R2: Wolkenklippen** | **Sturmschwinge** *(Gipfel)* | *Kira* (Flinkfuchs) | 8 (`Akt 1`, W1) | 2 (`c2_r2_1`–`2`) | 2 (`c2_r3_1`–`2`) | **12** |
| **R3: Giftmoos-Sumpf** | **Giftzahn-Klan** *(Sumpf)* | *Vex* (Viper) | 8 (`Akt 1`, W1) | 2 (`c3_r2_1`–`2`) | 2 (`c3_r3_1`–`2`) | **12** |
| **R4: Kristall-Grotte** | **Tiefschwarm** *(Höhle)* | *Krag* (Skarabäus) | 8 (`Akt 2`, W2) | – | 2 (`c4_r3_1`–`2`) | **10** |
| **R5: Goldene Lichtung** | **Sonnenhain** *(Wald)* | *Lina* (Schneeeule) | 8 (`Akt 2`, W2) | – | 2 (`c5_r3_1`–`2`) | **10** |
| **R6: Sternenkrater** | **Urgeister** *(Krater)* | *Aurelius* (Kristallfuchs) | 8 (`Akt 3`, W3) | – | – | **8** |
| **Summe** | **6 Regionen** | **6 Begleiter** | **48 Stationen** | **6 Stationen** | **10 Stationen** | **64** |

### 2.2 3-Akt-Aufbau & Skill-Progression

- **Akt 1 — Unruhe in den Starter-Reichen (Welle 1, 24 Stationen)**:
  - Umfasst die Hauptpfade von **R1–R3 (`3 × 8 = 24`)**.
  - Gegner-Decks nutzen ausschließlich **Welle-1-Skills** und die drei Starter-Commander (`cmd_ib_brann`, `cmd_sw_nyx`, `cmd_vf_krax`).
- **Akt 2 — Tiefen, Haine & Erwachen der Veteranen (Welle 2, 22 Stationen)**:
  - Umfasst die Hauptpfade von **R4–R5 (`2 × 8 = 16`)** sowie die **Akt-2-Rückkehr-Pfade in R1–R3 (`3 × 2 = 6`)** (freigeschaltet nach dem R3-Hauptpfad-Boss `c3_m8` bzw. parallel zum Eintritt in Akt 2).
  - Führt die **12 Welle-2-Skills** schrittweise ein und rückt in R1–R3 die zweiten Fraktions-Commander (**Bastionsmeister Torin**, **Himmelsspäherin Veyra**, **Blutrufer Malakor**) samt den neuen Welle-2-Karten der Einstiegs-Fraktionen in den Fokus.
- **Akt 3 — Die Sternenkrater-Konvergenz (Welle 3, 18 Stationen)**:
  - Umfasst den Hauptpfad von **R6 (`8`)** sowie die **Akt-3-Rückkehr-Pfade in R1–R5 (`5 × 2 = 10`)** (freigeschaltet nach dem R5-Hauptpfad-Boss `c5_m8` bzw. im Vorfeld des R6-Finales).
  - Führt die **15 Welle-3-Skills** sowie die späten Welle-3-Signaturkarten aller fünf Hauptfraktionen und der Urgeister ein.

### 2.3 Aufbau der 8 Hauptpfad-Stationen & der 2er-Rückkehr-Pfade

**Hauptpfad je Region (Station 1–8):**

| Station | Typ | Besonderheit |
| :---: | --- | --- |
| **1** | Einstiegs-Duell | Einführung in Regions-Biom, Begleiter & neue Gegner-Einheiten |
| **2** | **Taktik-Rätsel 1** | Vorgegebenes Mini-Deck: *„Gewinne in max. 2–3 Zügen!“* (lehrt Fraktions-Kombo) |
| **3** | Wetter-Duell | Aktives **Regions-Wetter (`bgeId`)** mit klarem Banner |
| **4** | **Miniboss** | Benannter Zwischengegner mit kurzer Dialog-Szene & Erst-Drop |
| **5** | Taktik-Gefecht | Steigerung von Karten-Level (`Single`/`Dual`/`Quad`), Delay-Timing & Skill-Mix |
| **6** | **Taktik-Rätsel 2** | Kniffligeres Kombo-Rätsel mit festem Seed & Hand-Reihenfolge |
| **7** | Surge-Wetter-Elite | `Surge`-Modus + Regions-Wetter vor dem Boss |
| **8** | **Regions-Boss** | Großes Boss-Porträt, erhöhte Boss-HP, Boss-Startfeld (`BossEncounterConfig`), Dialog vor & nach dem Kampf, Regions-Abschluss + Karten-/Commander-Belohnung |

**Rückkehr-Pfade (je 2 Stationen in R1–R3 [Akt 2] und R1–R5 [Akt 3]):**
- **Rückkehr-Station 1 (`*_1`)**: Story-/Wetter-Gefecht mit Fokus auf die neu hinzukommenden Welle-2- bzw. Welle-3-Skills der jeweiligen Fraktion.
- **Rückkehr-Station 2 (`*_2`)**: Rückkehr-Boss/Prüfung mit kurzer Dialog-Szene — schaltet in Akt 2 den zweiten Fraktions-Commander (`Torin`, `Veyra`, `Malakor`) bzw. späte W2-Fraktionskarten und in Akt 3 W3-Signaturkarten sowie Kodex-Einträge frei.

### 2.4 Regions-Wetter (BGEs)
Nutzt das bestehende `BattleConfig.bges[]`-Feld. Neben den 4 vorhandenen `CURATED_BGES` werden 2 weitere thematische Wetter ergänzt (*Sporen-Nebel* für Tiefschwarm und *Sternen-Echo* für Urgeister), sodass jede der 6 Regionen ihr eigenes unverwechselbares Wetter besitzt.

---

## 3. Rahmenhandlung (*„Der Riss im Sternenkrater“*), Dialoge & Reise-Tagebuch (Kodex)

### 3.1 Kern-Mythos, Tonalität & Spielerrolle
- **Kern-Mythos (*„Das verstummende Weltengeist-Herz“*):** Seit Urzeiten hält das *Weltengeist-Herz* im Sternenkrater — gehütet von den Urgeistern unter **Sylva** — die fünf Lebensströme der Tierreiche im Gleichgewicht (Erz, Sturm, Sumpf, Tiefe, Sonnenlicht). Ein dunkler Riss spaltet das Herz und löst einen schleichenden **Kraftverlust** aus (erkennbar an kalten, ausgebrannten grauen Sternensplittern, nicht durch ein plumpes „Böses“): Minen beben, Stürme geraten außer Kontrolle, Sümpfe kippen um, und Leuchtkristalle erlöschen.
- **Konflikt-Motivation:** Kämpfe entstehen nicht aus grundloser Feindseligkeit, sondern aus **Angst, Misstrauen und ehrenhaften Prüfungen** — jedes Reich vermutet zunächst, ein Nachbar stehle ihm die Kraft, und riegelt seine Grenzen ab.
- **Spielerrolle:** Der Spieler übernimmt die Rolle eines jungen **Fährtenlesers** aus Professor Uhus Warte, der als einer der Wenigen Karten *verschiedener* Fraktionen zu einem gemeinsamen Deck verbinden kann.
- **Tonalität:** Zugängliche **Abenteuer-Serie für ~10-Jährige, leicht düsterer** angelegt mit spürbarer Fallhöhe, Geheimnis und Charakter-Reibung (orientiert an *Avatar – Der Herr der Elemente*, *Pokémon Mystery Dungeon: Himmel* oder *Zelda*) — warmherzig bei den Begleitern, ernst und geheimnisvoll bei der Welt-Bedrohung.

### 3.2 Durchgehende 3-Akt-Rahmenhandlung
- **Akt 1 — Risse im Vertrauen (`R1–R3` Hauptpfade):**
  Erste Sternen-Beben erschüttern die Grenzen von Eisenbau, Sturmschwinge und Giftzahn-Klan. Gegenseitiges Misstrauen treibt **Brann**, **Nyx** und **Krax** in die Defensive. Professor Uhu und der Spieler schmieden ein erstes Band — und finden nach dem dritten Regions-Boss den ersten **ausgebrannten, grauen Sternensplitter**, den Beweis, dass kein Nachbar schuld ist, sondern das Herz der Welt selbst zerbricht.
- **Akt 2 — Erlöschende Tiefen & Erwachen der Veteranen (`R4–R5` Hauptpfade + `R1–R3` Akt-2-Rückkehr):**
  Die Spur führt in die leuchtende Kristall-Grotte des **Tiefschwarms** (`Skarr`), wo die letzten Leuchtkristalle flackern, und in die Goldene Lichtung des **Sonnenhains** (`Oron`), die erstmals lange Schatten wirft. Währenddessen treten in den Starter-Reichen die Veteranen-Commander **Torin**, **Veyra** und **Malakor** aus dem Schatten — hart und pragmatisch (*„Wenn die Welt fällt, überlebt nur das stärkste Reich“*). Erst wer sie in ihren Akt-2-Rückkehr-Prüfungen (Welle-2-Skills) besteht, gewinnt ihre Loyalität für das Bündnis.
- **Akt 3 — Die Sternenkrater-Konvergenz (`R6` Hauptpfad + `R1–R5` Akt-3-Rückkehr):**
  Über dem Sternenkrater der **Urgeister** (`Sylva`) reißt der Himmel auf. **Sylva** hält den Riss allein mit letzter Kraft zusammen und stellt sich dem Bündnis verzweifelt in den Weg, aus Furcht, ein unreifes Bündnis könne das Herz beim Schließen endgültig zerreißen. In den fünf **Akt-3-Rückkehr-Pfaden** (Welle-3-Signaturkarten) schmieden alle Reiche gemeinsam die fünf Schutz-Anker — inklusive Wiedersehen aller sechs Regions-Begleiter (*Meister Barto*, *Kira*, *Vex*, *Krag*, *Lina*, *Aurelius*) vor dem Finale im Sternenkrater.

### 3.3 Vier-Ebenen-Texteinbettung (Immersion ohne Textwände)
Die Story wird über vier knapp gehaltene Ebenen direkt in das Spielgefühl eingewoben, ohne Kämpfe durch lange Textwände zu verzögern (alle UI-Texte DE + EN):
1. **Missions-Briefing (`briefingTextKey`):** **1 prägnanter Satz auf jeder der 64 Stationen**, der auch **Regions-Wetter** (*z. B. aufgewühlter Sporen-Nebel*) und **Taktik-Rätsel** (*z. B. „Ein Stollen bricht ein! Durchbrich die Schildreihe in 2 Zügen!“*) narrativ in die Krise einbindet.
2. **Dialog-Szenen (`preDialogue` / `postDialogue`):** Vor und nach Schlüssel-, Story- und Boss-Stationen (Regions-Einstieg, Miniboss, Regions-Boss, Rückkehr-Abschluss) erscheinen **3–5 knackige Sprechblasen** mit Charakter-Porträts und `mood`. Sie sind jederzeit per 1-Tap weiterklickbar oder komplett überspringbar.
3. **In-Battle-Barks (`inBattleBarks`):** Nicht-blockierende **1-Zeilen-Reaktionen** direkt am Commander-Porträt bei Kampfstart (`battle_start`), niedrigem Leben (`low_hp`, `< 30 % HP`), Boss-Auslösern (`boss_phase`) oder Sieg (`victory`) ziehen die Story unmittelbar ins laufende Gefecht.
4. **Optionales Reise-Tagebuch / Kodex (`codexUnlockIds`):** Ein freiwillig aufrufbarer Bereich auf der Weltkarte bzw. im Abenteurer-Lager sammelt vertiefende Lore-Einträge aus lebendiger **Ich-Perspektive** (Uhus Feldnotizen, Randkommentare der Begleiter, abgefangene Botschaften der Commander), die sich automatisch über Regions-Fortschritt und Rückkehr-Pfade freischalten.

> **Ausformuliertes Story- & Dialog-Skript:** Die konkreten Missions-Briefings, Dialog-Szenen, In-Battle-Barks und Kodex-Texte der 6 Regionen entstehen schrittweise in [18-kampagnen-story-und-dialoge.md](./18-kampagnen-story-und-dialoge.md).

---

## 4. 3-Sterne-System & Regions-Schatztruhen

### 4.1 Stern-Bedingungen (`1 ★` bis `3 ★` pro Station)
Jede der 64 Stationen speichert `missionStars[missionId] ∈ {1, 2, 3}` (immer das beste bisher erreichte Ergebnis):
- **★ (1 Stern)**: Station gewonnen.
- **★★ (2 Sterne)**: Gewonnen mit **mindestens 50 % Commander-HP** *(bei Taktik-Rätseln: innerhalb des vorgegebenen Zug-Limits gewonnen)*.
- **★★★ (3 Sterne)**: Gewonnen mit der **Spezial-Herausforderung** (z. B. *keine eigene Einheit verloren*, *Sieg in ≤ 8 Zügen* oder *im Meister-Modus mit +1 KI-Stufe gewonnen*; bei Rätseln: *mit exakt maximalem Rest-HP / Optimalzug*).

### 4.2 Regions-Schatztruhen (`8 ★` / `16 ★` / `22 ★`) & Rückkehr-Boni
Auf jeder Regionskarte sitzen **3 Schatztruhen** an der Seite des Pfades (beim 8-Stationen-Hauptpfad sind dort bis zu `24 ★` erreichbar; mit Rückkehr-Pfaden steigt das Regions-Maximum auf `36 ★` in R1–R3 bzw. `30 ★` in R4–R5):
- **8 ★ Truhe (Bronze/Silber)**: `120 Gold`, `40 Funken (SP)`, **1 Standard-Booster**, **1 garantierte Regions-Karte**.
- **16 ★ Truhe (Gold)**: `200 Gold`, `80 Funken (SP)`, **1 Fraktions-Booster**, **1 Rare/Epic-Karte der Region** + **freischaltbarer Regions-Tier-Avatar**.
- **22 ★ Truhe (Meister-Schatz)**: `350 Gold`, `150 Funken (SP)`, **2 Fraktions-Booster**, **1 garantierte Epic/Legendary-Belohnungskarte** der Region.
- **Rückkehr-Pfad-Abschluss**: Jeder abgeschlossene 2er-Rückkehr-Pfad gewährt zusätzlich einen Erst-Abschluss-Bonus (garantierte W2-/W3-Karte der Fraktion bzw. Commander-Freischaltung + Kodex-Eintrag).

---

## 5. Erweiterung des Karten-Katalogs (Nur reguläre Karten)

- **Keine `bossOnly`-Sonderkarten**: Sämtliche Karten im Spiel bleiben reguläre, sammelbare **`Commander`**, **`Assault`** und **`Structure`** (zuzüglich der `2` bestehenden `Summon`-Tokens). Auch Regions- und Turm-Bosse nutzen ausschließlich reguläre Karten und Commander in Kombination mit `BossEncounterConfig` (`bonusCommanderHp`, `startingEnemyField`, Regions-Wetter). So kann jede Karte, gegen die der Spieler antritt, auch selbst gesammelt und gespielt werden.
- **+18 neue sammelbare Hauptkarten (`Assault` / `Structure`, `3` pro Fraktion)**:
  Der Gesamtkatalog wächst damit von bisher `74` auf **`92` sammelbare Karten** (`9` Commander + `83` Hauptkarten + `2` Summon-Tokens):

| Fraktion | Welle 1 | Welle 2 | Welle 3 | Neue Hauptkarten | Einsatzschwerpunkt auf der Weltkarte |
| --- | :---: | :---: | :---: | :---: | --- |
| **Eisenbau** (`ironburrow`) | +1 | +1 | +1 | **+3** | 1 frühe W1-Taktik-Option + 1 W2-Karte (Akt-2-Rückkehr) + 1 W3-Signatur (Akt-3-Rückkehr) |
| **Sturmschwinge** (`stormwing`) | +1 | +1 | +1 | **+3** | 1 frühe W1-Taktik-Option + 1 W2-Karte (Akt-2-Rückkehr) + 1 W3-Signatur (Akt-3-Rückkehr) |
| **Giftzahn-Klan** (`venomfang`) | +1 | +1 | +1 | **+3** | 1 frühe W1-Taktik-Option + 1 W2-Karte (Akt-2-Rückkehr) + 1 W3-Signatur (Akt-3-Rückkehr) |
| **Tiefschwarm** (`hollowhive`) | – | +2 | +1 | **+3** | 2 W2-Karten (R4-Hauptpfad) + 1 W3-Signatur (Akt-3-Rückkehr) |
| **Sonnenhain** (`suncrest`) | – | +2 | +1 | **+3** | 2 W2-Karten (R5-Hauptpfad) + 1 W3-Signatur (Akt-3-Rückkehr) |
| **Urgeister** (`primordial`) | – | – | +3 | **+3** | 3 W3-Karten (R6-Hauptpfad & Sternenkrater-Finale) |
| **Gesamt** | **+3** | **+7** | **+8** | **+18** | **74 → 92 sammelbare Karten** |

- **Balancing & Verfügbarkeit**: Alle 18 neuen Karten folgen strikt den Power-Budget- und Monotonie-Formeln aus [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md) (die exakten Einzelwerte werden dort vor der Code-Umsetzung nachgeführt). Sie sind ab ihrer jeweiligen Release-Welle regulär in Boostern und im Crafting verfügbar und erhalten zusätzlich garantierte Erst-Drops/Truhen auf der Weltkarte.
- **Artwork-Pipeline**: Neue Karten nutzen beim Implementieren zunächst saubere SVG-Fraktions-/Typ-Embleme aus `src/data/artworks.ts` als Fallback und werden danach im verbindlichen *Painterly Fantasy TCG*-Stil (`3:4`, Safe-Zone) illustriert.

---

## 6. Datenmodell-Vertrag für Bosse, Taktik-Rätsel, Rückkehr-Pfade & Story (Engine-konform)

Die Kampf-Engine (`battleEngine.ts`) bleibt **rein datenbasiert, deterministisch und frei von UI-Logik**. Boss-Besonderheiten, Taktik-Rätsel, Rückkehr-Pfade und Story-Elemente werden ausschließlich über Start-Konfigurationen und bestehende `SkillHandler` abgebildet:

```ts
export type CampaignAct = 1 | 2 | 3;

export type CampaignPathType = 'main' | 'return_act2' | 'return_act3';

export type CampaignNodeKind =
  | 'battle'
  | 'puzzle'
  | 'weather'
  | 'miniboss'
  | 'boss';

export interface StoryDialogueLine {
  speakerId: string;
  textKey: string;
  mood?: 'neutral' | 'happy' | 'alert' | 'determined';
}

export interface InBattleBark {
  trigger: 'battle_start' | 'low_hp' | 'boss_phase' | 'victory';
  speakerId: string;
  textKey: string;
  mood?: 'neutral' | 'happy' | 'alert' | 'determined';
}

export interface PuzzleMissionConfig {
  playerDeck: DeckDefinition;     // Vorgegebenes Mini-Deck (darf < 10 Karten haben im Rätsel-Kontext)
  fixedPlayerHandOrder: string[]; // Deterministische Hand-/Ziehreihenfolge
  fixedEnemyActions?: number[];   // Optional deterministische Gegnerzüge
  maxTurnsToWin: number;          // Zug-Limit für Sieg / ★★
  hintTextKey: string;            // Optionaler Uhu-Hinweis nach 1 Fehlschlag
}

export interface BossEncounterConfig {
  bossTitleKey: string;
  startingEnemyField?: Array<{ definitionId: string; level: number; fusionTier: FusionTier }>;
  bonusCommanderHp?: number;      // Regions-/Rückkehr-Boss hat z. B. +15 bis +30 HP
}

export interface CampaignStoryMeta {
  act: CampaignAct;
  pathType: CampaignPathType;
  briefingTextKey: string;
  unlockRequirementMissionIds?: string[]; // z. B. R3-Boss für Akt-2-Rückkehr
  preDialogue?: StoryDialogueLine[];
  postDialogue?: StoryDialogueLine[];
  inBattleBarks?: InBattleBark[];
  codexUnlockIds?: string[];
}

export interface TowerRunState {
  checkpointFloor: number;            // 1, 6, 11, ...
  currentFloor: number;
  commanderId: string;
  remainingCommanderHp: number;
  exhaustedCardInstanceIds: string[]; // Im aktuellen Etappen-Run gefallene eigene Karten-Instanzen
}
```

- **Validierungs-Ausnahme für Rätsel (`matchType: 'puzzle'`)**: Da Taktik-Rätsel ein vorgegebenes 3–5-Karten-Mini-Deck nutzen, um eine Kombo gezielt zu zeigen, prüft `initBattle` bei `matchType === 'puzzle'` das Rätsel-Deck gegen die explizite `PuzzleMissionConfig` statt auf die 10-Karten-Sammlung des Spielers.
- **Prüfungsturm-Übergabe (`TowerRunState`)**: Für den Prüfungsturm unterstützt `initBattle` ein optionales `startingPlayerCommanderHp?: number`; am Kampfende übernimmt der Turm-Store die im Match zerstörten Spieler-Karten-Instanzen (`defeatedPlayerCardInstanceIds`) in `TowerRunState.exhaustedCardInstanceIds`.

---

## 7. Prüfungsturm / Endlos-Gauntlet (Fokussierter Solo-Endgame-Modus)

Als einziger zusätzlicher Solo-Modus neben der Kampagne bietet der **Prüfungsturm** (freigeschaltet nach Region-2-Boss `c2_m8`) unendlichen Wiederspielwert ohne Menü-Überladung (bewusst kein separater Draft-, Chaos- oder Daily-Quest-Overload):

1. **Stockwerk-Struktur**:
   - Start bei **Stockwerk 1** (oder wahlweise Fortsetzen ab bestem 5er-Checkpoint, z. B. Stockwerk `6`, `11`, `16`, … frei nach Abschluss des Vor-Checkpoints).
   - **Jedes Stockwerk** steigert schrittweise Karten-Level (`Single` → `Dual` → `Quad`), Commander-Level und `deckPowerScore` des Gegners.
   - **Alle 5 Stockwerke (5, 10, 15, …)** wartet ein **Turm-Boss** aus dem regulären Pool der Regions-Bosse (inkl. `BossEncounterConfig`) plus ein zufälliges, deterministisch aus dem Turm-Seed gezogenes **Wetter (`BGE`)**.
2. **Zwischen den Stockwerken (Variante C — 5er-Etappen-Abnutzung / Attrition)**:
   - **Gefallene Karten ruhen bis zum Checkpoint (TU-Campaign-Stil):** Jede eigene `Assault`- oder `Structure`-Karte, die während eines Stockwerks zerstört wird, gilt für den Rest der laufenden 5er-Etappe als **erschöpft** (`exhaustedCardInstanceIds`) und darf erst nach dem 5er-Boss-Checkpoint (oder bei Etappen-Neustart) wieder gespielt werden. Überlebende Karten starten im nächsten Stockwerk wieder mit vollen HP (kein kleinteiliges Einzelkarten-HP-Tracking, kein Heal-Stalling).
   - **Reserve-Tausch zwischen Etagen:** Zwischen den Stockwerken füllt der Spieler Lücken im Deck aus seiner nicht-erschöpften Sammlung auf (Deck-Umbau in der Schmiede/Turm-Ansicht bleibt erlaubt; erschöpfte Instanzen sind klar markiert und gesperrt).
   - **Commander-HP-Übertrag:** Der gewählte Commander bleibt für die gesamte 5er-Etappe fest und nimmt seine **Rest-HP** ohne Zwischenheilung in das nächste Stockwerk mit.
   - **Checkpoint-Erholung & Etappen-Ende:** Nach dem Sieg über den **5er-Boss** (Checkpoint) heilt der Commander vollständig und alle erschöpften Karten erholen sich. Verliert der Spieler ein Stockwerk oder besitzt vor dem nächsten Stockwerk weniger als `10` nicht-erschöpfte Karten, endet der aktuelle Etappen-Run und kann jederzeit ab dem letzten erreichten **5er-Checkpoint** (`1`, `6`, `11`, …) frisch neu gestartet werden.
   - **Sammlungs- & PvP-Synergie:** Diese Abnutzung belohnt gezielt eine breite Kartensammlung (Decktiefe über die ersten 10 Stammkarten hinaus), die Spieler parallel über Weltkarte, Booster und das Kolosseum (PvP-Belohnungen) ausbauen können.
3. **Belohnungen & Bestmarke**:
   - Jedes gewonnene Stockwerk gewährt sofort `Gold + Funken (SP)` (skalierend bis Cap); jedes **5. Boss-Stockwerk** schüttet beim Erstabschluss pro Checkpoint einen **Bonus-Booster** bzw. eine **Meilenstein-Truhe** aus.
   - `towerProgress.highestFloor` wird im Spielstand (und optional in der Cloud-Bestenliste) festgehalten.

---

## 8. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F14.1 | Kampagnen-Umfang & Rückkehr-Pfade | **64 Stationen (6 × 8 Hauptpfad = 48 + 16 Rückkehr-Stationen: je 2 in R1–R3 in Akt 2 und je 2 in R1–R5 in Akt 3)** auf illustrierter SVG-Weltkarte | 2026-12-17 |
| F14.2 | Erhalt Tutorial & Progressiver Unlocks | **4-Schritte-In-App-Walkthrough (`docs/13`) bleibt unverändert** (keine separate Prolog-Insel); frühe Feature-Unlocks bleiben (`c1_m3`, `c1_m4`, `c1_m8`, `c2_m8`) inkl. `SaveData`-Abwärtskompatibilität | 2026-12-17 |
| F14.3 | Skill-Wellen & `ReleaseConfig` | **Akt 1 = Welle 1, Akt 2 = Welle 2, Akt 3 = Welle 3** über Gegner-Decks & Rückkehr-Pfade; `ReleaseConfig` bleibt globales Entwickler-Gate, Booster/Crafting bleiben für alle laut Config aktiven Karten offen | 2026-12-17 |
| F14.4 | Story-Tiefe & Präsentation | **3-Akt-Rahmenhandlung (*„Der Riss im Sternenkrater“* — zerbrechendes Gleichgewicht des Weltengeist-Herzens)** im **leicht düstereren Abenteuer-Serien-Ton (~10 J.)**, 4 Text-Ebenen (**Missions-Briefings** auf allen 64 Stationen inkl. Wetter/Rätsel, **3–5 überspringbare Sprechblasen**, nicht-blockierende **In-Battle-Barks**, **Ich-Perspektive-Kodex**) + geerdete Begleiter-Namen (*Kira*, *Vex*, *Krag*) | 2026-12-17 |
| F14.5 | Wiederspielwert & Schatztruhen | **3-Sterne-System (`★`–`★★★`) pro Station + 3 Regions-Schatztruhen (`8 ★` / `16 ★` / `22 ★`)** mit Boostern, Karten & Avataren + Erst-Abschluss-Boni je Rückkehr-Pfad | 2026-12-17 |
| F14.6 | Missions-Abwechslung | **6 Regions-Wetter (BGEs), Regions-Bosse (`BossEncounterConfig`), 2 Taktik-Rätsel pro Region & Rückkehr-Prüfungen** | 2026-12-17 |
| F14.7 | Boss-Karten-Prinzip | **Keine `bossOnly`-Sonderkarten**; alle Karten im Spiel sind reguläre, sammelbare `Commander`, `Assault` oder `Structure` (plus die 2 bestehenden Tokens) | 2026-12-17 |
| F14.8 | Katalog-Erweiterung | **+18 neue sammelbare Hauptkarten (3 pro Fraktion; Starter-Trio je 1× W1 + 1× W2 + 1× W3, R4–R5 je 2× W2 + 1× W3, R6 3× W3)** → `92` sammelbare Karten gesamt; regulär in Boostern/Crafting ab Welle + Weltkarten-Erst-Drops | 2026-12-17 |
| F14.9 | Zusätzlicher Solo-Modus | **Fokus auf Prüfungsturm / Endlos-Gauntlet** (Boss alle 5 Stockwerke); bewusst kein Draft, kein Chaos-Event und kein separates Quest-System | 2026-12-11 |
| F14.10 | Prüfungsturm-Ablauf | **Variante C / 5er-Etappen-Abnutzung**: Gefallene eigene Karten (`exhaustedCardInstanceIds`) bis zum 5er-Checkpoint erschöpft + Reserve-Tausch aus der Sammlung (Überlebende starten voll), fester Commander mit Rest-HP-Übertrag ohne Zwischenheilung, volle Erholung erst nach 5er-Boss bzw. Neustart ab letztem Checkpoint (`1`, `6`, `11`, …); gezielte Synergie mit Sammlungsbreite via Kampagne & PvP | 2026-12-17 |
