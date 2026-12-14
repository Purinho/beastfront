[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Stand: 2026-12-12)

# 16 – Mobile- & Tablet-Querformat-UX (Verbindlicher Layout-Vertrag)

Dieses Dokument definiert die verbindlichen **Smartphone- und Tablet-Querformat-Regeln** für das gesamte Beastfront-UI, basierend auf dem realen Geräte-Test auf dem **Google Pixel 8 Pro** (`915 × 412 px`, im Mobile-Browser effektiv ~`915 × 350 px`).

---

## 1. Ausgangsproblem (Pixel 8 Pro Audit) & 5 Grundgesetze

### 1.1 Diagnose des bisherigen Layouts
Beim Test auf dem **Pixel 8 Pro** im Querformat führten drei strukturelle Fehler zu starkem Scrollen in alle Richtungen:
1. **Breiten-Breakpoints (`sm:` / `md:`) auf flachen Handys**: Ein Smartphone im Querformat ist `667–932 px` breit, aber nur `350–430 px` hoch. Tailwind-Klassen wie `md:h-[146px]` (Hand-Tray) und `md:min-h-[52px]` (Header) aktivierten Desktop-Größen auf einem Handy — für 4 Schlachtfeld-Reihen blieben teils unter `40 px` Höhe je Reihe.
2. **Unflexible Desktop-Header-Leiste (`src/App.tsx`)**: Markenname + 6 Navigations-Buttons + Währungen + Icons zwangen zu Umbrüchen oder horizontalem Überlauf.
3. **Feste Pixel-Höhen statt `100dvh`-Aufteilung**: Karten (`h-[196px]`, `h-[250px]`), Listen und Modals überschritten die verfügbare Viewport-Höhe.

### 1.2 Die 5 verbindlichen Mobile-First-Gesetze

| Gesetz | Verbindliche Regel |
| --- | --- |
| **1. 100 % Querformat-First** | Alle Screens sind für **Smartphone- & Tablet-Querformat** optimiert. `RotateOverlay` warnt freundlich im Hochformat (mit Barrierefreiheits-Fallback). |
| **2. Höhen-Breakpoints statt Breiten-Falle** | Vertikale Dimensionen werden **ausschließlich** über Höhen-Queries gesteuert: **`compact-landscape`** (`@media (max-height: 520px)` = Smartphones wie Pixel 8 Pro `915×350..412`, iPhone SE `667×375`) vs. **`tall-landscape`** (`@media (min-height: 521px)` = Tablets `1024×768+` & Desktop `1280×800+`). Niemals `md:`/`lg:` für vertikale Höhen! |
| **3. Globales Null-Horizontal-Scroll-Gesetz** | Auf **jedem** Screen gilt `document.documentElement.scrollWidth <= clientWidth`. Root nutzt `overflow-x-clip`; keine starren, nicht-umbrechenden Button-Reihen. |
| **4. `100dvh`-Einpassung** | **Abenteurer-Lager (Hub)**, **Battle Arena**, **Weltkarte**, **Shop**, **Kolosseum** und **Prüfungsturm** passen komplett in `100dvh × 100vw` ohne äußeres Seitenscrollen. Einzige Ausnahme: klar abgegrenzte innere Scroll-Container (z. B. das Sammlungs-Grid links im Deckbuilder). |
| **5. Safe-Area & Vollbild-Support** | Durchgängiges Padding mit `env(safe-area-inset-left/right/top/bottom)` schützt vor Kamera-Loch und Android/iOS-Gestenleisten. Zusätzlich gibt es einen **1-Tap-Vollbild-Button** (Fullscreen API mit iOS-Fallback) sowie einen einmalig wegklickbaren PWA-Hinweis *„Als App speichern (Vollbild)“*. |

---

## 2. Echte Mobile-Game-Shell (Navigation ohne Header-Ballast)

Die bisherige breite 6-Button-Text-Navigation entfällt komplett:

- **Im Abenteurer-Lager (Hub)**:
  - Nur eine schlanke **`36–40 px` Top-Statusleiste**:
    - *Links:* Spieler-Avatar + Name
    - *Mitte:* Gold (`🪙`) + Sternenfunken (`✨`) + aktives Deck-Kurzbadge (`Starter 10/10`)
    - *Rechts:* **Vollbild-Button (`⛶`)**, Sprachschalter (`DE/EN`), Einstellungen (`⚙`)
  - Die gesamte übrige Fläche (`calc(100dvh - 38px)`) gehört dem scrollfreien Lager-Panorama.
