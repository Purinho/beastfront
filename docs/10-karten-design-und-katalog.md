[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-10)

# 10 – Karten-Design, Power-Budget & Vollständiger Katalog (74 Karten)

Dieses Dokument definiert das vollständige mathematische Power-Budget sowie sämtliche **74 sammelbaren Karten (9 Commander + 65 Hauptkarten)** über alle 3 Release-Wellen hinweg — inklusive vollständiger Level- und Fusions-Tabellen (`Single`, `Dual`, `Quad`) und `2` nicht-sammelbarer `Summon`-Tokens.

---

## 1. Power-Budget-Formeln, Skill-Gewichte & Skalierungsregeln

### 1.1 Tempo-Faktor `T(d)`, Grundformeln & vollständige Skill-Gewichte (alle 38 Skills)
Der Tempo-Faktor gilt ausschließlich für verzögerte Offensive (`Attack` und aktive/Angriffs-Skills); `HP` und sofortige passive Defensiv-Skills wirken ab Zug `0` und erhalten Faktor `1.0`.

| Delay | `0` | `1` | `2` | `3` | `4` |
| --- | :---: | :---: | :---: | :---: | :---: |
| **`T(delay)`** | `1.25` | `1.00` | `0.80` | `0.65` | `0.55` |

- **Assaults:**
  `Power_Assault = (Attack * 2.0 + DelayedSkills) * T(delay) + HP * 1.0 + ImmediatePassiveSkills`
- **Normale Structures (nicht direkt angreifbar, Multiplikator `1.35×` auf aktive Skills):**
  `Power_Struct = HP * 0.85 + ActiveSkills * T(delay) * 1.35 + ImmediatePassiveSkills` *(liefert `6–12 HP` auf Single Lv 1, in 2–4 `Raze`-/`Barrage`-Treffern zerstörbar)*.
- **`Wall`-Structures (direkt angreifbar, Assault-Budget):**
  `Power_Wall = HP * 1.15 + 3.0 + ImmediatePassiveSkills + ActiveSkills * T(delay)`.
- **Commander (`Lv 1–10`):**
  `Power_Cmd = HP * 1.0 + ActiveSkills * 3.0` *(Zielband: `Lv 1 ≈ 42–46`, `Lv 10 ≈ 100–104` über alle 9 Commander ohne Strict-Power-Creep)*.
- **Ziel- & Trigger-Multiplikatoren:**
  - `factionFilter` (`ironburrow`, `stormwing`, `venomfang`, `hollowhive`, `suncrest`): `×0.85`
  - `N = 2` (`targetCount: 2`): `×1.75`
  - `All` (`all: true`): `×2.60`
  - `On Play: <Skill>` *(einmalig sofort, `T = 1.0`)*: `×0.75` der Skill-Basiswertung in `ImmediatePassiveSkills`
  - `On Death: <Skill>` *(einmalig bei Tod, `T = 1.0`)*: `×0.55` der Skill-Basiswertung in `ImmediatePassiveSkills`

#### Vollständige Skill-Gewichtungstabelle (Welle 1–3)
| Welle | Delayed / Active Skills (mit `T(delay)`) | Immediate Passive Skills (Faktor `1.0`) |
| :---: | --- | --- |
| **1** | `Strike (2.2·X)`, `Ward (2.0·X)`, `Inspire (1.7·X)`, `Heal (1.6·X)`, `Raze (1.1·X)`, `Pierce (1.2·X)`, `Feast (1.5·min(X, Atk+1))` | `Armor = X·(1.8 + 0.12·HP)` *(nur Assault)*, `Counter (2.2·X)`, `Poison = 1.5·totalPoisonDmg(X)` (`1→1.5, 2→4.5, 3→6.0, 4→10.5`), `Wall` (`+3.0` in `Power_Wall`) |
| **2** | `Enfeeble (2.0·X)`, `Weaken (1.7·X)`, `Snare C (6.0/C)`, `Berserk (2.6·X)`, `Cleave (2.2·X)`, `Frenzy C ((1.5·Atk+2.0)/C)`, `Defiance (1.5·X)`, `Pack (2.0·X)`, `Mend (2.2·X)`, `Fortify (2.6·X)` | `Acid (2.0·X)`, `Evade (2.6·X)` |
| **3** | `Harmony (2.0·X)`, `Unleash N (2.2·N)`, `Empower S X (2.0·X)`, `Silence (2.2·X)`, `Wither (1.6·X)`, `Sap (2.0·X)`, `Curse (2.0·X)`, `Barrage (1.7·X)`, `Venom (2.4·X)`, `Summon` (`Single 4.5 / Dual 6.0 / Quad 7.5`) | `Absorb (1.4·X)`, `Barrier (2.2·X)`, `Reflect (2.8·X)`, `Vengeance (2.0·X)`, `Cripple (1.8·X)` |

*Notations-Konvention (1:1 auf `docs/12` `SkillId` & `FactionId`):*
`[On Play: | On Death:] <SkillId> [All] [<factionId>] [<targetSkillId>|<summonCardId>] [<X|N>] [C<cooldown>]`.
Beispiele: `Inspire suncrest 2` → `{ id: 'Inspire', factionFilter: 'suncrest', value: 2 }`; `Ward All ironburrow 2` → `{ id: 'Ward', all: true, factionFilter: 'ironburrow', value: 2 }`; `Unleash 2` → `{ id: 'Unleash', targetCount: 2 }`; `Snare C2` → `{ id: 'Snare', cooldown: 2 }`.

### 1.2 Budget-Ziele, konstantes Delay & Monotonie-Garantie
- **Konstantes `Delay`:** Der `Delay`-Wert jeder Karte bleibt über alle Level und Fusionsstufen (`Single`, `Dual`, `Quad`) strikt **unverändert**.
- **Monotonie- & Upgrade-Invariante (Vitest-Pflichtprüfung):**
  - Für jede Karte gilt ohne Ausnahme: `Stats(Single L1) <= ... <= Stats(Single Max) <= Stats(Dual L1) <= ... <= Stats(Dual Max) <= Stats(Quad L1) <= ... <= Stats(Quad Max)`.
  - Jeder **SP-pflichtige Level-Up** innerhalb eines Tiers (`L1→L2`, `L2→L3`, ...) erhöht mindestens `1` Attribut oder Skill strikt (`>`); die kostenfreie Fusion (`0 SP`: `Single Max → Dual L1`, `Dual Max → Quad L1`) hält bei Rare/Epic/Legendary mindestens die Werte von `Max` und schaltet das neue Level-Cap frei (bei Commons und `Summon`-Karten steigt der Wert zusätzlich bereits beim Tier-Wechsel).
  - **Toleranz-Garantie:** Alle `65` Hauptkarten liegen an sämtlichen Referenzpunkten (`Single L1`, `Single Max`, `Dual Max`, `Quad Max`) innerhalb **`±1.5`** des Raritäts-Ziels (keine Ausreißer `> ±2.0`, keine `Armor×HP`- oder `Poison-4`-Spikes, keine überstarken `Delay 0`-Karten).

| Rarität | Max-Level je Tier | Assault / Wall Budget (`Single L1 → Single Max → Dual Max → Quad Max`) | Normale Structure Budget (`Single L1 → Single Max → Dual Max → Quad Max`) |
| --- | :---: | :---: | :---: |
| **Common** | `3` (9 Stufen) | `16.0 → 19.5 → 24.5 → 30.0` | `12.0 → 14.5 → 18.0 → 22.0` |
| **Rare** | `4` (12 Stufen) | `17.5 → 21.5 → 27.0 → 32.5` | `13.5 → 16.0 → 20.0 → 24.5` |
| **Epic** | `5` (15 Stufen) | `19.0 → 23.5 → 29.0 → 35.0` | `15.0 → 18.0 → 22.5 → 27.0` |
| **Legendary** | `6` (18 Stufen) | `20.5 → 25.5 → 31.5 → 38.0` | `16.5 → 19.5 → 24.5 → 30.0` |
| **Commander** | `10` (einzigartig) | Start-HP `31–34` → Max-HP `54–60` (`Power 42–46 → 100–104`) | – |

---

## 2. Release-Verteilung & Welle-1-Deckbau-Bilanz

| Welle | Freigeschaltete Fraktionen (`enabledFactions`) | Commander | Hauptkarten | Gesamt |
| --- | --- | :---: | :---: | :---: |
| **Welle 1 (Launch)** | **Eisenbau** (`ironburrow`), **Sturmschwinge** (`stormwing`), **Giftzahn-Klan** (`venomfang`) — je `1 Cmd + 3C/2R/2E/1L`; `6 Assaults + 2 Structures` | `3` | `24` | **`27`** |
| **Welle 2** | + **Tiefschwarm** (`hollowhive`, `1+8`), **Sonnenhain** (`suncrest`, `1+8`: *Elche, Wisente, Eulen, Kraniche*), + je `1 Cmd + 3 Karten` für Starter-Trio | `+5` | `+25` | **`57`** |
| **Welle 3** | + **Urgeister** (`primordial`, `1+6` Wildcard, `0` Commons) + je `+2` Signaturkarten (`1E, 1L`) für alle 5 Hauptfraktionen *(+2 nicht-sammelbare Summon-Tokens)* | `+1` | `+16` | **`74`** |

### Welle-1-Deckbau-Check (Delay-Kurve & `Raze`-/`Wall`-Antworten je Starter-Fraktion)
| Starter-Fraktion | Delay-Kurve (8 Karten) | `Wall`-Structures | `Raze`-Antworten | Fraktions-Profil |
| --- | --- | --- | --- | --- |
| **Eisenbau** (`ironburrow`) | `4× D1, 3× D2, 1× D3` | `ib_03` (C) | `ib_02` (C, *Höhlen-Biber*) | Langsame Festung mit zugänglichem Common-`Raze` & Epic-`Pierce` (`ib_07`) |
| **Sturmschwinge** (`stormwing`) | `2× D0, 5× D1, 1× D2` | – | `sw_05` (R), `sw_07` (E) | Schnelles Tempo (`D0`-Signatur), viel `Strike`, `Pierce` & `Raze` |
| **Giftzahn-Klan** (`venomfang`) | `5× D1, 3× D2` | `vf_03` (C) | `vf_05` (R) | Midrange-Druck mit `Feast`, `Poison`, `Counter` & `Pierce` (`vf_06`) |

---

## 3. Commander-Katalog (Alle 9 Commander, `Lv 1`–`Lv 10`)

Commander sind einzigartig (`1 Kopie`, nicht in Boostern, reines SP-Leveln `Lv 1–10`, `wave <= releaseConfig.activeWave`). Notation: `HP [Skills]`.

