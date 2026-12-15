[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 09 – Skill-Spezifikation & Engine-Vertrag

Dieses Dokument definiert die verbindliche, lückenlose Engine-Semantik für die 4-Phasen-Zug-Pipeline, sämtliche Edge-Cases sowie alle Skills in **Beastfront** und ordnet sämtliche `54 + 1` verifizierten TU-Skills aus [00-tu-mechanik-referenz.md](./00-tu-mechanik-referenz.md) eindeutig den Release-Wellen zu. Der vollständige TypeScript-Daten- und Event-Vertrag liegt in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md).

---

## 1. Verbindliche Engine-Invarianten & Vollständige Zug-Pipeline

### 1.1 Exakte 4-Phasen-Zug-Pipeline, `initBattle` & `instanceId`-Snapshot

#### Phase 0 – Match-Initialisierung (`initBattle`)
1. Beide Commander starten auf dem Feld (`currentDelay = 0`, `currentHp = maxHp`).
2. **Deterministische PRNG-Reihenfolge:** Erst `player`-Deck mit `shuffleInPlace` mischen und 3 Startkarten ziehen, danach `enemy`-Deck mit `shuffleInPlace` mischen und 3 Startkarten ziehen.
3. `turnNumber = 1`, `playedTurns = 0` je Seite; `activeSide = (config.mode === 'surge') ? 'enemy' : 'player'`.
4. Event `MATCH_STARTED` (`mode`, `startingSide`). Optionale `onMatchStart`-BGEs werden angewendet (`BGE_TRIGGERED`).

#### Aktions-Vorprüfung (`playTurn(state, action)`)
- Bei `state.winner !== null`: Aktion wird abgewiesen.
- **`SURRENDER`:** Beendet das Match sofort (`winner = opponent(action.side)`, `endReason = 'surrender'`), führt **keine** Zugphasen aus und erhöht `playedTurns` **nicht** → `MATCH_ENDED`.
- **`PLAY_CARD`:** Erfordert `action.side === state.activeSide` und gültigen `handIndex` (`hand.length > 0`).
- **`PASS_EMPTY_HAND`:** Ausschließlich legal bei `action.side === state.activeSide` und `activeSide.hand.length === 0` (Verstöße gegen `F2.8` Pflichtzug werden abgewiesen).
- Sowohl `PLAY_CARD` als auch `PASS_EMPTY_HAND` erhöhen `activeSide.playedTurns += 1` und emittieren `TURN_STARTED`.

#### Phase 1 – Upkeep (vor dem Ausspielen, `F2.2`)
1. **Delay-Countdown:** Für alle **bereits auf dem Feld liegenden** eigenen Karten (`structures` L→R, dann `assaults` L→R) mit `currentDelay > 0`: `currentDelay -= 1` (`DELAY_DECREASED`).
2. **Cooldown-Countdown:** Für alle bereits liegenden eigenen Karten mit `skillCooldowns[id] > 0`: dekrementiere um `1` (**auch wenn die Karte `Jammed` ist**).
3. **Passive Ladungs-/Pool-Refreshes (`activeSide`, auch bei `Delay > 0` oder `Jammed`):**
   - `evadeRemaining`, `absorbRemaining` und `reflectRemaining` werden auf ihren effektiven Skillwert (`base + empower - sap`, min. `0`) aufgefrischt.
4. **`Defiance`-Vorabcheck (`activeSide`, zwingend vor BGEs, Play und `Inspire`!):**
   - Für jeden eigenen Assault mit `Defiance` und `!hasEverActivated` und `currentDelay === 0`: existiert `enemyAssaults[mySlot]` mit strikt höherem aktuellem Angriff (`enemyEffectiveAttack > myEffectiveAttack`), setze `defianceEligibleThisTurn = true` (sonst `false`).
5. **Start-of-Turn-Trigger auf dem Feld (`activeSide`, Structures L→R, dann Assaults L→R):**
   - **`Barrier` (Turn-Start):** Wirkt auch bei `currentDelay > 0` oder `Jammed`; verleiht sich selbst `barrierWard` (`expiresAfterTurn = currentTurn + 1`, `STATUS_APPLIED`).
   - **Aktive `onTurnStart`-Skills (`Silence`, `Sap`, `Wither`):** Triggern **nur wenn `currentDelay === 0 && !isSnared`** und direkt gegenüber ein lebender gegnerischer Assault (`enemyAssaults[mySlot]`) steht (`Silence`/`Sap`/`Wither` ignorieren `Evade` und `Reflect`, da sie keine gezielten Aktivierungs-Skills sind).
6. **`onTurnStart`-BGEs (`config.bges`):** Globale Zugbeginn-Modifikatoren werden ausgeführt (`BGE_TRIGGERED`; kein `Reflect`, da kein Assault-Caster).

#### Phase 2 – Play & Draw (`F2.8`)
*(Bei `PASS_EMPTY_HAND` wird Phase 2 vollständig übersprungen.)*
1. Entferne die gewählte Karte aus `activeSide.hand` und füge sie ans **rechte Ende** der passenden Reihe (`assaults` oder `structures`) mit gedrucktem `currentDelay` an (`CARD_PLAYED`).
2. **Sofortige Initialisierung passiver Defensiv-Pools:** Besitzt die Karte `Evade`, `Absorb` oder `Reflect`, werden `evadeRemaining` / `absorbRemaining` / `reflectRemaining` sofort beim Betreten des Feldes gesetzt (aktiv auch bei `Delay > 0`).
3. **`onCardSpawn`-BGEs** greifen auf die neu gelegte Karte (z. B. globale Structure-HP-Boni).
4. **Sonderfall `Delay 0` + `Defiance`:** Hat eine frisch gespielte Karte `currentDelay === 0` und `Defiance`, erfolgt der `Defiance`-Vorabcheck direkt hier (vor Phase 3 / `Inspire`).
5. **`On Play:`-Skills** dieser Karte lösen sofort von oben nach unten aus (und ersetzen für diese Skills die reguläre `onActivate`-Ausführung in Phase 3).
   - *Wichtig:* Per `Summon` beschworene Tokens lösen **keine** `On Play:`-Skills aus (Beschwören ≠ Ausspielen).
6. **Nachziehen:** Ist `activeSide.deck.length > 0` und `activeSide.hand.length < 3`, ziehe die oberste Deckkarte auf die Hand (`CARD_DRAWN`). Bei leerem Deck passiert nichts (keine Fatigue, `F2.7`).
7. **Sofortige Siegprüfung** (falls ein `On Play:`-Skill indirekt das Match beendet).

