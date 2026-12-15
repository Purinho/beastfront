[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 11 – Ökonomie, Salvage, Quad-Fusion & Progression

Dieses Dokument legt die exakten, mathematisch verifizierten Zahlenwerke für Währungen, Onboarding & Starter-Deck, SP-Upgrade-Kurven, Direkt-Crafting, Salvage (inkl. Anti-Softlock), Booster-Drops & Pity-Kollisionsregeln, Match-Belohnungen, die **PvE-Kampagne (Phase 6)**, die **asynchrone PvP-Arena (Phase 7)** sowie den Übergang von **Phase 5 (MVP)** zu **Phase 6 (Full Meta-Game)** in **Beastfront** fest.

---

## 1. Währungen & Grundprinzipien

- **2-Währungen-Modell:**
  - **Gold:** Verdient durch Matches, Kampagnen-Etappen und PvP-Boni; dient zum Kauf von **Booster-Packs**.
  - **Salvage Points (`SP`):** Verdient durch Matches, Zerlegen von Karten (Salvage), Kampagne und PvP-Boni; dient zum **Hochleveln** (Hauptkarten & Commander) sowie zum **Direkt-Crafting**.
- **Kostenfreie Fusion:** Sobald `2` Kopien derselben Karte auf `Max-Level` des aktuellen Tiers vorliegen, kostet die Fusion (`Single + Single → Dual`, `Dual + Dual → Quad`) **`0 Gold` und `0 SP`**.
- **Kein Energie-/Stamina-System (`F4.4`):** Unbegrenztes Spielen ohne Wartezeiten oder Energie-Timer.
- **Einzigartige Commander:** Jeder Commander existiert genau **`1×`** in der Sammlung, droppt **nicht** in Boostern, kann **nicht** zerlegt werden und steigt stattdessen bereits ab Phase 5 über **`SP` von Level `1` bis `10`** auf.

---

## 2. Exakte SP-Upgrade-Tabellen

### 2.1 Hauptkarten (`Single`, `Dual`, `Quad`)
Jede Fusionsstufe startet auf `Level 1` und nutzt dieselbe SP-Leiter bis zum Max-Level ihrer Rarität (`T`). Bis `Quad Max` durchläuft eine Karte insgesamt `4× Single + 2× Dual + 1× Quad = 7` vollständige Level-Durchläufe (`Gesamt-SP = 7 × T`).

| Rarität | Max-Lv | L1→2 | L2→3 | L3→4 | L4→5 | L5→6 | SP je Tier (`T`) | Gesamt-SP (`Quad Max`) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Common** | `3` | `5` | `15` | – | – | – | **`20`** | **`140`** |
| **Rare** | `4` | `5` | `15` | `30` | – | – | **`50`** | **`350`** |
| **Epic** | `5` | `10` | `20` | `40` | `70` | – | **`140`** | **`980`** |
| **Legendary** | `6` | `10` | `20` | `40` | `70` | `120` | **`260`** | **`1.820`** |

### 2.2 Commander (`Lv 1` bis `Lv 10`)

| Schritt | L1→2 | L2→3 | L3→4 | L4→5 | L5→6 | L6→7 | L7→8 | L8→9 | L9→10 | Gesamt-SP |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **SP-Kosten** | `20` | `35` | `55` | `80` | `110` | `145` | `185` | `235` | `285` | **`1.150`** |

*Verifikation:* `20 + 35 + 55 + 80 + 110 + 145 + 185 + 235 + 285 = 1.150 SP`.

---

## 3. Direkt-Crafting, Salvage & Anti-Softlock (ohne Fusions-Klippe)

### 3.1 Direkt-Crafting (`Single Lv 1`) & Basis-Salvage
| Rarität | Craft-Kosten (`Single Lv 1`) | `BaseSalvage` (`25%`) | Kopien für `Quad` | SP-Kosten `Quad` (mit 4× Craft) |
| --- | :---: | :---: | :---: | :---: |
| **Common** | `20 SP` | `5 SP` | `4` | `80 + 140 = 220 SP` |
| **Rare** | `60 SP` | `15 SP` | `4` | `240 + 350 = 590 SP` |
| **Epic** | `180 SP` | `45 SP` | `4` | `720 + 980 = 1.700 SP` |
| **Legendary** | `480 SP` | `120 SP` | `4` | `1.920 + 1.820 = 3.740 SP` |

- **Welle-2/3-Commander:** Werden primär über Kampagnen-Meilensteine (Abschnitt 7) freigeschaltet oder alternativ für **`400 SP`** direkt freigekauft (sobald der Commander über `ReleaseConfig` freigeschaltet ist).
- **Craft-Cap-Schutz:** Eine Hauptkarte kann nicht gecraftet werden, wenn der Spieler bereits das Auto-Salvage-Cap (`8` Basiskopien bei `Common`/`Rare`/`Epic`, `4` bei `Legendary`) erreicht hat.

### 3.2 Exploit-freie Salvage-Formel (`25%` durchgängig, rein deterministisch)
Die kumuliert investierten `SP` ergeben sich eindeutig aus `(rarity, tier, level)` — sie werden **nicht** separat gespeichert, um Desync-Fehler auszuschließen:

```ts
const COPIES_IN_TIER = { single: 1, dual: 2, quad: 4 } as const;
const PRIOR_FULL_TIERS = { single: 0, dual: 2, quad: 6 } as const; // 2×Single bzw. 4×Single + 2×Dual

export function getCumulativeInvestedSP(
  rarity: Rarity,
  tier: FusionTier,
  level: number
): number {
  const tierFullCost = UPGRADE_COSTS[rarity].reduce((sum, step) => sum + step, 0);
  const currentTierCost = UPGRADE_COSTS[rarity]
    .slice(0, Math.max(0, level - 1))
    .reduce((sum, step) => sum + step, 0);
  return PRIOR_FULL_TIERS[tier] * tierFullCost + currentTierCost;
}

export function getSalvageValue(
  rarity: Rarity,
  tier: FusionTier,
  level: number
): number {
  const investedSP = getCumulativeInvestedSP(rarity, tier, level);
  return COPIES_IN_TIER[tier] * BASE_SALVAGE[rarity] + Math.floor(investedSP * 0.25);
}
```

Dadurch sinkt der Salvage-Wert beim Fusionieren zweier Max-Karten **niemals** (`Salvage(Dual L1) >= 2 * Salvage(Single Max)` und `Salvage(Quad L1) >= 2 * Salvage(Dual Max)`).

### 3.3 Vollständige Salvage-Tabelle (`SP`-Ertrag je Stufe)

| Rarität | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Common** | Single | `5` | `6` | `10` | – | – | – |
| **Common** | Dual | `20` | `21` | `25` | – | – | – |
| **Common** | Quad | `50` | `51` | `55` | – | – | – |
| **Rare** | Single | `15` | `16` | `20` | `27` | – | – |
| **Rare** | Dual | `55` | `56` | `60` | `67` | – | – |
| **Rare** | Quad | `135` | `136` | `140` | `147` | – | – |
| **Epic** | Single | `45` | `47` | `52` | `62` | `80` | – |
| **Epic** | Dual | `160` | `162` | `167` | `177` | `195` | – |
| **Epic** | Quad | `390` | `392` | `397` | `407` | `425` | – |
| **Legendary** | Single | `120` | `122` | `127` | `137` | `155` | `185` |
| **Legendary** | Dual | `370` | `372` | `377` | `387` | `405` | `435` |
| **Legendary** | Quad | `870` | `872` | `877` | `887` | `905` | `935` |

### 3.4 Auto-Salvage, Deck-Schutz & Anti-Softlock-Invariante
- **Auto-Salvage-Grenze (über kumulierte Basiskopien in allen Tiers: `1×Single + 2×Dual + 4×Quad`):**
  - `Common`, `Rare`, `Epic`: maximal **`8` Basiskopien** (= `2× Quad`, exakt das Deck-Duplikat-Limit `F2.6`). Ab der `9.` Basiskopie wird ein neuer Booster-Pull automatisch in `BaseSalvage` umgewandelt.
  - `Legendary`: maximal **`4` Basiskopien** (= `1× Quad`, exakt das Legendary-Decklimit). Ab der `5.` Basiskopie greift Auto-Salvage.
- **Deck-Schutz beim manuellen Salvagen:** Jede Kopie, die aktiv über `DeckCardRef` in mindestens einem gespeicherten Deck referenziert wird (d. h. verbleibende Exemplare nach Salvage wären kleiner als das Maximum der Verwendungen dieser `(definitionId, fusionTier, level)`-Kombination in einem einzelnen Deck), ist gegen manuelles Zerlegen gesperrt und nennt im UI die betroffenen Deck-Namen.
- **Anti-Softlock-Invariante (gilt für manuelles Salvage UND Fusion!):**
  Ein Spieler darf sich niemals unter die Mindestanzahl von `10` spielbaren Deck-Karten bringen (auch nicht durch Fusion zweier `Single`-Karten zu einer `Dual`-Karte, was die Anzahl einzelner spielbarer Karten im Inventar um `1` verringert!).
  ```ts
  // Summe der maximal legal in ein 10-Karten-Deck einsetzbaren Karten-Instanzen
  // (ein Dual oder Quad zählt dabei als 1 spielbare Instanz, nicht 2 oder 4!)
  deckableCardCapacity(inventory, catalog, config) =
    sum over unlocked mainCard d of min(totalOwnedInstances(d), d.rarity === 'legendary' ? 1 : 2)
  ```
  **Verbindliche Regel:** Jedes manuelle Zerlegen und jede Fusion wird blockiert, sofern `deckableCardCapacity` nach der Aktion `< 10` fallen würde. Starter-Karten benötigen dadurch kein starres „Unzerlegbar“-Flag — der Spieler bleibt flexibel, kann sich aber mathematisch unmöglich softlocken.

---

## 4. Booster-Packs, Drop-Raten, Pity-Algorithmus & Edge-Cases

### 4.1 Pack-Typen & Drop-Raten
- **Pack-Typen (je 3 Karten-Slots, gefiltert über `isCardUnlocked()`, `tokenOnly` und Commander ausgeschlossen):**
  - **Standard-Booster:** **`100 Gold`** (alle freigeschalteten Fraktionen inkl. `Urgeister` ab Welle 3).
  - **Fraktions-Booster (ab Phase 6):** **`130 Gold`** (garantiert alle 3 Slots aus einer gewählten, in `enabledFactions` aktiven **Hauptfraktion**: *Eisenbau*, *Sturmschwinge*, *Giftzahn-Klan*, *Tiefschwarm* oder *Sonnenhain*).
  - **Sonderregel `Urgeister` (`primordial`, Welle 3):** Da `Urgeister` als Wildcard-Fraktion bewusst **0 `Common`-Karten** besitzt (`2R / 2E / 2L` in [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md)), gibt es keinen `130-Gold`-Urgeister-Fraktions-Booster (sonst wären Common-Slots nicht erfüllbar oder das Pack massiv unterpreist). `Urgeister`-Karten droppen im Standard-Booster, in Kapitel 6 der Kampagne und sind direkt craftbar. *Technischer Engine-Guard:* Sollte ein konfigurierter Drop-Pool für eine gerollte Rarität leer sein, fällt `openBooster()` auf die nächsthöhere (bzw. nächstverfügbare) nicht-leere Rarität im Pool zurück — niemals Absturz.
- **Drop-Raten je regulärem Slot:** `Common 64%` | `Rare 25%` | `Epic 9%` | `Legendary 2%`.

### 4.2 Exakter Pity-Algorithmus (inkl. Kollision bei Pack #8 & Pack #25)
Die Pity-Zähler (`packsSinceEpicOrHigher`, `packsSinceLegendary`) werden über Standard- und Fraktions-Booster hinweg **geteilt** geführt. Beim Öffnen eines Packs läuft exakt folgende Sequenz:

1. **Slots 1 & 2 normal rollen** (`64% C / 25% R / 9% E / 2% L`).
2. **Slot 3 bestimmen (strikte Vorrangregel bei gleichzeitiger Kollision!):**
   - Wurde in Slot 1–2 bereits eine **`Legendary`** gezogen → Slot 3 normal rollen.
   - Sonst, falls `packsSinceLegendary >= 24` (**Pack #25**): **Legendary-Pity hat strikten Vorrang** → Slot 3 ist garantiert **`Legendary`** *(zählt gleichzeitig als `Epic+`!)*.
   - Sonst, falls `packsSinceEpicOrHigher >= 7` (**Pack #8**) und in Slot 1–2 weder `Epic` noch `Legendary` fiel: **Epic+-Pity greift** → Slot 3 rollt proportional aus dem `Epic+`-Pool (`9/11 ≈ 81.82% Epic`, `2/11 ≈ 18.18% Legendary`).
   - Sonst → Slot 3 normal rollen.
3. **Zähler nach dem Pack aktualisieren:**
   - Mindestens eine `Legendary` im Pack → **`packsSinceLegendary = 0` UND `packsSinceEpicOrHigher = 0`** (eine Legendary resettet also stets beide Zähler, auch wenn beide Pities gleichzeitig auf Pack #25 trafen!).
   - Sonst, mindestens eine `Epic` im Pack → `packsSinceEpicOrHigher = 0`, `packsSinceLegendary += 1`.
   - Sonst (nur Common/Rare) → `packsSinceEpicOrHigher += 1`, `packsSinceLegendary += 1`.

### 4.3 Verhalten bei vollem Auto-Salvage-Cap im Drop-Pool
- Karten, bei denen der Spieler bereits das Auto-Salvage-Cap (`8` bzw. `4` Basiskopien) erreicht hat, **bleiben regulär im Drop-Pool** (kein „Duplicate-Protection“-Upgrade auf höhere Raritäten, da dies nach Komplettierung aller Commons die gesamte Ökonomie aushebeln würde).
- Ab Phase 6 wird jeder Pull oberhalb des Caps automatisch in `BaseSalvage` umgewandelt und im Booster-Opening klar als *„Auto-Salvage → +X SP“* hervorgehoben.

### 4.4 Verifizierter Erwartungswert (Standard-Booster `100 Gold`)
- **Ohne Pity (Basis-Salvage-Wert):**
  `3 × (0.64 × 5 + 0.25 × 15 + 0.09 × 45 + 0.02 × 120) = 3 × 13.40 = 40.20 SP`.
- **Mit Pity-System (`8` Epic+ / `25` Legendary):**
  Epic+-Pity addiert im Schnitt `~1.3 SP/Pack`, Legendary-Pity `~1.9 SP/Pack` → **`~43.4 SP` Salvage-EV pro `100 Gold`-Pack (`~0.43 SP / Gold`)**.
- **Bei Behalten gezogener Karten (Craft-Äquivalent, `4× BaseSalvage`):** **`~173.6 SP` Craft-Wert pro Pack** (Booster bleiben damit im Early-/Mid-Game bis zu `4×` effizienter als pures Direkt-Crafting, während Crafting im Late-Game gezielt fehlende Kopien ohne RNG schließt).

---

## 5. Onboarding, Match-Belohnungen, Anti-Surrender & Pacing

### 5.1 Konkretes Onboarding-Startpaket & 10-Karten-Starter-Deck
Ein neuer Spielstand (`SaveDataV1`) beginnt mit:
- **Ressourcen:** **`200 Gold`** (sofort `2` Standard-Booster = `+6` Karten) + **`40 SP`** (reicht sofort für z. B. `1×` Commander `Lv 1→2` [`20 SP`] + `1×` Common auf `Single Max` [`20 SP`], oder `2×` Common `Single Max`).
- **3 Starter-Commander (`Lv 1`):** `cmd_ib_brann` (*Eisenbau*), `cmd_sw_nyx` (*Sturmschwinge*), `cmd_vf_krax` (*Giftzahn-Klan*).
- **15 Hauptkarten in der Start-Sammlung (alle `Single Lv 1`, 100% Welle 1 — exakt `5` Karten pro Starter-Fraktion, alle `9` Welle-1-Commons mindestens `1×`, `1` Rare pro Fraktion, alle `11` Starter-Skills abgedeckt):**

#### Aktives Starter-Deck #1: *„Drei-Klauen-Vorhut“* (10 Karten, Commander: `cmd_ib_brann` Lv 1)
| Slot | ID | Kartenname | Fraktion | Typ | Rarität | Delay | Welle-1-Skills (Single L1) | Anzahl |
| :---: | --- | --- | --- | --- | :---: | :---: | --- | :---: |
| 1–2 | `ib_01` | Schilddachs-Knappe | Eisenbau | Assault | Common | `1` | `Armor 1` | `2×` |
| 3 | `ib_02` | Höhlen-Biber | Eisenbau | Assault | Common | `1` | `Heal 1, Raze 2` | `1×` |
| 4 | `ib_03` | Granit-Palisade | Eisenbau | Structure | Common | `1` | `Wall, Ward 1` | `1×` |
| 5 | `ib_04` | Eisendachs-Wächter | Eisenbau | Assault | Rare | `2` | `Armor 1, Counter 1` | `1×` |
| 6 | `sw_01` | Flinkfuchs-Späher | Sturmschwinge | Assault | Common | `0` | `Pierce 1` | `1×` |
| 7 | `sw_02` | Klippen-Luchs | Sturmschwinge | Assault | Common | `1` | `Strike 2` | `1×` |
| 8 | `sw_03` | Wind-Spähturm | Sturmschwinge | Structure | Common | `1` | `Inspire 2, Strike 1` | `1×` |
| 9 | `vf_01` | Giftzahn-Viper | Giftzahn-Klan | Assault | Common | `1` | `Poison 2` | `1×` |
| 10 | `vf_02` | Knurr-Wolf | Giftzahn-Klan | Assault | Common | `1` | `Feast 2` | `1×` |

*Deck-Bilanz:* `8` Assaults + `2` Structures (`1× Wall`, `1× Support`); Delay-Kurve `1× D0 / 8× D1 / 1× D2`; `9× Common`, `1× Rare`; demonstriert bereits im allerersten Match alle `11` von `11` Starter-Skills.

#### 5 Reserve-Karten der Start-Sammlung (`Single Lv 1`, sofort im Deckbuilder tauschbar)
| ID | Kartenname | Fraktion | Typ | Rarität | Delay | Skills (Single L1) | Zweck im Onboarding |
| --- | --- | --- | --- | --- | :---: | :---: | --- |
| `sw_05` | Belagerungs-Katapult | Sturmschwinge | Structure | Rare | `1` | `Raze 3, Strike 1` | Spezialisierte `Raze`-Structure gegen Bastions-/Wall-Decks |
| `vf_03` | Dornenwall | Giftzahn-Klan | Structure | Common | `1` | `Wall, Strike 1` | Offensive `Wall`-Alternative |
| `vf_04` | Sumpfeber | Giftzahn-Klan | Assault | Rare | `2` | `Feast 2, Counter 1` | Bruiser-Option für `cmd_vf_krax` |
| `sw_01` | Flinkfuchs-Späher *(2. Kopie)* | Sturmschwinge | Assault | Common | `0` | `Pierce 1` | Aggro-Test mit `cmd_sw_nyx` |
| `vf_01` | Giftzahn-Viper *(2. Kopie)* | Giftzahn-Klan | Assault | Common | `1` | `Poison 2` | Gift-Deck-Test mit `cmd_vf_krax` |

*(Verbindliche Entscheidung `F11.1`: Das feste Drei-Fraktionen-Starter-Deck „Drei-Klauen-Vorhut“ + 5 Reservekarten ist als Onboarding-Standard festgelegt — siehe Abschnitt 9.)*

### 5.2 Drei kuratierte Quick-Battle-KI-Referenzdecks (Phase 5, alle `Single Lv 1`, 100% Welle 1)
1. **„Eisenbau-Bollwerk“** (`cmd_ib_brann` Lv 1): `ib_01 ×2`, `ib_02 ×2`, `ib_03 ×2`, `ib_04 ×2`, `ib_05 ×1`, `ib_06 ×1`.
2. **„Sturmschwingen-Blitz“** (`cmd_sw_nyx` Lv 1): `sw_01 ×2`, `sw_02 ×2`, `sw_03 ×2`, `sw_04 ×2`, `sw_05 ×1`, `sw_06 ×1`.
3. **„Giftzahn-Meute“** (`cmd_vf_krax` Lv 1): `vf_01 ×2`, `vf_02 ×2`, `vf_03 ×2`, `vf_04 ×2`, `vf_05 ×1`, `vf_07 ×1`.

### 5.3 Match-Belohnungen & Anti-Insta-Surrender
| Ereignis | Gold | SP | Bedingung |
| --- | :---: | :---: | --- |
| **Trainingsplatz (Quick Battle / Spiegel-Decks)** | `0` | `0` | Freier Übungsmodus ohne Belohnungs-Farming |
| **PvP – Sieg / Niederlage / Draw** | **`40` / `15` / `25`** | **`15` / `5` / `10`** | Niederlage ab `>= 3` Zügen; erneute Niederlagen in direkter PvP-Revanche zahlen `0 Gold / 0 SP` |
| **Kampagnen-Wiederholung** | **`40` / `15`** | **`15` / `5`** | Max. **`3` belohnte Wiederholungen pro Tag**; danach `0 Gold / 0 SP` |
| **Sofort-Aufgabe (`< 3` eigene Züge)** | `0` | `0` | Schutz gegen Gold-/SP-Farming via Insta-Surrender |
| **Onboarding-Startpaket** | `200` | `40` | Plus 3 Starter-Commander (`Lv 1`) + 15 Start-Karten (`Single Lv 1`, inkl. Starter-Deck) |
| **Kampagnen-Erstabschluss (Phase 6)** | `80–250` | `30–120` | Plus feste Karten-Drops & Welle-2/3-Commander (Abschnitt 7) |
| **PvP-Tages-Siegbonus (Phase 7)** | `+40` | `+15` | Für die ersten **`3` Arena-Siege pro Tag** (kein Energie-Cap danach!) |

### 5.4 Pacing-Richtwerte (verifiziert auf `32.4 SP`-Salvage-Äquivalent pro Sieg)
- **Common Quad (`220 SP`):** `~7 Siege` *(mit Craft; noch schneller über Booster-Pulls)*
- **Rare Quad (`590 SP`):** `~18 Siege`
- **Epic Quad (`1.700 SP`):** `~53 Siege` *(mit Booster-/Kampagnen-Drops `~35–42 Siege`)*
- **Legendary Quad (`3.740 SP`):** `~115 Siege` *(mit Pity-Drops & Kampagne `~75–90 Siege`)*
- **Commander `Lv 1 → Lv 10` (`1.150 SP`):** `~36 Siege` *(nebenbei über Kampagne & Dailies bequem in 1–2 Wochen erreichbar)*

---

## 6. Phasen-Übergang: Phase 5 (MVP) → Phase 6 (Full Meta-Game)

- **Phase 5 (MVP + leichtgewichtige Ökonomie):**
  - Vollständiges `OwnedCardEntry`-, `CommanderProgress`- & `DeckCardRef`-Schema (`SaveDataV1`, inkl. `starterPackClaimed` sowie vorbereitetem leerem `campaignProgress: { completedMissionIds: [], claimedChapterRewards: [] }`) im `localStorage`.
  - Onboarding-Startpaket (`200 Gold`, `40 SP`, `3` Commander, `15` Karten), Gold/SP-Match-Belohnungen (inkl. Anti-Surrender), **Standard-Booster (`100 Gold`)** mit Pity-System sowie **Single-Leveln (`Lv 1..Max`)** für Hauptkarten **und Commander-Leveln (`Lv 1..10`)** sind vollständig aktiv.
  - Gezogene Duplikate stapeln sich in Phase 5 zunächst regulär im Inventar; Auto-Salvage startet gemäß `F11.2` erst ab **Phase 6**.
- **Phase 6 (Meta-Game-Voll-Ausbau, ohne Savegame-Migration):**
  - Schaltet **Dual- & Quad-Fusion**, **manuelles & Auto-Salvage** (inkl. Deck-Schutz, Anti-Softlock und 1-Klick-„Überschuss zerlegen“-Button für Alt-Bestände oberhalb `8`/`4` Basiskopien aus Phase 5), **Direkt-Crafting**, **Fraktions-Booster (`130 Gold`)** und die **PvE-Kampagne** direkt auf dem bestehenden `SaveDataV1` frei.

---

## 7. PvE-Kampagnen-Struktur (Phase 6)

Die Kampagne umfasst **6 Kapitel mit je 4 Missionen (`24` Missionen)**, strikt ausgerichtet an den Release-Wellen (`ReleaseConfig`). Jede Mission nutzt `stalemateRule: 'attacker_loss'` und `maxTurns: 50`.

- **Wiederholungs-Regel:** Bereits abgeschlossene Missionen sind jederzeit wiederholbar und zahlen bis zu **`3`× pro Kalendertag** reguläre Belohnungen (`40 Gold / 15 SP` bei Sieg, `15 Gold / 5 SP` bei Niederlage ab `>= 3` Zügen; ab der 4. Wiederholung `0 Gold / 0 SP`), aber keine erneuten Erstabschluss-Drops.
- **Commander-Duplikat-Ersatz:** Besitzt ein Spieler den Boss-Commander bereits durch vorherigen Direktkauf (`400 SP`), erhält er beim Erstabschluss stattdessen **`150 SP` Rückerstattung**.

| Kapitel (Welle) | Mission | Modus & KI | Gegner-Stufe & Boss-Fokus | Erstabschluss-Belohnung |
| --- | --- | --- | --- | --- |
| **K1: Steinkamm** *(Welle 1 – Eisenbau)* | `c1_m1` Grenzposten | `Standard` · Leicht | `cmd_ib_brann` Lv 1 · `Single L1` | `80 Gold`, `30 SP`, `ib_02` (C) |
| | `c1_m2` Palisaden-Pass | `Standard` · Leicht | `cmd_ib_brann` Lv 2 · `Single L2` | `90 Gold`, `35 SP`, `ib_05` (R) |
| | `c1_m3` Schildwall der Dachse | `Standard` · Mittel | `cmd_ib_brann` Lv 3 · `Single Max` | `110 Gold`, `45 SP`, `ib_06` (E) |
| | `c1_m4` **Boss: Runenpanzer-Kammer** | `Surge` · Mittel | `cmd_ib_brann` Lv 4 · `Single Max` + `ib_08` | `140 Gold`, `60 SP`, `ib_07` (E) |
| **K2: Windklippen** *(Welle 1 – Sturmschwinge)* | `c2_m1` Spähturm-Grat | `Standard` · Leicht | `cmd_sw_nyx` Lv 2 · `Single L2` | `90 Gold`, `35 SP`, `sw_02` (C) |
| | `c2_m2` Falkensturz | `Standard` · Mittel | `cmd_sw_nyx` Lv 3 · `Single L3` | `100 Gold`, `40 SP`, `sw_04` (R) |
| | `c2_m3` Belagerungsschlucht | `Standard` · Mittel | `cmd_sw_nyx` Lv 4 · `Single Max` | `120 Gold`, `50 SP`, `sw_06` (E) |
| | `c2_m4` **Boss: Horst des Greifen** | `Surge` · Mittel | `cmd_sw_nyx` Lv 5 · `Dual L1` + `sw_08` | `150 Gold`, `65 SP`, `sw_07` (E) |
| **K3: Giftsumpf** *(Welle 1 – Giftzahn-Klan)* | `c3_m1` Dornendickicht | `Standard` · Mittel | `cmd_vf_krax` Lv 3 · `Single L3` | `100 Gold`, `40 SP`, `vf_02` (C) |
| | `c3_m2` Totem-Lichtung | `Standard` · Mittel | `cmd_vf_krax` Lv 4 · `Single Max` | `110 Gold`, `50 SP`, `vf_05` (R) |
| | `c3_m3` Rudeljagd | `Surge` · Mittel | `cmd_vf_krax` Lv 5 · `Dual L1–L2` | `130 Gold`, `60 SP`, `vf_06` (E) |
| | `c3_m4` **Boss: Mantikoren-Kessel** | `Surge` · Schwer | `cmd_vf_krax` Lv 6 · `Dual L3` + `vf_08` | `180 Gold`, `80 SP`, `vf_07` (E) |
| **K4: Tiefschwarm-Nest** *(Welle 2 – Hollowhive & Venomfang)* | `c4_m1` Sporen-Stollen | `Standard` · Mittel | `cmd_hh_skarr` Lv 4 · `Dual L1` | `120 Gold`, `50 SP`, `hh_01` (C) |
| | `c4_m2` Blutzahn-Hinterhalt | `Surge` · Mittel | `cmd_vf_malakor` Lv 5 · `Dual L2` + `vf_11` | `140 Gold`, `60 SP`, **`cmd_vf_malakor`** |
| | `c4_m3` Netz-Katakomben | `Surge` · Schwer | `cmd_hh_skarr` Lv 6 · `Dual L3` | `160 Gold`, `75 SP`, `hh_05` (R) |
| | `c4_m4` **Boss: Schwarmmutter-Brut** | `Surge` · Schwer | `cmd_hh_skarr` Lv 7 · `Dual Max` + `hh_08` | `200 Gold`, `90 SP`, **`cmd_hh_skarr`** + `hh_06` (E) |
| **K5: Sonnenhain** *(Welle 2 – Suncrest, IB & SW)* | `c5_m1` Morgentau-Lichtung | `Standard` · Mittel | `cmd_sc_oron` Lv 5 · `Dual L2` | `130 Gold`, `55 SP`, `sc_01` (C) |
| | `c5_m2` Gipfelsturm | `Surge` · Schwer | `cmd_sw_veyra` Lv 6 · `Dual L3` + `sw_11` | `160 Gold`, `70 SP`, **`cmd_sw_veyra`** |
| | `c5_m3` Zitadelle der Alten | `Surge` · Schwer | `cmd_ib_torin` Lv 7 · `Dual Max` + `ib_11` | `180 Gold`, `80 SP`, **`cmd_ib_torin`** + `sc_05` (R) |
| | `c5_m4` **Boss: Alteiche-Heiligtum** | `Surge` · Schwer | `cmd_sc_oron` Lv 8 · `Dual Max / Quad L1` + `sc_08` | `220 Gold`, `100 SP`, **`cmd_sc_oron`** + `sc_06` (E) |
| **K6: Urgeist-Schwelle** *(Welle 3 – Alle Fraktionen + BGE)* | `c6_m1` Äther-Riss | `Surge` · Schwer | `cmd_pm_sylva` Lv 7 · `Quad L1` *(BGE aktiv)* | `160 Gold`, `75 SP`, `pm_01` (R) |
| | `c6_m2` Seuchen-Konvergenz | `Surge` · Schwer | `cmd_hh_skarr` Lv 8 · `Quad L2` + `hh_10` | `180 Gold`, `85 SP`, `pm_03` (E) |
| | `c6_m3` Patriarchen-Prüfung | `Surge` · Schwer | `cmd_sc_oron` Lv 9 · `Quad L3` + `sc_10` | `210 Gold`, `100 SP`, `pm_04` (E) |
| | `c6_m4` **Endboss: Weltengeist-Herz** | `Surge` · Schwer | `cmd_pm_sylva` Lv 10 · `Quad Max` + `pm_05`, `pm_06` | `250 Gold`, `120 SP`, **`cmd_pm_sylva`** + `pm_02` (R) |

*Gesamt-Erstabschluss-Volumen (K1–K3 Welle 1):* `1.400 Gold` (`14` Booster) + `590 SP` + `12` garantierte Welle-1-Karten (`3C / 3R / 6E`). Alle `6` Welle-2/3-Commander werden sauber innerhalb ihrer jeweiligen Release-Welle freigeschaltet.

---

## 8. Asynchrone PvP-Arena-Ökonomie & Struktur (Phase 7)

- **Verteidigungs-Deck-Snapshot & Modus:** Jeder Arena-Teilnehmer speichert ein valides 10-Karten-Deck als Snapshot (`defense_decks`). Alle Arena-Matches laufen durchgehend im **`Surge`-Modus** (`F4.8a`). Herausforderer treten dagegen unter Kontrolle der Monte-Carlo-KI (deterministischer PvP-Modus, `fixedEnemyRollouts = 60`, `ε = 0`, vgl. `F5.6`) an; der Verteidiger verliert dabei keine Karten oder Währungen.
- **Regeln & Anti-Cheat:** `mode: 'surge'`, `stalemateRule: 'attacker_loss'`, `maxTurns: 50`; jedes Match wird nach Abschluss als `BattleReplayPayload` serverseitig in einer Supabase Edge Function mit `battleEngine.ts` deterministisch validiert.
- **Elo-Rating, Offline-Verteidigung & 5 Ligen:**
  - Start-Rating `1.000`, Mindest-Floor `800`, Angreifer `K = 32` (Bronze/Silber), `K = 24` (Gold+); **Offline-Verteidigung `K = 4`** (`F4.8b`: leichte Bewertung bei Niederlagen/Siegen des Verteidigungs-Decks, niemals unter Floor `800`).
  - Matchmaking zeigt `3` zufällige Verteidigungs-Decks innerhalb `±150` Elo (Fallback `±300` bzw. System-Decks bei kleiner Spielerzahl); niemals eigenes Deck, keine direkte Wiederholung gegen denselben Verteidiger nach einem Sieg (Anti-Win-Trading: nach Niederlage bleibt **Revanche** erlaubt; erneute Revanche-Niederlagen gewähren `0 Gold / 0 SP`, ein Revanche-Sieg volle Belohnung).
- **Monatliche Saisons (`4 Wochen`, `F4.9`), Belohnungen & Soft-Reset:**

| Liga | Elo-Bereich | Saison-Abschluss-Belohnung |
| --- | :---: | :---: |
| **Bronze** | `< 1.100` | `100 Gold` + `50 SP` |
| **Silber** | `1.100–1.299` | `175 Gold` + `85 SP` |
| **Gold** | `1.300–1.499` | `250 Gold` + `125 SP` |
| **Platin** | `1.500–1.699` | `350 Gold` + `175 SP` |
| **Apex** | `>= 1.700` | `500 Gold` + `250 SP` |

- **Saison-Soft-Reset:** `newRating = 1000 + Math.floor((oldRating - 1000) * 0.5)` (Belohnung richtet sich nach der erreichten **Höchstliga** der Saison, um End-of-Season-Angst vor dem Spielen zu vermeiden).
- **Anti-Farming:** Anti-Insta-Surrender (`< 3` eigene Züge = `0 Gold / 0 SP`, zählt aber als reguläre Elo-Niederlage); Tages-Siegbonus (`+40 Gold / +15 SP`) gilt für die ersten `3` Arena-Siege pro Tag, danach reguläre Match-Belohnungen ohne Energie-Limit.

---

## 9. Getroffene Ökonomie- & Onboarding-Entscheidungen (`2026-12-10`)

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F11.1 | Onboarding-Starter-Deck | **Festes Drei-Fraktionen-Starter-Deck *„Drei-Klauen-Vorhut“* + 5 Reservekarten** (zeigt alle 3 Starter-Fraktionen & `11/11` Starter-Skills ab Match 1) | 2026-12-10 |
| F11.2 | Zeitpunkt von Auto-Salvage | **Ab Phase 6 gemeinsam mit manuellem Salvage** (+ 1-Klick-„Überschuss zerlegen“-Button für Alt-Bestände aus Phase 5) | 2026-12-10 |