| ID | Name *(Tierart)* | Fraktion (`FactionId`) | Welle | Freischaltung | Rolle / Synergie |
| --- | --- | --- | :---: | --- | --- |
| `cmd_ib_brann` | **Bärenhauptmann Brann** *(Bär)* | Eisenbau (`ironburrow`) | 1 | Start-Sammlung | Fraktionsneutraler Einzel-Tank-Support (`Ward` + `Heal`) |
| `cmd_sw_nyx` | **Sturmjägerin Nyx** *(Luchs)* | Sturmschwinge (`stormwing`) | 1 | Start-Sammlung | Fraktionsneutraler Tempo-Burst (`Strike` + `Inspire`) |
| `cmd_vf_krax` | **Sumpffürst Krax** *(Viper)* | Giftzahn-Klan (`venomfang`) | 1 | Start-Sammlung | Fraktionsneutraler Sustain-Druck (`Strike` + `Heal`) |
| `cmd_hh_skarr` | **Schwarmmutter Skarr** *(Spinne)* | Tiefschwarm (`hollowhive`) | 2 | Kampagne / 400 SP | Board-Debuff-Kontrolle (`Enfeeble` + `Weaken`) |
| `cmd_sc_oron` | **Hainwächter Oron** *(Elch)* | Sonnenhain (`suncrest`) | 2 | Kampagne / 400 SP | Mono-Sonnenhain AoE-Buff (`Inspire All suncrest` + `Heal suncrest`) |
| `cmd_ib_torin` | **Bastionsmeister Torin** *(Schildkröte)* | Eisenbau (`ironburrow`) | 2 | Kampagne / 400 SP | Mono-Eisenbau AoE-Schutz (`Ward All ironburrow` + `Heal ironburrow`) |
| `cmd_sw_veyra` | **Himmelsspäherin Veyra** *(Falke)* | Sturmschwinge (`stormwing`) | 2 | Kampagne / 400 SP | Mono-Sturmschwinge Schwarm-Tempo (`Inspire All stormwing` + `Strike`) |
| `cmd_vf_malakor` | **Blutrufer Malakor** *(Wolf)* | Giftzahn-Klan (`venomfang`) | 2 | Kampagne / 400 SP | Offensiver Fokus-Burst (`Enfeeble` vor `Strike` für direkte Synergie) |
| `cmd_pm_sylva` | **Urgeist-Orakel Sylva** *(Urgeist)* | Urgeister (`primordial`) | 3 | Kampagne / 400 SP | Fraktionsübergreifender `Strike`-Verstärker (`Empower Strike` + `Ward`) |

### Commander-Levelkurven (`Lv 1` bis `Lv 10`)

| ID | Lv 1 | Lv 2 | Lv 3 | Lv 4 | Lv 5 | Lv 6 | Lv 7 | Lv 8 | Lv 9 | Lv 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cmd_ib_brann` | `34 [Ward 1, Heal 1]` | `36 [Ward 1, Heal 1]` | `38 [Ward 1, Heal 2]` | `41 [Ward 2, Heal 2]` | `44 [Ward 2, Heal 2]` | `47 [Ward 2, Heal 3]` | `50 [Ward 3, Heal 3]` | `53 [Ward 3, Heal 3]` | `56 [Ward 3, Heal 4]` | `60 [Ward 4, Heal 4]` |
| `cmd_sw_nyx` | `31 [Strike 1, Inspire 1]` | `33 [Strike 2, Inspire 1]` | `35 [Strike 2, Inspire 1]` | `38 [Strike 2, Inspire 2]` | `41 [Strike 3, Inspire 2]` | `43 [Strike 3, Inspire 2]` | `46 [Strike 3, Inspire 3]` | `49 [Strike 4, Inspire 3]` | `52 [Strike 4, Inspire 3]` | `55 [Strike 4, Inspire 4]` |
| `cmd_vf_krax` | `32 [Strike 1, Heal 1]` | `34 [Strike 1, Heal 2]` | `36 [Strike 2, Heal 2]` | `39 [Strike 2, Heal 2]` | `42 [Strike 2, Heal 3]` | `45 [Strike 3, Heal 3]` | `48 [Strike 3, Heal 3]` | `51 [Strike 3, Heal 4]` | `54 [Strike 4, Heal 4]` | `58 [Strike 4, Heal 4]` |
| `cmd_hh_skarr` | `32 [Enfeeble 1, Weaken 1]` | `34 [Enfeeble 1, Weaken 1]` | `37 [Enfeeble 2, Weaken 1]` | `40 [Enfeeble 2, Weaken 2]` | `43 [Enfeeble 2, Weaken 2]` | `46 [Enfeeble 3, Weaken 2]` | `49 [Enfeeble 3, Weaken 3]` | `52 [Enfeeble 3, Weaken 3]` | `55 [Enfeeble 4, Weaken 3]` | `58 [Enfeeble 4, Weaken 4]` |
| `cmd_sc_oron` | `33 [Inspire All suncrest 1]` | `35 [Inspire All suncrest 1, Heal suncrest 1]` | `38 [Inspire All suncrest 1, Heal suncrest 2]` | `41 [Inspire All suncrest 1, Heal suncrest 2]` | `44 [Inspire All suncrest 1, Heal suncrest 3]` | `47 [Inspire All suncrest 2, Heal suncrest 3]` | `50 [Inspire All suncrest 2, Heal suncrest 3]` | `53 [Inspire All suncrest 2, Heal suncrest 4]` | `55 [Inspire All suncrest 2, Heal suncrest 4]` | `58 [Inspire All suncrest 2, Heal suncrest 5]` |
| `cmd_ib_torin` | `32 [Ward All ironburrow 1]` | `35 [Ward All ironburrow 1, Heal ironburrow 1]` | `38 [Ward All ironburrow 1, Heal ironburrow 1]` | `41 [Ward All ironburrow 1, Heal ironburrow 2]` | `44 [Ward All ironburrow 1, Heal ironburrow 2]` | `47 [Ward All ironburrow 2, Heal ironburrow 2]` | `50 [Ward All ironburrow 2, Heal ironburrow 3]` | `53 [Ward All ironburrow 2, Heal ironburrow 3]` | `55 [Ward All ironburrow 2, Heal ironburrow 3]` | `58 [Ward All ironburrow 2, Heal ironburrow 4]` |
| `cmd_sw_veyra` | `31 [Inspire All stormwing 1]` | `33 [Inspire All stormwing 1, Strike 1]` | `35 [Inspire All stormwing 1, Strike 2]` | `38 [Inspire All stormwing 1, Strike 2]` | `41 [Inspire All stormwing 2, Strike 2]` | `43 [Inspire All stormwing 2, Strike 2]` | `46 [Inspire All stormwing 2, Strike 3]` | `49 [Inspire All stormwing 2, Strike 3]` | `51 [Inspire All stormwing 2, Strike 3]` | `54 [Inspire All stormwing 2, Strike 4]` |
| `cmd_vf_malakor` | `31 [Enfeeble 1, Strike 1]` | `34 [Enfeeble 1, Strike 1]` | `37 [Enfeeble 2, Strike 1]` | `40 [Enfeeble 2, Strike 2]` | `43 [Enfeeble 2, Strike 2]` | `46 [Enfeeble 3, Strike 2]` | `49 [Enfeeble 3, Strike 2]` | `52 [Enfeeble 3, Strike 3]` | `55 [Enfeeble 4, Strike 3]` | `58 [Enfeeble 4, Strike 3]` |
| `cmd_pm_sylva` | `32 [Empower Strike 1, Ward 1]` | `35 [Empower Strike 1, Ward 1]` | `38 [Empower Strike 2, Ward 1]` | `41 [Empower Strike 2, Ward 2]` | `44 [Empower Strike 2, Ward 2]` | `47 [Empower Strike 3, Ward 2]` | `50 [Empower Strike 3, Ward 2]` | `53 [Empower Strike 3, Ward 3]` | `55 [Empower Strike 4, Ward 3]` | `58 [Empower Strike 4, Ward 3]` |

---

## 4. Vollständiger Hauptkarten-Katalog (Alle 65 Karten über Welle 1–3)

Format pro Level: `ATK/HP [Skills]` (bei Structures `0/HP [Skills]`). `Delay` ist konstant über alle Level & Fusionsstufen.

### 4.1 Welle 1 — Starter-Set (24 Karten, aktiv zum Launch)

#### Eisenbau (*Ironburrow*, 8 Karten)
- **`ib_01` — Schilddachs-Knappe** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/7 [Armor 1]` | `4/7 [Armor 1]` | `4/8 [Armor 1]` |
  | Dual | `5/8 [Armor 1]` | `6/8 [Armor 1]` | `6/9 [Armor 1]` |
  | Quad | `6/9 [Armor 2]` | `6/10 [Armor 2]` | `6/11 [Armor 2]` |
- **`ib_02` — Höhlen-Biber** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Heal 1, Raze 2]` | `4/6 [Heal 1, Raze 2]` | `4/6 [Heal 2, Raze 2]` |
  | Dual | `5/6 [Heal 2, Raze 2]` | `5/6 [Heal 2, Raze 3]` | `5/8 [Heal 2, Raze 3]` |
  | Quad | `5/8 [Heal 3, Raze 3]` | `5/8 [Heal 3, Raze 4]` | `5/10 [Heal 3, Raze 4]` |
- **`ib_03` — Granit-Palisade** (`Structure`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `0/9 [Wall, Ward 1]` | `0/9 [Wall, Ward 2]` | `0/11 [Wall, Ward 2]` |
  | Dual | `0/12 [Wall, Ward 2]` | `0/12 [Wall, Ward 3]` | `0/14 [Wall, Ward 3]` |
  | Quad | `0/15 [Wall, Ward 3]` | `0/16 [Wall, Ward 3]` | `0/18 [Wall, Ward 3]` |
- **`ib_04` — Eisendachs-Wächter** (`Assault`, `Rare`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/8 [Armor 1, Counter 1]` | `3/9 [Armor 1, Counter 1]` | `4/9 [Armor 1, Counter 1]` | `4/10 [Armor 1, Counter 1]` |
  | Dual | `4/10 [Armor 1, Counter 1]` | `5/10 [Armor 1, Counter 1]` | `5/10 [Armor 1, Counter 2]` | `6/10 [Armor 1, Counter 2]` |
  | Quad | `6/10 [Armor 1, Counter 2]` | `6/11 [Armor 1, Counter 2]` | `6/11 [Armor 2, Counter 2]` | `6/12 [Armor 2, Counter 2]` |
- **`ib_05` — Bastions-Schrein** (`Structure`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `0/8 [Heal 2, Ward 1]` | `0/9 [Heal 2, Ward 1]` | `0/10 [Heal 2, Ward 1]` | `0/11 [Heal 2, Ward 1]` |
  | Dual | `0/11 [Heal 2, Ward 1]` | `0/12 [Heal 2, Ward 1]` | `0/13 [Heal 2, Ward 1]` | `0/13 [Heal 3, Ward 1]` |
  | Quad | `0/13 [Heal 3, Ward 1]` | `0/14 [Heal 3, Ward 1]` | `0/14 [Heal 3, Ward 2]` | `0/15 [Heal 3, Ward 2]` |
- **`ib_06` — Schnappschildkröte** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Armor 1, Ward 1]` | `4/7 [Armor 2, Ward 1]` | `4/8 [Armor 2, Ward 1]` | `4/9 [Armor 2, Ward 1]` | `4/10 [Armor 2, Ward 1]` |
  | Dual | `4/10 [Armor 2, Ward 1]` | `4/11 [Armor 2, Ward 1]` | `4/11 [Armor 2, Ward 2]` | `4/12 [Armor 2, Ward 2]` | `4/13 [Armor 2, Ward 2]` |
  | Quad | `4/13 [Armor 2, Ward 2]` | `4/14 [Armor 2, Ward 2]` | `4/14 [Armor 2, Ward 3]` | `5/14 [Armor 2, Ward 3]` | `6/14 [Armor 2, Ward 3]` |
- **`ib_07` — Berg-Braunbär** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Pierce 1, Armor 1]` | `5/8 [Pierce 1, Armor 1]` | `5/9 [Pierce 1, Armor 1]` | `6/9 [Pierce 1, Armor 1]` | `6/9 [Pierce 2, Armor 1]` |
  | Dual | `6/9 [Pierce 2, Armor 1]` | `6/10 [Pierce 2, Armor 1]` | `7/10 [Pierce 2, Armor 1]` | `7/11 [Pierce 2, Armor 1]` | `7/11 [Pierce 3, Armor 1]` |
  | Quad | `7/11 [Pierce 3, Armor 1]` | `7/11 [Pierce 3, Armor 2]` | `7/11 [Pierce 4, Armor 2]` | `7/12 [Pierce 4, Armor 2]` | `7/13 [Pierce 4, Armor 2]` |
