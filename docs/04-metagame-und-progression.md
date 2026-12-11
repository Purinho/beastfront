[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 04 – Meta-Game & Progression

## 1. Ausgangsbasis

Ein Deckbuilding-Spiel lebt vom Sammeln, Optimieren und gezielten Ausbauen der eigenen Decks:
- **Deckbuilder**: Sammlung filtern, **1 Commander + exakt 10 Karten** zusammenstellen, bis zu **5 Decks** lokal speichern (`localStorage`, ab Phase 7 Cloud-Sync) und per Base64-/JSON-Code teilen.
- **Upgrade & Fusion (2-Währungen-Modell)**: Karten werden mit **Salvage Points (`SP`)** hochgelevelt und ab Phase 6 kostenfrei über zwei Stufen (`Single → Dual → Quad`) fusioniert; **Gold** dient dem Kauf von Booster-Packs (vollständige Zahlenwerke in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)).
- **Asynchrones PvP (Phase 7)**: Spieler hinterlegen ein Verteidigungs-Deck (Snapshot), gegen das andere Spieler KI-gesteuert um Elo-Rating, Ligen und Saison-Belohnungen antreten.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Spielmodi & Phasen-Zuordnung

| Modus | Beschreibung | Ziel-Phase |
| --- | --- | --- |
| **Quick Battle / Skirmish** | Sofortiges Match (`Standard` oder `Surge`, `stalemateRule: 'draw'`) gegen 3 kuratierte Fraktions-Starter-Decks oder Spiegelmatch gegen ein eigenes Deck (Monte-Carlo-KI in 3 Schwierigkeitsgraden) | **Phase 5 (MVP)** |
| **Deckbuilder & Sammlung** | Bis zu 5 Decks bauen, validieren, importieren/exportieren, Karten aufwerten (`Single Lv 1..Max`, Commander `Lv 1..10`) und Standard-Booster öffnen | **Phase 5 (MVP)** |
| **PvE-Kampagne** | 6 Kapitel (24 Missionen, gestaffelt nach Release-Wellen 1–3) mit festen Boss-Decks (`stalemateRule: 'attacker_loss'`), Erstabschluss-Belohnungen und garantierten Karten-/Commander-Freischaltungen | **Phase 6** |
| **Asynchrone Arena (PvP)** | Spieler hinterlegen einen unveränderlichen Verteidigungs-Deck-Snapshot; Herausforderer spielen KI-gesteuert um Elo-Rating, 5 Ligen und Saison-Belohnungen (serverseitig über `BattleReplayPayload` validiert) | **Phase 7** |
| **BGEs (Battleground Effects)** | Globale Kampf-Modifikatoren (`BattleConfig.bges[]`, seit Phase 1 im Datenmodell, initial leer); produktiv genutzt in späten Kampagnen-Kapiteln (Phase 6) und PvP-Saisons (Phase 7) | **Phase 6 / 7** |
| **Raids / Endlos-Turm** | Kämpfe gegen übermächtige Boss-Commander oder Wellen | **Post-v1.0 (Optional)** |