#### Phase 3 – Activation (`F2.4`, strikte Hierarchie & `instanceId`-Snapshot)
Nach jedem Einzelschritt mit Schadens-/Todfolge wird sofort die Commander-Siegprüfung ausgeführt; bei Commander-Tod bricht die Pipeline sofort ab.
- **3a Commander (`activeSide.commander`):** Emittiert `CARD_ACTIVATION_STARTED` (`zone: 'commander'`), führt alle `onActivate`-Skills von oben nach unten aus.
- **3b Structures (`instanceId`-Snapshot L→R):**
  - Erzeuge zu Beginn von 3b einen unveränderlichen Snapshot `structureIds = activeSide.structures.map(c => c.instanceId)`.
  - Für jede `id` in `structureIds`: suche die Karte im aktuellen Feld; überspringe, wenn `!card || card.currentHp <= 0 || card.currentDelay > 0 || isSnared(card) || card.summonedThisTurn`.
  - Setze `card.hasActivatedThisTurn = true`, `card.hasEverActivated = true`, emittiere `CARD_ACTIVATION_STARTED`, führe alle `onActivate`-Skills oben → unten aus.
- **3c Assaults (`instanceId`-Snapshot L→R):**
  - Erzeuge zu Beginn von 3c einen unveränderlichen Snapshot `assaultIds = activeSide.assaults.map(c => c.instanceId)`.
  - *Warum zwingend Snapshot?* Stirbt Assault `A0` (Index `0`) durch gegnerisches `Counter`, rückt `A1` sofort auf Index `0` nach (`F2.3`). Eine naive Index-Schleife `i++` würde `A1` komplett überspringen; der `instanceId`-Snapshot garantiert, dass `A1` regulär aktiviert. Gleichzeitig verhindert `!summonedThisTurn` (und die fehlende Aufnahme im Snapshot), dass per `Summon` beschworene Tokens noch rückwirkend in derselben Phase handeln.
  - Für jede `id` in `assaultIds`:
    1. Prüfe `alive && currentDelay === 0 && !isSnared(card) && !card.summonedThisTurn`.
    2. Setze `card.hasActivatedThisTurn = true` **vor** Ausführung der Skills (garantiert u. a., dass `Inspire`/`Unleash`/`Empower` den ausführenden Assault nicht selbst anvisieren können!).
    3. **`Defiance`-Auslösung (nur bei `!card.hasEverActivated`):** War `defianceEligibleThisTurn === true`, erhält der Assault permanent `permanentAttackBonus += X` (`STAT_CHANGED`). Danach `card.hasEverActivated = true`.
    4. Emittiere `CARD_ACTIVATION_STARTED` (`zone: 'assault'`).
    5. **(i) Activation-Skills (oben → unten):** Werden der Reihe nach ausgeführt. Wird der Assault währenddessen getötet (z. B. via `Reflect`-`Strike`), werden verbleibende Skills, Angriff und `Frenzy` sofort abgebrochen. *(Wird `Snare` via `Reflect` gespiegelt, greift gemäß `F9.1` der verzögerte Lock erst in Zug `T + 2`; Zug `T` läuft noch zu Ende.)*
    6. **(ii) Normaler Angriff** (nur wenn Assault noch lebt, nicht gejammt und `effectiveAttack > 0`).
    7. **(iii) Reaktionen & `Frenzy`:** Nach vollständiger Abwicklung von (i)–(iii) (inkl. eventuellem 2. Durchlauf durch `Frenzy`) folgt erst die nächste `id` im Snapshot.

#### Phase 4 – End of Turn
1. **`Refresh` (`activeSide`, L→R, Post-Welle-3):** Heilt um `Math.min(X, maxHp - currentHp)` (abzüglich `Wither`) **vor** `Poison`; wird durch `Frenzy` nicht verdoppelt.
2. **`Poison`-Tick (`activeSide`, `instanceId`-Snapshot L→R über `activeSide.assaults`):**
   - Nur vergiftete Karten der **aktiven Seite** ticken an ihrem eigenen Zugende (`poison > 0`).
   - Fügt `poison` Schaden zu — **ignoriert `Armor`, `Ward`, `Barrier`, `Stasis`, `Absorb`, `Pierce` und `Enfeeble`**, triggert **kein `Barrier`**.
   - Danach Zerfall: `newPoison = Math.floor(poison / 2)` (`1 → 0`), Event `POISON_TICKED`.
   - Bei `currentHp <= 0`: sofortige atomare Death-Resolution.
3. **`Acid`-Abbau (`activeSide.assaults`):** Für jeden lebenden Assault von `activeSide` mit `acidDebuff > 0 && !card.hasAttackedThisTurn` wird `acidDebuff = 0` gesetzt (`STATUS_EXPIRED`).
4. **Ablauf zeitbegrenzter Effekte (BEIDE Seiten: `player` & `enemy`):**
   - Entferne alle `TimedModifier`-Einträge sowie `snaredWindow` / `unleashUntilTurn` / `silence`-Einträge mit `expiresAfterTurn <= state.turnNumber` (`STATUS_EXPIRED`). *(Eine Karte gilt in Phase 3 als gejammt genau dann, wenn `snaredWindow !== null && state.turnNumber >= snaredWindow.startsOnTurn && state.turnNumber <= snaredWindow.expiresAfterTurn`.)*
5. **Zug-Flags zurücksetzen (`activeSide`):** `hasActivatedThisTurn = false`, `hasAttackedThisTurn = false`, `summonedThisTurn = false`, `defianceEligibleThisTurn = false`.
6. **`onTurnEnd`-BGEs (`config.bges`)** ausführen (`BGE_TRIGGERED`).
7. **Sieg- & 50-Zug-Limit-Prüfung:**
   - Zuerst Commander-Siegprüfung (`currentHp <= 0` → `commander_defeated` hat Vorrang vor Stalemate, auch in Zug 50!).
   - Leben noch beide Commander und gilt `state.turnNumber >= state.config.maxTurns` (Default `50`): Match endet mit `endReason = 'stalemate_limit'` und `winner = (config.stalemateRule === 'draw') ? 'draw' : 'enemy'` (`MATCH_ENDED`).
   - Andernfalls: `TURN_ENDED`, `state.turnNumber += 1`, `state.activeSide = opponent(state.activeSide)`.

#### Atomare Death-Resolution (bei jedem Einzel- oder `ALL`-Kill)
Wenn eine einzelne atomare Schadensquelle (Angriff, `Strike`, `Strike All`, `Raze`, `Barrage`, `Counter`, `Cleave`, `Poison`-Tick) 1 oder mehrere Karten auf `currentHp <= 0` senkt:
1. Sammle alle durch diese Aktion gestorbenen Karten inkl. ihrer **Pre-Compaction-`slotIndex`-Position** (L→R).
2. Emittiere `CARD_DESTROYED` je gestorbener Karte.
3. Führe `On Death:`-Skills der gestorbenen Karte(n) L→R aus (z. B. `vf_13` *On Death: Poison All* trifft alle noch lebenden gegnerischen Assaults).
4. Löse **`Vengeance`** auf allen **überlebenden** verbündeten Assaults jeder gestorbenen verbündeten Assault-Karte aus — **Nachbarschaft (`Math.abs(allyIndex - deadSlotIndex) === 1`) wird zwingend anhand der Pre-Compaction-Indizes ermittelt!** Karten, die im selben atomaren `ALL`-Skill sterben, lösen kein `Vengeance` aus und können sich nicht selbst retten.
   - Nachbarn erhalten `+X Attack` & `+X Max-HP & +X Current-HP` (nach `Wither`/`Cripple`); nicht-benachbarte erhalten `Math.floor(X / 2)`.
