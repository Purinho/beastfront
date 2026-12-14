[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-12)

# 15 – 1vs1 Live-PvP, Freundes-Duell & Multiplayer-Architektur

Dieses Dokument spezifiziert den Ausbau der Arena um **echtes 1vs1 Live-PvP** (Freundes-Duell + Online-Matchmaking mit Bot-Fallback) zusätzlich zur bereits implementierten **Asynchronen PvP-Arena** ([12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md) §7).

---

## 1. Drei PvP-Säulen im Kolosseum

Im **Kolosseum** (Hub-Ort) wählt der Spieler zwischen drei klar getrennten PvP-Modi:

| Säule | Gegner | Zug-Timer | Wertung & Belohnung |
| --- | --- | --- | --- |
| **1. Freundes-Duell** | Bekannter / Geschwister über **6-stelligen Raumcode** (z. B. `BAER-42`) oder Direkt-Link | **Kein Timer** (entspanntes Spielen & Taktieren) | Standard Gold/SP-Matchbelohnung (kein Elo-Farmen gegen Freunde) |
| **2. Online-Live-PvP** | Zufälliger Live-Gegner über Matchmaking-Queue; nach **~20 s** nahtloser **Bot-Fallback** | **25 Sek.** pro Zug (brennende Zündschnur ab `10 s`) | **Live-Elo / Liga** + Gold/SP + Tages-Siegbonus |
| **3. Asynchrone Arena** *(bestehend)* | Verteidigungs-Deck-Snapshots echter Spieler (`0001_phase7_pvp.sql`) | Kein Timer (KI steuert Verteidiger) | Bestehende **Arena-Elo / Saison-Belohnungen** |

---

## 2. Fairness-Modell: Eigene Karten-Level + `deckPowerScore`-Matchmaking

### 2.1 Regel für Karten-Level im PvP
- In **allen PvP-Modi** (Freundes-Duell, Online-Live-PvP und Asynchrone Arena) zählen die **eigenen Karten-Level und Sterne-Entwicklungen (`Single`/`Dual`/`Quad`)**, damit sich gesammelte Upgrades spürbar lohnen (wie bei *Clash Royale*).
- Damit Anfänger trotzdem nicht gegen übermächtige Sammlungen chancenlos sind, sorgt das Matchmaking über **`deckPowerScore`** für faire Duelle auf Augenhöhe.

### 2.2 Einheitliche `deckPowerScore`-Formel (Engine & UI)
Dieselbe reine Funktion `calculateDeckPower(deck, catalog)` wird im **Deckbuilder** (für die Kinder-Anzeige), in der **PvP-Queue** und in **Edge Functions** genutzt:

```text
cardPower(ref) = rarityBase(rarity)
               + (tierIndex(fusionTier) * 18)
               + ((level - 1) * 7)

rarityBase: common = 10, rare = 18, epic = 28, legendary = 40
tierIndex:  single = 0, dual = 1, quad = 2

deckPowerScore = (commanderLevel * 12) + sum(cardPower(card) for card in deck.cards)
```

*(Grober Orientierungswert: Starter-Deck Lv 1 ≈ `120–160`, ausgebautes Welle-1-Deck ≈ `280–420`, Quad-Endgame-Deck ≈ `650+`.)*

### 2.3 Gestuftes Suchfenster im Online-Matchmaking
1. **`0 – 8 Sek.`**: Suche aktiven Spieler mit `|deckPowerScore| <= 12 %` und `|elo| <= 150`.
2. **`8 – 20 Sek.`**: Erweitere Toleranz auf `|deckPowerScore| <= 25 %` und `|elo| <= 300`.
3. **`ab ~20 Sek.`**: Sofortiger **Bot-Fallback** — generiert serverseitig bzw. deterministisch ein KI-Deck innerhalb `±5 %` des eigenen `deckPowerScore` (mit realistischem Spielernamen/Tier-Avatar und `hard`/`medium`-Monte-Carlo-KI), sodass Kinder nie ewig im Ladebildschirm hängen.

---

## 3. Echtzeit-Protokoll, Timer & Verbindungsabbrüche

### 3.1 Deterministischer Lockstep auf Basis von `battleEngine.ts`
Da `src/engine/battleEngine.ts` zu 100 % deterministisch ist (`Seeded PRNG`), müssen über das Netzwerk **keine ganzen Spielzustände** geschickt werden:
1. **Match-Start (Server / Host-Init)**:
   - Der Server bestimmt den geheimen `seed`, lost per Münzwurf aus, wer `player` (Zug 1) und wer `enemy` ist, wählt das aktive Modus-/Wetter-Preset (`standard`/`surge`, optional `bgeId`) und speichert beide eingefrorenen `DeckDefinition`-Snapshots im `live_rooms`-Datensatz.
