[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen (Audit-Stand: 2026-12-10)

# 01 – Vision & Setting

## 1. Ausgangsbasis

- **Spieltitel**: **Beastfront** (`F1.1`)
- **Vorbild**: Das mobile Deckbuilding-Spiel *Tyrant Unleashed* (schneller, rundenbasierter Auto-Battler mit Commander, Einheiten, Gebäuden und Fraktions-Synergien).
- **Zielplattform**: Eine **Mobile-First-WebApp im Querformat (Landscape)** (`F1.3`), PWA-installierbar und responsive auf Desktop-Browsern, da das Spielprinzip auf rundenbasierter Logik, Kartenwerten und 2D-Animationen ohne komplexe 3D-Echtzeitphysik basiert.
- **Kernerlebnis**: Kurze, taktische Matches (**ca. 2–5 Minuten** mit 10-Karten-Decks, `F1.6`), bei denen die strategische Tiefe im **Deckbuilding** (Karten-Synergien, Delay-Timing, Fraktionen) und in der **Ausspiel-Reihenfolge** im Kampf liegt.

---

## 2. Detaillierte Aspekte & Festgelegtes Design

### 2.1 Abgrenzung zum Original (IP & Eigenständigkeit)
Um urheber- und markenrechtliche Probleme auszuschließen und eine unverwechselbare Identität zu schaffen, werden **keine** geschützten Namen, Lore-Texte, Grafiken oder exakten Kartendaten aus *Tyrant Unleashed* kopiert:
- Eigener Spieltitel (**Beastfront**) und eigene Fantasy-Tierwelt-Lore.
- Eigenständige Tier-Fraktionen (**Eisenbau**, **Sturmschwinge**, **Giftzahn-Klan**, **Tiefschwarm**, **Sonnenhain**, **Urgeister**; Details in [03-fraktionen-und-skills.md](./03-fraktionen-und-skills.md)).
- Eigene Kartennamen, Artworks und visuelle Sprache (etablierte Genre-Begriffe wie *Attack*, *HP*, *Armor*, *Poison*, *Heal* werden frei genutzt).

### 2.2 Setting & Thema (Weltbau)
| Option | Beschreibung | Visuelle Wirkung / UI-Ton | Bewertung |
| --- | --- | --- | --- |
| **A: Post-Apokalyptisches Sci-Fi** | Überlebende, Raider, Mutanten, High-Tech-Orden, Bio-Xenos | Düster, metallisch, Neon-Akzente | Verworfen (zu nah am Original) |
| **B: Cyberpunk / Corporate Warfare** | Konzerne, Street-Gangs, Cyber-Bio-Experimente, KI-Kulte | Dunkel, Neon, HUD-Stil | Verworfen |
| **C: Dark Fantasy / Magie-Tech** | Imperium, Kultisten, Bestien, Untote, Konstrukte | Pergament, Edelsteine, Runen | Verworfen |
| **D: Space Opera** | Sternenreiche, Piraten, Schwarm-Aliens, Roboter-Legionen | Tiefes Blau/Violett, Hologramm-UI | Verworfen |
| **E: Fantasy-Tierwelt *(Gewählt – `F1.2`)*** | Eigenständige Tier-Fraktionen (Bären/Dachse, Greifvögel/Füchse, Schlangen/Wölfe, Insekten/Spinnen, Elche/Eulen/Kraniche, Urgeister) mit Bauen, Wachtürmen, Totems & Schreinen als Structures | Warmes, dunkles Natur-/Fantasy-UI mit klaren Fraktionsfarben & Emblemen | **Verbindlich gewählt** — hoher Wiedererkennungswert, starke visuelle Kontraste, komplett eigenständig |

### 2.3 Zielplattformen, PWA & Nutzungskontext
- **Mobile-First im Querformat (Landscape, `F1.3`/`F6.1`)**: Die Battle Arena wird für Touch-Bedienung im Smartphone-Querformat entworfen (Tap-to-Inspect + Tap/Drag-to-Play statt Hover, Safe-Area-Insets, Rotate-Hinweis im Hochformat — Details in [06-ui-ux-und-visuelles-design.md](./06-ui-ux-und-visuelles-design.md)).
- **Desktop-Browser (Responsive)**: Nutzt denselben Querformat-Aufbau auf breiteren Bildschirmen (`16:9`) mit zusätzlichem Platz für dauerhaft einblendbares Kampflog und optionale Hover-Vorschauen.
- **PWA & Offline-Fähigkeit**: Über `manifest.webmanifest` (`display: standalone`, `orientation: landscape`) und App-Shell-Caching installierbar. Lokale Modi (Quick Battle, Deckbuilder, PvE-Kampagne) funktionieren komplett offline via `localStorage`; Online-PvP (Phase 7) erfordert eine aktive Verbindung.

### 2.4 Projektziel & Monetarisierungs-Leitlinie
- **Öffentliches Web-Spiel mit asynchronem PvP (`F1.4`)**: Architektur und Datenmodell werden von Tag 1 an für einen sauberen Übergang von lokalem `localStorage` (Phase 5–6) zu Supabase-Cloud-Accounts & serverseitig validiertem PvP (Phase 7) ausgelegt.
- **Fair-Play ohne Pay-to-Win (`F4.4`)**: Kein Echtgeld-Shop, keine Pay-to-Win-Barrieren und **kein Energie-/Stamina-System**. Alle Währungen (**Gold** & **Salvage Points `SP`**) werden ausschließlich durch Spielen verdient.

### 2.5 Phasen-Abgrenzung: MVP (Phase 5) vs. Meta-Ausbau (Phase 6) vs. Online-PvP (Phase 7)
| Bereich | MVP (Phase 1–5 – Spielbarer Kern) | Meta-Game-Ausbau (Phase 6) | Online & PvP (Phase 7) |
| --- | --- | --- | --- |
| **Kampf-Engine** | Komplette 4-Phasen-Pipeline, 11 Welle-1-Skills, Seeded PRNG, `BattleConfig.bges[]` (initial leer) | Welle-2/3-Skills per `ReleaseConfig` zuschaltbar, BGE-Nutzung in Kampagne | Serverseitige Replay-Validierung via Supabase Edge Functions (`battleEngine.ts`) |
| **Kartenpool** | 3 Starter-Fraktionen, 3 Commander + 24 Karten (Welle 1) | Ausbau über Welle 2 & 3 bis 5+1 Fraktionen, 9 Commander + 65 Karten = 74 Karten | Vollkatalog inkl. Saison-Meta |
| **Gegner & Modi** | Quick Battle (Standard/Surge) gegen Monte-Carlo-KI (Web Worker), Spiegelmatch | PvE-Kampagne (6 Kapitel / 24 Missionen, feste Boss-Decks & Commander-Unlocks) | Asynchrone PvP-Arena (Verteidigungs-Deck-Snapshots, Elo/Ligen, Saisons, BGEs) |
| **Progression & Ökonomie** | Deckbuilder (5 Slots, `localStorage`), Onboarding-Startpaket, Gold/SP, Standard-Booster (`100 Gold`) + Pity, Single-Leveln & Commander-Leveln (`Lv 1–10`) | Dual-/Quad-Fusion, manuelles & Auto-Salvage (25% ohne Klippe, Anti-Softlock), Direkt-Crafting, Fraktions-Booster (`130 Gold`) | Saison-Belohnungen, Tages-Siegbonus, Cloud-Save-Migration |
| **UI, Tooling & Audio** | Mobile-Landscape-Arena, SVG-Platzhalter, `1x/2x/Instant`, Auto/Skip, Kampflog, Reload-Recovery, Balancing-CLI | Feinschliff, Web-Audio-SFX (mit Mute), echte Artworks | Arena-Hub, Ranglisten, Replay-Ansicht |

---

## 3. Historische Diskussionspunkte *(alle entschieden)*

Alle ursprünglichen Fragen `F1.1` bis `F1.6` sind verbindlich geklärt (siehe Tabelle unten):
- ~~**F1.1 – Arbeitstitel / Spielname**~~ → **Beastfront**
- ~~**F1.2 – Setting & Art-Style**~~ → **Fantasy-Tierwelt-Setting**
- ~~**F1.3 – Zielplattform-Priorität**~~ → **Mobile-First, Querformat (Landscape), PWA-fähig**
- ~~**F1.4 – Projektziel & Zielgruppe**~~ → **Öffentliches Web-Spiel mit PvP**
- ~~**F1.5 – MVP-Umfang**~~ → **Quick Battle + Deckbuilder + Basis-Ökonomie (Phase 5)**
- ~~**F1.6 – Match-Dauer**~~ → **2–5 Minuten (10-Karten-Decks)**

---

## 4. Getroffene Entscheidungen

| ID | Thema | Entscheidung | Datum |
| --- | --- | --- | --- |
| F1.1 | Spielname / Arbeitstitel | **Beastfront** | 2026-12-09 |
| F1.2 | Setting & Thema | **Fantasy-Tierwelt-Setting** (eigenständige Tier-Fraktionen & Welt, keine IP-Übernahme aus TU) | 2026-12-09 |
| F1.3 | Primäre Plattform | **Mobile-First, Querformat-optimiert (Landscape)** (PWA-fähig, responsive auch auf Desktop) | 2026-12-09 |
| F1.4 | Projektziel | **Öffentliches Web-Spiel mit PvP** | 2026-12-09 |
| F1.5 | MVP-Scope | **Quick Battle + Deckbuilder** im MVP (`localStorage`, danach PvE-Kampagne & Online-PvP) | 2026-12-09 |
| F1.6 | Ziel-Match-Dauer | **Schnelle Matches (ca. 2–5 Minuten)** mit 10-Karten-Decks | 2026-12-09 |
| F1.7 | Zielgruppe & Abenteuer-Ausrichtung | **10-jährige Kinder** im lebendigen Fantasy-Abenteuer-Stil, mit interaktivem Story-Prolog, Progressive Unlock & 66+4-Weltkarten-Kampagne (siehe [docs/13](./13-kinder-ux-tutorial-und-redesign.md) & [docs/14](./14-kampagne-weltkarte-und-pruefungsturm.md)) | 2026-12-11 |
| F1.8 | Live-Multiplayer-Ausbau | **1vs1 Live-PvP** (Freundes-Duell per Raumcode + Online-Matchmaking mit Bot-Fallback) zusätzlich zur Asynchronen Arena (siehe [docs/15](./15-live-pvp-und-multiplayer.md)) | 2026-12-11 |