5. Entferne alle toten Karten aus `assaults` bzw. `structures` und rücke verbleibende Karten sofort nach links auf (`FIELD_COMPACTED` je betroffener Zone).
6. **Sofortige Commander-Siegprüfung:** Ist ein Commander `<= 0 HP` → Zug-Pipeline sofort beenden (`MATCH_ENDED`).

---

### 1.2 Exakte Status-Dauer (`expiresAfterTurn`) & Cooldown-Semantik

Jede zeitbegrenzte Status-Instanz speichert den globalen Zugindex `expiresAfterTurn` und wird in Phase 4 entfernt, sobald `expiresAfterTurn <= state.turnNumber`:

| Status / Auslöser | `expiresAfterTurn` (bei aktuellem Zug `T`) | Semantik / Grund |
| --- | :---: | --- |
| `Inspire`, `Unleash`, Standard-`Enfeeble` | `T` | Wirkt nur für den restlichen eigenen Zug `T`. |
| Standard-`Ward`, `Weaken`, `Snare`, `Empower`, `Silence`, `Sap` | `T + 1` | Wirkt bis Ende des nächsten gegnerischen Zuges `T + 1`. |
| Start-of-Turn-`Barrier` (eigener Zug `T`) | `T + 1` | Schützt bis Ende des nächsten gegnerischen Zuges `T + 1`. |
| **Defensives `Barrier` (während Gegnerzug `T`)** | **`T`** | Schützt für den Rest von Gegnerzug `T` (gegen `Cleave`, `Frenzy`, weitere Assaults) und verfällt am Ende von `T` — **verhindert doppeltes Aufstapeln mit dem eigenen Start-of-Turn-`Barrier` in Zug `T + 1`!** |
| **`Reflect`-`Enfeeble` (gespiegelt in Caster-Zug `T`)** | **`T + 1`** | Wirkt für `Counter` in Zug `T` **und** den folgenden Gegnerzug `T + 1` (exakt 1 Gegnerzug). |
| **`Reflect`-`Weaken` (gespiegelt in Caster-Zug `T`)** | **`T`** | Schwächt sofort den unmittelbar bevorstehenden Angriff des Casters in Zug `T` (exakt 1 Angriff; verhindert 2-Zug-Doppel-Debuff). |
| **`Reflect`-`Snare` (gespiegelt in Caster-Zug `T`)** | **`startsOnTurn = T + 2`, `expiresAfterTurn = T + 2`** *(F9.1)* | **Entschieden (`F9.1` Option B):** Angreifer beendet laufenden Zug `T` regulär (inkl. Angriff/`Frenzy`) und ist erst in seinem nächsten eigenen Zug `T + 2` gejammt. |
| `Acid` | *(Flag-basiert)* | Höchster Wert überschreibt (`Math.max(old, X)`). Endet am Ende eines eigenen Zuges mit `!hasAttackedThisTurn`. |
| `Stasis` *(Backlog)* | *(Event-basiert)* | Endet, sobald die geschützte Karte aktiviert. |
| `Poison` | *(Decay)* | Stackbar; am eigenen Zugende Schaden + `Math.floor(poison / 2)`. |
| `Wither`, `Cripple`, `Curse` | Permanent | Bleiben dauerhaft auf der Instanz (`Wither` baut sich 1:1 bei blockierter Heilung/Max-HP ab). |

**Cooldown-Semantik (`Snare C`, `Frenzy C`):**
- Bei erfolgreicher Auslösung wird `skillCooldowns[id] = C` gesetzt (bei `Snare`: auch wenn das Ziel mit `Evade` ausgewichen ist; **nicht**, wenn kein gültiges Ziel vorhanden war).
- In jedem folgenden eigenen Upkeep (Phase 1.2) sinkt `skillCooldowns[id]` um `1` (auch wenn `Jammed`).
- `C = 2` bedeutet daher exakt: **löst jeden 2. eigenen Zug aus** (Zug 1 aktiv → `cd = 2`, Zug 3 Upkeep `2 → 1` pausiert, Zug 5 Upkeep `1 → 0` wieder aktiv).

---

### 1.3 Exakte Schadens-, `0-Attack`- vs. `0-Damage`- & Reaktions-Pipeline

#### Schadensformeln (Variante A, vollständig konsistent)
- **Netto-Permanenter Angriffsbonus (`Cripple` senkt nie unter `baseAttack`!):**
  `effectivePermAttackBonus = Math.max(0, permanentAttackBonus - crippleAttackPenalty)`
- **Effektiver Angriff (`effectiveAttack`):**
  `effectiveAttack = Math.max(0, baseAttack + effectivePermAttackBonus + sum(inspire) - sum(weaken) - acidDebuff)`
- **Zusatz-Angriffsschaden (`extraAttackDamage`, zählt NUR bei `effectiveAttack > 0`!):**
  `extraAttackDamage = legionBonus + coalitionBonus + (defender.statuses.poison > 0 ? venomValue : 0)`
  - *Hinweis `Harmony` + `Urgeister` (`primordial`):* `primordial` zählt in `Harmony` als **1 eigene Fraktion** (nicht als 5 Fraktionen); mehrere `primordial`-Assaults zählen zusammen als 1 Fraktion.
  - *Hinweis `Pack` + `Urgeister` (`primordial`):* Jede andere verbündete Assault-Karte mit `ally.faction === caster.faction || ally.faction === 'primordial'` zählt für `Pack`.
- **Effektiver Schutz (`effectiveProtection`):**
  `totalProtection = armor + sum(ward) + sum(barrierWard) + stasisProtect`
  `effectiveProtection = Math.max(0, totalProtection - acidDebuff - pierce)`
  *(Bei Skill-Schaden gilt `armor = 0, pierce = 0`; bei `Unleash` gilt `effectiveProtection = 0`, jedoch wirkt `Absorb` weiterhin!)*
- **Finaler Angriffsschaden (`finalDamage`):**
  `finalDamage = Math.max(0, effectiveAttack + extraAttackDamage + sum(enfeeble) + curseBonus - effectiveProtection)`

#### Klare Abgrenzung: `0-Attack` vs. `0-Damage`

| Fall | Bedingung | Findet Angriff statt? | Trigger, die AUSLÖSEN | Trigger, die NICHT auslösen |
| --- | --- | :---: | --- | --- |
| **`0-Attack`** | `effectiveAttack <= 0` | **Nein** (`hasAttackedThisTurn = false` → `Acid` baut sich am Zugende ab) | Nur Phase-3c(i)-Activation-Skills (z. B. `Strike`, `Heal`) | `ATTACK_DECLARED`, `Cripple`, `Counter`, `Barrier`, `Poison`, `Acid`, `Feast`, `Berserk`, `Venom`, `Cleave`, `Curse`, `Frenzy` |
| **`0-Damage`** | `effectiveAttack > 0`, `finalDamage === 0` | **Ja** (`hasAttackedThisTurn = true`) | `ATTACK_DECLARED`, `DAMAGE_DEALT (0)`, `Cripple`, `Counter`, defensives `Poison`, `Acid` *(`F9.2`)*, `Cleave`, `Curse`, `Frenzy` | `Barrier` (reaktiv), `Feast`, `Berserk`, `Venom`-Giftapplikation |

