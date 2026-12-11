[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 05 – KI-Gegner & Simulation

## 1. Ausgangsbasis

- **Deterministische / datenbasierte Engine**: Da das gesamte Match auf Zahlen, Listen und klaren Regeln basiert, kann die Kampf-Engine beliebig oft im Hintergrund (headless) ohne UI simuliert werden.
- **Monte-Carlo-KI als einzige KI-Architektur (`F5.1`)**: Statt getrennter Zufalls- oder Heuristik-KIs nutzt **Beastfront** von Anfang an einheitlich eine **zeitbudgetierte Monte-Carlo-Simulation im Web Worker** (`src/ai/monteCarlo.ts` + `src/ai/ai.worker.ts`). Sie simuliert für jede wählbare Handkarte (1–3 Optionen) komplette Spiele bis zum Ende (`maxTurns = 50`) und wählt die Karte mit der höchsten Gewinnrate.

---

## 2. Detaillierte Architektur & Spielverhalten

### 2.1 Deterministischer PRNG (Seeded Random)
- `Math.random()` darf **niemals** in `src/engine/` oder `src/ai/` verwendet werden (erzwungen durch `tests/engine/architecture.test.ts`).
- Jeder Kampf und jede KI-Auswertung nutzt den zustandslosen **Mulberry32**-PRNG (`src/engine/rng.ts`), dessen 32-Bit-Zustand direkt in `BattleState.rngState` liegt.
- Pro KI-Zug und Rollout werden deterministische Sub-Seeds über `deriveAiSeed(matchSeed, turnNumber)` und `deriveRolloutSeed(baseSeed, handIndex, rolloutIndex)` abgeleitet.
- **Vorteile**:
  - **Reproduzierbare Bugs**: Jeder Fehler im Kampf lässt sich über `BattleReplayPayload` exakt nachstellen.
  - **Deterministische Unit-Tests**: Identischer Seed liefert stets dieselbe KI-Entscheidung (auch auf `easy`/`medium` mit `epsilon`-Noise).
  - **Serverseitige PvP-Verifikation (Phase 7)**: Mit festem `maxRollouts` (statt Wall-Clock-Zeitbudget) treffen Client und Supabase Edge Function identische Gegner-Entscheidungen.

### 2.2 Monte-Carlo-Algorithmus & Determinization (Unvollständige Information)

*(Hinweis: Frühere Entwürfe sahen getrennte Zufalls-/Heuristik-Stufen vor; per Entscheidung `F5.1` ist Monte Carlo die alleinige KI-Engine.)*

#### Ablauf pro KI-Zug (`chooseMove`)
1. **Fast-Path (0 ms, 0 Rollouts)**:
   - `own.hand.length === 0` → sofort `{ type: 'PASS_EMPTY_HAND', side }`.
   - `own.hand.length === 1` → sofort `{ type: 'PLAY_CARD', side, handIndex: 0 }`.
2. **Duplikat-Deduplizierung auf der Hand**:
   - Enthält die Hand zwei identische Karten (`definitionId`, `fusionTier`, `level` identisch), wird nur der erste Index simuliert — das verdoppelt bzw. verdreifacht die Rollout-Tiefe pro echter Option ohne Qualitätsverlust.
3. **Round-Robin-Rollouts mit Determinization**:
   - Für jede eindeutige Handkarten-Option `k` wird im Round-Robin-Verfahren jeweils 1 vollständiges Rollout (`config.recordEvents = false`, `cloneBattleState(state)`) bis Match-Ende (`winner !== null` oder `maxTurns = 50`) simuliert.
   - **Zero-Cheating-Determinization (`determinizeState`)**: Die KI kennt ausschließlich das sichtbare Spielfeld, ihre eigene Hand, die ungeordnete Multimenge ihres eigenen Rest-Decks sowie den ungeordneten Pool aller noch nicht gespielten gegnerischen Karten (`opp.hand ∪ opp.deck`, plus die bekannten Größen `opp.hand.length` und `opp.deck.length`). Vor jedem Rollout werden:
     - `own.deck` per `shuffleInPlace()` neu gemischt (`own.hand` bleibt exakt erhalten),
     - `opp.hand ∪ opp.deck` zusammengeführt, per `shuffleInPlace()` neu gemischt und exakt `opp.hand.length` Karten zurück in `opp.hand` sowie der Rest in `opp.deck` verteilt.
   - **Playout-Policy innerhalb eines Rollouts**: Nach dem Kandidaten-Zug `k` wählen beide Seiten in den Folge-Zügen gleichverteilt zufällige gültige Handkarten über `nextInt(rolloutRng, hand.length)` (schnell, unverzerrt, kein gesonderter Heuristik-Code zu pflegen).
4. **Abbruchbedingung**:
   - **Lokal (Quick Battle / Kampagne / Auto-Battle)**: Abbruch sobald `now() - start >= timeBudgetMs` **oder** `rolloutsCompleted >= maxRollouts` (falls `maxRollouts !== null`). Mindestens 1 vollständiger Round-Robin-Durchlauf über alle eindeutigen Optionen wird immer abgeschlossen.
   - **Deterministischer Modus (Unit-Tests & Phase-7-PvP-Verifikation)**: `timeBudgetMs = Infinity`, Abbruch exakt bei `rolloutsCompleted === maxRollouts` (CPU-unabhängig, 100 % reproduzierbar).
5. **Bewertung & Tie-Breaker**:
   - Ergebniswert pro Rollout: Sieg = `1.0`, Unentschieden = `0.5`, Niederlage = `0.0`.
   - Sortierung der Kandidaten:
     1. Höchste durchschnittliche **Gewinnrate**.
     2. Bei Gleichstand (z. B. mehrere Optionen bei `100 %` oder `0 %` Winrate): höchste durchschnittliche **Commander-HP-Differenz** (`ownCommander.currentHp - enemyCommander.currentHp`).
     3. Bei weiterem Gleichstand: niedrigste durchschnittliche **Rundenzahl** bei Sieg (bzw. höchste bei Niederlage, um Zeit zu gewinnen).
     4. Letzter deterministischer Tie-Breaker: kleinster `handIndex`.

#### Determinization-Grenzfälle (`Surge` & fast leeres Deck)
| Grenzfall | Exaktes Verhalten von `determinizeState` & `chooseMove` |
| --- | --- |
| **`Surge` (Zug 1, Gegner beginnt)** | Beide Seiten halten 3 Handkarten und 7 Deckkarten; das Feld enthält nur beide Commander. Der Spieler-Pool (`3 Hand + 7 Deck = 10 Karten`) wird je Rollout komplett gemischt (`3` → Spieler-Hand, `7` → Spieler-Deck); `enemy.deck` (`7`) wird gemischt, `enemy.hand` (`3`) bleibt fix. Kein Sonderfall nötig. |
| **Eigenes Rest-Deck hat `<= 1` Karte** | `shuffleInPlace` ist eine No-Op; die KI kennt ihren letzten Nachzug exakt (korrekte perfekte Endspiel-Information). |
| **Gegnerisches Rest-Deck ist leer (`deck.length === 0`)** | `opp.hand ∪ []` behält exakt die verbleibenden `0..3` gegnerischen Handkarten (keine Empty-Array-Fehler, perfekte Endspiel-Information). |
| **Eigene Hand leer (`hand.length === 0`)** | Fast-Path liefert sofort `PASS_EMPTY_HAND` (`0 ms`, `0` Rollouts). |

### 2.3 Web Worker, Race-Conditions & Playback-Queue-Integration

Die gesamte Monte-Carlo-Berechnung läuft im dedizierten ES-Module-Web-Worker (`src/ai/ai.worker.ts`), sodass Framer-Motion-Animationen im Hauptthread stabil bei 60 FPS laufen.

#### Zustandsautomat in `useBattleStore.ts` (`BattlePlaybackPhase`)
- Zustände: `'idle' | 'awaiting_player_input' | 'ai_thinking' | 'playing_events' | 'skipping' | 'match_over'`.
- **Strikte Sequenzialität**: Solange `phase === 'playing_events'`, sind Handkarten-Klicks gesperrt und es wird kein neuer `playTurn()`-Aufruf angewendet, bis die `BattleEvent[]`-Queue abgearbeitet ist (oder durch `Instant`/`Skip` geflusht wird).
- **Monotone `requestId` & Stale-Response-Drop**:
  - Jede Worker-Anfrage erhöht einen strikt monotonen Zähler `nextRequestId` und speichert `pendingAiRequestId = requestId`.
  - Jede eingehende Worker-Antwort mit `response.requestId !== pendingAiRequestId` wird **sofort verworfen** (verhindert Race-Conditions bei schnellem Auto-Battle-Toggle, Skip, Surrender oder Screen-Wechsel).
  - Bei Abbruch wird zusätzlich `{ type: 'CANCEL', requestId }` an den Worker gesendet; da eine laufende synchrone JS-Schleife im Worker `onmessage` erst nach Abschluss des aktuellen Zug-Budgets (`<= 400 ms`) liest, garantiert der Stale-Response-Drop im Hauptthread unmittelbare Reaktionsfähigkeit ohne UI-Blockade. Nur bei hartem Abbruch (`SURRENDER` oder Arena verlassen während `SKIP_MATCH`) wird `worker.terminate()` aufgerufen und der Worker beim nächsten Match sauber neu instanziiert.
- **Auto-Battle-Toggle-Verhalten**:
  - **Auto AN** in `awaiting_player_input`: sofortiger Übergang nach `ai_thinking` mit `CHOOSE_MOVE` (`side: 'player'`, Profil `'hard'`).
  - **Auto AN** in `playing_events` oder während des Gegnerzugs: setzt nur das Flag `autoBattle = true`; beim nächsten Spielerzug übernimmt die KI automatisch.
  - **Auto AUS** während `ai_thinking` für `side === 'player'`: setzt `pendingAiRequestId = null` (Stale-Drop), sendet `CANCEL` und kehrt sofort zu `awaiting_player_input` zurück.
  - **Auto AUS** während `ai_thinking` für `side === 'enemy'`: bricht den Gegnerzug **nicht** ab, deaktiviert lediglich die automatische Übernahme des nächsten Spielerzugs.
- **Match-Skip (`SKIP_MATCH`) ohne Main-Thread-Freeze & mit Replay-Integrität**:
  - Beim Klick auf **Überspringen** wird `phase = 'skipping'` gesetzt, `pendingAiRequestId` invalidiert und die laufende Framer-Motion-Event-Queue sofort auf den autoritativen `currentState` geflusht.
  - Der Hauptthread sendet `{ type: 'SKIP_MATCH', requestId, state: currentState, playerDifficulty: 'hard', enemyDifficulty, skipBudgetMsPerTurn: 40, skipMaxRolloutsPerTurn: 24, seed }` an den Worker.
  - Der Worker simuliert alle verbleibenden Züge bis `winner !== null` (Gesamtdauer typisch `0.3–1.2 s` statt `30 × 400 ms = 12 s`) und liefert **`finalState` + `actionsTaken: BattleAction[]`** zurück.
  - **Wichtig für Replays & Phase-7-PvP**: Alle `actionsTaken` werden an `BattleReplayPayload.actions[]` angehängt — auch ein übersprungenes Match bleibt 100 % deterministisch nachspielbar und serverseitig verifizierbar!
- **Worker-Watchdog & Crash-Fallback**:
  - Schlägt der Worker fehl (`onerror`) oder überschreitet ein `CHOOSE_MOVE`-Request `timeBudgetMs + 1500 ms`, terminiert der Store den Worker, erstellt ihn neu und berechnet den Zug einmalig synchron über `chooseMove(state, side, { timeBudgetMs: 100, maxRollouts: 15 })`, damit kein Match jemals hängen bleiben kann.

### 2.4 Schwierigkeitsgrade (Parametrisierung über Monte Carlo)

Da Monte Carlo die einzige KI ist (`F5.1`), skalieren die Schwierigkeitsgrade fair ohne Schummeln über **Deck-Stärke**, **Rechenbudget** (`timeBudgetMs` / `maxRollouts`) und **deterministische Auswahl-Noise (`epsilon` via Seeded PRNG)**:

| Schwierigkeit (`AiDifficulty`) | `timeBudgetMs` | `maxRollouts` | Auswahl-Noise (`epsilon`, Seeded PRNG) | Typischer Einsatz |
| --- | :---: | :---: | --- | --- |
| **`easy`** (Leicht) | `80 ms` | `18` (`~6`/Karte) | `0.25` (25 % Chance auf zufällige gültige Handkarte statt Bestwert) | Einsteiger-Skirmish, frühe Kampagne |
| **`medium`** (Mittel) | `200 ms` | `60` (`~20`/Karte) | `0.08` (8 % Chance auf zweitbeste Karte bei Winrate-Abstand `< 0.10`) | Standard Quick Battle, mittlere Kampagne |
| **`hard`** (Schwer) | `400 ms` | `240` *(oder bis 400 ms)* | `0.00` (stets deterministisch bester Zug nach Tie-Breaker) | Schwere Gegner, Bosse, Arena-Verteidiger, **Auto-Battle** |

*(Hinweis: Im Phase-7-PvP-Modus wird für den Arena-Verteidiger `timeBudgetMs = Infinity` und ein festes `fixedEnemyRollouts = 60` mit `epsilon = 0.0` genutzt, damit Client und Supabase Edge Function bitgenau dieselbe Zugwahl treffen — siehe `F5.6`.)*

### 2.5 Spieler-Komfort & Dev-Tooling (`scripts/balance-sim.ts`)
- **Abgrenzung der Komfort-Modi**:
  - **Playback-Speed (`1x / 2x / Instant`)**: Steuert ausschließlich die Animationsgeschwindigkeit; bei `Instant` spielt der Spieler weiterhin jeden Zug selbst, nur ohne Animationsverzögerung.
  - **Auto-Battle-Toggle**: Übergibt Spielerzüge an die Monte-Carlo-KI (`hard`), Animationen laufen in der gewählten Geschwindigkeit weiter.
  - **Match-Skip (Sofort-Ergebnis)**: Rechnet den Rest des Matches im Worker per `SKIP_MATCH` aus und springt direkt zum Ergebnis-Screen.
- **Balancing-Simulator CLI (`npm run sim` → `scripts/balance-sim.ts`)**:
  - **Aufruf**: `npm run sim -- --deckA <id|file> --deckB <id|file> --games 1000 --mode standard|surge --seed 42 --rollouts 30`
  - **Ausgabe**: Winrate A vs. B (inkl. Draw-Anteil), durchschnittliche Rundenzahl, durchschnittliche Rest-Commander-HP bei Sieg, Karten-Ausspiel- und Überlebensstatistiken sowie optional JSON-Report für Regressionsvergleiche.
  - Nutzt direkt `src/engine/battleEngine.ts` + `src/ai/monteCarlo.ts` im Headless-Node-Modus (`recordEvents: false`).

---

## 3. Diskussionspunkte (Historisch – vollständig entschieden)

*(Sämtliche KI- und Simulations-Entscheidungen `F5.1`–`F5.7` sind vollständig abgeschlossen — siehe Abschnitt 4.)*

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F5.1 | KI-Stufe im MVP | **Monte-Carlo-KI direkt von Anfang an als einzige KI** | 2026-12-09 |
| F5.2 | Monte-Carlo Rollouts / Zeitbudget | **Dynamisches Zeitbudget (max. `400 ms` pro KI-Zug)** | 2026-12-09 |
| F5.3 | Web-Worker-Einsatz | **Ja — Auslagerung in Web Worker direkt von Anfang an** | 2026-12-09 |
| F5.4 | Auto-Battle & Skip-Option | **Beides vorgesehen** (Auto-Battle-Toggle + Sofort-Ergebnis/Skip-Button) | 2026-12-09 |
| F5.5 | Dev-Tool für Balancing-Simulationen | **Ja — Balancing-CLI / Dev-Skript** (`Deck A vs. Deck B`) | 2026-12-09 |
| F5.6 | Deterministisches PvP-Rollout-Budget (Phase 7) | **Festes `fixedEnemyRollouts = 60` (`epsilon = 0`)** auf Client & Server für exakte Anti-Cheat-Re-Simulation | 2026-12-10 |
| F5.7 | Fehler-Noise auf Schwierigkeit `Leicht` (`easy`) | **`easy` mit `80 ms` / max. `18` Rollouts + deterministischer `epsilon = 0.25`-Fehlerchance** | 2026-12-10 |