- **`ib_08` — Runenpanzer-Grizzly** (`Assault`, `Legendary`, `Delay 3`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/6 [Armor 2, Ward 1, Counter 1]` | `4/7 [Armor 2, Ward 1, Counter 1]` | `5/7 [Armor 2, Ward 1, Counter 1]` | `5/8 [Armor 2, Ward 1, Counter 1]` | `5/8 [Armor 2, Ward 2, Counter 1]` | `5/9 [Armor 2, Ward 2, Counter 1]` |
  | Dual | `5/9 [Armor 2, Ward 2, Counter 1]` | `6/9 [Armor 2, Ward 2, Counter 1]` | `6/10 [Armor 2, Ward 2, Counter 1]` | `6/10 [Armor 2, Ward 3, Counter 1]` | `6/11 [Armor 2, Ward 3, Counter 1]` | `6/12 [Armor 2, Ward 3, Counter 1]` |
  | Quad | `6/12 [Armor 2, Ward 3, Counter 1]` | `7/12 [Armor 2, Ward 3, Counter 1]` | `7/13 [Armor 2, Ward 3, Counter 1]` | `7/13 [Armor 2, Ward 4, Counter 1]` | `7/14 [Armor 2, Ward 4, Counter 1]` | `7/15 [Armor 2, Ward 4, Counter 1]` |

#### Sturmschwinge (*Stormwing*, 8 Karten)
- **`sw_01` — Flinkfuchs-Späher** (`Assault`, `Common`, `Delay 0`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Pierce 1]` | `4/6 [Pierce 1]` | `4/6 [Pierce 2]` |
  | Dual | `5/6 [Pierce 2]` | `5/7 [Pierce 2]` | `6/7 [Pierce 2]` |
  | Quad | `6/7 [Pierce 3]` | `6/8 [Pierce 3]` | `6/10 [Pierce 3]` |
- **`sw_02` — Klippen-Luchs** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `4/4 [Strike 2]` | `4/5 [Strike 2]` | `5/5 [Strike 2]` |
  | Dual | `5/5 [Strike 3]` | `5/6 [Strike 3]` | `6/6 [Strike 3]` |
  | Quad | `6/6 [Strike 4]` | `6/7 [Strike 4]` | `6/9 [Strike 4]` |
- **`sw_03` — Wind-Spähturm** (`Structure`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `0/6 [Inspire 2, Strike 1]` | `0/7 [Inspire 2, Strike 1]` | `0/8 [Inspire 2, Strike 1]` |
  | Dual | `0/9 [Inspire 2, Strike 1]` | `0/9 [Inspire 3, Strike 1]` | `0/10 [Inspire 3, Strike 1]` |
  | Quad | `0/11 [Inspire 3, Strike 1]` | `0/12 [Inspire 3, Strike 1]` | `0/12 [Inspire 3, Strike 2]` |
- **`sw_04` — Sturmfalke** (`Assault`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/5 [Pierce 2, Strike 1]` | `4/6 [Pierce 2, Strike 1]` | `4/6 [Pierce 3, Strike 1]` | `5/6 [Pierce 3, Strike 1]` |
  | Dual | `5/7 [Pierce 3, Strike 1]` | `5/7 [Pierce 4, Strike 1]` | `5/7 [Pierce 4, Strike 2]` | `5/8 [Pierce 4, Strike 2]` |
  | Quad | `5/8 [Pierce 4, Strike 2]` | `6/8 [Pierce 4, Strike 2]` | `6/9 [Pierce 4, Strike 2]` | `6/9 [Pierce 4, Strike 3]` |
- **`sw_05` — Belagerungs-Katapult** (`Structure`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `0/8 [Raze 3, Strike 1]` | `0/9 [Raze 3, Strike 1]` | `0/10 [Raze 3, Strike 1]` | `0/11 [Raze 3, Strike 1]` |
  | Dual | `0/11 [Raze 3, Strike 1]` | `0/12 [Raze 3, Strike 1]` | `0/13 [Raze 3, Strike 1]` | `0/13 [Raze 4, Strike 1]` |
  | Quad | `0/13 [Raze 4, Strike 1]` | `0/14 [Raze 4, Strike 1]` | `0/14 [Raze 4, Strike 2]` | `0/15 [Raze 4, Strike 2]` |
- **`sw_06` — Blitz-Wiesel** (`Assault`, `Epic`, `Delay 0`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `3/4 [Strike 2, Pierce 1]` | `3/4 [Strike 2, Pierce 2]` | `3/5 [Strike 2, Pierce 2]` | `3/5 [Strike 2, Pierce 3]` | `3/6 [Strike 2, Pierce 3]` |
  | Dual | `3/6 [Strike 2, Pierce 3]` | `3/7 [Strike 2, Pierce 3]` | `3/7 [Strike 2, Pierce 4]` | `3/8 [Strike 2, Pierce 4]` | `4/8 [Strike 2, Pierce 4]` |
  | Quad | `4/8 [Strike 2, Pierce 4]` | `4/9 [Strike 2, Pierce 4]` | `4/10 [Strike 2, Pierce 4]` | `4/10 [Strike 3, Pierce 4]` | `4/11 [Strike 3, Pierce 4]` |
- **`sw_07` — Donner-Schwinge** (`Assault`, `Epic`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/6 [Inspire 1, Raze 2]` | `5/6 [Inspire 1, Raze 2]` | `5/7 [Inspire 1, Raze 2]` | `5/7 [Inspire 2, Raze 2]` | `5/8 [Inspire 2, Raze 2]` |
  | Dual | `5/8 [Inspire 2, Raze 2]` | `5/8 [Inspire 2, Raze 3]` | `6/8 [Inspire 2, Raze 3]` | `6/9 [Inspire 2, Raze 3]` | `6/9 [Inspire 2, Raze 4]` |
  | Quad | `6/9 [Inspire 2, Raze 4]` | `6/9 [Inspire 3, Raze 4]` | `6/10 [Inspire 3, Raze 4]` | `7/10 [Inspire 3, Raze 4]` | `7/11 [Inspire 3, Raze 4]` |
- **`sw_08` — Himmelsfürst-Greif** (`Assault`, `Legendary`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `5/7 [Strike 2, Pierce 2]` | `5/8 [Strike 2, Pierce 2]` | `5/8 [Strike 2, Pierce 3]` | `5/9 [Strike 2, Pierce 3]` | `5/10 [Strike 2, Pierce 3]` | `5/10 [Strike 2, Pierce 4]` |
  | Dual | `5/10 [Strike 2, Pierce 4]` | `6/10 [Strike 2, Pierce 4]` | `6/11 [Strike 2, Pierce 4]` | `6/12 [Strike 2, Pierce 4]` | `7/12 [Strike 2, Pierce 4]` | `7/13 [Strike 2, Pierce 4]` |
  | Quad | `7/13 [Strike 2, Pierce 4]` | `7/13 [Strike 2, Pierce 5]` | `8/13 [Strike 2, Pierce 5]` | `8/14 [Strike 2, Pierce 5]` | `8/14 [Strike 3, Pierce 5]` | `8/14 [Strike 4, Pierce 5]` |

#### Giftzahn-Klan (*Venomfang*, 8 Karten)
- **`vf_01` — Giftzahn-Viper** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/5 [Poison 2]` | `4/5 [Poison 2]` | `5/5 [Poison 2]` |
  | Dual | `5/5 [Poison 3]` | `6/5 [Poison 3]` | `6/7 [Poison 3]` |
  | Quad | `6/8 [Poison 3]` | `6/9 [Poison 3]` | `6/11 [Poison 3]` |
- **`vf_02` — Knurr-Wolf** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Feast 2]` | `4/6 [Feast 2]` | `5/6 [Feast 2]` |
  | Dual | `5/6 [Feast 3]` | `6/6 [Feast 3]` | `6/8 [Feast 3]` |
  | Quad | `6/8 [Feast 4]` | `6/9 [Feast 4]` | `6/11 [Feast 4]` |
- **`vf_03` — Dornenwall** (`Structure`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `0/9 [Wall, Strike 1]` | `0/9 [Wall, Strike 2]` | `0/11 [Wall, Strike 2]` |
  | Dual | `0/12 [Wall, Strike 2]` | `0/13 [Wall, Strike 2]` | `0/15 [Wall, Strike 2]` |
  | Quad | `0/15 [Wall, Strike 3]` | `0/16 [Wall, Strike 3]` | `0/18 [Wall, Strike 3]` |
- **`vf_04` — Sumpfeber** (`Assault`, `Rare`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Feast 2, Counter 1]` | `4/8 [Feast 2, Counter 1]` | `4/8 [Feast 3, Counter 1]` | `5/8 [Feast 3, Counter 1]` |
  | Dual | `5/9 [Feast 3, Counter 1]` | `6/9 [Feast 3, Counter 1]` | `6/10 [Feast 3, Counter 1]` | `7/10 [Feast 3, Counter 1]` |
  | Quad | `7/10 [Feast 3, Counter 1]` | `7/10 [Feast 3, Counter 2]` | `7/10 [Feast 4, Counter 2]` | `7/11 [Feast 4, Counter 2]` |
- **`vf_05` — Sumpf-Totem** (`Structure`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `0/8 [Strike 1, Raze 2]` | `0/8 [Strike 1, Raze 3]` | `0/9 [Strike 1, Raze 3]` | `0/10 [Strike 1, Raze 3]` |
  | Dual | `0/11 [Strike 1, Raze 3]` | `0/12 [Strike 1, Raze 3]` | `0/12 [Strike 1, Raze 4]` | `0/13 [Strike 1, Raze 4]` |
  | Quad | `0/13 [Strike 1, Raze 4]` | `0/14 [Strike 1, Raze 4]` | `0/14 [Strike 2, Raze 4]` | `0/15 [Strike 2, Raze 4]` |
- **`vf_06` — Wüsten-Skorpion** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Poison 2, Pierce 2]` | `4/8 [Poison 2, Pierce 2]` | `4/8 [Poison 2, Pierce 3]` | `4/9 [Poison 2, Pierce 3]` | `4/9 [Poison 2, Pierce 4]` |
  | Dual | `4/10 [Poison 2, Pierce 4]` | `4/11 [Poison 2, Pierce 4]` | `4/11 [Poison 2, Pierce 5]` | `4/12 [Poison 2, Pierce 5]` | `4/12 [Poison 3, Pierce 5]` |
  | Quad | `4/12 [Poison 3, Pierce 5]` | `4/13 [Poison 3, Pierce 5]` | `5/13 [Poison 3, Pierce 5]` | `6/13 [Poison 3, Pierce 5]` | `7/13 [Poison 3, Pierce 5]` |
- **`vf_07` — Alpha-Schattenwolf** (`Assault`, `Epic`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/6 [Feast 2, Strike 1]` | `4/7 [Feast 2, Strike 1]` | `4/8 [Feast 2, Strike 1]` | `4/8 [Feast 3, Strike 1]` | `4/9 [Feast 3, Strike 1]` |
  | Dual | `4/9 [Feast 3, Strike 1]` | `4/10 [Feast 3, Strike 1]` | `4/10 [Feast 4, Strike 1]` | `4/11 [Feast 4, Strike 1]` | `5/11 [Feast 4, Strike 1]` |
  | Quad | `5/11 [Feast 4, Strike 1]` | `5/12 [Feast 4, Strike 1]` | `6/12 [Feast 4, Strike 1]` | `6/12 [Feast 4, Strike 2]` | `7/12 [Feast 4, Strike 2]` |
- **`vf_08` — Klingen-Mantikore** (`Assault`, `Legendary`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Poison 1, Feast 1, Counter 1]` | `4/8 [Poison 1, Feast 1, Counter 2]` | `4/9 [Poison 1, Feast 1, Counter 2]` | `4/10 [Poison 1, Feast 1, Counter 2]` | `4/10 [Poison 1, Feast 2, Counter 2]` | `4/11 [Poison 1, Feast 2, Counter 2]` |
  | Dual | `4/11 [Poison 1, Feast 2, Counter 2]` | `4/12 [Poison 1, Feast 2, Counter 2]` | `4/12 [Poison 1, Feast 3, Counter 2]` | `4/13 [Poison 1, Feast 3, Counter 2]` | `5/13 [Poison 1, Feast 3, Counter 2]` | `5/14 [Poison 1, Feast 3, Counter 2]` |
  | Quad | `6/14 [Poison 1, Feast 3, Counter 2]` | `5/14 [Poison 1, Feast 4, Counter 2]` | `6/14 [Poison 1, Feast 4, Counter 2]` | `6/15 [Poison 1, Feast 4, Counter 2]` | `6/16 [Poison 1, Feast 4, Counter 2]` | `6/16 [Poison 2, Feast 4, Counter 2]` |

#### Weltkarten-Erweiterung Welle 1 (+3 Karten: je +1 für Starter-Trio)
- **`ib_14` — Erz-Maulwurf** (`Assault`, `Common`, `Delay 1`, *Eisenbau*):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Strike 1, Armor 1]` | `3/7 [Strike 1, Armor 1]` | `4/7 [Strike 1, Armor 1]` |
  | Dual | `4/7 [Strike 2, Armor 1]` | `4/8 [Strike 2, Armor 1]` | `4/9 [Strike 2, Armor 1]` |
  | Quad | `5/9 [Strike 2, Armor 1]` | `5/9 [Strike 2, Armor 2]` | `5/10 [Strike 2, Armor 2]` |
- **`sw_14` — Grat-Mauersegler** (`Assault`, `Common`, `Delay 0`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Inspire 1]` | `3/7 [Inspire 1]` | `4/7 [Inspire 1]` |
  | Dual | `4/8 [Inspire 1]` | `4/8 [Inspire 2]` | `5/8 [Inspire 2]` |
  | Quad | `5/9 [Inspire 2]` | `5/10 [Inspire 3]` | `6/10 [Inspire 3]` |
- **`vf_14` — Moor-Kröte** (`Assault`, `Common`, `Delay 1`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/7 [Heal 1, Poison 1]` | `3/8 [Heal 1, Poison 1]` | `4/8 [Heal 1, Poison 1]` |
  | Dual | `4/9 [Heal 2, Poison 1]` | `4/9 [Heal 2, Poison 2]` | `4/10 [Heal 2, Poison 2]` |
  | Quad | `5/10 [Heal 2, Poison 2]` | `5/11 [Heal 2, Poison 2]` | `5/11 [Heal 3, Poison 2]` |

---

### 4.2 Welle 2 — Neue Fraktionen & Starter-Ausbau (25 Karten)

#### Tiefschwarm (*Hollowhive*, 8 Karten)
- **`hh_01` — Schwarm-Krähe** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Enfeeble 2]` | `4/6 [Enfeeble 2]` | `4/7 [Enfeeble 2]` |
  | Dual | `5/7 [Enfeeble 2]` | `5/7 [Enfeeble 3]` | `5/8 [Enfeeble 3]` |
  | Quad | `6/8 [Enfeeble 3]` | `6/9 [Enfeeble 3]` | `6/11 [Enfeeble 3]` |
- **`hh_02` — Aschen-Motte** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Weaken 2]` | `4/6 [Weaken 2]` | `4/6 [Weaken 3]` |
  | Dual | `5/6 [Weaken 3]` | `5/6 [Weaken 4]` | `5/8 [Weaken 4]` |
  | Quad | `6/8 [Weaken 4]` | `6/9 [Weaken 4]` | `6/11 [Weaken 4]` |
- **`hh_03` — Chitin-Nestwall** (`Structure`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `0/10 [Wall, Poison 1]` | `0/11 [Wall, Poison 1]` | `0/11 [Wall, Poison 2]` |
  | Dual | `0/12 [Wall, Poison 2]` | `0/12 [Wall, Poison 3]` | `0/14 [Wall, Poison 3]` |
  | Quad | `0/15 [Wall, Poison 3]` | `0/16 [Wall, Poison 3]` | `0/18 [Wall, Poison 3]` |
- **`hh_04` — Netz-Weberin** (`Assault`, `Rare`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Snare C2, Poison 1]` | `5/7 [Snare C2, Poison 1]` | `5/8 [Snare C2, Poison 1]` | `6/8 [Snare C2, Poison 1]` |
  | Dual | `6/9 [Snare C2, Poison 1]` | `7/9 [Snare C2, Poison 1]` | `7/10 [Snare C2, Poison 1]` | `7/11 [Snare C2, Poison 1]` |
  | Quad | `7/11 [Snare C2, Poison 2]` | `7/12 [Snare C2, Poison 2]` | `7/13 [Snare C2, Poison 2]` | `7/13 [Snare C2, Poison 3]` |
- **`hh_05` — Sporen-Pilz** (`Structure`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `0/8 [Enfeeble 1, Weaken 2]` | `0/9 [Enfeeble 1, Weaken 2]` | `0/10 [Enfeeble 1, Weaken 2]` | `0/11 [Enfeeble 1, Weaken 2]` |
  | Dual | `0/11 [Enfeeble 1, Weaken 2]` | `0/12 [Enfeeble 1, Weaken 2]` | `0/13 [Enfeeble 1, Weaken 2]` | `0/13 [Enfeeble 1, Weaken 3]` |
  | Quad | `0/13 [Enfeeble 1, Weaken 3]` | `0/14 [Enfeeble 1, Weaken 3]` | `0/15 [Enfeeble 1, Weaken 3]` | `0/15 [Enfeeble 2, Weaken 3]` |
- **`hh_06` — Säure-Skarabäus** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Acid 1, Armor 1]` | `4/7 [Acid 2, Armor 1]` | `4/8 [Acid 2, Armor 1]` | `4/9 [Acid 2, Armor 1]` | `4/10 [Acid 2, Armor 1]` |
  | Dual | `4/10 [Acid 2, Armor 1]` | `5/10 [Acid 2, Armor 1]` | `5/11 [Acid 2, Armor 1]` | `6/11 [Acid 2, Armor 1]` | `6/12 [Acid 2, Armor 1]` |
  | Quad | `6/12 [Acid 2, Armor 1]` | `6/12 [Acid 3, Armor 1]` | `6/13 [Acid 3, Armor 1]` | `6/13 [Acid 4, Armor 1]` | `6/14 [Acid 4, Armor 1]` |
- **`hh_07` — Nebel-Krähe** (`Assault`, `Epic`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/6 [Evade 1, Weaken 1]` | `5/6 [Evade 1, Weaken 1]` | `5/7 [Evade 1, Weaken 1]` | `5/8 [Evade 1, Weaken 1]` | `5/9 [Evade 1, Weaken 1]` |
  | Dual | `5/9 [Evade 1, Weaken 1]` | `5/9 [Evade 1, Weaken 2]` | `5/10 [Evade 1, Weaken 2]` | `6/10 [Evade 1, Weaken 2]` | `6/11 [Evade 1, Weaken 2]` |
  | Quad | `6/11 [Evade 1, Weaken 2]` | `6/11 [Evade 1, Weaken 3]` | `6/12 [Evade 1, Weaken 3]` | `7/12 [Evade 1, Weaken 3]` | `7/12 [Evade 2, Weaken 3]` |
- **`hh_08` — Grab-Tarantel** (`Assault`, `Legendary`, `Delay 3`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Snare C2, Acid 1, Poison 2]` | `4/8 [Snare C2, Acid 1, Poison 2]` | `4/9 [Snare C2, Acid 1, Poison 2]` | `5/9 [Snare C2, Acid 1, Poison 2]` | `5/10 [Snare C2, Acid 1, Poison 2]` | `5/11 [Snare C2, Acid 1, Poison 2]` |
  | Dual | `5/11 [Snare C2, Acid 1, Poison 2]` | `5/12 [Snare C2, Acid 1, Poison 2]` | `6/12 [Snare C2, Acid 1, Poison 2]` | `6/13 [Snare C2, Acid 1, Poison 2]` | `7/13 [Snare C2, Acid 1, Poison 2]` | `7/14 [Snare C2, Acid 1, Poison 2]` |
  | Quad | `7/14 [Snare C2, Acid 1, Poison 2]` | `8/14 [Snare C2, Acid 1, Poison 2]` | `8/15 [Snare C2, Acid 1, Poison 2]` | `8/15 [Snare C2, Acid 1, Poison 3]` | `8/16 [Snare C2, Acid 1, Poison 3]` | `8/16 [Snare C2, Acid 2, Poison 3]` |

#### Sonnenhain (*Suncrest*, 8 Karten — ausschließlich *Elche, Wisente, Eulen, Kraniche, Sonnen-Obelisken, Runenbäume*)
- **`sc_01` — Morgentau-Kranich** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Mend 2]` | `3/7 [Mend 2]` | `4/7 [Mend 2]` |
  | Dual | `4/8 [Mend 2]` | `5/8 [Mend 2]` | `5/8 [Mend 3]` |
  | Quad | `6/8 [Mend 3]` | `6/9 [Mend 3]` | `6/11 [Mend 3]` |
- **`sc_02` — Lichtungs-Eule** (`Assault`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/6 [Inspire suncrest 2]` | `4/6 [Inspire suncrest 2]` | `5/6 [Inspire suncrest 2]` |
  | Dual | `5/6 [Inspire suncrest 3]` | `6/6 [Inspire suncrest 3]` | `6/8 [Inspire suncrest 3]` |
  | Quad | `6/8 [Inspire suncrest 4]` | `6/9 [Inspire suncrest 4]` | `6/11 [Inspire suncrest 4]` |
- **`sc_03` — Runenbaum-Wächter** (`Structure`, `Common`, `Delay 1`):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `0/10 [Wall, Heal 1]` | `0/10 [Wall, Heal 2]` | `0/12 [Wall, Heal 2]` |
  | Dual | `0/13 [Wall, Heal 2]` | `0/13 [Wall, Heal 3]` | `0/15 [Wall, Heal 3]` |
  | Quad | `0/16 [Wall, Heal 3]` | `0/17 [Wall, Heal 3]` | `0/19 [Wall, Heal 3]` |
- **`sc_04` — Hain-Elch** (`Assault`, `Rare`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Defiance 2, Ward 1]` | `5/7 [Defiance 2, Ward 1]` | `5/8 [Defiance 2, Ward 1]` | `5/8 [Defiance 2, Ward 2]` |
  | Dual | `5/8 [Defiance 3, Ward 2]` | `6/8 [Defiance 3, Ward 2]` | `6/9 [Defiance 3, Ward 2]` | `7/9 [Defiance 3, Ward 2]` |
  | Quad | `7/9 [Defiance 4, Ward 2]` | `7/9 [Defiance 4, Ward 3]` | `7/10 [Defiance 4, Ward 3]` | `7/12 [Defiance 4, Ward 3]` |
- **`sc_05` — Sonnen-Obelisk** (`Structure`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `0/8 [Heal suncrest 2, Ward suncrest 1]` | `0/9 [Heal suncrest 2, Ward suncrest 1]` | `0/10 [Heal suncrest 2, Ward suncrest 1]` | `0/10 [Heal suncrest 3, Ward suncrest 1]` |
  | Dual | `0/11 [Heal suncrest 3, Ward suncrest 1]` | `0/12 [Heal suncrest 3, Ward suncrest 1]` | `0/13 [Heal suncrest 3, Ward suncrest 1]` | `0/14 [Heal suncrest 3, Ward suncrest 1]` |
  | Quad | `0/14 [Heal suncrest 3, Ward suncrest 1]` | `0/14 [Heal suncrest 3, Ward suncrest 2]` | `0/15 [Heal suncrest 3, Ward suncrest 2]` | `0/16 [Heal suncrest 3, Ward suncrest 2]` |
- **`sc_06` — Goldfeder-Kranich** (`Assault`, `Epic`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/6 [Pack 1, Mend 1]` | `4/6 [Pack 2, Mend 1]` | `4/7 [Pack 2, Mend 1]` | `4/8 [Pack 2, Mend 1]` | `4/9 [Pack 2, Mend 1]` |
  | Dual | `4/9 [Pack 2, Mend 1]` | `4/9 [Pack 2, Mend 2]` | `4/10 [Pack 2, Mend 2]` | `4/11 [Pack 2, Mend 2]` | `5/11 [Pack 2, Mend 2]` |
  | Quad | `5/11 [Pack 2, Mend 2]` | `5/12 [Pack 2, Mend 2]` | `5/12 [Pack 3, Mend 2]` | `5/13 [Pack 3, Mend 2]` | `5/13 [Pack 3, Mend 3]` |
- **`sc_07` — Sonnen-Wisent** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Cleave 2, Ward 1]` | `4/9 [Cleave 2, Ward 1]` | `4/10 [Cleave 2, Ward 1]` | `4/11 [Cleave 2, Ward 1]` | `4/12 [Cleave 2, Ward 1]` |
  | Dual | `4/12 [Cleave 2, Ward 1]` | `4/12 [Cleave 2, Ward 2]` | `4/13 [Cleave 2, Ward 2]` | `5/13 [Cleave 2, Ward 2]` | `5/14 [Cleave 2, Ward 2]` |
  | Quad | `5/14 [Cleave 2, Ward 2]` | `5/14 [Cleave 3, Ward 2]` | `5/14 [Cleave 3, Ward 3]` | `6/14 [Cleave 3, Ward 3]` | `7/14 [Cleave 3, Ward 3]` |
- **`sc_08` — Alteiche-Elch** (`Assault`, `Legendary`, `Delay 3`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Pack 2, Fortify 1, Evade 1]` | `4/9 [Pack 2, Fortify 1, Evade 1]` | `5/9 [Pack 2, Fortify 1, Evade 1]` | `5/10 [Pack 2, Fortify 1, Evade 1]` | `5/11 [Pack 2, Fortify 1, Evade 1]` | `5/12 [Pack 2, Fortify 1, Evade 1]` |
  | Dual | `5/12 [Pack 2, Fortify 1, Evade 1]` | `5/12 [Pack 2, Fortify 2, Evade 1]` | `5/13 [Pack 2, Fortify 2, Evade 1]` | `5/14 [Pack 2, Fortify 2, Evade 1]` | `6/14 [Pack 2, Fortify 2, Evade 1]` | `6/15 [Pack 2, Fortify 2, Evade 1]` |
  | Quad | `6/15 [Pack 2, Fortify 2, Evade 1]` | `6/15 [Pack 3, Fortify 2, Evade 1]` | `6/15 [Pack 3, Fortify 3, Evade 1]` | `6/16 [Pack 3, Fortify 3, Evade 1]` | `6/17 [Pack 3, Fortify 3, Evade 1]` | `6/17 [Pack 3, Fortify 3, Evade 2]` |

#### Starter-Trio Welle-2-Ausbau (9 Karten: je +3 für Eisenbau, Sturmschwinge, Giftzahn-Klan)
- **`ib_09` — Festungs-Dachs** (`Assault`, `Rare`, `Delay 2`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/8 [Fortify 1, Armor 1]` | `3/9 [Fortify 1, Armor 1]` | `4/9 [Fortify 1, Armor 1]` | `4/10 [Fortify 1, Armor 1]` |
  | Dual | `4/10 [Fortify 1, Armor 1]` | `5/10 [Fortify 1, Armor 1]` | `5/10 [Fortify 2, Armor 1]` | `6/10 [Fortify 2, Armor 1]` |
  | Quad | `6/10 [Fortify 2, Armor 1]` | `6/11 [Fortify 2, Armor 1]` | `6/11 [Fortify 2, Armor 2]` | `6/12 [Fortify 2, Armor 2]` |
- **`ib_10` — Steinpanzer-Schildkröte** (`Assault`, `Epic`, `Delay 2`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Defiance 2, Armor 1]` | `5/7 [Defiance 2, Armor 1]` | `5/8 [Defiance 2, Armor 1]` | `5/8 [Defiance 3, Armor 1]` | `5/9 [Defiance 3, Armor 1]` |
  | Dual | `5/9 [Defiance 3, Armor 1]` | `5/10 [Defiance 3, Armor 1]` | `6/10 [Defiance 3, Armor 1]` | `6/11 [Defiance 3, Armor 1]` | `6/11 [Defiance 4, Armor 1]` |
  | Quad | `6/11 [Defiance 4, Armor 1]` | `6/12 [Defiance 4, Armor 1]` | `6/12 [Defiance 4, Armor 2]` | `6/13 [Defiance 4, Armor 2]` | `6/14 [Defiance 4, Armor 2]` |
- **`ib_11` — Uralte Bären-Zitadelle** (`Structure`, `Legendary`, `Delay 2`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `0/10 [Wall, Evade 1, Heal 2]` | `0/11 [Wall, Evade 1, Heal 2]` | `0/11 [Wall, Evade 1, Heal 3]` | `0/12 [Wall, Evade 1, Heal 3]` | `0/13 [Wall, Evade 1, Heal 3]` | `0/14 [Wall, Evade 1, Heal 3]` |
  | Dual | `0/14 [Wall, Evade 1, Heal 3]` | `0/15 [Wall, Evade 1, Heal 3]` | `0/16 [Wall, Evade 1, Heal 3]` | `0/17 [Wall, Evade 1, Heal 3]` | `0/17 [Wall, Evade 1, Heal 4]` | `0/18 [Wall, Evade 1, Heal 4]` |
  | Quad | `0/18 [Wall, Evade 1, Heal 4]` | `0/19 [Wall, Evade 1, Heal 4]` | `0/20 [Wall, Evade 1, Heal 4]` | `0/21 [Wall, Evade 1, Heal 4]` | `0/21 [Wall, Evade 2, Heal 4]` | `0/22 [Wall, Evade 2, Heal 4]` |
- **`sw_09` — Orkan-Falke** (`Assault`, `Rare`, `Delay 1`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/6 [Cleave 1, Pierce 1]` | `4/6 [Cleave 1, Pierce 2]` | `5/6 [Cleave 1, Pierce 2]` | `5/7 [Cleave 1, Pierce 2]` |
  | Dual | `5/7 [Cleave 1, Pierce 3]` | `5/8 [Cleave 1, Pierce 3]` | `6/8 [Cleave 1, Pierce 3]` | `6/9 [Cleave 1, Pierce 3]` |
  | Quad | `6/9 [Cleave 1, Pierce 3]` | `7/9 [Cleave 1, Pierce 3]` | `7/9 [Cleave 2, Pierce 3]` | `7/9 [Cleave 3, Pierce 3]` |
- **`sw_10` — Sturm-Gepard** (`Assault`, `Epic`, `Delay 1`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/4 [Frenzy C2, Evade 1]` | `4/5 [Frenzy C2, Evade 1]` | `4/6 [Frenzy C2, Evade 1]` | `4/7 [Frenzy C2, Evade 1]` | `5/7 [Frenzy C2, Evade 1]` |
  | Dual | `5/7 [Frenzy C2, Evade 1]` | `5/8 [Frenzy C2, Evade 1]` | `5/9 [Frenzy C2, Evade 1]` | `5/10 [Frenzy C2, Evade 1]` | `5/11 [Frenzy C2, Evade 1]` |
  | Quad | `5/11 [Frenzy C2, Evade 1]` | `5/11 [Frenzy C2, Evade 2]` | `5/12 [Frenzy C2, Evade 2]` | `5/13 [Frenzy C2, Evade 2]` | `6/13 [Frenzy C2, Evade 2]` |
- **`sw_11` — Donnersturm-Adler** (`Assault`, `Legendary`, `Delay 2`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Frenzy C2, Cleave 1, Pierce 2]` | `4/8 [Frenzy C2, Cleave 1, Pierce 2]` | `4/9 [Frenzy C2, Cleave 1, Pierce 2]` | `4/9 [Frenzy C2, Cleave 1, Pierce 3]` | `4/10 [Frenzy C2, Cleave 1, Pierce 3]` | `4/11 [Frenzy C2, Cleave 1, Pierce 3]` |
  | Dual | `4/11 [Frenzy C2, Cleave 1, Pierce 3]` | `4/11 [Frenzy C2, Cleave 2, Pierce 3]` | `4/12 [Frenzy C2, Cleave 2, Pierce 3]` | `4/13 [Frenzy C2, Cleave 2, Pierce 3]` | `4/14 [Frenzy C2, Cleave 2, Pierce 3]` | `4/14 [Frenzy C2, Cleave 3, Pierce 3]` |
  | Quad | `4/14 [Frenzy C2, Cleave 3, Pierce 3]` | `4/15 [Frenzy C2, Cleave 3, Pierce 3]` | `4/15 [Frenzy C2, Cleave 3, Pierce 4]` | `4/16 [Frenzy C2, Cleave 3, Pierce 4]` | `5/16 [Frenzy C2, Cleave 3, Pierce 4]` | `6/16 [Frenzy C2, Cleave 3, Pierce 4]` |
- **`vf_09` — Tollwut-Keiler** (`Assault`, `Rare`, `Delay 1`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Berserk 1]` | `4/8 [Berserk 1]` | `5/8 [Berserk 1]` | `5/9 [Berserk 1]` |
  | Dual | `5/9 [Berserk 1]` | `6/9 [Berserk 1]` | `6/10 [Berserk 1]` | `6/10 [Berserk 2]` |
  | Quad | `6/10 [Berserk 2]` | `7/10 [Berserk 2]` | `7/11 [Berserk 2]` | `7/11 [Berserk 3]` |
- **`vf_10` — Säure-Kobra** (`Assault`, `Epic`, `Delay 2`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Acid 2, Feast 2]` | `4/8 [Acid 2, Feast 2]` | `4/9 [Acid 2, Feast 2]` | `4/9 [Acid 2, Feast 3]` | `4/10 [Acid 2, Feast 3]` |
  | Dual | `4/10 [Acid 2, Feast 3]` | `4/11 [Acid 2, Feast 3]` | `5/11 [Acid 2, Feast 3]` | `5/12 [Acid 2, Feast 3]` | `6/12 [Acid 2, Feast 3]` |
  | Quad | `6/12 [Acid 2, Feast 3]` | `6/12 [Acid 2, Feast 4]` | `7/12 [Acid 2, Feast 4]` | `7/13 [Acid 2, Feast 4]` | `7/13 [Acid 3, Feast 4]` |
- **`vf_11` — Blutzahn-Alpha** (`Assault`, `Legendary`, `Delay 2`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Berserk 1, Feast 2, Enfeeble 1]` | `5/7 [Berserk 1, Feast 2, Enfeeble 1]` | `5/8 [Berserk 1, Feast 2, Enfeeble 1]` | `5/8 [Berserk 1, Feast 3, Enfeeble 1]` | `5/9 [Berserk 1, Feast 3, Enfeeble 1]` | `5/10 [Berserk 1, Feast 3, Enfeeble 1]` |
  | Dual | `5/10 [Berserk 1, Feast 3, Enfeeble 1]` | `6/10 [Berserk 1, Feast 3, Enfeeble 1]` | `6/11 [Berserk 1, Feast 3, Enfeeble 1]` | `6/11 [Berserk 1, Feast 4, Enfeeble 1]` | `6/12 [Berserk 1, Feast 4, Enfeeble 1]` | `6/12 [Berserk 1, Feast 4, Enfeeble 2]` |
  | Quad | `6/12 [Berserk 1, Feast 4, Enfeeble 2]` | `6/13 [Berserk 1, Feast 4, Enfeeble 2]` | `6/14 [Berserk 1, Feast 4, Enfeeble 2]` | `6/14 [Berserk 2, Feast 4, Enfeeble 2]` | `6/15 [Berserk 2, Feast 4, Enfeeble 2]` | `6/16 [Berserk 2, Feast 4, Enfeeble 2]` |

#### Weltkarten-Erweiterung Welle 2 (+7 Karten: +1 je Starter, +2 je Tiefschwarm & Sonnenhain)
- **`ib_15` — Granit-Widder** (`Assault`, `Rare`, `Delay 2`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Fortify 1, Counter 1]` | `4/8 [Fortify 1, Counter 1]` | `5/8 [Fortify 1, Counter 1]` | `5/9 [Fortify 1, Counter 1]` |
  | Dual | `5/9 [Fortify 1, Counter 1]` | `5/10 [Fortify 1, Counter 1]` | `5/10 [Fortify 2, Counter 1]` | `6/11 [Fortify 2, Counter 1]` |
  | Quad | `6/11 [Fortify 2, Counter 1]` | `6/12 [Fortify 2, Counter 1]` | `6/12 [Fortify 2, Counter 2]` | `7/13 [Fortify 2, Counter 2]` |
- **`sw_15` — Wolken-Bussard** (`Assault`, `Rare`, `Delay 1`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/6 [Snare C2, Strike 1]` | `3/7 [Snare C2, Strike 1]` | `4/7 [Snare C2, Strike 1]` | `4/8 [Snare C2, Strike 1]` |
  | Dual | `4/8 [Snare C2, Strike 1]` | `4/9 [Snare C2, Strike 1]` | `5/9 [Snare C2, Strike 1]` | `5/9 [Snare C2, Strike 2]` |
  | Quad | `5/9 [Snare C2, Strike 2]` | `6/9 [Snare C2, Strike 2]` | `6/10 [Snare C2, Strike 2]` | `6/11 [Snare C2, Strike 3]` |
- **`vf_15` — Moderkrokodil** (`Assault`, `Rare`, `Delay 2`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Acid 1, Feast 2]` | `4/8 [Acid 1, Feast 2]` | `5/8 [Acid 1, Feast 2]` | `5/9 [Acid 1, Feast 2]` |
  | Dual | `5/9 [Acid 1, Feast 2]` | `5/10 [Acid 1, Feast 2]` | `5/10 [Acid 2, Feast 2]` | `6/10 [Acid 2, Feast 3]` |
  | Quad | `6/10 [Acid 2, Feast 3]` | `6/11 [Acid 2, Feast 3]` | `6/11 [Acid 3, Feast 3]` | `7/12 [Acid 3, Feast 3]` |
- **`hh_11` — Glüh-Falter** (`Assault`, `Common`, `Delay 1`, *Tiefschwarm*):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/8 [Acid 1]` | `4/8 [Acid 1]` | `4/9 [Acid 1]` |
  | Dual | `5/9 [Acid 1]` | `5/10 [Acid 1]` | `5/11 [Acid 2]` |
  | Quad | `6/11 [Acid 2]` | `6/12 [Acid 2]` | `6/12 [Acid 3]` |
- **`hh_12` — Schatten-Hornisse** (`Assault`, `Rare`, `Delay 1`, *Tiefschwarm*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/7 [Weaken 1, Evade 1]` | `4/7 [Weaken 1, Evade 1]` | `4/8 [Weaken 1, Evade 1]` | `4/8 [Weaken 2, Evade 1]` |
  | Dual | `4/8 [Weaken 2, Evade 1]` | `5/8 [Weaken 2, Evade 1]` | `5/9 [Weaken 2, Evade 1]` | `6/9 [Weaken 2, Evade 1]` |
  | Quad | `6/9 [Weaken 2, Evade 1]` | `6/10 [Weaken 2, Evade 1]` | `6/10 [Weaken 2, Evade 2]` | `7/10 [Weaken 2, Evade 2]` |
- **`sc_11` — Bernstein-Eule** (`Assault`, `Common`, `Delay 1`, *Sonnenhain*):
  | Tier | L1 | L2 | L3 |
  | --- | --- | --- | --- |
  | Single | `3/8 [Defiance 1]` | `4/8 [Defiance 1]` | `4/9 [Defiance 1]` |
  | Dual | `5/9 [Defiance 1]` | `5/10 [Defiance 2]` | `5/11 [Defiance 2]` |
  | Quad | `6/11 [Defiance 2]` | `6/12 [Defiance 3]` | `7/12 [Defiance 3]` |
- **`sc_12` — Sonnenhorn-Hirsch** (`Assault`, `Rare`, `Delay 2`, *Sonnenhain*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Fortify 1, Mend 1]` | `4/8 [Fortify 1, Mend 1]` | `5/8 [Fortify 1, Mend 1]` | `5/9 [Fortify 1, Mend 1]` |
  | Dual | `5/9 [Fortify 1, Mend 1]` | `5/10 [Fortify 1, Mend 1]` | `5/10 [Fortify 2, Mend 1]` | `6/11 [Fortify 2, Mend 1]` |
  | Quad | `6/11 [Fortify 2, Mend 1]` | `6/12 [Fortify 2, Mend 1]` | `6/12 [Fortify 2, Mend 2]` | `7/13 [Fortify 2, Mend 2]` |

---

### 4.3 Welle 3 — Urgeister & Experten-Karten (16 Karten + 2 Summon-Tokens)

#### Urgeister (*Primordial*, 6 Wildcard-Karten — ausschließlich *elementare Tiergeister & mythische Chimären*)
- **`pm_01` — Äther-Kirin** (`Assault`, `Rare`, `Delay 1`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/7 [Harmony 1, Barrier 1]` | `4/7 [Harmony 1, Barrier 1]` | `4/8 [Harmony 1, Barrier 1]` | `4/9 [Harmony 1, Barrier 1]` |
  | Dual | `4/9 [Harmony 1, Barrier 1]` | `4/9 [Harmony 2, Barrier 1]` | `5/9 [Harmony 2, Barrier 1]` | `5/9 [Harmony 3, Barrier 1]` |
  | Quad | `5/9 [Harmony 3, Barrier 1]` | `6/9 [Harmony 3, Barrier 1]` | `6/10 [Harmony 3, Barrier 1]` | `6/10 [Harmony 3, Barrier 2]` |
- **`pm_02` — Urgeist-Behemoth** (`Assault`, `Rare`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `4/7 [Absorb 2, Ward 1]` | `4/8 [Absorb 2, Ward 1]` | `4/8 [Absorb 3, Ward 1]` | `5/8 [Absorb 3, Ward 1]` |
  | Dual | `5/9 [Absorb 3, Ward 1]` | `5/9 [Absorb 3, Ward 2]` | `5/10 [Absorb 3, Ward 2]` | `6/10 [Absorb 3, Ward 2]` |
  | Quad | `6/10 [Absorb 4, Ward 2]` | `6/11 [Absorb 4, Ward 2]` | `7/11 [Absorb 4, Ward 2]` | `7/12 [Absorb 4, Ward 3]` |
- **`pm_03` — Runen-Monolith** (`Structure`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `0/12 [Empower Strike 1, Unleash 1]` | `0/13 [Empower Strike 1, Unleash 1]` | `0/14 [Empower Strike 1, Unleash 1]` | `0/15 [Empower Strike 1, Unleash 1]` | `0/16 [Empower Strike 1, Unleash 1]` |
  | Dual | `0/16 [Empower Strike 1, Unleash 1]` | `0/17 [Empower Strike 1, Unleash 1]` | `0/18 [Empower Strike 1, Unleash 1]` | `0/18 [Empower Strike 2, Unleash 1]` | `0/19 [Empower Strike 2, Unleash 1]` |
  | Quad | `0/19 [Empower Strike 2, Unleash 1]` | `0/20 [Empower Strike 2, Unleash 1]` | `0/21 [Empower Strike 2, Unleash 1]` | `0/22 [Empower Strike 2, Unleash 1]` | `0/22 [Empower Strike 2, Unleash 2]` |
- **`pm_04` — Nebel-Chimäre** (`Assault`, `Epic`, `Delay 2`):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Reflect 1, Cripple 1]` | `4/7 [Reflect 1, Cripple 2]` | `5/7 [Reflect 1, Cripple 2]` | `5/8 [Reflect 1, Cripple 2]` | `5/9 [Reflect 1, Cripple 2]` |
  | Dual | `5/9 [Reflect 1, Cripple 2]` | `6/9 [Reflect 1, Cripple 2]` | `6/10 [Reflect 1, Cripple 2]` | `7/10 [Reflect 1, Cripple 2]` | `7/11 [Reflect 1, Cripple 2]` |
  | Quad | `7/11 [Reflect 1, Cripple 2]` | `7/11 [Reflect 1, Cripple 3]` | `7/12 [Reflect 1, Cripple 3]` | `7/12 [Reflect 2, Cripple 3]` | `7/13 [Reflect 2, Cripple 3]` |
- **`pm_05` — Funken-Phönix** (`Assault`, `Legendary`, `Delay 3`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Summon tok_spark, Vengeance 2]` | `4/7 [Summon tok_spark, Vengeance 3]` | `5/7 [Summon tok_spark, Vengeance 3]` | `5/8 [Summon tok_spark, Vengeance 3]` | `5/9 [Summon tok_spark, Vengeance 3]` | `5/10 [Summon tok_spark, Vengeance 3]` |
  | Dual | `5/10 [Summon tok_spark, Vengeance 3]` | `5/11 [Summon tok_spark, Vengeance 3]` | `5/12 [Summon tok_spark, Vengeance 3]` | `5/13 [Summon tok_spark, Vengeance 3]` | `5/14 [Summon tok_spark, Vengeance 3]` | `6/14 [Summon tok_spark, Vengeance 3]` |
  | Quad | `6/14 [Summon tok_spark, Vengeance 3]` | `6/15 [Summon tok_spark, Vengeance 3]` | `6/16 [Summon tok_spark, Vengeance 3]` | `6/17 [Summon tok_spark, Vengeance 3]` | `7/17 [Summon tok_spark, Vengeance 3]` | `7/18 [Summon tok_spark, Vengeance 3]` |
- **`pm_06` — Weltengeist-Leviathan** (`Assault`, `Legendary`, `Delay 3`):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/9 [Harmony 2, Unleash 1, Absorb 2]` | `4/10 [Harmony 2, Unleash 1, Absorb 2]` | `4/11 [Harmony 2, Unleash 1, Absorb 2]` | `4/12 [Harmony 2, Unleash 1, Absorb 2]` | `4/13 [Harmony 2, Unleash 1, Absorb 2]` | `5/13 [Harmony 2, Unleash 1, Absorb 2]` |
  | Dual | `5/13 [Harmony 2, Unleash 1, Absorb 2]` | `5/14 [Harmony 2, Unleash 1, Absorb 2]` | `5/14 [Harmony 3, Unleash 1, Absorb 2]` | `5/15 [Harmony 3, Unleash 1, Absorb 2]` | `5/16 [Harmony 3, Unleash 1, Absorb 2]` | `5/17 [Harmony 3, Unleash 1, Absorb 2]` |
  | Quad | `5/17 [Harmony 3, Unleash 1, Absorb 2]` | `6/17 [Harmony 3, Unleash 1, Absorb 2]` | `6/17 [Harmony 4, Unleash 1, Absorb 2]` | `6/17 [Harmony 4, Unleash 2, Absorb 2]` | `6/17 [Harmony 4, Unleash 2, Absorb 3]` | `6/17 [Harmony 4, Unleash 2, Absorb 4]` |

#### Signatur-Erweiterung Welle 3 (10 Karten: je 1 Epic + 1 Legendary pro Hauptfraktion)
- **`ib_12` — Runen-Bastion** (`Structure`, `Epic`, `Delay 1`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `0/9 [Wall, Barrier 1, Absorb 2]` | `0/10 [Wall, Barrier 1, Absorb 2]` | `0/10 [Wall, Barrier 1, Absorb 3]` | `0/11 [Wall, Barrier 1, Absorb 3]` | `0/12 [Wall, Barrier 1, Absorb 3]` |
  | Dual | `0/12 [Wall, Barrier 1, Absorb 3]` | `0/13 [Wall, Barrier 1, Absorb 3]` | `0/13 [Wall, Barrier 2, Absorb 3]` | `0/14 [Wall, Barrier 2, Absorb 3]` | `0/15 [Wall, Barrier 2, Absorb 3]` |
  | Quad | `0/15 [Wall, Barrier 2, Absorb 3]` | `0/15 [Wall, Barrier 2, Absorb 4]` | `0/16 [Wall, Barrier 2, Absorb 4]` | `0/17 [Wall, Barrier 2, Absorb 4]` | `0/18 [Wall, Barrier 2, Absorb 4]` |
- **`ib_13` — Titanen-Bär** (`Assault`, `Legendary`, `Delay 3`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `3/7 [Barrier 1, Cripple 2, Armor 1]` | `3/7 [Barrier 1, Cripple 3, Armor 1]` | `4/7 [Barrier 1, Cripple 3, Armor 1]` | `4/8 [Barrier 1, Cripple 3, Armor 1]` | `4/9 [Barrier 1, Cripple 3, Armor 1]` | `4/10 [Barrier 1, Cripple 3, Armor 1]` |
  | Dual | `4/10 [Barrier 1, Cripple 3, Armor 1]` | `4/11 [Barrier 1, Cripple 3, Armor 1]` | `4/12 [Barrier 1, Cripple 3, Armor 1]` | `5/12 [Barrier 1, Cripple 3, Armor 1]` | `5/13 [Barrier 1, Cripple 3, Armor 1]` | `5/14 [Barrier 1, Cripple 3, Armor 1]` |
  | Quad | `5/14 [Barrier 1, Cripple 3, Armor 1]` | `6/14 [Barrier 1, Cripple 3, Armor 1]` | `6/15 [Barrier 1, Cripple 3, Armor 1]` | `6/15 [Barrier 1, Cripple 4, Armor 1]` | `6/16 [Barrier 1, Cripple 4, Armor 1]` | `6/16 [Barrier 2, Cripple 4, Armor 1]` |
- **`sw_12` — Mörser-Schwinge** (`Assault`, `Epic`, `Delay 2`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Barrage 2, On Play: Strike 2]` | `4/8 [Barrage 2, On Play: Strike 2]` | `4/9 [Barrage 2, On Play: Strike 2]` | `4/10 [Barrage 2, On Play: Strike 2]` | `4/10 [Barrage 3, On Play: Strike 2]` |
  | Dual | `4/10 [Barrage 3, On Play: Strike 2]` | `4/11 [Barrage 3, On Play: Strike 2]` | `4/11 [Barrage 3, On Play: Strike 3]` | `4/12 [Barrage 3, On Play: Strike 3]` | `5/12 [Barrage 3, On Play: Strike 3]` |
  | Quad | `5/12 [Barrage 3, On Play: Strike 3]` | `5/12 [Barrage 4, On Play: Strike 3]` | `6/12 [Barrage 4, On Play: Strike 3]` | `6/12 [Barrage 4, On Play: Strike 4]` | `7/12 [Barrage 4, On Play: Strike 4]` |
- **`sw_13` — Sturm-Felsadler** (`Assault`, `Legendary`, `Delay 2`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [On Play: Strike 2, Barrage 2, Pierce 1]` | `4/8 [On Play: Strike 2, Barrage 2, Pierce 1]` | `4/8 [On Play: Strike 2, Barrage 2, Pierce 2]` | `4/9 [On Play: Strike 2, Barrage 2, Pierce 2]` | `4/9 [On Play: Strike 2, Barrage 3, Pierce 2]` | `4/10 [On Play: Strike 2, Barrage 3, Pierce 2]` |
  | Dual | `4/10 [On Play: Strike 2, Barrage 3, Pierce 2]` | `4/10 [On Play: Strike 2, Barrage 3, Pierce 3]` | `4/11 [On Play: Strike 2, Barrage 3, Pierce 3]` | `5/11 [On Play: Strike 2, Barrage 3, Pierce 3]` | `5/12 [On Play: Strike 2, Barrage 3, Pierce 3]` | `5/12 [On Play: Strike 2, Barrage 4, Pierce 3]` |
  | Quad | `5/12 [On Play: Strike 2, Barrage 4, Pierce 3]` | `5/13 [On Play: Strike 2, Barrage 4, Pierce 3]` | `6/13 [On Play: Strike 2, Barrage 4, Pierce 3]` | `6/14 [On Play: Strike 2, Barrage 4, Pierce 3]` | `6/14 [On Play: Strike 3, Barrage 4, Pierce 3]` | `6/14 [On Play: Strike 3, Barrage 4, Pierce 4]` |
- **`vf_12` — Fluch-Hyäne** (`Assault`, `Epic`, `Delay 1`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `3/5 [Curse 1, Venom 2]` | `4/5 [Curse 1, Venom 2]` | `4/6 [Curse 1, Venom 2]` | `4/6 [Curse 2, Venom 2]` | `4/7 [Curse 2, Venom 2]` |
  | Dual | `4/7 [Curse 2, Venom 2]` | `4/8 [Curse 2, Venom 2]` | `4/9 [Curse 2, Venom 2]` | `5/9 [Curse 2, Venom 2]` | `5/10 [Curse 2, Venom 2]` |
  | Quad | `5/10 [Curse 2, Venom 2]` | `5/10 [Curse 3, Venom 2]` | `5/11 [Curse 3, Venom 2]` | `5/11 [Curse 3, Venom 3]` | `5/12 [Curse 3, Venom 3]` |
- **`vf_13` — Gift-Basilisk** (`Assault`, `Legendary`, `Delay 2`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `3/6 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/7 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/8 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/9 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/10 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/11 [Venom 1, Curse 1, On Death: Poison All 2]` |
  | Dual | `3/11 [Venom 1, Curse 1, On Death: Poison All 2]` | `3/12 [Venom 1, Curse 1, On Death: Poison All 2]` | `4/12 [Venom 1, Curse 1, On Death: Poison All 2]` | `4/13 [Venom 1, Curse 1, On Death: Poison All 2]` | `4/14 [Venom 1, Curse 1, On Death: Poison All 2]` | `4/14 [Venom 1, Curse 2, On Death: Poison All 2]` |
  | Quad | `4/14 [Venom 1, Curse 2, On Death: Poison All 2]` | `4/15 [Venom 1, Curse 2, On Death: Poison All 2]` | `4/16 [Venom 1, Curse 2, On Death: Poison All 2]` | `5/16 [Venom 1, Curse 2, On Death: Poison All 2]` | `5/16 [Venom 1, Curse 3, On Death: Poison All 2]` | `5/16 [Venom 2, Curse 3, On Death: Poison All 2]` |
- **`hh_09` — Bann-Mantis** (`Assault`, `Epic`, `Delay 2`, *Tiefschwarm*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Silence 1, Sap 2]` | `5/7 [Silence 1, Sap 2]` | `5/8 [Silence 1, Sap 2]` | `6/8 [Silence 1, Sap 2]` | `6/9 [Silence 1, Sap 2]` |
  | Dual | `6/9 [Silence 1, Sap 2]` | `6/9 [Silence 2, Sap 2]` | `6/10 [Silence 2, Sap 2]` | `6/11 [Silence 2, Sap 2]` | `7/11 [Silence 2, Sap 2]` |
  | Quad | `7/11 [Silence 2, Sap 2]` | `7/11 [Silence 2, Sap 3]` | `7/11 [Silence 3, Sap 3]` | `7/12 [Silence 3, Sap 3]` | `7/13 [Silence 3, Sap 3]` |
- **`hh_10` — Seuchen-Königin** (`Assault`, `Legendary`, `Delay 3`, *Tiefschwarm*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Wither 2, Silence 1, Summon tok_larva]` | `4/8 [Wither 2, Silence 2, Summon tok_larva]` | `4/9 [Wither 2, Silence 2, Summon tok_larva]` | `5/9 [Wither 2, Silence 2, Summon tok_larva]` | `5/10 [Wither 2, Silence 2, Summon tok_larva]` | `5/10 [Wither 3, Silence 2, Summon tok_larva]` |
  | Dual | `5/10 [Wither 3, Silence 2, Summon tok_larva]` | `5/11 [Wither 3, Silence 2, Summon tok_larva]` | `5/12 [Wither 3, Silence 2, Summon tok_larva]` | `5/13 [Wither 3, Silence 2, Summon tok_larva]` | `5/14 [Wither 3, Silence 2, Summon tok_larva]` | `5/14 [Wither 4, Silence 2, Summon tok_larva]` |
  | Quad | `5/14 [Wither 4, Silence 2, Summon tok_larva]` | `5/15 [Wither 4, Silence 2, Summon tok_larva]` | `5/16 [Wither 4, Silence 2, Summon tok_larva]` | `5/17 [Wither 4, Silence 2, Summon tok_larva]` | `6/17 [Wither 4, Silence 2, Summon tok_larva]` | `6/17 [Wither 4, Silence 3, Summon tok_larva]` |
- **`sc_09` — Dämmerungs-Eule** (`Assault`, `Epic`, `Delay 1`, *Sonnenhain*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `3/7 [Empower Heal 1, Reflect 1]` | `4/7 [Empower Heal 1, Reflect 1]` | `4/8 [Empower Heal 1, Reflect 1]` | `4/8 [Empower Heal 2, Reflect 1]` | `4/9 [Empower Heal 2, Reflect 1]` |
  | Dual | `4/9 [Empower Heal 2, Reflect 1]` | `4/10 [Empower Heal 2, Reflect 1]` | `4/11 [Empower Heal 2, Reflect 1]` | `5/11 [Empower Heal 2, Reflect 1]` | `5/12 [Empower Heal 2, Reflect 1]` |
  | Quad | `5/12 [Empower Heal 2, Reflect 1]` | `5/12 [Empower Heal 3, Reflect 1]` | `5/13 [Empower Heal 3, Reflect 1]` | `5/14 [Empower Heal 3, Reflect 1]` | `5/14 [Empower Heal 3, Reflect 2]` |
- **`sc_10` — Sonnen-Elch Patriarch** (`Assault`, `Legendary`, `Delay 2`, *Sonnenhain*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Vengeance 1, Empower Ward 1, Barrier 1]` | `4/7 [Vengeance 1, Empower Ward 1, Barrier 2]` | `4/8 [Vengeance 1, Empower Ward 1, Barrier 2]` | `4/9 [Vengeance 1, Empower Ward 1, Barrier 2]` | `4/10 [Vengeance 1, Empower Ward 1, Barrier 2]` | `4/11 [Vengeance 1, Empower Ward 1, Barrier 2]` |
  | Dual | `4/11 [Vengeance 1, Empower Ward 1, Barrier 2]` | `5/11 [Vengeance 1, Empower Ward 1, Barrier 2]` | `5/12 [Vengeance 1, Empower Ward 1, Barrier 2]` | `5/13 [Vengeance 1, Empower Ward 1, Barrier 2]` | `5/13 [Vengeance 1, Empower Ward 2, Barrier 2]` | `5/14 [Vengeance 1, Empower Ward 2, Barrier 2]` |
  | Quad | `5/14 [Vengeance 1, Empower Ward 2, Barrier 2]` | `5/15 [Vengeance 1, Empower Ward 2, Barrier 2]` | `6/15 [Vengeance 1, Empower Ward 2, Barrier 2]` | `6/16 [Vengeance 1, Empower Ward 2, Barrier 2]` | `6/16 [Vengeance 1, Empower Ward 3, Barrier 2]` | `6/16 [Vengeance 2, Empower Ward 3, Barrier 2]` |

#### Weltkarten-Erweiterung Welle 3 (+8 Karten: je +1 Signatur für Hauptfraktionen, +3 Urgeister)
- **`ib_16` — Schmiede-Koloss** (`Structure`, `Epic`, `Delay 2`, *Eisenbau*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `0/12 [Empower Ward 1, Barrier 1]` | `0/13 [Empower Ward 1, Barrier 1]` | `0/14 [Empower Ward 1, Barrier 1]` | `0/15 [Empower Ward 1, Barrier 1]` | `0/16 [Empower Ward 1, Barrier 1]` |
  | Dual | `0/16 [Empower Ward 1, Barrier 1]` | `0/17 [Empower Ward 1, Barrier 1]` | `0/17 [Empower Ward 2, Barrier 1]` | `0/18 [Empower Ward 2, Barrier 1]` | `0/19 [Empower Ward 2, Barrier 1]` |
  | Quad | `0/19 [Empower Ward 2, Barrier 1]` | `0/19 [Empower Ward 2, Barrier 2]` | `0/20 [Empower Ward 2, Barrier 2]` | `0/21 [Empower Ward 2, Barrier 2]` | `0/22 [Empower Ward 2, Barrier 2]` |
- **`sw_16` — Äther-Harpyie** (`Assault`, `Epic`, `Delay 1`, *Sturmschwinge*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Unleash 1, Pierce 1]` | `4/8 [Unleash 1, Pierce 1]` | `5/8 [Unleash 1, Pierce 1]` | `5/9 [Unleash 1, Pierce 1]` | `5/9 [Unleash 1, Pierce 2]` |
  | Dual | `5/9 [Unleash 1, Pierce 2]` | `5/10 [Unleash 1, Pierce 2]` | `6/10 [Unleash 1, Pierce 2]` | `6/11 [Unleash 1, Pierce 2]` | `6/12 [Unleash 1, Pierce 2]` |
  | Quad | `6/12 [Unleash 1, Pierce 2]` | `6/12 [Unleash 1, Pierce 3]` | `7/12 [Unleash 1, Pierce 3]` | `7/12 [Unleash 2, Pierce 3]` | `7/13 [Unleash 2, Pierce 3]` |
- **`vf_16` — Schatten-Schakal** (`Assault`, `Epic`, `Delay 1`, *Giftzahn-Klan*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Curse 1, Sap 1]` | `4/8 [Curse 1, Sap 1]` | `5/8 [Curse 1, Sap 1]` | `5/9 [Curse 1, Sap 1]` | `5/10 [Curse 1, Sap 1]` |
  | Dual | `5/10 [Curse 1, Sap 1]` | `5/10 [Curse 2, Sap 1]` | `5/11 [Curse 2, Sap 1]` | `5/11 [Curse 2, Sap 2]` | `5/12 [Curse 2, Sap 2]` |
  | Quad | `5/12 [Curse 2, Sap 2]` | `6/12 [Curse 2, Sap 2]` | `6/13 [Curse 2, Sap 2]` | `6/14 [Curse 2, Sap 2]` | `6/14 [Curse 3, Sap 2]` |
- **`hh_13` — Kristall-Skorpion** (`Assault`, `Epic`, `Delay 2`, *Tiefschwarm*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/8 [Wither 1, Reflect 1]` | `4/9 [Wither 1, Reflect 1]` | `5/9 [Wither 1, Reflect 1]` | `5/10 [Wither 1, Reflect 1]` | `5/10 [Wither 2, Reflect 1]` |
  | Dual | `5/10 [Wither 2, Reflect 1]` | `5/11 [Wither 2, Reflect 1]` | `6/11 [Wither 2, Reflect 1]` | `6/12 [Wither 2, Reflect 1]` | `6/12 [Wither 2, Reflect 2]` |
  | Quad | `6/12 [Wither 2, Reflect 2]` | `6/13 [Wither 2, Reflect 2]` | `7/13 [Wither 2, Reflect 2]` | `7/14 [Wither 2, Reflect 2]` | `7/14 [Wither 3, Reflect 2]` |
- **`sc_13` — Kronen-Kranich** (`Assault`, `Epic`, `Delay 1`, *Sonnenhain*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `4/7 [Harmony 1, Empower Heal 1]` | `4/8 [Harmony 1, Empower Heal 1]` | `5/8 [Harmony 1, Empower Heal 1]` | `5/9 [Harmony 1, Empower Heal 1]` | `5/10 [Harmony 1, Empower Heal 1]` |
  | Dual | `5/10 [Harmony 1, Empower Heal 1]` | `5/10 [Harmony 2, Empower Heal 1]` | `5/11 [Harmony 2, Empower Heal 1]` | `5/11 [Harmony 2, Empower Heal 2]` | `5/12 [Harmony 2, Empower Heal 2]` |
  | Quad | `5/12 [Harmony 2, Empower Heal 2]` | `6/12 [Harmony 2, Empower Heal 2]` | `6/13 [Harmony 2, Empower Heal 2]` | `6/14 [Harmony 2, Empower Heal 2]` | `6/14 [Harmony 3, Empower Heal 2]` |
- **`pm_07` — Sternen-Luchs** (`Assault`, `Rare`, `Delay 1`, *Urgeister*):
  | Tier | L1 | L2 | L3 | L4 |
  | --- | --- | --- | --- | --- |
  | Single | `3/7 [Silence 1, Barrage 1]` | `4/7 [Silence 1, Barrage 1]` | `4/8 [Silence 1, Barrage 1]` | `4/9 [Silence 1, Barrage 1]` |
  | Dual | `4/9 [Silence 1, Barrage 1]` | `5/9 [Silence 1, Barrage 1]` | `5/10 [Silence 1, Barrage 1]` | `5/10 [Silence 1, Barrage 2]` |
  | Quad | `5/10 [Silence 1, Barrage 2]` | `5/10 [Silence 2, Barrage 2]` | `6/11 [Silence 2, Barrage 2]` | `6/12 [Silence 2, Barrage 2]` |
- **`pm_08` — Astral-Schildkröte** (`Structure`, `Epic`, `Delay 1`, *Urgeister*):
  | Tier | L1 | L2 | L3 | L4 | L5 |
  | --- | --- | --- | --- | --- | --- |
  | Single | `0/10 [Wall, Absorb 2, Barrier 1]` | `0/11 [Wall, Absorb 2, Barrier 1]` | `0/12 [Wall, Absorb 2, Barrier 1]` | `0/13 [Wall, Absorb 2, Barrier 1]` | `0/14 [Wall, Absorb 2, Barrier 1]` |
  | Dual | `0/14 [Wall, Absorb 2, Barrier 1]` | `0/15 [Wall, Absorb 2, Barrier 1]` | `0/15 [Wall, Absorb 3, Barrier 1]` | `0/16 [Wall, Absorb 3, Barrier 1]` | `0/17 [Wall, Absorb 3, Barrier 1]` |
  | Quad | `0/17 [Wall, Absorb 3, Barrier 1]` | `0/17 [Wall, Absorb 3, Barrier 2]` | `0/18 [Wall, Absorb 3, Barrier 2]` | `0/19 [Wall, Absorb 3, Barrier 2]` | `0/20 [Wall, Absorb 3, Barrier 2]` |
- **`pm_09` — Krater-Drache** (`Assault`, `Legendary`, `Delay 2`, *Urgeister*):
  | Tier | L1 | L2 | L3 | L4 | L5 | L6 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Single | `4/9 [Unleash 1, Vengeance 1, Barrage 1]` | `4/10 [Unleash 1, Vengeance 1, Barrage 1]` | `4/11 [Unleash 1, Vengeance 1, Barrage 1]` | `5/11 [Unleash 1, Vengeance 1, Barrage 1]` | `5/12 [Unleash 1, Vengeance 1, Barrage 1]` | `5/13 [Unleash 1, Vengeance 1, Barrage 1]` |
  | Dual | `5/13 [Unleash 1, Vengeance 1, Barrage 1]` | `5/14 [Unleash 1, Vengeance 1, Barrage 1]` | `5/14 [Unleash 1, Vengeance 1, Barrage 2]` | `6/14 [Unleash 1, Vengeance 1, Barrage 2]` | `6/15 [Unleash 1, Vengeance 1, Barrage 2]` | `6/16 [Unleash 1, Vengeance 1, Barrage 2]` |
  | Quad | `6/16 [Unleash 1, Vengeance 1, Barrage 2]` | `6/17 [Unleash 1, Vengeance 1, Barrage 2]` | `6/17 [Unleash 2, Vengeance 1, Barrage 2]` | `6/17 [Unleash 2, Vengeance 2, Barrage 2]` | `7/17 [Unleash 2, Vengeance 2, Barrage 2]` | `7/18 [Unleash 2, Vengeance 2, Barrage 2]` |

#### Nicht-sammelbare `Summon`-Tokens (2 Tokens, Welle 3, `tokenOnly: true`)
`Summon`-Tokens sind nicht sammelbar (`tokenOnly: true`, ausgeschlossen aus Boostern/Crafting/Deckbuilder) und skalieren automatisch mit dem **`fusionTier`** (`Single` / `Dual` / `Quad`) der beschwörenden Karte (`resolveCardStats` liest `token.tiers[caster.fusionTier][0]`; alle Level innerhalb eines Tiers teilen dasselbe Profil). Beschworene Tokens starten mit `summonedThisTurn = true` und gedrucktem `Delay 1` (agieren frühestens im nächsten eigenen Zug nach dem Upkeep-Tick).

- **`tok_spark` — Äther-Funke** (`Assault`, `Urgeister` / `primordial`, `Common`, `Delay 1`, `tokenOnly: true`, beschworen von `pm_05`):
  | Tier (Beschwörer) | Token-Profil | Power-Äquivalent |
  | --- | --- | :---: |
  | Single | `3/4 [Strike 1]` | `12.2` |
  | Dual | `4/5 [Strike 2]` | `17.4` |
  | Quad | `5/7 [Strike 2]` | `21.4` |
- **`tok_larva` — Sporen-Larve** (`Assault`, `Tiefschwarm` / `hollowhive`, `Common`, `Delay 1`, `tokenOnly: true`, beschworen von `hh_10`):
  | Tier (Beschwörer) | Token-Profil | Power-Äquivalent |
  | --- | --- | :---: |
  | Single | `2/5 [Poison 2]` | `13.5` |
  | Dual | `3/6 [Poison 2]` | `16.5` |
  | Quad | `4/8 [Poison 3]` | `22.0` |

---

## 5. Getroffene Katalog-Entscheidungen (`2026-12-10`)

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F10.1 | `Summon`-Token-Skalierung (Welle 3) | **Tokens (`tok_spark`, `tok_larva`) skalieren mit dem `fusionTier` (`Single` / `Dual` / `Quad`) des Beschwörers** (`token.tiers[caster.fusionTier][0]`) | 2026-12-10 |
| F10.2 | `0-SP`-Fusionsübergang (`Single Max → Dual L1` / `Dual Max → Quad L1`) | **`Dual L1 == Single Max` und `Quad L1 == Dual Max` bei `Rare`/`Epic`/`Legendary`**: kostenfreie `0-SP`-Fusion schaltet das neue Level-Cap frei, jeder bezahlte SP-Level-Up bleibt strikt stärker (`>`) | 2026-12-10 |