#### Exakte 9-Schritt-Angriffs- & Reaktions-Pipeline (bei `effectiveAttack > 0`)
**Vorbereitung (Pre-Attack-Snapshot):**
- Ziel bestimmen: `enemyAssaults[mySlot]` → falls leer, linkeste lebende gegnerische `Wall`-Structure (`enemyStructures.find(s => s.currentHp > 0 && hasWall(s))`) → falls keine `Wall`, gegnerischer Commander.
- Ist das Ziel ein **gegnerischer Assault** auf `targetSlot`, sichere **vor** der Schadensberechnung die Nachbar-IDs `leftNeighborId = enemyAssaults[targetSlot - 1]?.instanceId` und `rightNeighborId = enemyAssaults[targetSlot + 1]?.instanceId` (garantiert, dass `Cleave` nach `Vengeance` + `FIELD_COMPACTED` exakt die echten Nachbarn trifft und niemanden durch Nachrücken überspringt!).

1. **`Cripple` (*Before being attacked*):** Besitzt der Verteidiger `Cripple X`, wird `crippleAttackPenalty += X` und `crippleHpPenalty += X` auf dem Angreifer addiert (`STAT_CHANGED`). Sinkt dadurch `effectiveMaxHp = baseMaxHp + Math.max(0, permanentMaxHpBonus - crippleHpPenalty)`, wird `currentHp = Math.min(currentHp, effectiveMaxHp)`. **Wichtig:** Da `Cripple` vor Schritt 2 greift, sinkt `effectiveAttack` bereits für diesen laufenden Angriff! *(Fällt `effectiveAttack` erst durch `Cripple` nicht unter `baseAttack`, bleibt er `> 0`, da `Cripple` nur permanente Boni reduziert.)*
2. **Schadensberechnung & Abzug:** Emittiere `ATTACK_DECLARED` (`redirectedByWall: boolean`), ziehe `finalDamage` vom Ziel ab, emittiere `DAMAGE_DEALT` (`cause: 'attack'`), setze `attacker.hasAttackedThisTurn = true`.
   - Fällt Ziel auf `currentHp <= 0`: sofortige **atomare Death-Resolution** (`CARD_DESTROYED` → `On Death` → **`Vengeance` vor `Cleave`!** → `FIELD_COMPACTED` → Commander-Siegprüfung).
3. **`Counter`:** Besitzt der Verteidiger `Counter X` (wirkt auch, wenn der Verteidiger gerade in Schritt 2 starb und auch bei `finalDamage === 0`!):
   - Fügt dem Angreifer Skill-Schaden `raw = X + attacker.enfeeble` zu — ignoriert `Armor`, wird reduziert durch `Ward`/`Barrier`/`Absorb` (nach `Acid`), emittiert `DAMAGE_DEALT` (`cause: 'counter'`).
   - Triggert **vor `Feast`**! Stirbt der Angreifer an `Counter`, sofortige Death-Resolution; alle weiteren Angreifer-Schritte (6, 8, 9) entfallen!
4. **Defensives `Barrier` (Verteidiger):** Lebt der Verteidiger noch und gilt `finalDamage > 0`, verleiht `Barrier X` sich selbst `barrierWard` (`expiresAfterTurn = currentTurn`, `STATUS_APPLIED`).
5. **Defensives `Poison` (Verteidiger — Assault ODER `Wall`-Structure wie `hh_03`):** Lebt der Angreifer noch, erhält er `poison += X` (`STATUS_APPLIED`, auch bei `finalDamage === 0` und auch wenn der Verteidiger in Schritt 2 starb).
6. **On-Damage-Dealt-Trigger des Angreifers (nur wenn `finalDamage > 0` und Angreifer lebt):**
   - **Klassisches Heal-`Feast X` (`F3.3a`):** **Nur wenn das Ziel ein gegnerischer Assault war** (niemals gegen Commander oder `Wall`-Structure!). Berechnet `attemptedHeal = Math.min(X, finalDamage, attacker.maxHp - attacker.currentHp)`, reduziert um `attacker.witherPool` (1:1), heilt Rest (`HEAL_APPLIED`, `cause: 'feast'`).
   - **`Berserk X`:** Triggert gegen Assault, `Wall`-Structure **und** Commander (**vor `Acid`**!): `attacker.permanentAttackBonus += X` (netto abgefangen durch ggf. vorhandenes `Cripple`; `STAT_CHANGED`).
   - **`Venom X` (Giftapplikation):** Nur wenn Ziel ein noch lebender gegnerischer Assault ist: `defender.poison += X` (`STATUS_APPLIED`).
7. **`Acid X` (Verteidiger):** Lebt der Angreifer noch, setzt `attacker.acidDebuff = Math.max(attacker.acidDebuff, X)` (`STATUS_APPLIED` — triggert gemäß `F9.2` bei jedem Angriff mit `effectiveAttack > 0`, auch bei `finalDamage === 0`).
8. **Nach-Angriffs-Trigger des Angreifers gegen Assaults (nur wenn Ziel ein Assault war — NICHT gegen Commander oder `Wall`! — und Angreifer noch lebt; auch bei `finalDamage === 0`):**
   - **`Cleave X`:** Fügt den vorab gesicherten Nachbarn `leftNeighborId` und `rightNeighborId` (sofern jeweils noch lebend, L→R) Skill-Schaden `raw = X + neighbor.enfeeble` zu (ignoriert `Armor` & `Evade`; reduziert durch `Ward`/`Barrier`/`Absorb`; `DAMAGE_DEALT`, `cause: 'cleave'`). Sterben 1 oder 2 Nachbarn, erfolgt eine gebündelte atomare Death-Resolution.
   - **`Curse X`:** Lebt das ursprüngliche Ziel-Assault noch, erhält es permanent `curseBonus += X` (`STATUS_APPLIED`).
9. **`Frenzy C`:** Lebt der Angreifer noch, ist nicht gejammt, hat angegriffen (`effectiveAttack > 0`) und steht `skillCooldowns['Frenzy'] === 0`: setze `skillCooldowns['Frenzy'] = C` und führe exakt einen zweiten Zyklus **(i) Activation-Skills → (ii) Angriff → (iii) Reaktionen (ohne erneutes `Frenzy`, `Defiance` oder bereits verbrauchtes `Summon`)** aus.

---

### 1.4 Ziel-, Structure-, `Wall`- & Targeted-Skill-Pipeline (`Silence` / `Evade` / `Reflect` / `Absorb` / `Unleash`)

