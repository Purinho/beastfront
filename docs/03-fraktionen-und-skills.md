[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-10)

# 03 – Fraktionen & Skills

## 1. Ausgangsbasis

- **Fraktionen**: **Beastfront** nutzt **5 eigenständige Tierwelt-Hauptfraktionen** sowie **1 Wildcard-Fraktion** (*Urgeister* / `primordial`, gilt für alle Fraktions-Skills `factionFilter` als gültiges Ziel). Die Spielstile orientieren sich mechanisch an den bewährten Archetypen aus [00-tu-mechanik-referenz.md](./00-tu-mechanik-referenz.md), nutzen aber ausschließlich eigenständige Namen, Lore und Tierarten.
- **MVP-Ziel & Gesamtkatalog**: **3 Commander + 24 Hauptkarten = 27 Karten** in Welle 1 (Starter-Trio), vollständig ausgebaut auf **9 Commander + 65 Hauptkarten = 74 sammelbare Karten** (+ `2` nicht-sammelbare `Summon`-Tokens) über alle 5+1 Fraktionen in [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md). Die verbindliche Engine-Semantik aller `38` Welle-1–3-Skills steht in [09-skill-spezifikation.md](./09-skill-spezifikation.md), die kanonischen TypeScript-IDs in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md).
- **Architektur-Vorgabe**: Alle Skills werden modular und datengetrieben über eine zentrale **Skill-Registry** (`src/engine/skills/`) registriert und isoliert durch Vitest-Tests abgesichert.

---

## 2. Verbindliche Fraktions- & Skill-Architektur

### 2.1 Fraktions-Archetypen, IDs & Tierwelt-Identität

Jede Tierart ist eindeutig **genau einer Hauptfraktion** zugeordnet (keine Art-Kollisionen zwischen Fraktionen); *Urgeister* nutzen ausschließlich mythisch-elementare Geistwesen und Chimären.

| # | Fraktion (`FactionId`) | Welle | Spielmechanische Identität | Typische Kern-Skills | Kanonische Tierwelt & Structures |
| :---: | --- | :---: | --- | --- | --- |
| 1 | **Eisenbau** (`ironburrow`) ★ | 1 | Panzerung, Schutz, Heilung, lange Kämpfe | `Armor`, `Heal`, `Ward`, `Wall`, `Counter`, `Barrier` | **Dachse, Bären, Schildkröten, Biber**; Granit-Palisaden (`Wall`), Bastions-Schreine, Zitadellen |
| 2 | **Sturmschwinge** (`stormwing`) ★ | 1 | Niedriger Delay (`0–1`), hoher Burst, Rüstungsbruch | `Strike`, `Pierce`, `Inspire`, `Raze`, `Frenzy`, `Cleave`, `Barrage` | **Falken, Füchse, Wiesel, Luchse, Adler, Greife**; Wind-Spähtürme, Belagerungs-Katapulte |
| 3 | **Giftzahn-Klan** (`venomfang`) ★ | 1 | Lebensraub, Risiko-Skalierung, Gift, Konter | `Feast`, `Poison`, `Counter`, `Berserk`, `Venom`, `Curse` | **Vipern/Kobras, Wildschweine/Keiler, Wölfe, Skorpione, Hyänen, Mantikoren, Basilisken**; Sumpf-Totems, Dornenwälle (`Wall`) |
| 4 | **Tiefschwarm** (`hollowhive`) | 2 | Debuffs, Aktivierungs-Block, Rüstungsbruch, Schwarm | `Enfeeble`, `Weaken`, `Snare`, `Acid`, `Silence`, `Sap`, `Wither` | **Käfer/Skarabäen, Spinnen/Taranteln, Krähen, Motten, Mantis**; Chitin-Nestwälle (`Wall`), Sporen-Pilze |
| 5 | **Sonnenhain** (`suncrest`) | 2 | Fraktions-Synergie, Nachbar-Support, Schutz | `Inspire suncrest`, `Heal suncrest`, `Ward suncrest`, `Mend`, `Pack`, `Defiance`, `Fortify`, `Vengeance` | **Elche, Wisente, Eulen, Kraniche**; Sonnen-Obelisken, Runenbaum-Wächter (`Wall`) |
| 6 | **Urgeister** (`primordial`) | 3 | **Wildcard** — zählt für **jeden** `factionFilter` als gültiges Ziel | `Harmony`, `Unleash`, `Absorb`, `Reflect`, `Empower`, `Summon` | **Mythische Tiergeister & Chimären** (*Kirin, Behemoth, Chimäre, Phönix, Leviathan*); Runen-Monolithen |