2. **Pro Zug (`PLAY_CARD`)**:
   - Der aktive Spieler wählt eine Handkarte (`handIndex`) → Client sendet `{ roomId, turnNumber, cardIndex }` an `live-submit-turn` (bzw. signierten Realtime-Turn-Event mit DB-Persistenz).
   - Die Edge Function prüft: Ist der Spieler am Zug? Existiert `cardIndex` in seiner aktuellen Hand? Wurde `turnNumber` noch nicht ausgeführt?
   - Nach Bestätigung erhalten beide Clients per **Supabase Realtime Broadcast** denselben verifizierten Zug `{ turnNumber, side, cardIndex }`.
   - Beide Clients rufen lokal `playTurn(state, cardIndex)` auf und spielen das resultierende `BattleEvent[]` ab. Das Ergebnis ist auf beiden Geräten **bitgenau identisch**.

### 3.2 Zug-Timer & Timeouts (nur Online-Matchmaking)
- **Zug-Budget**: **25 Sekunden** ab Beginn der eigenen Zug-Auswahl (Pause während langer Kampf-Animationen auf dem jeweiligen Client durch großzügiges Puffer-Fenster `+4 s` serverseitig).
- **Visuelle Warnung**: Ab **10 Restsekunden** brennt eine sichtbare **Zündschnur** mit dezentem Tick-Sound (abschaltbar).
- **Timeout-Verhalten**: Läuft die Zeit ab, wählt der Server (oder bestätigte Fallback-Logik) deterministisch eine gültige Handkarte (`handIndex = 0` bzw. KI-Zug) aus und führt den Zug normal fort.
- **AFK-Schutz**: Bei **3 aufeinanderfolgenden Timeouts** desselben Spielers endet das Match automatisch als Sieg für den anwesenden Gegner.
- **Freundes-Duell**: Läuft **ohne Zug-Timer** (nur freiwilliges Aufgeben oder Inaktivitäts-Cleanup nach 15 Minuten).

### 3.3 Verbindungsabbruch & Reconnect (`45 Sek.`)
- Verliert ein Spieler kurz das WLAN/Mobilfunknetz, meldet **Supabase Realtime Presence** den Abbruch an den Gegner:
  - Anzeige im UI: *„Gegner verbindet neu … (45 s)“*.
  - Der getrennte Client lädt nach Wiederverbindung das `live_rooms`-Log (`actions[]`) und rekonstruiert deterministisch über `initBattle + actions.forEach(playTurn)` den exakten aktuellen Zug.
  - Läuft das **45-Sekunden-Fenster** ohne Reconnect ab, gewinnt der verbundene Spieler regulär.

---

## 4. Kindersicherheit & Kommunikation (Emotes statt Chat)

Da sich Beastfront an **10-jährige Kinder** richtet, gilt striktes Jugendschutz-Design:
- **Kein freier Text-Chat, keine Spracheingabe, keine privaten Nachrichten** in irgendeinem Modus.
- **Nur 6–8 vorgefertigte Tier-Emotes** (animierte Sprechblasen am eigenen Commander-Porträt), z. B.:
  1. *„Hallo!“* (winkender Dachs)
  2. *„Guter Zug!“* (staunender Fuchs)
  3. *„Ups!“* (schwitzender Bär)
  4. *„Achtung, los geht’s!“* (blitzende Eule)
  5. *„Viel Glück!“* (kleeblatt-Viper)
  6. *„Stark gespielt!“* (applaudierender Kranich)
- **Anti-Spam & Mute**: Cooldown von **`3 Sekunden`** zwischen zwei Emotes; zusätzlich ein permanenter **1-Tap-Stummschalter** (*„Emotes aus“*) direkt im Kampf-HUD.
- **Freundes-Code-Sicherheit**: Raumcodes bestehen aus **Tierwort + 2–3 Ziffern** (z. B. `BAER-42`, `FUCHS-79`, `EULE-15` — leicht merkbar und aussprechbar am Telefon/Schulhof, keine Klarnamen im Code).

---

## 5. Identität & Supabase-Architektur (`0002_live_pvp.sql`)