- **In allen Unter-Screens** (Weltkarte, Schmiede/Deckbuilder, Schatzwagen/Shop, Kolosseum, Prüfungsturm, Trainingsplatz):
  - Dieselbe **`36–40 px` Top-Statusleiste** mit prominentem **`← Lager`-Zurück-Button** links, kompaktem Screen-Titel/Modus-Tabs in der Mitte und Ressourcen + Vollbild/⚙ rechts.

---

## 3. Hybrid-Battle-Arena (`compact-landscape` vs. `tall-landscape`)

### 3.1 Modus A: `compact-landscape` (`max-height: 520px` — Smartphones wie Pixel 8 Pro)
Auf flachen Smartphone-Displays (`350–430 px` Gesamthöhe) wechselt die Battle Arena automatisch in ein **3-Zonen-Layout über volle `100dvh`** (ohne Top-Header und ohne Boden-Hand-Tray):

```text
+-----------------------------------------------------------------------------------+
| [Gegner-Cmd]  | Gegner-Structures (kollabiert auf 24px wenn leer) | [Du bist dran]|
|   HP · Sk.    | Gegner-Assaults   (flexibel groß, z.B. 110–135px) | [Handkarte 1] |
| [Zug 4] [2x]  |---------------------------------------------------| [Handkarte 2] |
| [Auto] [Menü] | Eigene Assaults   (flexibel groß, z.B. 110–135px) | [Handkarte 3] |
| [Spieler-Cmd] | Eigene Structures (kollabiert auf 24px wenn leer) |  (Rechte      |
|   HP · Sk.    |                                                   |   Daumen-Zone)|
+-----------------------------------------------------------------------------------+
  ~104–118 px                        flex-1                           ~124–148 px
```

- **Linke Spalte (`104–118 px`)**:
  - Oben: Gegner-Commander (`compact` Portrait + HP-Balken + Status).
  - Mitte: Kompaktes Steuer-Cluster: Zug-Badge (`Z4`), Wetter-Icon (antippbar), Tempo-Toggle (`1x`/`2x`/`⚡` als zyklischer 1-Button), `Auto`, `Log` und **`Menü`-Popover** (enthält `Skip`, `Ton an/aus`, `Aufgeben` — ersetzt 9 offene Header-Buttons!).
  - Unten: Eigener Commander.
- **Mittlere Spalte (`flex-1`, volle `100dvh` Höhe!)**:
  - **Leere Structure-Reihen kollabieren** auf schmale `22–28 px` Schienen, sodass die beiden Assault-Reihen bis zu `~135 px` Höhe gewinnen.
  - Sobald eine Structure ausgespielt wird, dehnt sich ihre Reihe dynamisch (`0.85 : 1.15` Gewichtung).
  - **Null-Horizontal-Scroll in vollen Reihen**: Bei `> 4` Karten in einer Reihe fächern die Karten automatisch leicht überlappend (dynamischer negativer Abstand via `margin-left` / Flex-Schrumpfung), statt eine horizontale Scrollbar zu erzeugen.
- **Rechte Spalte (`124–148 px`, rechte Daumen-Zone)**:
  - Oben: Kompaktes Status-Banner (`„Du bist dran!“` / `„Gegner denkt…“`).
  - Darunter: **3 Handkarten vertikal gestapelt** (je `~95–112 px` hoch, volle Lesbarkeit).
  - **Interaktion**: 1. Tap hebt die Handkarte hervor und zeigt links daneben ein **kompaktes Vorschau-Popover** mit Namen, Delay, Ein-Satz-Skills und großem grünem **„Ausspielen!“**-Button (alternativ 2. Tap oder Drag-nach-links aufs Brett).

### 3.2 Modus B: `tall-landscape` (`min-height: 521px` — Tablets & Desktop)
Auf Tablets (`1024×768+`) und Desktop (`1280×800+`) bietet die Höhe genug Raum für das klassische großzügige Querformat:
- Schlanke **`42 px` Top-Leiste** (Zug, Wetter, Speed, Auto, Skip, Log, Ton, Aufgeben).
- **Links**: Beide Commander übereinander.
- **Mitte**: 4 Schlachtfeld-Reihen mit dynamischer `clamp`-Kartengröße.
- **Unten**: Handkarten-Leiste (`124–156 px`) mit direkter Spielzug-Vorschau beim Antippen.