*★ = Starter-Trio (in Welle 1 über `enabledFactions` aktiv).*

**Festgelegte Synergie-Mechanik:**
- **Fraktionsspezifische Skills (`factionFilter`):** Skills mit `factionFilter` (z. B. `Inspire suncrest X`, `Ward All ironburrow X`, `Inspire All stormwing X`) wirken nur auf Karten derselben Fraktion sowie auf Wildcard-Karten (`primordial`). Dies belohnt Mono- und Dual-Fraktions-Decks, ohne gemischte Decks durch starre Verbote einzuschränken.
- **Wildcard-Fraktion (`primordial`):** Passt in jedes Deck, erfüllt jeden `factionFilter` und zählt bei `Harmony` als eine eigene Fraktion. Besitzt bewusst keine `Common`-Karten (`2R / 2E / 2L`).
- **Keine versteckte passive Commander-Aura:** Commander wirken ausschließlich über ihre sichtbaren, regulär in Phase 3a aktivierten Skills.

### 2.2 Skill-Katalog (Kern-Übersicht für die Skill-Registry)

Jeder Skill wird über `SkillDefinition` ([09-skill-spezifikation.md](./09-skill-spezifikation.md) & [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)) mit `id`, optionalem `trigger`, `value` (`X`), `targetCount` (`N`), `all` (`ALL`), `factionFilter` (`Y`), `cooldown` (`C`), `summonCardId` (`CARD_ID`) und `targetSkillId` (`S`) beschrieben.

Die vollständige **38-Skill-Matrix** umfasst **`11` Welle-1-Starter-Skills**, **`12` Welle-2-Ausbau-Skills** und **`15` Welle-3-Experten-Skills** (Detailregeln, Trigger-Order und Testfälle verbindlich in [09-skill-spezifikation.md](./09-skill-spezifikation.md)). Nachfolgend die Kern-Übersicht der wichtigsten Kategorien:

#### A. Aktive Offensiv- & Debuff-Skills (`onActivate`, bei `Delay === 0`)
| Skill | Welle | Verbindlicher Effekt | Ziel |
| --- | :---: | --- | --- |
| **`Strike X`** | 1 | Fügt einem gegnerischen **Assault** `X` Direktschaden zu (ignoriert `Armor`; trifft nie Commander oder Structures) | Zufälliger Assault / `All` |
| **`Raze X`** | 1 | Fügt einer gegnerischen **Structure** `X` Direktschaden zu (wird von `Wall` nicht umgeleitet) | Zufällige Structure / `All` |
| **`Enfeeble X`** | 2 | Erhöht erlittenen Schaden des gegnerischen Assaults bis `expiresAfterTurn = currentTurn` um `X` *(nicht `Poison`)* | Zufälliger Assault / `All` |
| **`Weaken X`** | 2 | Senkt `Attack` eines gegnerischen Assaults (`effectiveAttack > 0 && delay <= 1 && !snared`) bis `currentTurn + 1` um `X` | Zufälliger gültiger Assault |
| **`Snare [C]`** | 2 | Blockiert Aktivierung (Skills + Angriff) eines gegnerischen Assaults (`delay <= 1 && !snared`) bis `currentTurn + 1`; Cooldown `C` nur bei Treffer | Zufälliger gültiger Assault |
| **`Barrage X`** | 3 | Fügt zufälliger gegnerischer Structure `X` Schaden zu; falls keine Structure vorhanden, `Math.ceil(X / 2)` Schaden an zufälligem Assault | Structure → Fallback Assault |

#### B. Aktive Support-Skills (`onActivate`, bei `Delay === 0`)
| Skill | Welle | Verbindlicher Effekt | Ziel |
| --- | :---: | --- | --- |
| **`Heal X`** | 1 | Heilt einen verwundeten verbündeten **Assault** (`hp < maxHp`) um `X` HP (nie über `maxHp`; nie Commander/Structures) | Zufälliger verwundeter Assault / `All` |
| **`Inspire X`** | 1 | Erhöht `Attack` eines verbündeten Assaults (`delay === 0 && !hasActivatedThisTurn`) bis `expiresAfterTurn = currentTurn` um `X` (kein Selbstziel) | Zufälliger noch aktiver Assault / `All` |
| **`Ward X`** | 1 | Verleiht verbündetem Assault **Per-Hit-Schadensreduktion** `X` bis `expiresAfterTurn = currentTurn + 1` (wird bei Treffern nicht verbraucht) | Zufälliger verbündeter Assault / `All` |
| **`Mend X`** | 2 | Heilt die beiden direkt benachbarten verbündeten **Assaults** (links & rechts) um `X` *(exklusiv auf Assaults, nie auf Structures)* | Benachbarte Assaults |
| **`Fortify X`** | 2 | Erhöht permanent `Max-HP` und `Current-HP` direkt benachbarter verbündeter **Assaults** um `X` *(exklusiv auf Assaults, nie auf Structures)* | Benachbarte Assaults |