#### Exakte Targeted-Skill-Auflösung (für alle `onActivate`- & `onPlay`-Skills)
1. **Effektive Wirkstärke:** Für numerische `X`-Skills gilt `effectiveValue = Math.max(0, baseValue + sum(caster.empower[skill.id]) - sum(caster.sap))`. Fällt ein numerischer Skill auf `0`, schlägt er fehl (kein Event, kein `Evade`/`Reflect`-Verbrauch). (`Snare` und `Unleash` haben keinen numerischen `X`-Wert und sind nicht durch `Sap` auf `0` reduzierbar.)
2. **Smart-Random Zielwahl (Seeded PRNG):** Ermittle alle gültigen Ziele (inkl. `factionFilter`: `target.faction === Y || target.faction === 'primordial'`). Bei `0` gültigen Zielen verpufft der Skill (kein `SKILL_ACTIVATED`, kein Cooldown-Start). Wähle bei `all: true` alle Ziele L→R, sonst bis zu `targetCount` (`N`, Default `1`) unterschiedliche Ziele ohne Zurücklegen. Starte ggf. `cooldown` jetzt. Emittiere `SKILL_ACTIVATED`.
3. **Auflösung je Ziel (L→R bzw. in Auswahlreihenfolge):**
   - **Unleash-Prüfung:** Ist `caster.statuses.unleashUntilTurn >= state.turnNumber` und ist der Skill overloadbar (`Strike`, `Raze`, `Barrage`, `Enfeeble`, `Weaken`, `Snare`, sowie verbündete Buffs/Heals auf ein inhibiertes Ziel), gilt `isOverloaded = true`.
   - **3a. Freundliches `Silence`** (nur bei freundlichen Support-Skills auf verbündeten Assault): Hat das Ziel `silence`-Ladungen `> 0` und `!isOverloaded`, verbrauche 1 Ladung und blockiere den Skill (`SKILL_NEGATED`). Bei `isOverloaded` wird `Silence` umgangen (ohne Ladungsverbrauch).
   - **3b. Gegnerisches `Evade`** (bei gegnerischen gezielten `onActivate`/`onPlay`-Skills: `Strike`, `Enfeeble`, `Weaken`, `Snare` und `Barrage`-Fallback auf Assaults sowie **`Raze` und `Barrage` auf Structures** — z. B. `ib_11` — auch bei `ALL`! Nicht bei `Cleave`, `Counter`, `Poison`, `Silence`/`Sap`/`Wither`): Hat das Ziel `evadeRemaining > 0` und `!isOverloaded`, dekrementiere `evadeRemaining -= 1` und ignoriere den Skill komplett (**vor `Reflect` und `Absorb`!**; `SKILL_NEGATED`).
   - **3c. Gegnerisches `Reflect`** (nur wenn `caster.type === 'assault'` — niemals bei Commander, Structure oder BGE! — und Skill ein gegnerischer gezielter `onActivate`/`onPlay`-Skill ist und nicht selbst bereits eine `Reflect`-Spiegelung darstellt):
     - Hat das Ziel `reflectRemaining > 0`, dekrementiere `reflectRemaining -= 1` und merke die Spiegelung auf `caster` vor (**auch wenn `isOverloaded` und auch wenn der eingehende Skill das Ziel tötet!**).
     - Gespiegelte Skills sind nicht erneut evade- oder paybackbar (`SKILL_REFLECTED`).
   - **3d. Effekt-Ausführung (Schaden / Debuff / Buff / Heal):**
     - **Skill-Schaden (`Strike`, `Raze`, `Barrage`):**
       1. `raw = effectiveValue + (target.type === 'assault' ? sum(target.enfeeble) : 0)`
       2. `prot = isOverloaded ? 0 : Math.max(0, sum(target.ward) + sum(target.barrierWard) + target.stasisProtect - target.acidDebuff)`
       3. `afterProt = Math.max(0, raw - prot)`
       4. **`Absorb`** (blockt **auch `Unleash`-Skill-Schaden**, nach `Ward`!): `absorbed = Math.min(target.absorbRemaining, afterProt)`; `target.absorbRemaining -= absorbed`; `finalDamage = afterProt - absorbed`.
       5. Ziehe `finalDamage` ab (`DAMAGE_DEALT`, `cause: 'skill'`, mit `blockedByWard`, `blockedByAbsorb`).
       6. Bei `finalDamage > 0` und lebendem Ziel mit `Barrier`: defensives `Barrier` (`expiresAfterTurn = currentTurn`).
     - **Heilung / Max-HP-Buff (`Heal`, `Mend`, `Fortify`, `Vengeance`):**
       - **`Wither` greift immer vor `Cripple`!** `Wither` absorbiert Heilung und neue Max-HP-Zuwächse 1:1 (reduziert `witherPool`). Bei `Fortify`/`Vengeance` wird der verbleibende Max-HP-Zuwachs auf `permanentMaxHpBonus` addiert, wobei `effectiveMaxHp = baseMaxHp + Math.max(0, permanentMaxHpBonus - crippleHpPenalty)` gilt (und `currentHp` um den netto gewonnenen Max-HP-Betrag steigt).
   - **3e. Vorgemerktes `Reflect` auslösen** (sofern `caster` noch lebt) → danach atomare Death-Resolution (bei `ALL`-Skills gesammelt nach Verarbeitung aller Ziele dieses `ALL`-Skills!).

#### Verbindliche Ziel-, Selbstziel-, Structure- & `Wall`-Regeln
- **Nur-Assault-Skills:** `Strike`, `Heal`, `Ward`, `Inspire`, `Enfeeble`, `Weaken`, `Snare`, `Empower`, `Unleash`, `Mend`, `Fortify` treffen **ausschließlich Assaults** (nie Commander, nie Structures).
- **Selbstziel-Regeln:**
  - `Heal`, `Ward`: Selbstziel **erlaubt** (wenn Caster ein Assault ist).
  - `Inspire`, `Empower` (für `onActivate`-Skills), `Unleash`: Selbstziel **ausgeschlossen** (`target.instanceId !== caster.instanceId`, zudem durch `hasActivatedThisTurn = true` bei Start von Phase 3c abgesichert).
  - `Mend`, `Fortify`: Ausschließlich direkt benachbarte verbündete **Assaults** (`mySlot - 1`, `mySlot + 1`), niemals Selbstziel und niemals auf Structures in der hinteren Reihe.
- **Smart-Target-Filter:**
  - `Heal`: `hp < maxHp` (ignoriert volle Einheiten).
  - `Inspire`: `delay === 0 && !hasActivatedThisTurn && !isSnared` (darf auf `0`-Attack-Einheiten wirken, um `Weaken` auszugleichen).
  - `Weaken`: `delay <= 1 && !isJammedForNextTurn && effectiveAttack > 0`.
  - `Snare`: `delay <= 1 && !isJammedForNextTurn && (effectiveAttack > 0 || hasActiveOnActivateSkill)`.
  - `Empower [S]`: Verbündete Assaults mit Skill `S` (falls `S` ein `onActivate`-Skill ist: zusätzlich `delay === 0 && !hasActivatedThisTurn && !isSnared`).
  - `Unleash [N]`: Verbündete Assaults mit `delay === 0 && !hasActivatedThisTurn && !isSnared && !isOverloaded` und mindestens einem overloadbaren aktiven Skill.