### 2.2 Onboarding, Sammlung & Deckbuilder
- **Sofort spielbares Onboarding**: Neue Spieler starten mit **3 Starter-Commandern (`Lv 1`)**, einer **15-Karten-Start-Sammlung (`Single Lv 1`)** über alle 3 Starter-Fraktionen (davon **10 Karten** als sofort spielbares Starter-Deck „Drei-Klauen-Vorhut“ + **5 Reserve-Karten** zum direkten Experimentieren im Deckbuilder) sowie **`200 Gold` + `40 SP`** (exakte Karten-IDs siehe [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md#51-konkretes-onboarding-startpaket--10-karten-starter-deck)).
- **Deck-Slots**: **5 gespeicherte Deck-Slots** parallel (Standard-Deck #1 ist initial vorbelegt; mind. 1 Deck bleibt immer erhalten).
- **Deck-Regeln (`F2.6`)**: Exakt **1 Commander + 10 Hauptkarten**, max. **2 Kopien** pro `definitionId` (max. **1 Kopie** bei `Legendary`), freie Fraktionsmischung erlaubt.
- **Filter & Sortierung**: Nach Fraktion, Kartentyp (`Commander` / `Assault` / `Structure`), Rarität, Delay (`0–4`), Attack/HP, Skill-Tags, Besitzstatus und Volltextsuche.
- **Import / Export (`F4.6`)**: Decks lassen sich als kompakter Base64-Code oder JSON exportieren, teilen und mit vollständiger Besitz-/Freischaltungs-Validierung importieren.
- **Zentrales Content-Gating (`F4.7`)**: Sammlung, Deckbuilder, Shop/Booster und Kampagnen-Kapitel nutzen `isCardUnlocked()` gegen die Entwickler-/Release-Konfiguration (`enabledFactions` + `enabledSkills`) als Single Source of Truth (siehe [03-fraktionen-und-skills.md](./03-fraktionen-und-skills.md) und [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)). Enthält ein bestehendes Deck nach einer Config-Änderung gesperrte Karten, wird es im UI klar markiert und für Matches blockiert, bis es korrigiert wurde.

### 2.3 Upgrade-, Fusions- & Salvage-System (`F4.2`)
Das Fortschrittssystem folgt der verbindlich festgelegten **Variante B** (exakte Formeln & Tabellen in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)):
- **Hauptkarten (`Single → Dual → Quad`)**:
  - Jede Karte besitzt ein über alle Stufen **konstantes `Delay`** und strikt monotone Stats (`docs/10`).
  - Max-Level pro Fusionsstufe: `Common 3`, `Rare 4`, `Epic 5`, `Legendary 6`.
  - **Leveln mit `SP`**: Bereits in **Phase 5** für `Single Lv 1..Max` aktiv.
  - **Kostenfreie Fusion (`0 Gold / 0 SP`, ab Phase 6)**: `2× Single Max → 1× Dual L1`; `2× Dual Max → 1× Quad L1` (4 Basiskopien bis `Quad`).
- **Einzigartige Commander (`Lv 1–10`)**:
  - Jeder Commander existiert genau `1×`, droppt **nicht** in Boostern, ist **nicht** zerlegbar und levelt bereits ab **Phase 5** rein über `SP` von `Lv 1` bis `Lv 10` (`1.150 SP` gesamt).
- **Salvage ohne Fusions-Klippe & Anti-Softlock (ab Phase 6)**:
  - **25%-Rückerstattung**: `getSalvageValue(rarity, tier, level)` erstattet `COPIES_IN_TIER * BaseSalvage + floor(0.25 * cumulativeInvestedSP)`, sodass Fusionieren niemals Salvage-Wert vernichtet.
  - **Auto-Salvage-Cap**: Ab der `9.` Basiskopie (`Common`/`Rare`/`Epic`, über `2× Quad`) bzw. ab der `5.` Basiskopie (`Legendary`, über `1× Quad`) werden neue Booster-Pulls automatisch in `BaseSalvage` umgewandelt.
  - **Doppelter Spielerschutz**: (1) **Deck-Schutz** sperrt Karten, die aktiv über `DeckCardRef` in einem Deck liegen, gegen versehentliches Zerlegen; (2) die **Anti-Softlock-Invariante** verhindert jedes manuelle Zerlegen und jede Fusion, falls danach weniger als `10` regelkonform in ein Deck einsetzbare Hauptkarten im Inventar blieben.
- *Post-v1.0-Option:* *Synthesis Fusion* (zwei unterschiedliche Karten zu einer Spezialkarte verschmelzen) bleibt optional für nach v1.0 vorbehalten.

### 2.4 Ökonomie & Karten-Erwerb (`F4.3`, `F4.4`)
- **2-Währungen-Modell**: **Gold** (Matches, Kampagne, PvP-Boni → Booster) und **Salvage Points (`SP`)** (Matches, Salvage, Kampagne → Leveln & Direkt-Crafting).
- **Karten-Erwerb (Mix)**:
  - **Standard-Booster (`100 Gold`, ab Phase 5)**: 3 Slots über alle freigeschalteten Fraktionen, inkl. geteiltem Pity-System (`8` Packs Epic+ / `25` Packs Legendary).
  - **Fraktions-Booster (`130 Gold`, ab Phase 6)**: 3 Slots garantiert aus einer gewählten aktiven Hauptfraktion (für die 5 Hauptfraktionen; Wildcard-Fraktion *Urgeister* über Standard-Booster, Kampagne & Crafting).
  - **Direkt-Crafting (ab Phase 6)**: Gezieltes Herstellen jeder freigeschalteten Karte gegen `SP` (`20 / 60 / 180 / 480 SP`, Welle-2/3-Commander alternativ `400 SP`), verhindert RNG-Frust.
  - **Kampagnen-Drops (ab Phase 6)**: Feste Erstabschluss-Belohnungen (Gold, SP, garantierte Karten und die 6 freischaltbaren Welle-2/3-Commander).
- **Anti-Insta-Surrender**: Niederlagen-Belohnungen (`15 Gold, 5 SP`) werden nur nach regulärem Match-Ende oder Aufgabe ab `>= 3` eigenen gespielten Zügen vergeben; frühere Aufgabe gibt `0 Gold / 0 SP`.
- **Kein Energie-/Stamina-System (`F4.4`)**: Unbegrenztes Spielen ohne Timer oder künstliche Sperren.

### 2.5 PvE-Kampagne (Phase 6) & Asynchrone PvP-Arena (Phase 7)
- **PvE-Kampagne (Phase 6)**:
  - **6 Kapitel mit je 4 Missionen (24 Missionen)**: Kapitel 1–3 (*Eisenbau*, *Sturmschwinge*, *Giftzahn-Klan*, 100% Welle 1), Kapitel 4–5 (*Tiefschwarm* & *Sonnenhain*, Welle 2 — schalten alle 5 Welle-2-Commander frei), Kapitel 6 (*Urgeist-Schwelle*, Welle 3 — schaltet `cmd_pm_sylva` frei).
  - Kapitel schalten sich automatisch passend zur aktiven `ReleaseConfig` frei; Wiederholungen abgeschlossener Missionen zahlen reguläre Quick-Battle-Rewards (vollständige Missionstabelle in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md#7-pve-kampagnen-struktur-phase-6)).
- **Asynchrone PvP-Arena (Phase 7)**:
  - **Verteidigungs-Deck-Snapshot & Modus**: Spieler wählen eines ihrer validen Decks als unveränderliches Verteidigungs-Deck (mit festen Card-Tiers/-Leveln zum Zeitpunkt des Speicherns). Alle PvP-Arena-Matches laufen in allen Ligen durchgehend im **`Surge`-Modus** (`F4.8a`); Gegner kämpfen unter Kontrolle der Monte-Carlo-KI (deterministischer PvP-Modus, `fixedEnemyRollouts = 60`, `ε = 0`, vgl. `F5.6`).
  - **Elo-Rating & 5 Ligen**: Start-Rating `1.000` (Floor `800`), Standard-Elo (`K = 32` in Bronze/Silber, `K = 24` ab Gold) über **Bronze (`<1100`) → Silber (`1100–1299`) → Gold (`1300–1499`) → Platin (`1500–1699`) → Apex (`>=1700`)**. Bei verlorenen Offline-Verteidigungen greift ein gedämpfter Rating-Verlust (`K = 4`, `F4.8b`, Floor `800`).
  - **Matchmaking & Anti-Farming**: `3` Gegner-Vorschläge innerhalb `±150` Rating (Fallback `±300` bzw. System-Decks bei kleiner Spielerbasis), niemals das eigene Deck, keine direkten Wiederholungen gegen denselben Verteidiger.
  - **Saisons & Validierung**: **Monatliche Saisons (`4 Wochen`)** (`F4.9`) mit globalem Saison-BGE, gestaffelten Abschluss-Belohnungen und Soft-Reset (`1000 + floor((old - 1000) * 0.5)`). Jedes PvP-Match wird über `BattleReplayPayload` serverseitig in Supabase Edge Functions verifiziert (Architekturdetails in [07-technische-architektur.md](./07-technische-architektur.md) und [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)).

### 2.6 Persistenz & Speicherstände
- **Phase 5–6 (Lokal – `localStorage`)**: Versioniertes JSON-Schema (`SaveDataV1`, Key `beastfront.save.v1`) für Sammlung, Commander, Decks, Gold/SP, Pity-Counter, Kampagnen-Fortschritt und Einstellungen + manueller JSON-Backup-Export/-Import im UI. Laufende Matches werden zusätzlich über ein leichtes `ActiveMatchSnapshot` gegen versehentliche Browser-Reloads abgesichert.
- **Phase 7 (Cloud – Supabase)**: Optionaler Account-Login mit einmaliger, verlustfreier Migration des lokalen `SaveDataV1` in Postgres, Cloud-Synchronisation sowie serverseitiger PvP-Validierung.

---

## 3. Diskussionspunkte (Historisch – vollständig entschieden)

*(Sämtliche Meta-Game-, Kampagnen- und PvP-Arena-Entscheidungen `F4.1`–`F4.9` sind vollständig abgeschlossen — siehe Abschnitt 4.)*

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F4.1 | Spielmodi MVP vs. v1.0 | **MVP = Quick Battle + Deckbuilder** (Phase 5); danach **PvE-Kampagne** (Phase 6) → **asynchrones PvP (Arena)** (Phase 7) | 2026-12-09 |
| F4.2 | Upgrade- & Fusions-System | **Salvage-Leveln + 2 Fusionsstufen (`Single → Dual → Quad`, 4 Kopien)** (Variante B), **konstantes Delay** über alle Stufen, **Commander einzigartig (`Lv 1–10` per SP, nicht in Boostern)**, **25%-Salvage ohne Fusions-Klippe**; *Synthesis Fusion* optional Post-v1.0 (Details in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)) | 2026-12-10 |
| F4.3 | Karten-Erwerb / Booster / Crafting | **Mix aus Booster-Packs, Kampagnen-Drops & Direkt-Crafting** | 2026-12-09 |
| F4.4 | Verzicht auf Energie-Timer | **Kein Energie-/Stamina-System** (unbegrenzt spielbar) | 2026-12-09 |
| F4.5 | Battleground Effects (BGE) | **Ja — BGEs von Tag 1 an im Datenmodell** (`BattleConfig.bges[]`, initial leer) | 2026-12-09 |
| F4.6 | Deck-Import/-Export | **Ja — Deck-Import/-Export** per Base64-Code / JSON | 2026-12-09 |
| F4.7 | Steuerung der Skill-Freischaltung (UX/Meta) | **Option C – Entwickler-/Release-Konfiguration**: Zentrale Config (`enabledSkills` + `enabledFactions`) schaltet Skills & Fraktionen inkl. zugehöriger Karten frei (kein reguläres Spieler-Toggle-Menü) | 2026-12-09 |
| F4.8 | PvP-Arena Modus & Offline-Verteidigung (Phase 7) | **(a) Durchgehend `Surge`-Modus** ab dem allerersten PvP-Match (alle Ligen); **(b) leicht gedämpfter Rating-Verlust bei Offline-Verteidigungsniederlagen (`K = 4`, Floor `800`)** | 2026-12-10 |
| F4.9 | PvP-Saison-Zyklus & BGE-Rotation (Phase 7) | **Monatliche Saisons (`4 Wochen` je Saison & BGE)** | 2026-12-10 |