*(Hinweis: Der frühere Eigen-Entwurf `Cleanse` wurde in `F3.3b` bewusst verworfen, damit `Poison`, `Weaken` und `Snare` nicht trivial neutralisiert werden.)*

#### C. Passive & Reaktive Defensiv-Skills
| Skill | Welle | Verbindlicher Effekt | Trigger |
| --- | :---: | --- | --- |
| **`Armor X`** | 1 | Reduziert erlittenen **normalen Angriffsschaden** um `X` *(exklusiv auf Assaults, nie auf Structures/`Wall`; wirkt nicht gegen `Strike`/`Cleave`/`Counter`/`Poison`)* | `passive` / `onDamaged` |
| **`Counter X`** | 1 | Fügt dem Angreifer `X + attacker.enfeeble` Schaden zurück zu *(auch bei `finalDamage === 0` solange `effectiveAttack > 0`; **vor `Feast`**; ignoriert `Armor`)* | `onAttacked` |
| **`Poison X`** | 1 | Defensiv (`F3.3b`, auf Assaults & `Wall`-Structures): vergiftet Angreifer bei `effectiveAttack > 0` um `+X`; Schaden am Zugende des Vergifteten (ignoriert Schutz & `Enfeeble`), danach `Math.floor(poison / 2)` | `onAttacked` |
| **`Wall`** | 1 | Exklusiv auf **Structures**: lenkt direkte gegnerische Angriffe gegen den eigenen Commander komplett auf die linkeste lebende `Wall` um (aktiv auch bei `Delay > 0`) | `passive` |
| **`Evade X`** | 2 | Ignoriert bis zu `X` gegnerische gezielte Aktivierungs-Skills pro Zug (vor `Reflect`/`Absorb`) | `passive` |
| **`Acid X`** | 2 | Senkt bei erlittenem Angriff `Attack` & Schutz des Angreifers um `X` nach dessen Angriff (höchster Wert überschreibt; endet nach einmaligem Nicht-Angreifen) | `onAttacked` |
| **`Absorb X` / `Barrier X` / `Reflect X` / `Cripple X`** | 3 | Experten-Defensiven (Skill-Schadenspool, Self-Ward-Barrier, Skill-Spiegelung, permanente Buff-Reduktion) — volle Semantik in [09-skill-spezifikation.md](./09-skill-spezifikation.md) | Diverse |

#### D. Angriffs-Modifikatoren & Welle-3-Experten-Skills
| Skill | Welle | Verbindlicher Effekt | Trigger |
| --- | :---: | --- | --- |
| **`Pierce X`** | 1 | Ignoriert bis zu `X` Punkte von `Armor + Ward + Barrier + Stasis` (kein Bonusschaden bei Überschuss) | `onAttack` |
| **`Feast X`** | 1 | Klassisches Heal-Feast (`F3.3a`): heilt Angreifer bei Angriffsschaden `> 0` gegen **gegnerische Assaults** um `Math.min(X, finalDamage, maxHp - hp)` (**nach `Counter`**; nicht gegen Commander/`Wall`) | `onDamageDealt` |
| **`Berserk X`** | 2 | Erhält bei verursachtem Angriffsschaden `> 0` dauerhaft `+X Attack` (vor `Acid`) | `onDamageDealt` |
| **`Cleave X`** | 2 | Fügt nach Angriff auf gegnerischen Assault (auch bei `0` Schaden) beiden direkten Nachbarn `X` Schaden zu (nach `Vengeance`; ignoriert `Armor` & `Evade`) | `onAttack` |
| **`Frenzy [C]`** | 2 | Komplette zweite Aktivierung + zweiter Angriff mit Cooldown `C` | `onActivate` |
| **`Defiance X` / `Pack X`** | 2 | Bedingter permanenter Attack-Buff bei erstem Aktivieren (`Defiance`) bzw. Fraktions-Angriffsbonus (`Pack`, inkl. `primordial`) | `onTurnStart` / `onAttack` |
| **`Harmony`, `Unleash`, `Vengeance`, `Summon`, `Empower`, `Silence`, `Wither`, `Sap`, `Curse`, `Venom`** | 3 | Experten-Mechaniken inkl. `On Play:`/`On Death:`-Trigger — volle Semantik in [09-skill-spezifikation.md](./09-skill-spezifikation.md) | Diverse |

