[← Zurück zur Übersicht](./README.md) | **Status:** Verifizierte Referenz (TU-Original) & Übernahme-Vorschlag

# 00 – Tyrant Unleashed: Verifizierte Mechanik-Referenz & Übernahme-Vorschlag

Dieses Dokument bündelt die detaillierte, quellenverifizierte Analyse der exakten Spielregeln von *Tyrant Unleashed* (TU) auf Basis des *Tyrant Unleashed Wiki* (`tyrantunleashed.fandom.com`) und der TUO-Dokumentation (`tyrant_optimize`). Darauf aufbauend formuliert Abschnitt 9 den konkreten Übernahme-Vorschlag für unser Spiel.

---

## 1. Grundprinzip, Siegbedingungen & Zuglimit

- **Delay-Ökonomie statt Mana:** Es existiert keine Mana-Ressource. Pro Zug spielt der aktive Spieler **genau 1 Karte** aus seiner **3-Karten-Hand** (auch der KI-Verteidiger spielt aus einer eigenen 3-Karten-Hand, nicht bloß starr vom Deck). Mächtigere Karten werden über höhere **Delay-Werte** balanciert.
- **Kein Passen / Kein Abwerfen:** Solange Handkarten vorhanden sind, muss pro Zug genau 1 Karte ausgespielt werden; freiwilliges Passen oder Abwerfen existiert nicht.
- **Siegbedingung:** Das Match endet **sofort**, sobald ein Commander auf **`<= 0 HP`** fällt.
- **50-Zug-Limit (Stall-Regel):** Ein Match endet nach **50 Zügen insgesamt** (25 Züge pro Seite) als Stalemate/Draw — im kompetitiven PvP, in Guild Wars und Kampagnen zählt ein Stalemate als **Niederlage für den Angreifer**.
- **Leeres Deck:** Keine Fatigue-Strafe. Sobald das 10-Karten-Deck leer ist, wird nicht mehr nachgezogen; die verbleibenden Hand- und Feldkarten tragen den Kampf zu Ende.

---

## 2. Deck-Aufbau, Kartentypen, Fraktionen & Raritäten