- **`Armor`:** Exklusiv auf Assaults (niemals auf Structures/`Wall`).
- **`Wall` (exklusiv auf Structures):**
  - Sofort aktiv ab Ausspielen (**auch bei `currentDelay > 0`**).
  - Bei mehreren lebenden `Wall`-Structures fängt stets die **am weitesten links stehende lebende `Wall`** den Commander-Angriff ab (`ATTACK_DECLARED` mit `redirectedByWall: true`).
  - Lenkt **nur** direkte Assault-Angriffe gegen den Commander um — **nicht** `Strike`, `Raze` oder `Barrage` (`Raze`/`Barrage` treffen alle gegnerischen Structures gleichberechtigt zufällig).
  - Gegen eine `Wall`-Structure lösen `Feast`, `Cleave` und `Curse` **nicht** aus; `Berserk` sowie defensive `onAttacked`-Skills auf der `Wall` selbst (z. B. `Poison` auf `hh_03`) lösen hingegen regulär aus.
- **`Summon`:** Einmalig je Karteninstanz (`summonUsed = true`, auch bei `Frenzy` nicht wiederholt). Beschwört Token ganz rechts (mit `fusionTier` des Beschwörers gemäß `F10.1`, gedrucktem `Delay` und `summonedThisTurn = true`, gedeckelt bei max. `10` eigenen Assaults gemäß `F2.9`; handelt niemals rückwirkend in derselben Phase; löst kein `On Play:` aus; löst bei eigenem Tod regulär `Vengeance` aus).
- **BGE-Hook-Zeitpunkte (`BattleConfig.bges[]`):**
  1. `onMatchStart` / `onCardSpawn` (beim Matchstart bzw. nach Ausspielen/Beschwören vor `On Play`).
  2. `onTurnStart` (Phase 1.6, nach Refreshes & `Defiance`-Check, vor Phase 2 Play).
  3. `onTurnEnd` (Phase 4.6, nach `Poison` & Status-Ablauf, vor Sieg-/50-Zug-Check).

---

## 2. Detail-Spezifikation der 11 Welle-1-Starter-Skills

*(Alle Event-Namen sind 1:1 mit dem kanonischen `BattleEvent`-Vertrag in [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md) abgeglichen.)*

| Skill | Trigger & Zielwahl | Exakte Engine-Regel & Grenzfälle | Primäre `BattleEvent`s | Pflicht-Testfälle (Vitest) |
| --- | --- | --- | --- | --- |
| **`Strike X`** | `onActivate`, zufälliger gegnerischer Assault (oder `ALL`) | `raw = X + enfeeble`, `final = Math.max(0, raw - ward)` (abzüglich `Absorb` in Welle 3). Ignoriert `Armor`. Bei Tod sofort `CARD_DESTROYED` + `FIELD_COMPACTED`. | `SKILL_ACTIVATED`, `DAMAGE_DEALT` (`cause: 'skill'`), ggf. `CARD_DESTROYED`, `FIELD_COMPACTED` | Ignoriert `Armor`; trifft nie Commander/Structure; triggert sofortiges Nachrücken |
| **`Heal X`** | `onActivate`, zufälliger verwundeter verbündeter Assault (`hp < maxHp`, Selbstziel erlaubt) | `heal = Math.min(X, target.maxHp - target.hp)` (abzüglich `Wither` in Welle 3). Überheilt nie. Ohne gültiges Ziel verpufft der Skill ohne Event. | `SKILL_ACTIVATED`, `HEAL_APPLIED` (`cause: 'heal'`) | Überheilt nie über `maxHp`; ignoriert volle Einheiten, Commander & Structures |
| **`Armor X`** | `passive` / `onDamaged`, Träger selbst (nur Assault) | Addiert `X` zu `armor` gegen **normale Angriffe**. Wirkt nicht gegen `Strike`, `Raze`, `Barrage`, `Cleave`, `Counter` oder `Poison`. Reduzierbar durch `Pierce` & `Acid`. | *(im `DAMAGE_DEALT`-Breakdown: `blockedByArmor`)* | Reduziert Angriffsschaden; schützt nicht gegen `Strike`/`Poison`/`Counter`; durch `Pierce` umgangen |
| **`Ward X`** | `onActivate`, zufälliger verbündeter Assault (oder `ALL`, Selbstziel erlaubt) | Verleiht **Per-Hit-Reduktion** `X` bis `expiresAfterTurn = currentTurn + 1`. Stackbar. Wird bei Treffern **nicht verbraucht**. | `SKILL_ACTIVATED`, `STATUS_APPLIED` (`status: 'ward'`) | Stackt mit `Armor` und sich selbst; schützt gegen `Strike`, `Counter` & Angriff; hält bis Ende Gegnerzug |
| **`Inspire X`** | `onActivate`, zufälliger anderer verbündeter Assault mit `delay === 0 && !hasActivatedThisTurn && !isSnared` | Erhöht `inspire` um `X` bis `expiresAfterTurn = currentTurn`. Kein Selbstziel; ignoriert `delay > 0` und bereits aktivierte Assaults links. | `SKILL_ACTIVATED`, `STATUS_APPLIED` (`status: 'inspire'`) | Kein Selbstziel; ignoriert `delay > 0` & bereits aktivierte Assaults; verfällt am eigenen Zugende |
| **`Pierce X`** | `onAttack`, aktueller Angreifer | Zieht bis zu `X` von `totalProtection` ab (`Math.max(0, totalProt - acid - X)`). Überschuss erzeugt keinen Bonusschaden. | *(im `DAMAGE_DEALT`-Breakdown: `pierced`)* | Umgeht `Armor + Ward`; Überschuss erzeugt keinen Zusatzschaden |
| **`Feast X`** *(Option B)* | `onDamageDealt`, nur gegen **gegnerische Assaults**, nach `Counter` | Wenn `finalDamage > 0` und Angreifer überlebt `Counter`: heilt Angreifer um `Math.min(X, finalDamage, maxHp - hp)` (abzüglich `Wither`). Nie gegen Commander oder `Wall`-Structure! | `HEAL_APPLIED` (`cause: 'feast'`) | Heilt nie über `maxHp`; nicht gegen Commander/`Wall`; löst nicht aus wenn Angreifer an `Counter` stirbt |
| **`Poison X`** *(Option A)* | `onAttacked` (defensiv auf **Assault oder `Wall`-Structure**), bei `effectiveAttack > 0` | Vergiftet lebenden Angreifer um `+X` (stackt). Schaden am Zugende des Vergifteten (ignoriert `Armor`/`Ward`/`Absorb`/`Enfeeble`), danach `Math.floor(poison / 2)`. | `STATUS_APPLIED` (`status: 'poison'`), `POISON_TICKED` | Triggert auch bei `finalDamage === 0` (solange `effectiveAttack > 0`) und auf `Wall`-Structure; ignoriert `Ward`/`Enfeeble`; `1 → 0` Decay |
| **`Raze X`** | `onActivate`, zufällige gegnerische Structure (oder `ALL`) | Fügt Structure `X` Skill-Schaden zu (reduziert nur durch `Ward`/`Barrier`/`Absorb`, da Structures keine `Armor` haben). Wird von `Wall` **nicht** umgeleitet. | `SKILL_ACTIVATED`, `DAMAGE_DEALT` (`cause: 'skill'`) | Trifft nur Structures; mehrere `Wall`-Structures werden gleichberechtigt zufällig getroffen |
| **`Counter X`** | `onAttacked` (passiv auf Assault), bei `effectiveAttack > 0` | Fügt Angreifer `X + attacker.enfeeble` Skill-Schaden zu — **auch bei `finalDamage === 0`**, **vor `Feast`**. Ignoriert `Armor`, blockbar durch `Ward`/`Barrier`/`Absorb`. | `DAMAGE_DEALT` (`cause: 'counter'`) | Löst bei `0`-Schaden-Hit aus (`Armor > Attack`); blockt `Feast` bei tödlichem Counter |
| **`Wall`** | `passive` (exklusiv auf Structures, sofort aktiv auch bei `Delay > 0`) | Lenkt direkte Assault-Angriffe gegen den Commander auf die am weitesten links stehende lebende `Wall`-Structure um. | `ATTACK_DECLARED` (`redirectedByWall: true`) | Lenkt Commander-Angriffe auch bei `Delay > 0` um; wählt linkeste `Wall`; blockt nicht `Strike`/`Raze`; schützt auch nach Nachrücken |