### 2.3 Verbindliche Targeting-Regeln (`F3.4`)
- **TU Smart-Random Targeting via Seeded PRNG (`Mulberry32`):** Alle zufälligen Zielwahlen laufen über den serialisierbaren `BattleState.rngState` (100% reproduzierbar für Tests, Replays und Monte-Carlo-KI).
- **Smart-Filter (verhindert sinnlose Ziele):**
  - `Heal` wählt nur verletzte verbündete Assaults (`hp < maxHp`).
  - `Inspire` wählt nur andere verbündete Assaults mit `delay === 0 && !hasActivatedThisTurn`.
  - `Weaken` / `Snare` wählen nur gegnerische Assaults, die im nächsten Zug handeln könnten (`delay <= 1 && !snared`; bei `Weaken` zusätzlich `effectiveAttack > 0`).
  - `Empower S` wählt nur andere verbündete Assaults, die Skill `S` besitzen.

### 2.4 Verbindliche Status- & Stacking-Regeln (`F3.5`)
Alle temporären Effekte verfallen deterministisch in Phase 4 (End of Turn) über `expiresAfterTurn <= state.turnNumber` (volle Tabelle inkl. `Reflect`-/`Barrier`-Sonderfälle in [09-skill-spezifikation.md](./09-skill-spezifikation.md) §1.2):
- **Same-Turn (`currentTurn`):** `Inspire`, `Enfeeble`, `Unleash` (alle stackbar).
- **Next-Opponent-Turn (`currentTurn + 1`):** `Ward` (Per-Hit, stackbar, nicht verbrauchbar), `Weaken` (stackbar), `Snare`, `Empower`, `Silence`, `Sap`.
- **`Poison`:** Stackt additiv (`poison += X`), wirkt am Zugende des Vergifteten (ignoriert `Armor`, `Ward`, `Barrier`, `Enfeeble`) und zerfällt danach per `Math.floor(poison / 2)` (`1 → 0`).

### 2.5 Raritäten & Power-Budget (`F3.6`)
- **4 Raritäten:** `Common` (`Max Lv 3`, max. `2` Kopien/Deck), `Rare` (`Max Lv 4`, max. `2`), `Epic` (`Max Lv 5`, max. `2`), `Legendary` (`Max Lv 6`, max. `1` Kopie/Deck).
- **Verbindliches Power-Budget-Modell:** Alle `74` Karten folgen dem differenzierten Tempo-Faktor-Modell `T(delay)` (`D0=1.25, D1=1.00, D2=0.80, D3=0.65, D4=0.55`) mit separaten Formeln für `Assault`, normale `Structure` (`×1.35` auf aktive Skills) und `Wall`-`Structure` sowie garantierter Monotonie und konstantem `Delay` über `Single → Dual → Quad`. Sämtliche exakten Gewichte und Zielkurven sind verbindlich in [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md) §1 dokumentiert und automatisiert geprüft.

### 2.6 Skill-Freischaltung & Content-Gating (`F3.7`)
- **Grundprinzip:** Alle `38` Welle-1–3-Skills, alle `5+1` Fraktionen und alle `74` Karten (+ `2` `Summon`-Tokens) sind vollständig im Datenpool gepflegt, werden aber stufenweise über die zentrale Entwickler-/Release-Konfiguration (`ReleaseConfig` in `src/data/releaseConfig.ts`) aktiviert.
- **Zentrale Steuerung (`activeWave`, `enabledFactions`, `enabledSkills`):** Zum MVP-Launch (Welle 1) sind exakt `3` Fraktionen (`ironburrow`, `stormwing`, `venomfang`) und `11` Starter-Skills aktiv.
- **Automatische Karten-Freischaltung (`isCardUnlocked()` als Single Source of Truth):**
  Eine sammelbare Karte ist genau dann im aktiven Spielpool (Sammlung, Deckbuilder, Booster, KI), wenn:
  1. `card.tokenOnly !== true` (`tok_spark` / `tok_larva` sind nie direkt sammelbar),
  2. `card.wave <= config.activeWave` *(stellt u. a. sicher, dass Welle-2-Commander wie `cmd_ib_torin` / `cmd_sw_veyra` nicht verfrüht in Welle 1 aktiv werden)*,
  3. `config.enabledFactions.has(card.faction)` erfüllt ist,
  4. jeder Skill `s` auf jedem Tier/Level in `config.enabledSkills` **und** in der `SkillRegistry` existiert, inkl. `s.factionFilter` (muss in `enabledFactions` liegen), `s.targetSkillId` (`Empower`) sowie rekursiv der Skills eines beschworenen `s.summonCardId`-Tokens (mit `allowToken: true`).
