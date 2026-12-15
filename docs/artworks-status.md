[← Zurück zur Übersicht](./README.md) | **Stand:** 2026-12-14

# Artwork-Review-Tracker (76/76 Karten-Ziel)

Dieses Dokument verfolgt den Erzeugungs- und Qualitäts-Status aller **76 Karten-Artworks** (`9` Commander + `65` Hauptkarten + `2` Tokens).

## Status-Legende

| Status | Bedeutung |
| --- | --- |
| `hd-unreviewed` | Vorhandenes Einzelbild (`864×1152 px`), noch nicht final im UI/Review geprüft |
| `grid-draft` | Aus `2×2`- (`~400–550 px`) oder `3×3`-Kontaktbögen (`~270–320 px` Breite) zugeschnittene Vorab-Version; spart Tokenkosten beim Komplettieren und ist auf Handy/Tablet voll einsatzfähig |
| `rework-hd` | Vom Nutzer nach Sichtung für hochauflösende Einzel-Nachlieferung (`864×1152 px`) vorgemerkt |
| `hd-approved` | Final abgenommenes HD-Artwork |
| `missing` | Noch kein Bild vorhanden |

**Zuschneide-Aufruf (Beispiel `3×3`-Sheet, leere Slots mit `""` oder `"-"` überspringen):**
```powershell
powershell -File scripts/split-artwork-grid.ps1 -InputPath sheet.png -Cols 3 -Rows 3 -Ids @("vf_06","vf_09","vf_11","vf_13","hh_01","hh_02","hh_03","hh_04","")
```

## Aktuelle Bilanz

- **Gesamt:** `43 / 76` aktiv (`35` `hd-unreviewed`, `8` `grid-draft`, `1` `rework-hd`, `32` `missing`) *(alle `9/9` Commander, `15/15` Eisenbau und `14/15` Sturmschwinge aktiv; `sw_10` für Sturm-Gepard zur Neugenerierung vorgemerkt; offen: `sw_10` [rework-hd], `vf_06`, `vf_09`, `vf_11`, `vf_13`, `hh_01`–`hh_10`, `sc_01`–`sc_10`, `pm_01`–`pm_06`, `tok_spark`, `tok_larva`)*

## Vollständige Liste (76 Karten)