---

## 4. Schlachtfeld-Kompaktkarte (`CardFrame size="field"`)

Auf kleinen Smartphone-Feldkarten (`~75–110 px` Höhe) führt kleiner Name/Skill-Text zu unlesbarem Pixelbrei. Deshalb gilt für **`size="field"`**:
- **Kein Kartenname** und **kein ausgeschriebener Skill-Text** direkt auf der kompakten Feldkarte.
- Stattdessen maximale Lesbarkeit aus der Ferne:
  1. **Artwork im Fokus** (mit Fraktionsfarbe & Raritäts-Rahmen).
  2. **Große, kontraststarke Zahlen-Plaketten**: `ATK` (unten links, Schwert), `HP` (unten rechts, Schild/Herz + dicker HP-Balken), `Delay` (oben rechts, orange Sanduhr).
  3. **Große klare Skill- & Status-Symbole** (max. 2–3 prägnante Icons mit Zahl, z. B. `⚡3`, `🛡2`, `☠2`).
- **Voller Detailblick**: 1 Tap auf jede Feldkarte öffnet das zentrierte Inspektions-Overlay mit Namen, Sterne-Entwicklung (`★/★★/★★★`), vollen Status-Effekten und **antippbaren Ein-Satz-Skill-Erklärungen**. *(Auf `hand`, `collection`, `shop` und `detail` bleiben Name und Sterne-Badge sichtbar.)*

---

## 5. Querformat-Screen-Verträge für alle Nicht-Kampf-Screens

Alle Screens nutzen `calc(100dvh - 38px)` unter der Top-Statusleiste und arbeiten **ohne äußeres Seitenscrollen**:

| Screen | Layout im Querformat (`915×350` bis `1280×800`) |
| --- | --- |
| **Abenteurer-Lager (Hub)** | Scrollfreies SVG-Panorama über `100 %` der Rest-Höhe mit 6 klar platzierten anklickbaren Orten + Begleiter-Tipp-Ecke. |
| **Schmiede (Deckbuilder)** | Einheitliches **Oben/Unten-Layout** auf allen Geräten: **Oben (aktives Deck)**: schlanke 1-Zeilen-Deck-Steuerleiste (Deck-Select, `+ Neu`, `⋯`-Menü, `deckPowerScore`-Balken, `Assistent ✨` & **Spielen!**-Button) über einer **vollbreiten 1-Reihen-Ansicht (`10×1`)** mit Commander-Slot (`⇄`-Wechsel) links und allen 10 Deck-Karten überlappungsfrei nebeneinander (Artwork, Delay, Skill-Icons, `ATK`/`HP`; auf `compact-landscape` ohne Namen, auf `tall-landscape` mit 1-zeiligem Namen). **Unten (Sammlung, volle Breite)**: 1-Zeilen-Leiste mit Tabs (*Einheiten* / *Anführer* / *Alle*), Suche & kompakten Filter-Dropdowns; `compact-landscape` als **horizontale Karten-Schiene** (`‹`/`›`), `tall-landscape` als vollbreites Multi-Spalten-Grid (Tap = Details/Leveln, `+` = ins Deck, Drag & Drop). |
| **Weltkarte (Kampagne)** | Top-Leiste enthält 6 Fraktions-Emblem-Tabs + Sterne-Zähler; **Links (`64 %`)**: SVG-Regionskarte mit Stationen & 3 Truhen (auf `compact-landscape` sauber in die Fläche skaliert); **Rechts (`36 %`)**: Missions-Detailkarte mit Gegner-Porträt, Stern-Zielen & großem **„Kämpfen!“**-Button. |
| **Schatzwagen (Shop)** | **Links/Mitte**: Standard-Pack & aktive Fraktions-Packs **nebeneinander** auf einen Blick + Pity-Fortschritt + *„Überschuss zerlegen“*. **Pack-Opening**: Vollbild-Stage (`~62dvh` Kartenhöhe) für Pack-Aufreißen & 3 Karten nebeneinander — nichts ragt nach unten heraus. |
| **Kolosseum & Prüfungsturm** | Modus-Tabs in der Top-Leiste (*Freundes-Duell* · *Online-Live* · *Asynchrone Arena*); darunter 2-Spalten-Ansicht (Links: Raumcode / Matchmaking / Verteidigung; Rechts: Liga, Deck-Stärke & Gegner/Stockwerk-Start) komplett ohne Scrollen. |
| **Modals (Karten-Detail, Einstellungen, Sieg/Niederlage)** | Strikt **`max-h-[92dvh] max-w-[94vw]`** im **2-Spalten-Querformat** (Links Kartenbild/Ergebnis-Wappen, Rechts Tabs/Aktionen, interner Scroll-Fallback nur falls nötig). Kein Button darf je unten abgeschnitten werden. |