### 5.1 Kinderfreundliche Identität: Supabase Anonymous Auth
- Beim ersten Online-Bedarf (oder direkt beim App-Start im Hintergrund, falls Online-Konfiguration aktiv) erstellt der Client nahtlos eine **Supabase Anonymous Auth Session** (`supabase.auth.signInAnonymously()`).
- **Kein E-Mail-Zwang, kein Passwort-Formular** beim Einstieg: Das Kind spielt sofort mit seinem im Prolog gewählten Spielernamen (`display_name`) und Tier-Avatar (`avatar_id`).
- **Optionaler Geräte-Umzug (später)**: In den Einstellungen kann optional ein Konto verknüpft (E-Mail/Eltern-Account) oder der bestehende JSON-Export genutzt werden.

### 5.2 Datenbank-Erweiterung (`supabase/migrations/0002_live_pvp.sql`)
Baut direkt auf [0001_phase7_pvp.sql](../supabase/migrations/0001_phase7_pvp.sql) auf und ergänzt zwei Tabellen + Realtime-Freigabe:

| Tabelle / Funktion | Aufgabe |
| --- | --- |
| `public.live_rooms` | Speichert Raumcode (`BAER-42`), `room_type` (`'friend' \| 'ranked'`), Host/Guest-IDs, `seed`, `config` (`mode`, `bges`), eingefrorene Decks (`host_deck`, `guest_deck`), `actions[]` (append-only Zugliste), `current_turn_side`, `turn_deadline_at`, `status` (`waiting` / `active` / `finished` / `abandoned`), `winner` |
| `public.matchmaking_queue` | Warteschlange für Online-Live-PvP mit `user_id`, `rating`, `deck_power_score`, `deck_snapshot`, `joined_at`, `matched_room_id` |
| **Edge Function `live-create-room`** | Validiert Deck serverseitig, generiert `BAER-42`-Code, legt `live_rooms`-Zeile an |
| **Edge Function `live-join-room`** | Validiert Gast-Deck, setzt `seed` + Münzwurf, startet Match (`status = 'active'`) |
| **Edge Function `live-matchmake`** | Sucht passenden Queue-Eintrag nach `deck_power_score` + `rating`, erstellt `live_rooms` oder liefert nach `20 s` Bot-Fallback-Config |
| **Edge Function `live-submit-turn`** | Prüft Zugrecht + `cardIndex`, schreibt Zug in `actions[]`, sendet Realtime-Broadcast `turn_committed`, vergibt Elo/Gold/SP bei `MATCH_ENDED` |
| **Realtime Channel `room:<roomId>`** | Broadcast (`turn_committed`, `emote`, `rematch_request`) + **Presence** (Online-/Reconnect-Status der beiden Spieler) |

### 5.3 Lokaler Offline- & Dev-Fallback
Sind `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` nicht konfiguriert (z. B. offline oder im lokalen Testbetrieb), zeigt das Kolosseum für Live-Modi einen klaren Status-Hinweis und bietet einen **lokalen Übungs-Bot im gleichen 25-s-Timer- & Emote-Format** an, damit UI, Timer und Ablauf jederzeit lokal testbar bleiben.

---

## 6. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F15.1 | Live-PvP-Modi | **Freundes-Duell (Tier-Raumcode wie `BAER-42` / Link) + Online-Matchmaking (mit ~20 s Bot-Fallback) + bestehende Asynchrone Arena** (kein Pass-and-Play auf 1 Gerät nötig) | 2026-12-11 |
| F15.2 | Karten-Level & Fairness | **Eigene Karten-Level zählen in allen PvP-Modi** (wie *Clash Royale*); **Matchmaking nach `deckPowerScore` + Elo** für faire Duelle | 2026-12-11 |
| F15.3 | Zug-Timer & Disconnects | **Kein Timer im Freundes-Duell**; **25-Sek.-Zündschnur im Online-Matchmaking** (bei Timeout automatischer Zug, 3× Timeout = Aufgabe); **45-Sek.-Reconnect-Fenster** | 2026-12-11 |
| F15.4 | Kindersicherheit / Chat | **Kein Text-Chat**; ausschließlich **6–8 vorgefertigte Tier-Emotes** mit 3 s Cooldown und 1-Tap-Mute | 2026-12-11 |
| F15.5 | Spieler-Identität | **Supabase Anonymous Auth im Hintergrund** (sofort spielbar mit Namen & Tier-Avatar ohne E-Mail-Zwang) | 2026-12-11 |
| F15.6 | Echtzeit-Technik | **Deterministischer Lockstep** (`PLAY_CARD` über Edge Functions + Supabase Realtime `Broadcast` & `Presence`, Migration `0002_live_pvp.sql`) auf Basis der bestehenden `battleEngine.ts` | 2026-12-11 |