### Deck-Aufbau & Limits
- **Basis-Deck:** Exakt **1 Commander** + **10 Hauptkarten** (beliebige Mischung aus *Assaults* und *Structures*).
- **Alpha Dominion (Endgame-Erweiterung):** Eigener, **separater Deck-Slot** zusätzlich zum Commander und den 10 Hauptkarten (belegt durch die offizielle TUO-Deck-Syntax `"Commander Name, Dominion Name, Card 1, Card 2, ..."`). Freischaltung nach Abschluss von **Mission 106 (Level 10)**, aufwertbar in 6 Stufen (`-1` bis `-6`) über *Dominion Shards* aus Events (z. B. *Alpha Replicant*, *Alpha Slayer*, *Alpha Tracked*, *Petrisis' Nexus*). Verhalten sich als **Mythic-Structures** (hintere Reihe, `0 Attack`, hohe HP) und sind über `Siege`/`Mortar` angreifbar.
- **Duplikate & Raritäten-Caps:** TU kennt **kein Duplikat-Limit** und keine harten Raritäten-Caps (Endgame-Decks nutzten regelmäßig mehrfache Kopien derselben Quad-Fused-Karte).

### Die 3 Kartentypen
| Kartentyp | Zone | Attribute | Exaktes TU-Verhalten |
| --- | --- | --- | --- |
| **Commander** | Eigener Commander-Slot | `HP`, `Faction`, `Skills[]` | Steht ab Zug 1 auf dem Feld (`Delay = 0`), **kein Basis-Angriff**, agiert ausschließlich über Skills und aktiviert in jedem Zug **als allererstes**. Tod = sofortige Niederlage. |
| **Assault** | Vordere Reihe (Slots `0..N`, L→R) | `Attack`, `HP`, `Delay` (typ. `1–4`, vereinzelt `0`), `Faction`, `Skills[]` | Wartet bis `Delay === 0`. Führt dann Activation-Skills (oben→unten) aus und greift danach direkt gegenüber an (nur wenn aktueller `Attack > 0`). |
| **Structure** | Hintere Reihe (Slots `0..M`, L→R) | `HP`, `Delay`, `Faction`, `Skills[]` | **Kein Basis-Angriff** (`Attack = 0`). **Kann NICHT direkt von gegnerischen Assaults angegriffen werden** (Ausnahme: Structure mit Skill **`Wall`** lenkt direkte Commander-Angriffe komplett auf sich um). Schaden sonst nur über spezialisierte Skills wie **`Siege`** oder **`Mortar`**. |

### Die 6 Fraktionen
1. **Imperial** — Panzerung & Ausdauer (`Armor`, `Protect`, `Heal`, `Wall`).
2. **Raider** — Tempo & direkter Burst (`Strike`, `Pierce`, `Flurry`, `Rally`, niedrige Delays).
3. **Bloodthirsty** — Risiko, Skalierung & Lebensraub (`Leech`, `Berserk`, `Poison`, `Enrage`, `Counter`).
4. **Xeno** — Debuffs & Board-Kontrolle (`Weaken`, `Enfeeble`, `Jam`, `Corrosive`, `Inhibit`, `Sabotage`).
5. **Righteous** — Fraktions-Synergie & Schutz (`Heal`, `Protect`, `Rally`, `Legion`, `Valor`, `Fortify`).
6. **Progenitor (Wildcard-Fraktion):** Gehört keiner der 5 Hauptfraktionen an, **gilt aber für JEDEN fraktionsspezifischen Skill** (`Y`-Parameter, z. B. `Rally Imperial`, `Heal Righteous`) als gültiges Ziel.

### Die 6 Raritäten (aufsteigend)
`Common` → `Rare` → `Epic` → `Legendary` → `Vindicator` → `Mythic`.

---

## 3. Spielstart & First-Turn-Balance (`Regular` vs. `Surge`)

- **Kein `+1 Delay`-Malus in Zug 1:** Alle Karten starten immer mit ihrem gedruckten Basis-Delay.
- **Standard / Regular (Kampagne, Standard-Arena):** Der Angreifer (Spieler) spielt in Zug 1 seine erste Karte aus.
- **Surge-Modus (Brawls, Guild Wars, kompetitives asynchrones PvP):** Der **Verteidiger spielt seine erste Karte zuerst (Zug 1)**, bevor der Angreifer in Zug 2 seinen ersten Zug macht. Damit gleicht TU den taktischen Vorteil des menschlichen Angreifers gegenüber der Verteidiger-KI aus.

---

## 4. Exakter 4-Phasen-Rundenablauf, Nachrücken & `0-Delay`

### Phase 1: Turn Start / Upkeep (vor dem Ausspielen!)
1. **Delay-Countdown:** Der `Delay` aller **bereits auf dem Feld liegenden** eigenen Karten mit `Delay > 0` tickt um `1` herunter (**vor** dem Ausspielen einer neuen Karte!).
2. **Start-of-Turn-Refreshes & Trigger:**
   - `Absorb` refresht auf seinen Startwert (zeitgleich mit `Valor`-Checks, **vor** BGEs, Commander-Skills und `On Play`-Skills).
   - Start-of-Turn-Trigger auf dem Feld lösen aus: `Barrier` (gibt sich selbst `Protect`), `Inhibit`, `Disease`, `Sabotage`, BGEs.

### Phase 2: Play Phase (Ausspielen & Nachziehen)
1. Aktiver Spieler spielt **1 Karte** aus seiner (bis zu 3 Karten großen) Hand ans **rechte Ende** der passenden Reihe (`Assault` oder `Structure`) mit ihrem gedruckten `Delay`.
   - Da der Upkeep-Tick bereits vorher stattfand, wartet eine frisch gespielte Karte mit `Delay >= 1` automatisch bis zum nächsten eigenen Zug; eine Karte mit `Delay === 0` erfüllt in Phase 3 bereits `Delay === 0`.
2. **`On Play:`-Skills** auf dieser Karte lösen sofort beim Ausspielen aus (und ersetzen für diesen Skill die normale Delay-0-Aktivierung). Danach lösen Ausspiel-Trigger wie `Bravery`, `Allegiance` oder `Stasis` aus.
3. Spieler zieht **1 Karte** nach (bis Handlimit `3`, solange Deck nicht leer).

### Phase 3: Activation Phase (strikte Hierarchie)
Alle aktiven eigenen Karten (`Delay === 0` und nicht durch `Jam` blockiert) handeln nacheinander:
1. **Eigener Commander** (immer zuerst, `Delay = 0`): Alle Activation-Skills von **oben nach unten**.
2. **Eigene Structures** (`Delay === 0`): Von **links nach rechts**, je Karte Skills von **oben nach unten**.
3. **Eigene Assaults** (`Delay === 0`): Von **links nach rechts**. Jeder Assault absolviert vollständig **(a) → (b) → (c)**, bevor der nächste Assault rechts handelt:
   - **(a) Activation Skills (oben → unten):** z. B. `Heal`, `Mend`, `Rally`, `Protect`, `Strike`, `Siege`/`Mortar`, `Enfeeble`, `Weaken`, `Jam`, `Enhance`, `Evolve`, `Overload`, `Enrage`, `Entrap`, `Mimic`, `Summon`.
   - **(b) Normaler Angriff (Attack Phase):**
     - **0-Attack-Regel:** Bei `effectiveAttack <= 0` findet **kein Angriff** statt (Activation-Skills in (a) fanden regulär statt; bei 0 Angriff kein `Counter`, kein `Swipe`, kein `Mark`, kein `Leech`).
     - **Zielwahl:**
       1. Gegenüberliegender gegnerischer Assault im **selben Slot-Index**.
       2. Ist dieser Slot leer → **gegnerischer Commander**.
       3. **Ausnahme `Wall`:** Existiert auf Gegnerseite eine Structure mit **`Wall`**, fängt diese den gesamten an den Commander gerichteten Angriffsschaden ab.
   - **(c) Reaktionen, Nach-Angriffs-Trigger & `Flurry`:**
     - Vor Treffer: `Subdue` (`Before being attacked`).
     - Schadensabzug (Formel in Abschnitt 5).
     - Bei Tod einer Karte: `On Death`- & `Avenge`-Trigger + **sofortiges Nachrücken nach links**.
     - Nach-Angriffs-Reaktionen in Reihenfolge: `Counter` (auch bei `0` erlittenem Schaden, **VOR `Leech`**) → `Barrier` (bei erlittenem Schaden, nicht `Poison`) → falls `FinalDamage > 0`: `Leech` (nur gegen gegnerischen **Assault**, **dauerhaft `+X Max-HP & +X Current-HP`**), `Berserk` (**vor** `Corrosive`-Abzug), `Venom` → `Corrosive` → `Avenge` (bei Tod, **VOR `Swipe`**) → `Swipe`/`Drain` (löst **auch bei `0` Angriffsschaden** aus!) → `Hunt` → `Mark`.
     - **`Flurry`:** Falls vorhanden und bereit (`Cooldown C`), führt der Assault eine komplette **zweite Aktivierung + zweiten Angriff** aus (`Refresh` am Zugende wird davon nicht beeinflusst).

#### Sofortiges Nachrücken bei Tod (Original-TU)
- Fällt eine Karte auf `<= 0 HP` (durch `Strike`, normalen Angriff, `Counter`, `Swipe` oder `Poison`), wird sie **sofort** entfernt und alle rechts stehenden Karten derselben Reihe **rücken sofort um 1 Slot nach links auf** — noch mitten in der laufenden Angriffsphase, bevor der nächste Assault rechts handelt.

### Phase 4: End of Turn (Zugende)
1. **`Refresh`:** Heilt sich am eigenen Zugende (**VOR `Poison`**, unbeeinflusst von `Flurry`).
2. **`Poison`:** Verursacht angesammelten Giftschaden (ignoriert `Armor`, `Protect`, `Barrier`, `Stasis`, `Pierce` und **`Enfeeble`**; triggert kein `Barrier`) und **halbiert** anschließend seinen Wert (stackbar).
3. **Ablauf temporärer Effekte:**
   - Am **Ende des eigenen Zuges** laufen ab: `Rally`, `Enfeeble`, `Overload`.
   - Am **Ende des nächsten gegnerischen Zuges** laufen ab: `Protect`, `Barrier`-Protect, `Weaken`, `Jam`, `Enhance`, `Evolve`, `Inhibit`, `Sabotage`.
   - `Stasis` endet, sobald die geschützte Karte aktiviert.
   - `Corroded` endet, sobald die betroffene Einheit einmal nicht angegriffen hat (ursprünglicher Attack inkl. permanenter Boni wird wiederhergestellt).
4. **Sieg- & 50-Zug-Limit-Prüfung.**

---

## 5. Exakte Schadensberechnung & Interaktionen

### Normaler Kampfangriff
1. **Effektiver Angriff (`EffectiveAttack`):**
   `EffectivePermBonus = max(0, PermanentBonuses - Subdue)` *(Subdue senkt nur permanente Boni, nie unter `BaseAttack`!)*
   `EffectiveAttack = max(0, BaseAttack + EffectivePermBonus + TempBuffs(Rally) - TempDebuffs(Weaken/Corrosive))`
   *(Bei `EffectiveAttack <= 0`: kein Angriff! `Legion` und `Coalition` heben `0`-Attack nicht an, sondern zählen erst bei `EffectiveAttack > 0` als `ExtraAttackDamage`.)*
2. **Effektiver Schutz (`EffectiveProtection`):**
   `TotalProtection = Armor + Protect + BarrierProtect + StasisProtect`
   `EffectiveProtection = max(0, TotalProtection - Corrosive - Pierce)` *(nie negativ! `Pierce` fügt selbst keinen Bonusschaden hinzu; nur `Rupture` fügt Extraschaden zu.)*
3. **Finaler Angriffsschaden (Variante A, gestützt durch `Enfeeble`/`Protect`/`Coalition`/`Sunder`-Wiki-Regeln):**
   `FinalDamage = max(0, EffectiveAttack + ExtraAttackDamage(Legion/Coalition/Rupture/Venom) + Enfeeble + Mark - EffectiveProtection)`
   *(Bei `Sunder` auf dem Angreifer: keine Extra-Attack-Boni durch `Enfeeble`/`Mark`/`Rupture`/`Venom`/`Coalition`/`Legion`/`Valor`/`Bravery`/`Allegiance`/`Berserk`/`Rally`/`Enrage`.)*

### Skill-Schaden (`Strike`, `Siege`, `Mortar`, `Swipe`, `Counter`) & `Poison`
- **`Strike` / `Counter`:** Ignoriert `Armor`; wird reduziert durch `Absorb` (bei gegnerischen Skills) und `Protect`/`Barrier`/`Stasis` (außer bei `Overload`, wobei **`Absorb` auch `Overload`-Skill-Schaden blockt**); wird verstärkt durch `Enfeeble`.
- **`Swipe`:** Ignoriert `Armor` und `Evade`; wird reduziert durch `Protect`/`Barrier`/`Stasis`; wird verstärkt durch `Enfeeble`.
- **`Poison`:** Ignoriert **alles** (`Armor`, `Protect`, `Barrier`, `Stasis`, `Pierce`, `Enfeeble`).

---

## 6. Offizielle 9-Parameter-Skill-Grammatik & Vollständiger TU-Skill-Katalog (`54 + 1`)

### Die 9-Parameter-Grammatik (`tyrantunleashed.fandom.com/wiki/Skills`)
```text
(TRIGGER) NAME (CARD_ID) (N) (ALL) (S) (S2) (Y) (X) (C)
```
- **`TRIGGER`**: Default (Aktivierung bei `Delay === 0`), `On Play:` (sofort beim Ausspielen, ersetzt Delay-0-Aktivierung), `On Attack:`, `On Death:`, sowie Gegner-exklusiv `On Attacked:`.
- **`CARD_ID`**: Ziel-Karten-ID für `Summon`.
- **`N`**: Anzahl zufälliger Ziele.
- **`ALL`**: Trifft alle gültigen Ziele statt einem zufälligen.
- **`S` / `S2`**: Ziel-Skill (`Enhance S X`, `Evolve S → S2`).
- **`Y`**: Fraktionsfilter (leer = alle; gesetzt = nur Fraktion `Y` + `Progenitor`).
- **`X`**: Wirkstärke oder Ladungen pro Zug (`Evade X`, `Payback X`, `Revenge X`, `Tribute X`).
- **`C`**: Cooldown in Zügen (startet **nur bei erfolgreicher Aktivierung**, z. B. bei `Jam` oder `Flurry`).

### Katalog der 54 offiziellen TU-Gameplay-Skills (+ 1 April-Fools-Skill)

#### A. Aktive Offensiv- & Debuff-Skills (9)
| Skill | Offizielles TU-Verhalten |
| --- | --- |
| **`Enfeeble`** | Inflicts `Enfeeble` auf gegnerisches **Assault** (+`X` Schaden je Schadensinstanz, inkl. `Strike`/`Counter`/`Swipe`, **nicht `Poison`**); stackbar; bis Ende des **eigenen** Zuges. |
| **`Inhibit`** | Zugbeginn auf gegenüberliegendes Assault: blockiert `X` freundliche Skills bis Ende des nächsten gegnerischen Zuges. |
| **`Jam`** | Blockiert Aktivierung und Angriff eines gegnerischen Assaults, das nächsten Zug handeln könnte (blockt nicht passive Skills); mit Cooldown `C` (nur bei Treffer). |
| **`Mortar`** | *(Evolve von `Siege`)*: `X` Schaden an gegnerischer Structure; falls keine Structure vorhanden, **halber (aufgerundeter)** Schaden an gegnerischem Assault. |
| **`Sabotage`** | Zugbeginn auf gegenüberliegendes Assault: reduziert Parameter `X` dessen Aktivierungs-Skills bis Ende des nächsten gegnerischen Zuges (bei `0` schlägt Skill fehl; konterbar durch `Enhance`). |
| **`Siege`** | Fügt zufälliger gegnerischer **Structure** `X` Direktschaden zu. |
| **`Strike`** | Fügt zufälligem gegnerischem **Assault** `X` Direktschaden zu (**nie Commander oder Structure**). |
| **`Sunder`** | *(Evolve von `Weaken`)*: Senkt Attack + verhindert Attack-Zuwachs sowie Zusatzschaden (`Enfeeble`, `Mark`, `Rupture`, `Venom`, `Coalition`, `Legion`, `Valor`, `Bravery`, `Allegiance`, `Berserk`, `Rally`, `Enrage`); blockiert nicht `Flurry`/`Swipe`. |
| **`Weaken`** | Senkt Attack eines gegnerischen Assaults, das nächsten Zug angreifen kann, bis Ende des nächsten gegnerischen Zuges; stackbar. |

#### B. Aktive Support-, Buff- & Utility-Skills (13)
| Skill | Offizielles TU-Verhalten |
| --- | --- |
| **`Enhance`** | Erhöht den `X`-Wert von Skill `S` auf verbündetem Assault bis Ende des nächsten gegnerischen Zuges. |
| **`Enrage`** | Verleiht **einem anderen** verbündeten Assault `Berserk X` für diesen Zug (kein Selbstziel). |
| **`Entrap`** | Verleiht verbündetem Assault `Counter X` bis Ende des nächsten gegnerischen Zuges (Selbstziel möglich). |
| **`Evolve`** | Wandelt Skill `S → S2` auf verbündetem Assault ohne `S2`; übernimmt `Enhance`. **7 Spieler-Paare:** `Leech → Refresh`, `Weaken → Sunder`, `Siege → Mortar`, `Pierce → Rupture`, `Poison → Venom`, `Payback → Revenge`, `Swipe → Drain`. |
| **`Fortify`** | Erhöht permanent Max-HP benachbarter verbündeter Assaults um `X`. |
| **`Heal`** | Heilt verwundetes verbündetes **Assault** unter Max-HP um `X` (**nicht Commander oder Structure**). |
| **`Mend`** | Heilt die beiden direkt benachbarten verbündeten **Assaults** um `X`. |
| **`Mimic`** | Wirkt zufälligen Aktivierungs-Skill eines gegnerischen Assaults mit eigener Stärke `X`; kopiert **nicht** `Enhance`, `Evolve`, `Rush`, `Summon`, `Mimic` sowie `Mend` auf Nicht-Assaults; kann `On Attacked`-Skills ohne Trigger kopieren. |
| **`Overload`** | Macht Skills eines verbündeten Assaults unausweichlich (`Evade`/`Inhibit`) & unreduzierbar (`Protect`/`Barrier`/`Stasis`; **`Absorb` wirkt weiterhin**). Gültige Ziel-Skills: `Enfeeble`, `Jam`, `Siege`, `Mortar`, `Strike`, `Weaken` (plus bei inhibierten Verbündeten `Heal`, `Protect`, `Enrage`, `Rally`). |
| **`Protect`** | Verleiht verbündetem **Assault** **Per-Hit-Schadensreduktion** `X` bis Ende des nächsten gegnerischen Zuges; stackbar; wird bei Treffern **nicht** verbraucht. |
| **`Rally`** | Erhöht Attack eines verbündeten Assaults, das diesen Zug noch agieren kann, für diesen Zug um `X`; stackbar. |
| **`Rush`** | **`Unobtainable`** (nur NPC/Mission/Commander): senkt Delay eines inaktiven verbündeten Assaults um `1`; einmalig außer bei Commander; kann `Valor` triggern. |
| **`Summon`** | Beschwört `CARD_ID` ganz rechts; auf Spielerkarten einmalig; löst kein `Allegiance` aus; erhält `Stasis`; nicht mimicbar. |

#### C. Passive, Reaktive & Defensiv-Skills (19 + 1 Gag-Skill)
| Skill | Offizielles TU-Verhalten |
| --- | --- |
| **`Absorb`** | Schadens-Pool gegen gegnerischen Skill-Schaden pro Zug (blockt auch `Overload`); refresht zu Zugbeginn nach `Evade`. |
| **`Allegiance`** | Reaktiver Ausspiel-Passiv auf Assaults: Wenn eine weitere Karte derselben Fraktion **ausgespielt** wird, permanent `+X Attack` & `+X Max-HP` (erhöht auch aktuelle HP; bei `Sunder` nur HP; **nicht** durch `Summon`). |
| **`Armor`** | Reduziert normalen Angriffsschaden pro Hit um `X`; nur Assaults; wirkt nicht gegen `Strike`, `Swipe`, `Poison`. |
| **`Avenge`** | Bei Tod eines verbündeten Assaults: permanent `+X Attack` & `+X Max-HP` (halber Effekt für nicht-benachbarte); triggert **nach Attack, vor `Swipe`**; nicht wenn Träger im selben „All“-Angriff stirbt. |
| **`Barrier`** | Zu Zugbeginn und nach erlittenem Schaden (nicht `Poison`, aber `Counter` & `Payback`-`Strike`): gibt sich selbst `Protect X` bis Ende des nächsten gegnerischen Zuges. |
| **`Bravery`** | Zu Zugbeginn (nach `On Play`): wenn gegenüberliegendes Assault höheren aktuellen Attack hat, permanent `+X Attack`. |
| **`Corrosive`** | Bei erlittenem Angriff: senkt nach dessen Angriff Attack des Angreifers und reduziert Schutz (wie `Pierce`); endet nach einmaligem Nicht-Angreifen (`Berserk` vor `Corrosive`); höchster Wert überschreibt. |
| **`Counter`** | Nach erlittenem Angriff: fügt Angreifer `X` Schaden zu — auch bei `0` erlittenem Schaden; triggert **VOR `Leech`**. |
| **`Disease`** | Zu Zugbeginn permanent auf gegenüberliegendes Assault: blockiert Heilung & neue Max-HP-Zuwächse 1:1 (baut sich ab; vor `Subdue`); stackbar. |
| **`Evade`** | Ignoriert bis zu `X` gegnerische gezielte Aktivierungs-Skills pro Runde; triggert **VOR `Payback` und `Absorb`**. |
| **`Flying`** | **`Unobtainable` April-Fools-Gag-Skill** (Gilian Shardkeeper). |
| **`Payback`** | Spiegelt gegnerische gezielte Assault-Aktivierungs-Skills (`X` Ladungen/Zug) zusätzlich auf den Anwender zurück; nicht evade-/paybackbar; triggert vor eigenem Tod. |
| **`Poison`** | Modernes TU (defensiv): Bei erlittenem Angriff wird Angreifer vergiftet. Schaden am Zugende (umgeht Schutz & `Enfeeble`), dann Halbierung; stackbar. |
| **`Refresh`** | *(Evolve von `Leech`)*: Heilt sich am eigenen Zugende um `X` (**VOR `Poison`**, unbeeinflusst von `Flurry`). |
| **`Revenge`** | *(Evolve von `Payback`)*: Wie `Payback`, trifft zusätzlich Nachbarn des Anwenders für 1 Ladung. |
| **`Scavenge`** | Bei Tod **irgendeiner** anderen Karte (Freund/Feind, Assault/Structure/Summon): permanent `+X Max-HP` & aktuelle HP. |
| **`Stasis`** | Beim Ausspielen dieser oder einer verbündeten Fraktions-Assault-Karte: erhält `Protect X` bis zur Aktivierung; stackbar; nicht inhibierbar; von `Overload` ignoriert. |
| **`Subdue`** | **Vor erlittenem Angriff (`Before being attacked`)**: reduziert permanent bestehende und künftige permanente Attack-/Max-HP-Boni des Angreifers; stackbar. |
| **`Tribute`** | Verbündete Assault-Skills auf diese Karte wirken zusätzlich auf den Anwender (`X` Ladungen; ignoriert Targeting-/Fraktionsfilter; nicht wieder-tributebar). |
| **`Wall`** | Nur auf **Structures**: fängt direkte Angriffe gegen den eigenen Commander vollständig ab. |

#### D. Angriffs- & Kampf-Modifikatoren (13)
| Skill | Offizielles TU-Verhalten |
| --- | --- |
| **`Berserk`** | Nach verursachtem Angriffsschaden `> 0`: permanent `+X Attack` (vor `Corrosive`). |
| **`Coalition`** | Extra Angriffsschaden `X` pro unterschiedlicher Fraktion unter verbündeten Assaults (inkl. eigener); hebt `0`-Attack nicht an, hilft gegen Armor/Protect. |
| **`Drain`** | *(Evolve von `Swipe`)*: Führt nach Angriff `Swipe` aus und heilt sich um tatsächlich verursachten Gesamtschaden aus Attack + Swipe. |
| **`Flurry`** | Nach Angriff: aktiviert Skills erneut & greift nochmals an; Cooldown `C`; löst Aktionen/On-Hit-Effekte je Angriff aus. |
| **`Hunt`** | Nach Angriff: fügt am weitesten links stehendem gegnerischen Assault separaten, nicht-gezielten Skill-Schaden `X` zu (ignoriert `Armor` & `Evade`). |
| **`Leech`** | Nach verursachtem Angriffsschaden `> 0` gegen einen **gegnerischen Assault** (nicht Commander!): permanent **`+X Max-HP` UND `+X Current-HP`** (auch wenn Schaden `< X`); triggert **NACH `Counter`**. |
| **`Legion`** | Extra Angriffsschaden `X` pro anderem verbündeten Assault derselben Fraktion. |
| **`Mark`** | Nach Angriff auf gegnerisches Assault (auch bei `0` Schaden): permanent `Mark X` → erleidet Extra-Schaden bei jedem weiteren Angriff aller Einheiten; stackbar. |
| **`Pierce`** | Umgeht bis zu `X` Punkte aus `Armor + Protect + Barrier + Stasis` beim Angriffsschaden (kein eigener Bonusschaden). |
| **`Rupture`** | *(Evolve von `Pierce`)*: Reduziert Schutz **und** fügt zusätzlichen Angriffsschaden hinzu. |
| **`Swipe`** | Nach Angriff auf gegnerisches Assault (auch bei `0` Schaden): fügt Nachbarn (L/R) `X` Schaden zu; nach `Avenge`; blockbar durch `Protect`/`Barrier`/`Stasis`, ignoriert `Armor` & `Evade`. |
| **`Valor`** | Bei erster Aktivierung: hat gegenüberliegendes Assault höheren Attack (geprüft zu Zugbeginn vor eigenem `Rally`), permanent `+X Attack`. |
| **`Venom`** | *(Evolve von `Poison`)*: Extra Angriffsschaden `X` gegen vergiftete Gegner + nach Angriffsschaden `Poison X`. |

### Explizite Abgrenzung: Keine offiziellen TU-Skills
- **Aus *Spellstone* (nicht TU):** `Frostbreath`, `Scorch`, `Ward`, `Bolt`, `Barrage`, `Blight`, `Fury`, `Daze`, `Hex`.
- **Aus *War Metal: Tyrant* / anderen CCGs (nicht TU):** `Cleanse`, `Empower`, `Vengeance`, `Taunt`, `Freeze`, `Blitz`, `Nullify`, `Bane`, `Stun`, `Dualstrike`, `Fear`, `Chaos`, `Iceshatter`.

---

## 7. Meta-Game: Level, SP-Kosten, Salvage, Fusion & BGEs

### Max-Level & Upgrade-Kosten in SP (Assaults & Structures; Commander = `2×` SP)
| Rarität | Max-Level | Lv 1→2 | Lv 2→3 | Lv 3→4 | Lv 4→5 | Lv 5→6 | Gesamt-SP |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Common** | 3 | 5 | 15 | – | – | – | **20** |
| **Rare** | 4 | 5 | 15 | 30 | – | – | **50** |
| **Epic** | 6 | 5 | 15 | 30 | 75 | 150 | **275** |
| **Legendary** | 6 | 5 | 15 | 30 | 75 | 150 | **275** |
| **Vindicator** | 6 | 5 | 15 | 30 | 75 | 150 | **275** |

### Salvage-Ertrag beim Zerlegen (SP)
| Rarität | Lv 1 | Lv 2 | Lv 3 | Lv 4 | Lv 5 | Lv 6 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Common** | 1 | 2 | 5 | – | – | – |
| **Rare** | 5 | 10 | 15 | 20 | – | – |
| **Epic** | 20 | 25 | 30 | 40 | 50 | 65 |
| **Legendary** | 40 | 45 | 60 | 75 | 100 | 125 |
| **Vindicator** | 80 | 85 | 100 | 125 | 175 | 250 |

### Zwei Fusions-Arten (Zutaten jeweils auf Max-Level)
1. **Upgrade Fusion:** `2× Single (Max)` → **Dual-Fused** (1 grüner Balken); `2× Dual (Max)` → **Quad-Fused** (2 grüne Balken, erfordert 4 Basiskopien).
2. **Synthesis Fusion:** Kombination aus **2–3 verschiedenen** Max-Level-Karten derselben Fraktion (Rezept) → erschafft eine neue, höherstufige Karte.

### Spielmodi & Battleground Effects (BGEs)
- **Modi:** Kampagne (PvE), Arena (asynchrones PvP), Brawl (Kurz-Events mit `Surge` & rotierenden BGEs), Guild Wars (`Surge`), Raids.
- **BGEs:** Globale Match-Modifikatoren (z. B. *Enhance Strike All*, *Protect All*, *Weaken All*, *Fortification*), die zu Zugbeginn oder passiv eingreifen.

---

## 8. Verbleibende C++-Mikro-Vorbehalte (`TUO sim.cpp`)

Da in der Sandbox kein direkter Rohdatei-Download von `APN-Pucky/tyrant_optimize` (`sim.cpp`, `deck.cpp`) möglich war, sind 4 mikroskopische TUO-Implementierungsdetails nicht C++-zeilenverifiziert — für unsere eigene Engine legen wir sie stattdessen sauber per Spezifikation und Unit-Test fest:
1. **Clamping-Zeile für `Enfeeble` + `Armor`/`Protect`:** Variante A (`max(0, base + extra + enfeeble + mark - effectiveProtection)`) ist stark durch 4 TU-Wiki-Regeln gestützt, die genaue C++-Zeile in `sim.cpp` wurde nicht eingesehen.
2. **Rundung bei `Poison`-Decay (`floor` vs. `ceil`) & `Avenge`-Halbierung:** Das Wiki nennt *„decays by half“*; `Math.floor(p / 2)` (`1 → 0`) verhindert endloses `Poison 1`, ist aber nicht direkt in `sim.cpp` geprüft.
3. **`Summon` + `0-Delay` & TUO PR #86 (*„Fix delay of summoned cards by towers“*):** Ob eine während derselben Aktivierungsphase beschworene `0-Delay`-Einheit noch in derselben Phase angreift, ist auf C++-Ebene nicht geprüft.
4. **Exaktes Deploy-Timing von `Alpha Dominion`:** Dedizierter Slot und Structure-/Siege-Verhalten sind belegt, Sekundärquellen widersprechen sich jedoch beim Start-Deploy (Auto-Deploy in Zug 1 vs. Ausspielen von der Hand).

---

## 9. Konkreter Übernahme-Vorschlag für unser Spiel

### A. Was wir 1:1 aus TU übernehmen (bewährter Kern)
- **4-Phasen-Zug-Pipeline (Upkeep-Modell):**
  1. **Upkeep:** `Delay -1` für bereits liegende eigene Karten (`Delay > 0`) → Start-of-Turn-Effekte.
  2. **Play:** 1 Handkarte ganz rechts ausspielen (gedruckter `Delay`, `On Play:` sofort) → 1 Nachziehen (Handlimit 3, kein Passen/Abwerfen, keine Fatigue).
  3. **Activation:** `Commander` → `Structures (L→R)` → `Assaults (L→R)` (Skills oben → unten, danach Angriff falls `effectiveAttack > 0`).
  4. **End of Turn:** `Refresh` → `Poison`-Schaden → `Poison`-Halbierung (`Math.floor(poison / 2)`) → Ablauf temporärer Effekte (`Rally`/`Enfeeble` am eigenen Zugende; `Protect`/`Weaken`/`Jam` am Ende des nächsten gegnerischen Zuges) → Sieg-/50-Zug-Prüfung.
- **Schadensformel (Variante A):** `effectiveProtection = max(0, armor + protect + barrierProtect + stasisProtect - corrosive - pierce)`, `finalDamage = max(0, effectiveAttack + extraAttackDamage + enfeeble + mark - effectiveProtection)` (`Subdue` kappt nur permanente Boni, nie unter Basiswerte). `Counter` triggert vor `Leech` und auch bei `0` erlittenem Schaden.
- **Structures & `Wall`:** Getrennte hintere Structure-Reihe; normale Structures nur über `Siege`/`Mortar` angreifbar; `Wall` fängt Commander-Angriffe ab.
- **First-Turn-Balance als Modus-Flag (`mode: 'standard' | 'surge'`):** Kein `+1 Delay`-Malus; stattdessen optionaler `Surge`-Start (Verteidiger spielt zuerst) für kompetitive Modi.
- **`Summon`-Schutz:** Per `Summon` beschworene Karten agieren **niemals rückwirkend** in derselben laufenden Aktivierungsphase.
- **Smart-Random Targeting via Seeded PRNG:** Gültige Ziel-Filter (`Heal` nur Verletzte, `Rally` nur noch nicht aktivierte `Delay 0`-Einheiten, `Weaken`/`Jam` nur bald aktive Gegner).

### B. Was wir bewusst modernisieren / entschärfen
- **Deck-Limits (`F2.6`):** Exakt `1 Commander + 10 Karten`, aber **Duplikat-Limit max. 2 Kopien pro Karte** (max. `1` bei `Legendary`) für höhere Deck-Vielfalt.
- **Raritäten (`F3.6`):** **4 Stufen** (`Common`, `Rare`, `Epic`, `Legendary`) statt 6, um späten Power-Creep zu vermeiden; Wildcard-Fraktion (wie `Progenitor`) als Post-MVP-Highlight.
- **Progression (`F4.2`, `F4.4`):** **Kein Energie-System**; Leveln über SP + kostenfreie **Quad-Fusion (`Single → Dual → Quad`, 4 Kopien)** sowie durchgängiges **25 %-Salvage ohne Fusions-Klippe**; *Synthesis Fusion* optional Post-v1.0 (Details in [11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)). Commander sind einzigartig (`Lv 1–10` per SP).
- **BGEs (`F4.5`):** In `BattleConfig.bges` von Tag 1 an als leeres Array vorsehen.
- **Saubere Abgrenzung:** `Alpha Dominions` (Post-MVP als 11. Slot), `Evolve` (Post-Welle-3-Backlog), `Mimic`, `Rush`, `Flying` sowie alle 9 *Spellstone*-Skills und die Eigen-Idee `Cleanse` (bewusst gestrichen laut `F3.3b` / [09-skill-spezifikation.md](./09-skill-spezifikation.md)) sind ausgeschlossen.

### C. Die 3 Design-Weggabelungen (Entschieden am 2026-12-09)
1. **Nachrücken bei Tod (`F2.3`):** **Entschieden — Option 1 (TU-Original):** Sofortiges Nachrücken nach jedem Einzel-Kill (auch mitten in der Angriffsphase).
2. **`Leech`-Variante (`F3.3a`):** **Entschieden — Option B (Klassisches Heal-Leech):** Heilt bei Angriffsschaden `> 0` um `min(X, verursachter Schaden)` bis max. `maxHp` (triggert nach `Counter`).
3. **`Poison`-Trigger (`F3.3b`):** **Entschieden — Option A (Modernes TU, defensiv):** `When attacked` vergiftet Angreifer; Schaden am Zugende (ignoriert Schutz & `Enfeeble`), Decay `Math.floor(poison / 2)`; offensives Gift später als `Venom`.

### D. Gestufte Skill-Roadmap, Content-Gating & 9-Parameter-Datenmodell
- **Zentrale Skill-Freischaltung (`enabledSkills` — entschieden am 2026-12-09):** Alle Skills (Welle 1–3) und dazugehörige Karten werden vollständig im Datenpool designt; zu Spielbeginn sind nur ausgewählte Basis-Skills aktiv. Über die Konfiguration/Steuerung lassen sich Skills jederzeit freischalten — alle Karten, deren Skills komplett aktiv sind, werden automatisch über `isCardUnlocked()` freigeschaltet (siehe [03-fraktionen-und-skills.md](./03-fraktionen-und-skills.md) und [07-technische-architektur.md](./07-technische-architektur.md)).
- **Welle 1 (MVP – exakt 11 Starter-Skills, aktiv zum Launch):** `Strike` (Assaults), `Heal` (Assaults), `Armor`, `Protect` (Per-Hit), `Rally`, `Pierce`, `Leech` *(Heal-Leech)*, `Poison` *(defensiv)*, `Siege`, `Counter`, `Wall`.
- **Welle 2 (12 Ausbau-Skills):** `Enfeeble`, `Weaken`, `Jam`, `Corrosive`, `Berserk`, `Swipe`, `Flurry`, `Valor`, `Legion`, `Evade`, `Mend`, `Fortify` *(ohne `Cleanse`)*.
- **Welle 3 (15 Experten-Skills + `On Play:`/`On Death:`-Trigger):** `Coalition`, `Overload`, `Absorb`, `Barrier`, `Payback`, `Avenge`, `Summon`, `Enhance`, `Inhibit`, `Disease`, `Sabotage`, `Subdue`, `Mark`, `Mortar`, `Venom` *(verbleibende 14 TU-Skills inkl. `Evolve` im Post-Welle-3-Backlog; verbindliche Detail-Semantik in [09-skill-spezifikation.md](./09-skill-spezifikation.md))*.
- **TU-kompatible `SkillDefinition` für `src/engine/types.ts` (verbindlicher Vertrag in [09-skill-spezifikation.md](./09-skill-spezifikation.md) & [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)):**
  ```ts
  interface SkillDefinition {
    id: SkillId;                       // NAME
    trigger?: SkillTrigger;            // TRIGGER ('onActivate' | 'onPlay' | 'onDeath' | 'onAttack' | 'onDamageDealt' | 'onDamaged' | 'onAttacked' | 'onTurnStart' | 'onTurnEnd' | 'passive')
    value?: number;                    // X (Wirkstärke oder Ladungen/Runde)
    targetCount?: number;              // N (Anzahl Ziele, Default 1; bei Overload: Anzahl Ziele)
    all?: boolean;                     // ALL (alle gültigen Ziele)
    factionFilter?: FactionId;         // Y (leer = alle, sonst Fraktion Y + Wildcard 'primordial')
    cooldown?: number;                 // C (Cooldown in Zügen nach erfolgreicher Aktivierung)
    summonCardId?: string;             // CARD_ID (für Summon)
    targetSkillId?: SkillId;           // S (für Enhance / Evolve)
    evolveToSkillId?: SkillId;         // S2 (für Evolve, Post-Welle-3)
  }
  ```