---

## 3. Vollständige Einordnung aller 54 + 1 TU-Skills

### Welle 1 – Starter-Paket (11 Skills, aktiv zum Launch)
`Strike`, `Heal`, `Armor`, `Ward`, `Inspire`, `Pierce`, `Feast` *(Heal-Feast)*, `Poison` *(defensiv)*, `Raze`, `Counter`, `Wall`.

### Welle 2 – Taktik-Ausbau (12 Skills; schaltet *Tiefschwarm* & *Sonnenhain* frei)
| Skill | Kategorie | Verbindliche Engine-Semantik & Targeting |
| --- | --- | --- |
| **`Enfeeble X`** | Aktiv Debuff | Zufälliger gegnerischer Assault (`ALL` möglich): `enfeeble += X` bis `expiresAfterTurn = currentTurn` (`+1` bei `Reflect`). Erhöht jede Schadensinstanz (nicht `Poison`). |
| **`Weaken X`** | Aktiv Debuff | Zufälliger gegnerischer Assault mit `delay <= 1 && !isJammedForNextTurn && effectiveAttack > 0`: senkt `Attack` bis `currentTurn + 1` (bei `Reflect`: `currentTurn`). |
| **`Snare [N] [C]`** | Aktiv Debuff | Zufälliger gegnerischer Assault mit `delay <= 1 && !isJammedForNextTurn && (effectiveAttack > 0 \|\| hasActiveOnActivateSkill)`: setzt `snaredWindow = { startsOnTurn: currentTurn + 1, expiresAfterTurn: currentTurn + 1 }` (bei `Reflect`: `{ startsOnTurn: currentTurn + 2, expiresAfterTurn: currentTurn + 2 }`, `F9.1`). Cooldown `C` startet bei Aktivierung (inkl. `Evade`). |
| **`Acid X`** | Passiv Defensiv | Nach gegnerischem Angriff (nach `Berserk`): setzt `acidDebuff = Math.max(old, X)` auf Angreifer (senkt `effectiveAttack` & `effectiveProtection`); endet am eigenen Zugende bei `!hasAttackedThisTurn`. |
| **`Berserk X`** | On-Damage-Dealt | Nach Angriffsschaden `> 0` (gegen Assault, `Wall` & Commander; vor `Acid`): permanent `permanentAttackBonus += X` (`STAT_CHANGED`). |
| **`Cleave X`** | On-Attack | Nach Angriff auf gegnerisches **Assault** (nie gegen Commander/`Wall`; auch bei `finalDamage === 0`): fügt den vorab gesicherten Nachbarn `X` Skill-Schaden zu (nach `Vengeance`; ignoriert `Armor` & `Evade`; blockbar durch `Ward`/`Barrier`/`Absorb`). |
| **`Frenzy [C]`** | On-Activate | Nach überlebtem Angriff (`effectiveAttack > 0`, nicht gejammt, `cd === 0`): setzt Cooldown `C` und führt 2. Aktivierung + Angriff aus (ohne erneutes `Defiance`/`Summon`). |
| **`Defiance X`** | On-First-Activate | Prüft im Upkeep bei `delay === 0 && !hasEverActivated` (vor BGE/`Inspire`), ob gegenüberliegendes Assault strikt höheren Attack hat → permanent `+X Attack` bei der allerersten Aktivierung (`STAT_CHANGED`). |
| **`Pack X`** | Attack-Mod | `+X` zu `extraAttackDamage` je anderem verbündeten Assault derselben Fraktion (inkl. Wildcard `primordial`); zählt nur bei `effectiveAttack > 0`. |
| **`Evade X`** | Passiv Defensiv | Bis zu `X` Ladungen/Runde (initial bei Play, Refresh im eigenen Upkeep): ignoriert gegnerische gezielte `onActivate`/`onPlay`-Skills (vor `Reflect` & `Absorb`; umgehbar durch `Unleash`). |
| **`Mend X`** | Aktiv Support | Heilt die beiden direkt benachbarten verbündeten **Assaults** (`mySlot - 1`, `mySlot + 1`, kein Selbstziel, nur auf Assaults) um `X` (abzüglich `Wither`). |
| **`Fortify X`** | Aktiv Support | Erhöht permanent `permanentMaxHpBonus` & `currentHp` der beiden direkt benachbarten verbündeten **Assaults** (nur auf Assaults) um `X` (abzüglich `Wither`/`Cripple`; `STAT_CHANGED`). |