- *(Technische Signatur in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md) §5.)*

---

## 3. Diskussionsstatus

Alle grundlegenden Fraktions- und Skill-Entscheidungen (`F3.1` bis `F3.7`) sind vollständig abgeschlossen und in Abschnitt 4 dokumentiert. Verbleibende katalogspezifische Detailfragen (z. B. Skalierung der Welle-3-`Summon`-Tokens `F10.1`) werden zentral in [10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md) §5 geführt.

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F3.1 | Fraktionen MVP vs. Zielbild | **5 Tierwelt-Hauptfraktionen + 1 Wildcard-Fraktion** (`primordial`) komplett designen; zum Start per Release-Config **3 Fraktionen** aktivieren | 2026-12-09 |
| F3.2 | Fraktionsnamen & Identitäten | **Starter-Trio (★):** Eisenbau (`ironburrow`), Sturmschwinge (`stormwing`), Giftzahn-Klan (`venomfang`); **Weitere:** Tiefschwarm (`hollowhive`), Sonnenhain (`suncrest`); **Wildcard:** Urgeister (`primordial`) — strikte artreine Zuordnung ohne Tier-Kollisionen | 2026-12-09 |
| F3.3 | MVP-Skill-Umfang | **11 Starter-Skills** zum Spielbeginn aktiviert (`Strike`, `Heal`, `Armor`, `Ward`, `Inspire`, `Pierce`, `Feast`, `Poison`, `Raze`, `Counter`, `Wall`); restliche Skills (Welle 2: `12`, Welle 3: `15`) vorab mitdesignt und per `enabledSkills` zuschaltbar | 2026-12-09 |
| F3.3a | Feast-Variante | **Option B – Klassisches Heal-Feast**: heilt bei Angriffsschaden `> 0` gegen **gegnerische Assaults** um `min(X, verursachter Schaden)` bis max. `maxHp` (triggert nach `Counter`) | 2026-12-09 |
| F3.3b | Poison-Trigger | **Option A – Modernes TU (defensiv)**: `When attacked` (auf Assaults & `Wall`-Structures) vergiftet Angreifer; Schaden am Zugende (ignoriert Schutz & `Enfeeble`), Decay `Math.floor(poison / 2)`; offensives Gift später als `Venom` *(Eigen-Skill `Cleanse` bewusst weggelassen)* | 2026-12-09 |
| F3.4 | Targeting-Regeln (RNG vs. deterministisch) | **TU Smart-Random Targeting** über deterministischen Seeded PRNG (`Mulberry32`) | 2026-12-09 |
| F3.5 | Stacking & Dauer von Status-Effekten | **TU-Standard**: `Inspire`/`Enfeeble`/`Unleash` stackbar bis `currentTurn`; `Ward`/`Weaken`/`Snare` bis `currentTurn + 1` (reaktive Sonderfälle siehe `docs/09` §1.2); `Poison` stackbar, ignoriert Schutz & `Enfeeble`, Decay `Math.floor(poison / 2)`; Schadensformel Variante A | 2026-12-09 |
| F3.6 | Raritäten & neutrale Fraktion | **4 Raritäten** (`Common`, `Rare`, `Epic`, `Legendary`) + **1 Wildcard-Fraktion** (`primordial`, zählt für alle `factionFilter`, 0 Commons) | 2026-12-09 |
| F3.7 | Skill- & Karten-Freischaltung | **Zentrale Release-Konfiguration (`activeWave` + `enabledFactions` + `enabledSkills`)**: Alle `38` Skills, `5+1` Fraktionen & `74` Karten vorab vollständig designen; automatische Freischaltung über `isCardUnlocked()` (ohne manuelle Karten-Whitelist) | 2026-12-09 |
