[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-12)

# 14 – Große Weltkarten-Kampagne, Katalog-Erweiterung & Prüfungsturm

Dieses Dokument erweitert die ursprüngliche 24-Missionen-Kampagne ([11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md) §6) zu einer **großen Abenteuer-Weltkarte (66 Hauptmissionen + 4 Prolog-Duelle = 70 Stationen)** mit **3-Sterne-System**, **Taktik-Rätseln**, **Riesen-Bossen**, **erweitertem Karten-Katalog** und dem **Prüfungsturm** als fokussiertem Solo-Endgame.

---

## 1. Große Weltkarte: 6 Regionen × 11 Stationen (66 Hauptmissionen + 4 Prolog)

### 1.1 Gesamtstruktur
- **Prolog-Insel (4 geführte Stationen)**: Vermittelt die Grundregeln (Details in [13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md) §3).
- **6 Weltkarten-Regionen** (jeweils 1 pro Fraktion, illustriert als zusammenhängende SVG-Abenteuerkarte mit begehbarem Pfad, Brücken, Flaggen, Boss-Festung & 3 Schatztruhen):

| Region | Fraktion & Biom | Fraktions-Begleiter | Fokus / Lern-Thema | Stationen |
| --- | --- | --- | --- | --- |
| **Region 1: Steinkamm-Minen** | **Eisenbau** *(Mine)* | *Meister Barto* (Dachs) | `Wall`, `Armor`, `Heal`, `Counter` | 11 (`c1_m1`–`c1_m11`) |
| **Region 2: Wolkenklippen** | **Sturmschwinge** *(Gipfel)* | *Kiki* (Flinkfuchs) | Tempo, `Strike`, `Inspire`, `Pierce` | 11 (`c2_m1`–`c2_m11`) |
| **Region 3: Giftmoos-Sumpf** | **Giftzahn-Klan** *(Sumpf)* | *Zischel* (Viper) | `Poison`, `Feast`, `Raze`, `Weaken` | 11 (`c3_m1`–`c3_m11`) |
| **Region 4: Kristall-Grotte** | **Tiefschwarm** *(Höhle)* | *Krabbel* (Skarabäus) | `Snare`, `Enfeeble`, `Acid`, `Summon` | 11 (`c4_m1`–`c4_m11`) |
| **Region 5: Goldene Lichtung** | **Sonnenhain** *(Wald)* | *Lina* (Schneeeule) | `Harmony`, `Ward`, `Barrier`, `Empower` | 11 (`c5_m1`–`c5_m11`) |
| **Region 6: Sternenkrater** | **Urgeister** *(Krater)* | *Aurelius* (Kristallfuchs) | `Reflect`, `Silence`, `Unleash`, Großes Finale | 11 (`c6_m1`–`c6_m11`) |

### 1.2 Aufbau der 11 Stationen je Region
Innerhalb jeder Region wechseln sich Standard-Gefechte mit besonderen Highlights ab, damit keine Langeweile entsteht:

| Station | Typ | Besonderheit |
| --- | --- | --- |
| **1–2** | Einstiegs-Duelle | Einführung in das Regions-Biom & neue Gegner-Einheiten |
| **3** | **Taktik-Rätsel 1** | Vorgegebenes Mini-Deck: *„Gewinne in max. 2–3 Zügen!“* (lehrt Fraktions-Kombo) |
| **4** | Wetter-Duell | Aktives **Regions-Wetter (`bgeId`)** mit klarem Banner |
| **5** | **Miniboss** | Erster benannter Zwischengegner mit kurzer Dialog-Szene & Erst-Drop |
| **6–7** | Taktik-Gefechte | Steigerung von Karten-Level (`Single`/`Dual`) und Delay-Timing |
| **8** | **Taktik-Rätsel 2** | Kniffligeres Kombo-Rätsel mit festem Seed & Hand-Reihenfolge |
| **9** | Surge-Wetter-Duell | `Surge`-Modus + Regions-Wetter |
| **10** | Elite-Wache | Letzte Prüfung vor dem Boss (Schutztruppe) |
| **11** | **Regions-Riesen-Boss** | Großes Boss-Porträt, erhöhte Boss-HP, Boss-Startkarte oder Boss-Effekt, Dialog vor & nach dem Kampf, Regions-Abschluss + Commander-/Karten-Belohnung |