### Welle 3 – Experten-Skills & Trigger (15 Skills; schaltet *Urgeister* & `On Play`/`On Death` frei)
| Skill | Kern-Semantik |
| --- | --- |
| **`Harmony X`** | `+X` zu `extraAttackDamage` je unterschiedlicher Fraktion unter verbündeten Assaults (inkl. eigener; `primordial` zählt als **1 eigene Fraktion**; hebt `0`-Attack nicht an). |
| **`Unleash [N]`** | Nutzt **`targetCount = N`** (nicht `value`!): wählt `N` andere verbündete Assaults (`delay === 0 && !hasActivatedThisTurn && !isSnared` mit overloadbarem Skill) bis `expiresAfterTurn = currentTurn`. Macht Skills unausweichlich (`Evade`/`Silence`) & unreduzierbar (`Ward`/`Barrier`/`Stasis`; **`Absorb` & `Reflect` wirken weiterhin!**). |
| **`Absorb X`** | Pro-Zug-Schadenspool (initial bei Play, Refresh im eigenen Upkeep) gegen gegnerischen Skill-Schaden (`Strike`, `Raze`, `Barrage`, `Cleave`, `Counter`, inkl. `Unleash`; kein Normal-Angriff, kein `Poison`). Greift nach `Evade` und `Ward`. |
| **`Barrier X`** | Im eigenen Upkeep (`expiresAfterTurn = currentTurn + 1`, auch bei `Delay > 0`) und nach erlittenem Schaden `> 0` (nicht `Poison`; im Gegnerzug `expiresAfterTurn = currentTurn`): verleiht sich selbst `barrierWard` `X`. |
| **`Reflect X`** | Bis zu `X` Ladungen/Runde (initial bei Play, Refresh im eigenen Upkeep): spiegelt gegnerische gezielte **Assault**-`onActivate`/`onPlay`-Skills (nie Commander/Structure/BGE) zurück auf den Anwender — auch bei `Unleash` und vor eigenem Tod; nicht erneut evade-/paybackbar. |
| **`Vengeance X`** | Bei Tod eines verbündeten Assaults (Pre-Compaction-Nachbarschaft, vor `Cleave`, nicht wenn Träger im selben `ALL`-Skill stirbt): permanent `+X Attack & Max-HP/Current-HP` (`Math.floor(X / 2)` für nicht-benachbarte; Max-HP nach `Wither`/`Cripple`). |
| **`Summon [CARD_ID]`** | Einmalig je Karteninstanz (`summonUsed = true`, auch bei `Frenzy`): beschwört Token ganz rechts mit gedrucktem `Delay`, `summonedThisTurn = true` & `fusionTier` des Beschwörers (`F10.1`), max. `10` eigene Assaults (`F2.9`); handelt nie rückwirkend; löst kein `On Play:` aus; triggert bei Tod `Vengeance`. |
| **`Empower [S] X`** | Erhöht Parameter `X` von Skill `S` auf einem verbündeten Assault mit Skill `S` bis `expiresAfterTurn = currentTurn + 1` (bei `onActivate`-Skill `S`: kein Selbstziel, nur `delay === 0 && !hasActivatedThisTurn`). |
| **`Silence X`** | Im eigenen Upkeep (`delay === 0 && !isSnared`) auf direkt gegenüberliegendes gegnerisches Assault: blockiert `X` freundliche Skills bis `expiresAfterTurn = currentTurn + 1` (umgehbar durch `Unleash`; kein `Evade`/`Reflect`). |
| **`Wither X`** | Im eigenen Upkeep (`delay === 0 && !isSnared`) dauerhaft auf direkt gegenüberliegendes gegnerisches Assault: blockiert Heilung & neue Max-HP-Zuwächse 1:1 (stackt, baut sich ab, greift **vor `Cripple`**; kein `Evade`/`Reflect`). |
| **`Sap X`** | Im eigenen Upkeep (`delay === 0 && !isSnared`) auf direkt gegenüberliegendes gegnerisches Assault: reduziert Parameter `X` dessen numerischer Aktivierungs-Skills bis `expiresAfterTurn = currentTurn + 1` (bei `0` Fehlschlag; kein `Evade`/`Reflect`). |
| **`Cripple X`** | **Vor erlittenem Angriff** (`Before being attacked`): erhöht dauerhaft `crippleAttackPenalty += X` und `crippleHpPenalty += X` auf dem Angreifer; reduziert bestehende & künftige permanente Boni (nie unter `baseAttack`/`baseMaxHp`), stackt. |
| **`Curse X`** | Nach Angriff auf gegnerisches **Assault** (nie Commander/`Wall`; auch bei `0` Schaden, wenn Ziel überlebt): permanent `curseBonus += X` (erhöht künftigen Angriffsschaden aller Einheiten); stackt. |
| **`Barrage X`** | Fügt zufälliger gegnerischer Structure `X` Skill-Schaden zu (`Wall` lenkt nicht um); existieren `0` gegnerische Structures, fügt es einem zufälligen gegnerischen Assault `Math.ceil(X / 2)` Skill-Schaden zu (evade-/paybackbar). |
| **`Venom X`** | `+X` zu `extraAttackDamage` gegen bereits vergiftete Ziele + appliziert bei `finalDamage > 0` gegen lebendes gegnerisches Assault zusätzlich `Poison X`. |

### Post-Welle-3 / Backlog (14 Skills) & Bewusst Ausgeschlossene (3 + Fremdskills)
- **Backlog (14):** `Allegiance`, `Bravery`, `Enrage`, `Entrap`, `Hunt`, `Scavenge`, `Stasis`, `Tribute` sowie `Evolve` inkl. der 5 verbleibenden Evolve-Ziele (`Refresh`, `Rupture`, `Sunder`, `Drain`, `Revenge`).
- **Bewusst ausgeschlossen:** `Mimic` (hohe UI-/KI-Komplexität), `Rush` (in TU `Unobtainable` / NPC-only), `Flying` (April-Fools-Gag), Eigen-Idee `Cleanse` *(bewusst weggelassen laut `F3.3b`, damit `Poison`, `Weaken` und `Snare` nicht trivial gekontert werden)* sowie sämtliche Nicht-TU-Skills (*Spellstone*: `Frostbreath`, `Scorch`, `Ward`, `Bolt`, `Barrage`, `Blight`, `Fury`, `Daze`, `Hex`).

---

## 4. TypeScript-Vertrag (`SkillDefinition` & `TimedModifier`)

*(Vollständige Laufzeit-Interfaces inkl. `CardStatusState`, `BattleCardInstance`, `SkillHandler` und `BattleEvent[]` siehe [12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md).)*

```ts
export type SkillTrigger =
  | 'onActivate'
  | 'onPlay'
  | 'onDeath'
  | 'onAttack'
  | 'onDamageDealt'
  | 'onDamaged'
  | 'onAttacked'
  | 'onTurnStart'
  | 'onTurnEnd'
  | 'passive';

export interface SkillDefinition {
  id: SkillId;
  trigger?: SkillTrigger;            // Default laut Skill-Registry ('onActivate', 'passive', ...)
  value?: number;                    // X (Stärke oder Ladungen pro Zug)
  targetCount?: number;              // N (Anzahl Ziele, Default 1; bei Unleash: Anzahl Ziele)
  all?: boolean;                     // ALL
  factionFilter?: FactionId;         // Y (leer = alle, sonst Y + Wildcard 'primordial')
  cooldown?: number;                 // C (startet bei erfolgreicher Aktivierung inkl. Evade)
  summonCardId?: string;             // CARD_ID (Summon)
  targetSkillId?: SkillId;           // S (Empower / Evolve)
  evolveToSkillId?: SkillId;         // S2 (Evolve, Post-Welle-3)
}

export interface TimedModifier {
  amount: number;
  expiresAfterTurn: number;          // Vergleich mit state.turnNumber in Phase 4 (End of Turn)
}
```

---

## 5. Getroffene Skill-Detailentscheidungen (`2026-12-10`)

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F9.1 | `Reflect`-reflektiertes `Snare` (Welle 3) | **Verzögerter Lock erst für nächsten eigenen Zug `T + 2`** (`snaredWindow = { startsOnTurn: T + 2, expiresAfterTurn: T + 2 }`; Angreifer beendet laufenden Zug `T` regulär inkl. Angriff/`Frenzy`) | 2026-12-10 |
| F9.2 | `Acid` bei `0`-Schaden-Angriff (Welle 2) | **Triggert bei jedem Angriff mit `effectiveAttack > 0`**, auch wenn `Armor` den Schaden auf `finalDamage === 0` drückt (konsistent zu `Counter`/`Poison`) | 2026-12-10 |
