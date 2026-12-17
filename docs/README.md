# Beastfront — Projekt-Konzept & Spezifikation

*(Taktisches Auto-Battler-Kartenspiel im Fantasy-Tierwelt-Setting, inspiriert von Tyrant Unleashed)*

Dieses Verzeichnis ist die zentrale Diskussions- und Planungsbasis für die Entwicklung eines rundenbasierten, taktischen Auto-Battler-Kartenspiels mit Deckbuilding-Elementen als WebApp.
Das Dokument dient ausschließlich als Einstiegspunkt und Navigationsanker — alle fachlichen und technischen Details liegen in den verlinkten Einzel-Dokumenten.

---

## Übersicht der Detail-Dokumente

| Nr. | Dokument | Schwerpunkte | Status |
| --- | --- | --- | --- |
| 00 | [TU-Mechanik-Referenz & Übernahme-Vorschlag](./00-tu-mechanik-referenz.md) | Verifizierte Original-Regeln von Tyrant Unleashed (54+1 Skills, Phasen, Schaden, Meta) & Vorschlag für unser Spiel | Verifiziert (Referenz) |
| 01 | [Vision & Setting](./01-vision-und-setting.md) | Spielvision, Abgrenzung zum Original, Thema/Setting, Zielplattformen, MVP-Scope | Abgeschlossen |
| 02 | [Spielmechanik & Regeln](./02-spielmechanik-und-regeln.md) | Deck-Aufbau, Kartentypen, Spielfeld-Slots, Rundenablauf, Kampf- & Endbedingungen | Abgeschlossen |
| 03 | [Fraktionen & Skills](./03-fraktionen-und-skills.md) | Fraktions-Archetypen, Synergien, Skill-Registry-Katalog, Targeting, Balancing | Abgeschlossen |
| 04 | [Meta-Game & Progression](./04-metagame-und-progression.md) | Spielmodi, Sammlung, Deckbuilder, Upgrade & Fusion (Salvage), Ökonomie, Persistenz | Abgeschlossen |
| 05 | [KI-Gegner & Simulation](./05-ki-gegner-und-simulation.md) | Deterministischer PRNG, Monte-Carlo-KI (Web Worker), Schwierigkeitsgrade, Determinization & Balancing-CLI | Abgeschlossen |
| 06 | [UI/UX & Visuelles Design](./06-ui-ux-und-visuelles-design.md) | Screens, Battle-Arena-Layout, Kartendesign, Event-Animationen, Audio & Accessibility | Abgeschlossen |
| 07 | [Technische Architektur](./07-technische-architektur.md) | Tech-Stack, Engine/UI-Trennung, Event-Protokoll, Ordnerstruktur, Datenmodell, Backend | Abgeschlossen |
| 08 | [Roadmap & Entwicklungsprozess](./08-roadmap-und-entwicklungsprozess.md) | Meilensteine von Phase 0 bis PvP, AI-Agenten-Workflow, Testing & Risiken | Abgeschlossen |
| 09 | [Skill-Spezifikation & Engine-Vertrag](./09-skill-spezifikation.md) | `instanceId`-Snapshot, `expiresAfterTurn`, 11 Welle-1-Skills, alle 54+1 TU-Skills, TS-Vertrag | Abgeschlossen |
| 10 | [Karten-Design & Vollständiger Katalog](./10-karten-design-und-katalog.md) | Power-Budget-Formeln, Monotonie-Garantie, alle 74 Karten (9 Commander + 65 Karten, Welle 1–3) + 2 Summon-Tokens | Abgeschlossen |
| 11 | [Ökonomie, Salvage & Progression](./11-oekonomie-und-progression.md) | Gold/SP-Kurven, Onboarding-Starter-Deck, 25%-Salvage ohne Fusions-Klippe, Booster/Pity, PvE-Kampagne, PvP-Arena | Abgeschlossen |
| 12 | [Engine- & Datenmodell-Vertrag](./12-engine-und-datenmodell-vertrag.md) | Dateibaum, `types.ts`, `BattleEvent[]`, PRNG, Skill-Registry, Worker-KI, `SaveDataV1`, `ActiveMatchSnapshot`, Phase-7-Supabase-Schema, Tests | Abgeschlossen |
| 13 | [Kinder-UX, Tutorial & Visuelles Redesign](./13-kinder-ux-tutorial-und-redesign.md) | Zielgruppe 10-Jährige, Progressive Unlock, Story-Prolog, Abenteurer-Lager-Hub, SVG-Biom-Arenen, Kampf-Juice, Booster-Spektakel, Deck-Assistent | Abgeschlossen |
| 14 | [Große Weltkarten-Kampagne, Katalog & Prüfungsturm](./14-kampagne-weltkarte-und-pruefungsturm.md) | 64 Stationen (48 Hauptpfad + 16 Rückkehr-Pfade), 3-Akt-Story & Kodex, 3-Sterne & Regions-Truhen, Bosse & Taktik-Rätsel, +18 sammelbare Karten, Prüfungsturm | Abgeschlossen |
| 15 | [1vs1 Live-PvP & Multiplayer-Architektur](./15-live-pvp-und-multiplayer.md) | Freundes-Duell (`BAER-42`), Online-Matchmaking (`deckPowerScore` + Bot-Fallback), 25-s-Timer, Tier-Emotes, Anonymous Auth & Realtime (`0002_live_pvp.sql`) | Abgeschlossen |
| 16 | [Mobile- & Tablet-Querformat-UX](./16-mobile-und-tablet-querformat-ux.md) | Höhen-Breakpoints (`<= 520 px`), 3-Zonen-Handy-Arena, Schlachtfeld-Kompaktkarte, Mobile-Game-Shell, Referenz-Viewports | Abgeschlossen |
| 18 | [Kampagnen-Story & Dialog-Skript](./18-kampagnen-story-und-dialoge.md) | Charakter-Stimmen, Missions-Briefings, Dialog-Szenen, In-Battle-Barks & Kodex-Texte für alle 6 Regionen | Abgeschlossen |