### 1.3 Kurze Dialog-Sprechblasen & Regions-Wetter
- **Dialog-Sprechblasen**: Vor und nach Schlüssel-Stationen (Start der Region, Miniboss, Riesen-Boss) erscheinen max. **2–3 kurze, witzige Sätze** mit Charakter-Porträts (DE + EN). Kein langer Lesetext — ideal für 10-Jährige, jederzeit per 1-Tap weiterklickbar oder überspringbar.
- **Regions-Wetter (BGEs)**: Nutzt das bestehende `BattleConfig.bges[]`-Feld. Neben den 4 vorhandenen `CURATED_BGES` werden 2 weitere thematische Wetter ergänzt (z. B. *Sporen-Nebel* für Tiefschwarm und *Sternen-Echo* für Urgeister), sodass jede der 6 Regionen ihr eigenes unverwechselbares Wetter hat.

---

## 2. 3-Sterne-System & Regions-Schatztruhen

### 2.1 Stern-Bedingungen (`1 ★` bis `3 ★` pro Mission)
Jede der 66 Hauptmissionen speichert `missionStars[missionId] ∈ {1, 2, 3}` (immer das beste bisher erreichte Ergebnis):
- **★ (1 Stern)**: Mission gewonnen.
- **★★ (2 Sterne)**: Gewonnen mit **mindestens 50 % Commander-HP** *(bei Taktik-Rätseln: innerhalb des vorgegebenen Zug-Limits gewonnen)*.
- **★★★ (3 Sterne)**: Gewonnen mit der **Spezial-Herausforderung** (z. B. *keine eigene Einheit verloren*, *Sieg in ≤ 8 Zügen* oder *im Meister-Modus mit +1 KI-Stufe gewonnen*; bei Rätseln: *mit exakt maximalem Rest-HP / Optimalzug*).

### 2.2 Regions-Schatztruhen (`10 ★` / `20 ★` / `30 ★` von max. `33 ★` je Region)
Auf jeder Regionskarte sitzen **3 Schatztruhen** an der Seite des Pfades. Sie öffnen sich spektakulär (siehe [13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md) §2.4), sobald genügend Sterne in der jeweiligen Region gesammelt wurden:
- **10 ★ Truhe (Bronze/Silber)**: `120 Gold`, `40 Funken (SP)`, **1 Standard-Booster**, **1 neue sammelbare Karte** der Region.
- **20 ★ Truhe (Gold)**: `200 Gold`, `80 Funken (SP)`, **1 Fraktions-Booster**, **1 neue sammelbare Rare/Epic-Karte** + **freischaltbarer Regions-Tier-Avatar**.
- **30 ★ Truhe (Meister-Schatz)**: `350 Gold`, `150 Funken (SP)`, **2 Fraktions-Booster**, **1 garantierte Epic/Legendary-Belohnungskarte** der Region.

---

## 3. Erweiterung des Karten-Katalogs

Passend zur größeren Weltkarte wird der bisherige 76-Karten-Katalog (`9` Commander + `65` Hauptkarten + `2` Tokens) um **exklusive PvE-Bosse** und **neue sammelbare Karten** erweitert:

| Kategorie | Umfang | Regeln & Integration |
| --- | --- | --- |
| **Exklusive PvE-Boss-Karten** | **6–12 Karten** (`bossOnly: true`, mind. 1 Riesen-Boss-Commander pro Region + bis zu 6 spezielle Boss-Structures/Minions) | Nicht in Boostern, nicht craftbar, nicht im Deckbuilder auswählbar (`isCardUnlocked()` liefert `false` für Spieler-Decks); nur in Kampagne Station 5/11 & Prüfungsturm-Boss-Stockwerken einsetzbar |
| **Neue sammelbare Karten** | **12–18 Karten** (`2–3` pro Fraktion, inkl. `primordial`) | Folgen strikt den Power-Budget- und Monotonie-Formeln aus [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md); primär über Weltkarten-Stationen & Regions-Truhen freischaltbar (und ab Freischaltung auch in Boostern/Crafting verfügbar) |

> **Hinweis zur Artwork-Pipeline**: Neue Karten nutzen beim Implementieren zunächst saubere SVG-Fraktions-/Typ-Embleme aus `src/data/artworks.ts` als Fallback und werden danach sukzessive im verbindlichen *Painterly Fantasy TCG*-Stil (`3:4`, Safe-Zone) illustriert.

---

## 4. Datenmodell-Vertrag für Bosse & Taktik-Rätsel (Engine-konform)

Die Kampf-Engine (`battleEngine.ts`) bleibt **rein datenbasiert, deterministisch und frei von UI-Logik**. Boss-Besonderheiten und Taktik-Rätsel werden ausschließlich über erweiterte Start-Konfigurationen und bestehende `SkillHandler` abgebildet:

```ts
export type CampaignNodeKind =
  | 'battle'
  | 'puzzle'
  | 'weather'
  | 'miniboss'
  | 'boss';

export interface PuzzleMissionConfig {
  playerDeck: DeckDefinition;   // Vorgegebenes Mini-Deck (darf < 10 Karten haben im Rätsel-Kontext)
  fixedPlayerHandOrder: string[]; // Deterministische Hand-/Ziehreihenfolge
  fixedEnemyActions?: number[];   // Optional deterministische Gegnerzüge
  maxTurnsToWin: number;          // Zug-Limit für Sieg / ★★
  hintTextKey: string;            // Optionaler Uhu-Hinweis nach 1 Fehlschlag
}

export interface BossEncounterConfig {
  bossTitleKey: string;
  startingEnemyField?: Array<{ definitionId: string; level: number; fusionTier: FusionTier }>;
  bonusCommanderHp?: number;      // Riesen-Boss hat z. B. +15 bis +30 HP
}
```

- **Validierungs-Ausnahme für Rätsel (`matchType: 'puzzle'`)**: Da Taktik-Rätsel oft ein vorgegebenes 3–5-Karten-Mini-Deck nutzen, um eine Kombo gezielt zu zeigen, prüft `initBattle` bei `matchType === 'puzzle'` das Rätsel-Deck gegen die explizite `PuzzleMissionConfig` statt auf die 10-Karten-Sammlung des Spielers.

---

## 5. Prüfungsturm / Endlos-Gauntlet (Fokussierter Solo-Endgame-Modus)

Als einziger zusätzlicher Solo-Modus neben der Kampagne bietet der **Prüfungsturm** (freigeschaltet nach Region-2-Boss) unendlichen Wiederspielwert ohne Menü-Überladung (bewusst kein separater Draft-, Chaos- oder Daily-Quest-Overload):

1. **Stockwerk-Struktur**:
   - Start bei **Stockwerk 1** (oder wahlweise Fortsetzen ab bestem 5er-Checkpoint, z. B. Stockwerk `6`, `11`, `16`, … gegen kleine Gold-Startgebühr `0` bzw. frei nach Abschluss des Vor-Checkpoints).
   - **Jedes Stockwerk** steigert schrittweise Karten-Level (`Single` → `Dual` → `Quad`), Commander-Level und `deckPowerScore` des Gegners.
   - **Alle 5 Stockwerke (5, 10, 15, …)** wartet ein **Turm-Boss** aus dem Pool der Regions-Bosse plus ein zufälliges, deterministisch aus dem Turm-Seed gezogenes **Wetter (`BGE`)**.
2. **Zwischen den Stockwerken**:
   - Der Commander startet jedes Stockwerk wieder mit vollen HP (schnelle, faire Einzelschlachten).
   - Das eigene Deck darf vor jedem Stockwerk-Start in der Schmiede angepasst werden.
3. **Belohnungen & Bestmarke**:
   - Jedes gewonnene Stockwerk gewährt sofort `Gold + Funken (SP)` (skalierend bis Cap); jedes **5. Boss-Stockwerk** schüttet beim Erstabschluss pro Checkpoint einen **Bonus-Booster** bzw. **Meilenstein-Truhe** aus.
   - `towerProgress.highestFloor` wird im Spielstand (und optional in der Cloud-Bestenliste) festgehalten.

---

## 6. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F14.1 | Kampagnen-Umfang & Struktur | **66 Hauptmissionen (6 Regionen × 11 Stationen) + 4 Prolog-Duelle = 70 Stationen** auf illustrierter SVG-Weltkarte | 2026-12-11 |
| F14.2 | Wiederspielwert | **3-Sterne-System (`★`–`★★★`) pro Mission + 3 Regions-Schatztruhen** (`10 ★` / `20 ★` / `30 ★`) mit Boostern, Karten & Avataren | 2026-12-11 |
| F14.3 | Missions-Abwechslung | **Regions-Wetter (BGEs), Riesen-Bosse, Taktik-Rätsel (2 pro Region) & kurze witzige Sprechblasen** | 2026-12-11 |
| F14.4 | Katalog-Erweiterung | **6–12 exklusive PvE-Boss-Karten (`bossOnly`) + 12–18 neue sammelbare Karten** (`2–3` pro Fraktion, freischaltbar über Weltkarte/Truhen) | 2026-12-11 |
| F14.5 | Zusätzlicher Solo-Modus | **Fokus auf Prüfungsturm / Endlos-Gauntlet** (Boss alle 5 Stockwerke); bewusst kein Draft, kein Chaos-Event und kein separates Quest-System | 2026-12-11 |
| F14.6 | Prüfungsturm-Ablauf | Stockwerk-für-Stockwerk-Kämpfe mit voller Commander-Heilung dazwischen, Checkpoints alle 5 Etagen und `highestFloor`-Rekord | 2026-12-11 |