| ID | Name | Fraktion | Typ | Status | Auflösung | Notiz / Review |
| --- | --- | --- | --- | --- | --- | --- |
| `cmd_ib_brann` | Bärenhauptmann Brann | ironburrow | commander | `hd-unreviewed` | `864x1152` | |
| `cmd_sw_nyx` | Sturmjägerin Nyx | stormwing | commander | `hd-unreviewed` | `864x1152` | |
| `cmd_vf_krax` | Sumpffürst Krax | venomfang | commander | `hd-unreviewed` | `864x1152` | |
| `cmd_hh_skarr` | Schwarmmutter Skarr | hollowhive | commander | `grid-draft` | `406x542` | Sheet 01 |
| `cmd_sc_oron` | Hainwächter Oron | suncrest | commander | `grid-draft` | `406x542` | Sheet 01 |
| `cmd_ib_torin` | Bastionsmeister Torin | ironburrow | commander | `hd-unreviewed` | `864x1152` | |
| `cmd_sw_veyra` | Himmelsspäherin Veyra | stormwing | commander | `hd-unreviewed` | `864x1152` | |
| `cmd_vf_malakor` | Blutrufer Malakor | venomfang | commander | `grid-draft` | `406x542` | Sheet 01 |
| `cmd_pm_sylva` | Urgeist-Orakel Sylva | primordial | commander | `grid-draft` | `406x542` | Sheet 01 |
| `ib_01` | Schilddachs-Knappe | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_02` | Höhlen-Biber | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_03` | Granit-Palisade | ironburrow | structure | `hd-unreviewed` | `864x1152` | |
| `ib_04` | Eisendachs-Wächter | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_05` | Bastions-Schrein | ironburrow | structure | `hd-unreviewed` | `864x1152` | |
| `ib_06` | Schnappschildkröte | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_07` | Berg-Braunbär | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_08` | Runenpanzer-Grizzly | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_09` | Festungs-Dachs | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_10` | Steinpanzer-Schildkröte | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `ib_11` | Uralte Bären-Zitadelle | ironburrow | structure | `hd-unreviewed` | `864x1152` | |
| `ib_12` | Runen-Bastion | ironburrow | structure | `hd-unreviewed` | `864x1152` | |
| `ib_13` | Titanen-Bär | ironburrow | assault | `hd-unreviewed` | `864x1152` | |
| `sw_01` | Flinkfuchs-Späher | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_02` | Klippen-Luchs | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_03` | Wind-Spähturm | stormwing | structure | `hd-unreviewed` | `864x1152` | |
| `sw_04` | Sturmfalke | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_05` | Belagerungs-Katapult | stormwing | structure | `hd-unreviewed` | `864x1152` | |
| `sw_06` | Blitz-Wiesel | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_07` | Donner-Schwinge | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_08` | Himmelsfürst-Greif | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_09` | Orkan-Falke | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_10` | Sturm-Gepard | stormwing | assault | `rework-hd` | `864x1152` | Priorität 1: Neu als Sturm-Gepard (Storm Cheetah, B3) |
| `sw_11` | Donnersturm-Adler | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_12` | Mörser-Schwinge | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `sw_13` | Sturm-Felsadler | stormwing | assault | `hd-unreviewed` | `864x1152` | |
| `vf_01` | Giftzahn-Viper | venomfang | assault | `grid-draft` | `406x542` | Sheet 02 |
| `vf_02` | Knurr-Wolf | venomfang | assault | `grid-draft` | `406x542` | Sheet 02 |
| `vf_03` | Dornenwall | venomfang | structure | `grid-draft` | `406x542` | Sheet 02 |
| `vf_04` | Sumpfeber | venomfang | assault | `grid-draft` | `406x542` | Sheet 02 |
| `vf_05` | Sumpf-Totem | venomfang | structure | `hd-unreviewed` | `864x1152` | HD nachgezogen |
| `vf_06` | Wüsten-Skorpion | venomfang | assault | `missing` | `-` | |
| `vf_07` | Alpha-Schattenwolf | venomfang | assault | `hd-unreviewed` | `864x1152` | HD nachgezogen |
| `vf_08` | Klingen-Mantikore | venomfang | assault | `hd-unreviewed` | `864x1152` | |
| `vf_09` | Tollwut-Keiler | venomfang | assault | `missing` | `-` | |
| `vf_10` | Säure-Kobra | venomfang | assault | `hd-unreviewed` | `864x1152` | |
| `vf_11` | Blutzahn-Alpha | venomfang | assault | `missing` | `-` | |
| `vf_12` | Fluch-Hyäne | venomfang | assault | `hd-unreviewed` | `864x1152` | |
| `vf_13` | Gift-Basilisk | venomfang | assault | `missing` | `-` | |
| `hh_01` | Schwarm-Krähe | hollowhive | assault | `missing` | `-` | |
| `hh_02` | Aschen-Motte | hollowhive | assault | `missing` | `-` | |
| `hh_03` | Chitin-Nestwall | hollowhive | structure | `missing` | `-` | |
| `hh_04` | Netz-Weberin | hollowhive | assault | `missing` | `-` | |
| `hh_05` | Sporen-Pilz | hollowhive | structure | `missing` | `-` | |
| `hh_06` | Säure-Skarabäus | hollowhive | assault | `missing` | `-` | |
| `hh_07` | Nebel-Krähe | hollowhive | assault | `missing` | `-` | |
| `hh_08` | Grab-Tarantel | hollowhive | assault | `missing` | `-` | |
| `hh_09` | Bann-Mantis | hollowhive | assault | `missing` | `-` | |
| `hh_10` | Seuchen-Königin | hollowhive | assault | `missing` | `-` | |
| `sc_01` | Morgentau-Kranich | suncrest | assault | `missing` | `-` | |
| `sc_02` | Lichtungs-Eule | suncrest | assault | `missing` | `-` | |
| `sc_03` | Runenbaum-Wächter | suncrest | structure | `missing` | `-` | |
| `sc_04` | Hain-Elch | suncrest | assault | `missing` | `-` | |
| `sc_05` | Sonnen-Obelisk | suncrest | structure | `missing` | `-` | |
| `sc_06` | Goldfeder-Kranich | suncrest | assault | `missing` | `-` | |
| `sc_07` | Sonnen-Wisent | suncrest | assault | `missing` | `-` | |
| `sc_08` | Alteiche-Elch | suncrest | assault | `missing` | `-` | |
| `sc_09` | Dämmerungs-Eule | suncrest | assault | `missing` | `-` | |
| `sc_10` | Sonnen-Elch Patriarch | suncrest | assault | `missing` | `-` | |
| `pm_01` | Äther-Kirin | primordial | assault | `missing` | `-` | |
| `pm_02` | Urgeist-Behemoth | primordial | assault | `missing` | `-` | |
| `pm_03` | Runen-Monolith | primordial | structure | `missing` | `-` | |
| `pm_04` | Nebel-Chimäre | primordial | assault | `missing` | `-` | |
| `pm_05` | Funken-Phönix | primordial | assault | `missing` | `-` | |
| `pm_06` | Weltengeist-Leviathan | primordial | assault | `missing` | `-` | |
| `tok_spark` | Äther-Funke | primordial | assault | `missing` | `-` | |
| `tok_larva` | Sporen-Larve | hollowhive | assault | `missing` | `-` | |