---

## Arbeitsweise mit dieser Dokumentation

1. **Gezielt diskutieren**: Jedes Thema besitzt ein eigenes Dokument mit konkreter Ausgangsbasis, Design-Optionen und nummerierten offenen Fragen (z. B. `F1.1`, `F2.3`).
2. **Entscheidungen festhalten**: Sobald eine Frage geklärt ist, wird die gewählte Option in der Tabelle **Getroffene Entscheidungen** am Ende des jeweiligen Dokuments eingetragen und der Status in dieser Übersicht aktualisiert.
3. **Grundlage für die Umsetzung**: Sobald die Kern-Entscheidungen (insbesondere Dokumente `01` bis `03` sowie `07`) stehen, dienen die Dokumente direkt als verbindliche Spezifikation für den Projekt-Aufbau und die AI-gestützte Implementierung.

---

## Empfohlene Diskussionsreihenfolge

1. **[01-vision-und-setting.md](./01-vision-und-setting.md)** — Ziel, Thema, Plattformen und MVP-Grenze festlegen.
2. **[02-spielmechanik-und-regeln.md](./02-spielmechanik-und-regeln.md)** — Exakte Kampf- und Rundenregeln fixieren (entscheidend für die Engine).
3. **[03-fraktionen-und-skills.md](./03-fraktionen-und-skills.md)** — Fraktionen und das erste Skill-Set für das Starter-Deck definieren.
4. **[04-metagame-und-progression.md](./04-metagame-und-progression.md)** — Spielmodi, Deckbuilder-Funktionen und Upgrade-/Fusions-Tiefe bestimmen.
5. **[05-ki-gegner-und-simulation.md](./05-ki-gegner-und-simulation.md)** — KI-Strategie (Monte Carlo), Schwierigkeitsgrade und Simulations-Performance klären.
6. **[06-ui-ux-und-visuelles-design.md](./06-ui-ux-und-visuelles-design.md)** — Layout der Battle Arena, Kartendarstellung, Artworks und Animationen gestalten.
7. **[07-technische-architektur.md](./07-technische-architektur.md)** — Tech-Stack, State-Management, Event-Schnittstelle und Persistenz-Strategie abnehmen.
8. **[08-roadmap-und-entwicklungsprozess.md](./08-roadmap-und-entwicklungsprozess.md)** — Entwicklungsphasen, Agenten-Regeln und Qualitätskriterien finalisieren.
9. **[09-skill-spezifikation.md](./09-skill-spezifikation.md)** — Exakte Engine-Semantik, Trigger, Status-Ablauf und vollständige Skill-Wellen (`54+1` TU-Skills).
10. **[10-karten-design-und-katalog.md](./10-karten-design-und-katalog.md)** — Power-Budget-Formeln und alle 74 Karten (inkl. `Single`/`Dual`/`Quad`-Leveltabellen).
11. **[11-oekonomie-und-progression.md](./11-oekonomie-und-progression.md)** — Währungen, SP-Upgrade-/Salvage-Tabellen, Booster-Pity und Pacing festlegen.
12. **[12-engine-und-datenmodell-vertrag.md](./12-engine-und-datenmodell-vertrag.md)** — Verbindliche TypeScript-Verträge (`types.ts`, `BattleEvent[]`, Worker, `SaveDataV1`) und Vitest-Testmatrix für Phase 1–5.
13. **[13-kinder-ux-tutorial-und-redesign.md](./13-kinder-ux-tutorial-und-redesign.md)** — Zielgruppe 10-jährige Kinder, Story-Prolog, Progressive Unlock, Abenteurer-Lager-Hub, SVG-Biom-Arenen & Deck-Assistent.
14. **[14-kampagne-weltkarte-und-pruefungsturm.md](./14-kampagne-weltkarte-und-pruefungsturm.md)** — Große 3-Akt-Weltkarte (48 Hauptpfad + 16 Rückkehr-Stationen), Kodex, 3-Sterne-System, Bosse, Taktik-Rätsel, +18 sammelbare Karten & Prüfungsturm.
15. **[15-live-pvp-und-multiplayer.md](./15-live-pvp-und-multiplayer.md)** — 1vs1 Live-PvP (Freundes-Duell & Online-Matchmaking), `deckPowerScore`-Fairness, Emotes & Supabase Realtime.
16. **[16-mobile-und-tablet-querformat-ux.md](./16-mobile-und-tablet-querformat-ux.md)** — Verbindlicher Smartphone- & Tablet-Querformat-Vertrag (Höhen-Breakpoints, Hybrid-Arena, Kompaktkarte & Referenz-Viewports).

> **Artwork-Review-Tracker:** Den aktuellen Erzeugungs- und Qualitätsstand aller 76 Karten-Artworks (`hd-unreviewed` / `grid-draft` / `rework-hd` / `hd-approved`) dokumentiert [artworks-status.md](./artworks-status.md).