---

## 6. Referenz-Viewports für das responsive Layout

Die folgenden Viewports dienen als CSS- und Layout-Zielgrößen (`compact-landscape` vs. `tall-landscape`); es besteht **keine** automatische Browser-/Playwright-Testpflicht in der Agenten-Pipeline:

| Geräte-Profil | Viewport | Modus | Design-Ziele |
| --- | --- | --- | --- |
| **Kleines Smartphone (Querformat)** | `667 × 375 px` | `compact-landscape` | `scrollWidth <= clientWidth`; alle 4 Reihen + 3 Handkarten + Commander ohne Scrollen sichtbar |
| **Pixel 8 Pro (Browser mit Adressleiste & Vollbild)** | `915 × 350 px` & `915 × 412 px` | `compact-landscape` | Hub, Battle Arena, Weltkarte, Deckbuilder (2×5-Deck rechts + Grid links), Shop, Kolosseum & alle Modals ohne abgeschnittene Elemente und ohne 2-Achsen-Scrollen |
| **Tablet (Querformat)** | `1024 × 768 px` | `tall-landscape` | Klassische Hand-unten-Arena, großzügige Abstände, keine überdehnten Karten |
| **Desktop** | `1280 × 800 px` | `tall-landscape` | Saubere `max-w-[1440px]`-Zentrierung, angedocktes Kampflog optional |

**Touch-Target-Regel**: Standard `>= 44 × 44 px`; im engen Steuer-Cluster von `compact-landscape` (`<= 520 px` Höhe) mindestens `36 × 36 px` mit ausreichend Abstand gegen Fehltaps.

---

## 7. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F16.1 | Ausrichtung auf Smartphone & Tablet | **100 % Querformat-First** auf allen Geräten (`RotateOverlay` bleibt im Hochformat aktiv) | 2026-12-11 |
| F16.2 | Viewport-Steuerung | **Höhen-Breakpoints (`max-height: 520px` = `compact-landscape` vs. `min-height: 521px` = `tall-landscape`)** statt Breiten-Breakpoints für vertikale Größen; striktes Null-Horizontal-Scrollen & `100dvh`-Einpassung | 2026-12-11 |
| F16.3 | Battle-Arena-Layout | **Hybrid**: **3-Zonen-Layout (Commander + Menü links, 4 Reihen volle Höhe Mitte, 3 Handkarten rechts)** auf `compact-landscape` (inkl. kollabierender leerer Structure-Reihen & Fächer bei `>4` Karten); **klassisches Hand-unten-Layout** auf `tall-landscape` (Tablet/Desktop) | 2026-12-11 |
| F16.4 | Navigation & Screen-Layouts | **Echte Mobile-Game-Shell (`36–40 px` Statusleiste)** ohne 6-Button-Header; Deckbuilder mit fixem **5×2-Artwork-Deck rechts** (Artwork hat Vorrang, Kartendetails per Tap) + intern scrollendem Grid links; Modals max. `92dvh` im 2-Spalten-Querformat | 2026-12-13 |
| F16.5 | Schlachtfeld-Kompaktkarte | Auf `field`-Karten **großes Artwork + fette ATK/HP/Delay-Zahlen + klare Skill-/Status-Symbole** (ohne winzigen Namen/Text; Details beim Antippen) | 2026-12-11 |
| F16.6 | Vollbild & Safe-Areas | **1-Tap-Vollbild-Button** + `env(safe-area-inset-*)` gegen Kamera-Loch + dezenter Hinweis *„Als App speichern (Vollbild)“* + **Pixel 8 Pro (`915×350`/`915×412`) als Referenz-Viewport** | 2026-12-14 |
