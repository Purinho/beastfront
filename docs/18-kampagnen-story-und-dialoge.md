[← Zurück zur Übersicht](./README.md) | **Status:** Abgeschlossen — Alle 6 Regionen (64 Stationen) ausgearbeitet (Stand: 2026-12-17)

# 18 – Kampagnen-Story, Dialog-Skript & Kodex

Dieses Dokument enthält das ausformulierte Story- und Dialog-Skript zur 3-Akt-Weltkarte aus [14-kampagne-weltkarte-und-pruefungsturm.md](./14-kampagne-weltkarte-und-pruefungsturm.md).

---

## 1. Charakter-Stimmen & Stil-Leitfaden

- **Zielton:** Abenteuer-Serie für ~10-Jährige, **leicht düsterer** angelegt — warmherzige Kameradschaft unter Verbündeten, aber spürbare Fallhöhe, kalte Mysterien und echter Ernst bei der drohenden Entkräftung der Welt.
- **Längen-Disziplin:** Briefings maximal **1 Satz**, Dialoge **3–5 knackige Sprechblasen**, In-Battle-Barks maximal **1 kurze Zeile** (damit das Lesetempo im Gefecht hoch bleibt).
- **Sprecher-Profile (Regionen 1–6):**
  - **Region 1 (*Eisenbau*):**
    - **Professor Uhu (`prof_uhu`):** Warm, neugierig und beobachtend — hinter seiner Gelehrten-Ruhe steckt jedoch echte Sorge um das zerbrechende Gleichgewicht.
    - **Meister Barto (`comp_barto`, Dachs-Schmied):** Brummig-herzlich, bodenständig; denkt in Balken, Eisenstangen und sauberem Handwerk.
    - **Bärenhauptmann Brann (`cmd_ib_brann`):** Stolz, beschützend und argwöhnisch gegen Fremde — respektiert am Ende nur Taten auf dem Schlachtfeld.
    - **Bastionsmeister Torin (`cmd_ib_torin`):** Alter, wortkarger Veteran; hart und pragmatisch, prüft ohne Schonung.
    - **Schildwache Grumm (`npc_ib_grumm`, Miniboss):** Pflichtbewusster Wachposten unter Strom, schnell im Vorwurf, aber nicht blind für Beweise.
  - **Region 2 (*Sturmschwinge*):**
    - **Kira (`comp_kira`, Flinkfuchs):** Flink, schlagfertig und neugierig — kaschiert mit Witz ihre Sorge über die plötzlich abreißenden Aufwinde.
    - **Sturmjägerin Nyx (`cmd_sw_nyx`):** Stolz, schnell entschlossen, argwöhnisch gegen den Giftzahn-Klan; duldet kein Zögern.
    - **Himmelsspäherin Veyra (`cmd_sw_veyra`):** Kühle Strategin aus den höchsten Gipfeln — hat den fernen Riss am Horizont schon gesehen und prüft gnadenlos auf Tempo und Präzision.
    - **Windwächter Falk (`npc_sw_falk`, Miniboss):** Angespannter Brückenkommandant am Grat.
  - **Region 3 (*Giftzahn-Klan*):**
    - **Vex (`comp_vex`, Viper-Späherin):** Ruhig, wachsam, leicht trocken-ironisch; kennt jede trügerische Wurzel im Moor.
    - **Sumpffürst Krax (`cmd_vf_krax`):** Zäh, verbittert über das Misstrauen der Nachbarn, aber tief verbunden mit dem sterbenden Sumpf.
    - **Blutrufer Malakor (`cmd_vf_malakor`):** Düsterer, uralter Ritual-Veteran; glaubt, nur erbarmungslose Stärke übersteht den Zerfall.
    - **Moorhüterin Zora (`npc_vf_zora`, Miniboss):** Wachsame Hüterin der Nebelfurt.
  - **Region 4 (*Tiefschwarm*):**
    - **Krag (`comp_krag`, Skarabäus):** Bedächtig, trocken-humorig; hört das Summen der Leuchtkristalle wie Musik und leidet still unter der wachsenden Dunkelheit.
    - **Schwarmmutter Skarr (`cmd_hh_skarr`):** Stolze, schützende Königin der Tiefe; fürchtet Plünderer aus der Oberwelt, urteilt aber gerecht.
    - **Chitin-Wächter Vorak (`npc_hh_vorak`, Miniboss):** Misstrauischer Schwarm-Posten am Sporen-Tunnel.
  - **Region 5 (*Sonnenhain*):**
    - **Lina (`comp_lina`, Schneeeule):** Sanft, klarblickend, eine ehemalige Schülerin von Professor Uhu; spürt die kalten Schatten auf der Lichtung zuerst.
    - **Hainwächter Oron (`cmd_sc_oron`):** Ehrwürdig, streng und traditionsbewusst; verlangt Beweise statt Hoffnung.
    - **Geweih-Hüter Tarek (`npc_sc_tarek`, Miniboss):** Wachsamer Elch-Hüter der Runenbrücke.
  - **Region 6 (*Urgeister*):**
    - **Aurelius (`comp_aurelius`, Kristallfuchs):** Uralt, ruhig und bildhaft in seiner Sprache; kennt Sylva seit Jahrhunderten und trägt stille Hoffnung.
    - **Weltengeist Sylva (`cmd_pr_sylva`):** Erschöpfte, verzweifelte Hüterin des Weltengeist-Herzens — nicht böse, sondern von der Angst getrieben, ein zu schwaches Bündnis werde den Riss endgültig sprengen.
    - **Echo-Wächter Solon (`npc_pr_solon`, Miniboss):** Uralter Monolith-Hüter am Sternenpfad.
- **Format-Konvention:** Jede Station dokumentiert `ID`, `Typ`, `Briefing (briefingTextKey)`, ggf. `Pre-Dialog` / `Post-Dialog` (`speakerId`, `mood`), `In-Battle-Barks` (`battle_start`, `low_hp`, `boss_phase`, `victory`) sowie `Kodex`-Freischaltungen (`codexUnlockIds`).

---

## 2. Region 1: Steinkamm-Minen (*Eisenbau* · Akt 1 · Hauptpfad)

### `c1_m1` — Grenzposten *(Einstiegs-Duell)*
- **Briefing:** *Frische Erdbeben haben das Nordtor der Steinkamm-Minen erschüttert — und die Schildwachen lassen niemanden mehr passieren.*
- **Pre-Dialog:**
  1. `prof_uhu` *(alert)*: „Siehst du den grauen Staub an den Stützbalken? Das war kein gewöhnliches Beben — der Stein hier fühlt sich eiskalt an.“
  2. `comp_barto` *(alert)*: „Halt! Kein Schritt weiter, Eule — und nimm deinen jungen Fährtenleser gleich wieder mit! Hauptmann Brann hat alle Pässe dichtgemacht.“
  3. `prof_uhu` *(neutral)*: „Meister Barto, wir suchen keinen Streit. Aber wenn schon eure tiefsten Erz-Adern zittern, dann steckt mehr dahinter als ein Erdrutsch.“
  4. `comp_barto` *(determined)*: „Reden kann jeder, wenn die Stollen wackeln. Zeig erst mal am Brett, dass dein Deck so viel taugt wie dein Mut!“
- **Post-Dialog:**
  1. `comp_barto` *(neutral)*: „Hm. Saubere Deckung — für einen Fremden gar nicht übel. Vielleicht hast du doch nicht die Finger an unseren Vorräten.“
  2. `prof_uhu` *(determined)*: „Vorräten? Vermisst Eisenbau etwa Erz?“
  3. `comp_barto` *(alert)*: „Nicht verschwunden — *erloschen*, als würde der Fels von innen auskühlen. Wenn du bis zu Brann willst, musst du durch die verschütteten Stollen!“
- **Kodex-Freischaltung:** `codex_r1_mines`

### `c1_m2` — Eingestürzter Stollen *(Taktik-Rätsel 1)*
- **Briefing:** *Geröll donnert von der Decke — durchbrich die Schildreihe in wenigen Zügen, bevor der Durchgang komplett einstürzt!*
- **Uhu-Hinweis (`hintTextKey`):** *„Die Schildreihe fängt jeden geraden Schlag ab. Achte auf den Schutz-Wert und nutze deine Angreifer in der richtigen Reihenfolge!“*

### `c1_m3` — Eisenbau-Bollwerk *(Wetter-Duell · `bge_iron_ward`)*
- **Briefing:** *Aufgeschreckte Runensteine an den Tunnelwänden flackern unruhig und hüllen jede Einheit in ein zitterndes Schutz-Bollwerk.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_barto`, *alert*): „Die alten Runen spüren das Beben — hier gibt es keine leichten Treffer!“

### `c1_m4` — Das Eisentor *(Miniboss · Schildwache Grumm)*
- **Briefing:** *Am großen Eisentor riegelt Schildwache Grumm den Hauptschacht ab — überzeugt, dass die Nachbarreiche hinter dem Kraftverlust stecken.*
- **Pre-Dialog:**
  1. `npc_ib_grumm` *(alert)*: „Zurückbleiben! Erst flackern die Laternen, dann verstummt das Erz — und jetzt schickt der Wind plötzlich Späher in unsere Stollen!“
  2. `comp_barto` *(alert)*: „Spar dir den Atem, Grumm. Ich habe diesen Fährtenleser selbst durch das Tor gelassen — da ist kein Sturmvogel dabei.“
  3. `npc_ib_grumm` *(determined)*: „Hauptmann Brann traut keinem einzigen Reich außerhalb des Berges mehr, Barto! Wer weiterwill, muss am Eisentor vorbei!“
  4. `prof_uhu` *(determined)*: „Verteidigung aus Angst macht blind, Grumm. Aber gut — dann sprechen wir deine Sprache!“
- **In-Battle-Barks:**
  - `battle_start` (`npc_ib_grumm`, *determined*): „Das Eisentor fällt nicht, solange ich stehe!“
  - `low_hp` (`npc_ib_grumm`, *alert*): „Verdammt… selbst die Panzerplatten knirschen unter diesem Druck!“
  - `victory` (`comp_barto`, *neutral*): „Guter Kampf, Grumm. Jetzt mach den Riegel auf, bevor die nächste Wand reißt.“
- **Post-Dialog:**
  1. `npc_ib_grumm` *(alert)*: „Tch… du schlägst härter zu, als du aussiehst. Geht schon durch.“
  2. `prof_uhu` *(neutral)*: „Danke, Grumm. Sag uns noch eines: Wann haben diese Ausfälle begonnen?“
  3. `npc_ib_grumm` *(alert)*: „Vor drei Nächten, tief unten im Hauptschacht. Dort zieht ein lichtloser Riss durch den Fels — wer hineinschaut, fröstelt bis ins Mark.“
- **Kodex-Freischaltung:** `codex_r1_tremors`

### `c1_m5` — Tiefenschacht *(Taktik-Gefecht)*
- **Briefing:** *Zwischen flackernden Grubenlaternen patrouillieren nervöse Elitetrupps, die jeden Schatten für einen Eindringling halten.*

### `c1_m6` — Der Runen-Amboss *(Taktik-Rätsel 2)*
- **Briefing:** *Eine verriegelte Doppel-Palisade blockiert die alte Erz-Lore — finde den einzigen exakten Weg durch die Deckung.*
- **Uhu-Hinweis (`hintTextKey`):** *„Schau genau auf die Wartezeit der Gegner: Welche Karte musst du zuerst aus dem Spiel nehmen, bevor ihre Panzerung greift?“*

### `c1_m7` — Vorhof der Bastion *(Surge-Wetter-Elite · `Surge` + `bge_iron_ward`)*
- **Briefing:** *Alarmglocken hallen durch die Gewölbe — Branns Vorhut stürmt ohne Zögern im vollen Schutz des Bollwerks auf dich zu!*

### `c1_m8` — Hallen des Steinkamms *(Regions-Boss · Bärenhauptmann Brann)*
- **Briefing:** *Vor der erloschenen Hauptader stellt sich Bärenhauptmann Brann selbst in den Weg, entschlossen, sein Reich allein zu schützen.*
- **Pre-Dialog:**
  1. `cmd_ib_brann` *(alert)*: „Bis hierher und nicht weiter! Siehst du diese kalte Ader hinter mir? Vor einer Woche glühte sie noch wie flüssiges Gold.“
  2. `prof_uhu` *(alert)*: „Hauptmann Brann — genau wegen dieses Erlöschens sind wir hier. Keine Fraktion besitzt Magie, die so etwas auslöst.“
  3. `cmd_ib_brann` *(determined)*: „Sag das den Sturmschwingen über unseren Gipfeln! Wenn die Welt auseinanderbricht, überlebt nur, wer seine eigenen Mauern hält.“
  4. `comp_barto` *(alert)*: „Brann, hör auf die Eule! Wenn wir uns gegenseitig die Schilde einschlagen, bleibt am Ende nur Staub übrig!“
  5. `cmd_ib_brann` *(determined)*: „Dann beweis mir, dass dieses Bündnis stärker ist als das Eisen meines Klans. Kämpfe — ohne Zurückhaltung!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_ib_brann`, *determined*): „Steinkamm weicht keinen einzigen Schritt!“
  - `low_hp` (`cmd_ib_brann`, *alert*): „Hmph… du kämpfst nicht wie ein Plünderer. Du hältst die Linie!“
  - `boss_phase` (`cmd_ib_brann`, *determined*): „Spürst du das Gewicht des Berges? Alle Schilde hoch!“
  - `victory` (`cmd_ib_brann`, *neutral*): „Genug… meine Knie geben nach, nicht mein Stolz. Du hast meinen Respekt.“
- **Post-Dialog:**
  1. `cmd_ib_brann` *(neutral)*: „Seltsam… als dein letzter Angriff traf, hat sich der Schatten über der Ader nicht zurückgezogen. Im Gegenteil.“
  2. `prof_uhu` *(alert)*: „Schau dort an den Sockel der Säule — das ist kein Bergstaub. Ein feiner, silbriger Reif, direkt aus dem Südwind geweht.“
  3. `comp_barto` *(alert)*: „Aus den Wolkenklippen? Also steckt Sturmschwinge doch dahinter?“
  4. `prof_uhu` *(determined)*: „Oder ihnen passiert dort oben dasselbe wie euch hier unten. Brann, gib uns freies Geleit zum Gipfelpass.“
  5. `cmd_ib_brann` *(determined)*: „Geht. Meister Barto soll euch führen. Und wenn ihr dort oben den wahren Grund findet… kehrt lebendig zurück.“
- **Kodex-Freischaltung:** `codex_cmd_brann`

---

## 3. Region 1: Akt-2-Rückkehr (*Erwachen des Bastionsmeisters*)

*(Freigeschaltet in Akt 2 nach dem Fund des ersten ausgebrannten Sternensplitters am Ende von Region 3.)*

### `c1_r2_1` — Die verriegelte Tiefenkammer *(Rückkehr-Gefecht)*
- **Briefing:** *Seit die Nachricht vom grauen Sternensplitter die Minen erreicht hat, hat Veteran Torin die tiefsten Kammern abgeriegelt und rüstet für den Ernstfall.*
- **Pre-Dialog:**
  1. `comp_barto` *(alert)*: „Gut, dass du zurück bist! Seit du diesen kalten grauen Splitter geschickt hast, ist unten in der Tiefenkammer die Hölle los.“
  2. `prof_uhu` *(alert)*: „Wer trägt dort das Kommando, Barto? Brann stand doch längst hinter uns?“
  3. `comp_barto` *(determined)*: „Bastionsmeister Torin — Branns alter Lehrmeister. Er hält euer Bündnis für ein Märchen, das beim ersten Sturm zerreißt.“

### `c1_r2_2` — Prüfung des Veterans *(Rückkehr-Boss · Bastionsmeister Torin)*
- **Briefing:** *Bastionsmeister Torin akzeptiert keine halben Bündnisse — nur wer seine gepanzerte Festung bricht, darf sein Banner in die Schlacht führen.*
- **Pre-Dialog:**
  1. `cmd_ib_torin` *(determined)*: „Also schicken sie ein Kind mit bunten Karten. Glaubst du wirklich, gute Worte flicken eine zerbrechende Welt?“
  2. `prof_uhu` *(determined)*: „Nicht gute Worte, Torin. Ein Bündnis aller Reiche — genau wie wir es in den drei ersten Ländern begonnen haben.“
  3. `cmd_ib_torin` *(alert)*: „Wenn das Herz der Welt stirbt, zählen nur Stahl und Disziplin. Alles andere bricht!“
  4. `cmd_ib_torin` *(determined)*: „Zeig mir, dass dein Deck gegen die härteste Wand von Eisenbau besteht — oder dreh um!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_ib_torin`, *determined*): „Keine Gnade im Training. Steh oder fall!“
  - `low_hp` (`cmd_ib_torin`, *alert*): „Nicht schlecht… in deinen Reihen steckt mehr Biss, als ich dachte.“
  - `victory` (`cmd_ib_torin`, *neutral*): „Sauber gebrochen. Du hast die Probe bestanden.“
- **Post-Dialog:**
  1. `cmd_ib_torin` *(neutral)*: „Brann hatte recht mit dir. Du rennst nicht davon, wenn der Druck am größten ist.“
  2. `comp_barto` *(happy)*: „Hah! Hab ich es nicht gesagt, alter Sturkopf?“
  3. `cmd_ib_torin` *(determined)*: „Schweig, Schmied. Nimm mein Banner, junger Fährtenleser — wenn es in die Tiefe und zum Krater geht, steht Eisenbau an deiner Flanke.“
  4. `prof_uhu` *(happy)*: „Mit dir an unserer Seite, Torin, hält die Frontlinie selbst im schlimmsten Sturm.“
- **Kodex-Freischaltung:** `codex_cmd_torin`

---

## 4. Region 1: Akt-3-Rückkehr (*Der Erz-Anker*)

*(Freigeschaltet in Akt 3, wenn der Himmel über dem Sternenkrater aufreißt und alle fünf Reiche ihre Schutz-Anker schmieden müssen.)*

### `c1_r3_1` — Bebende Grundfeste *(Rückkehr-Gefecht)*
- **Briefing:** *Ferne Lichtbögen vom Sternenkrater lassen selbst die tiefsten Granitpfeiler erzittern — die Schmiede braucht Schutz, bis der Anker gegossen ist.*
- **Pre-Dialog:**
  1. `comp_barto` *(alert)*: „Spürst du das Dröhnen? Selbst hier tief unter dem Berg hört man, wie der Himmel über dem Krater bricht.“
  2. `cmd_ib_brann` *(determined)*: „Jede Laterne im Stollen flackert wie verrückt. Aber wir schmieden den Erd-Anker genau hier — egal, wie sehr der Fels bebt!“
  3. `prof_uhu` *(determined)*: „Haltet die Vorhut zurück, bis der Kern abgekühlt ist. Wir dürfen keinen Funken verlieren!“

### `c1_r3_2` — Schmiede des Erd-Ankers *(Rückkehr-Prüfung)*
- **Briefing:** *In einem letzten gemeinsamen Härtetest prüfen Brann, Torin und Barto das vollkommene Bündnis-Deck — erst dann erwacht der Erd-Anker.*
- **Pre-Dialog:**
  1. `cmd_ib_torin` *(determined)*: „Der Kern ist gegossen, aber kaltes Metall allein schließt keinen Riss im Weltengeist-Herz.“
  2. `cmd_ib_brann` *(determined)*: „Ein Anker hält nur, wenn er im vollen Kampf geschmiedet wird — Schulter an Schulter mit deinen stärksten Verbündeten.“
  3. `comp_barto` *(happy)*: „Zeig uns alles, was du auf deiner Reise gelernt hast, Kleiner! Einmal noch gegen die volle Macht des Steinkamms!“
  4. `prof_uhu` *(determined)*: „Lass alle Fraktionen zusammenwirken. Auf geht’s!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_ib_brann`, *determined*): „Für den Steinkamm — und für die ganze Welt!“
  - `boss_phase` (`cmd_ib_torin`, *alert*): „Der Amboss glüht! Jetzt nicht nachlassen!“
  - `victory` (`comp_barto`, *happy*): „Sieh dir das an — der Erd-Anker brennt wieder wie pures Sonnenlicht!“
- **Post-Dialog:**
  1. `comp_barto` *(happy)*: „Ha! Ein Meisterstück! Warm, schwer und unzerbrechlich — genau wie ein echter Dachs!“
  2. `cmd_ib_brann` *(determined)*: „Der erste Anker gehört dir. Trage das Gewicht unseres Berges bis in den Sternenkrater.“
  3. `cmd_ib_torin` *(neutral)*: „Und komm lebend zurück. Ich habe keine Lust, mir einen neuen Schüler zu suchen.“
  4. `prof_uhu` *(happy)*: „Danke, Freunde. Auf zum nächsten Reich — der Krater wartet nicht.“
- **Kodex-Freischaltung:** `codex_r1_anchor`

---

## 5. Kodex-Einträge Region 1 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r1_mines` | *Bartos Kreide-Notiz* | „Siebenunddreißig Jahre lang habe ich Stützbalken in den Steinkamm getrieben. Holz splittert, wenn der Berg drückt — das kennt jeder Lehrling. Aber heute war kein Druck im Fels. Die Stollen sind still geworden, als hätte jemand dem Stein den Atem ausgesaugt. Wenn der kleine Fährtenleser recht behält, hilft hier kein neuer Hammer mehr.“ |
| `codex_r1_tremors` | *Uhus Feldnotiz #1* | „Grumm sprach von einem lichtlosen Riss im tiefsten Schacht. Ich habe eine Probe des Staubs in ein Glas gefüllt: Er glüht nicht, er knistert nicht — er zieht die Wärme meiner eigenen Federn an. Was immer am Sternenkrater geschieht, sendet keinen Brand durch die Welt, sondern eine stille Leere.“ |
| `codex_cmd_brann` | *Sperrbefehl #402 (abgefangen)* | „An alle Wachposten der Nordflanke: Niemand betritt den Steinkamm, niemand verlässt ihn. Wenn die Sturmvögel wirklich unsere Adern anzapfen, finden sie hier nur noch geschlossene Schilde vor. — Gezeichnet: Hauptmann Brann. *(Randnotiz von Uhu: Er fürchtet nicht den Kampf, er fürchtet, sein eigenes Volk zu enttäuschen.)*“ |
| `codex_cmd_torin` | *Aus Torins Wachbuch* | „Brann ist ein guter Hauptmann, aber zu weich für das, was kommt. Er sucht nach Gründen, wo nur noch Vorbereitung zählt. Heute hat mich ein junger Kartenrufer auf meinem eigenen Feld geschlagen — nicht mit roher Kraft, sondern mit Truppen aus drei Reichen zugleich. Vielleicht ist dieses Bündnis doch kein Traum.“ |
| `codex_r1_anchor` | *Chronik des Erd-Ankers* | „Als der Amboss zum letzten Mal zuschlug, verstummte für einen Herzschlag jedes Zittern im Berg. Der Erd-Anker leuchtet nicht grell wie ein Blitz; er summt tief und ruhig, wie das Fundament eines Hauses, das noch hundert Winter übersteht. Eins von fünf Lichtern ist entzündet.“ |

---

## 6. Region 2: Wolkenklippen (*Sturmschwinge* · Akt 1 · Hauptpfad)

### `c2_m1` — Gipfelpass *(Einstiegs-Duell)*
- **Briefing:** *Ungewöhnlich stille Fallwinde fegen über den Gipfelpass, während Späher der Sturmschwinge die Seilbrücken zu den Klippen versperren.*
- **Pre-Dialog:**
  1. `comp_kira` *(alert)*: „Puh, seid ihr aus dem Berg hochgeklettert? Hier oben stimmt etwas gewaltig nicht — seit gestern Nacht tragen die Aufwinde kaum noch eine Feder.“
  2. `prof_uhu` *(alert)*: „Kira, wir haben denselben kalten Reif schon tief in den Steinkamm-Minen gefunden. Spürst du die Kälte im Wind?“
  3. `comp_kira` *(neutral)*: „Und ob! Meine Ohren sind schon ganz taub. Schlimmer ist nur: Sturmjägerin Nyx denkt, der Giftzahn-Klan vergiftet unsere Thermik!“
  4. `comp_kira` *(determined)*: „Bevor ich dich bis zum Grat hochführe, zeig mir erst, ob dein Deck gegen schnelle Flügel bestehen kann!“
- **Post-Dialog:**
  1. `comp_kira` *(happy)*: „Whoa, sauber gekontert! So flink wie du spielt kaum jemand gegen den Wind.“
  2. `prof_uhu` *(determined)*: „Wo hält sich Sturmjägerin Nyx auf?“
  3. `comp_kira` *(alert)*: „Ganz oben im Donnerhorst — aber dazwischen liegen zerrissene Brücken und Windwächter Falk, der gerade auf alles schießt, was sich bewegt.“
- **Kodex-Freischaltung:** `codex_r2_cliffs`

### `c2_m2` — Windbrücke *(Taktik-Rätsel 1)*
- **Briefing:** *Peitschende Böen drohen die morsche Hängebrücke abzureißen — durchbrich die Vorhut, bevor der nächste Windstoß dich hinabstürzt!*
- **Uhu-Hinweis (`hintTextKey`):** *„Sturmschwinge schlägt schnell zu, hat aber wenig Panzerung. Nutze gezielten Schaden, um den Weg frei zu machen!“*

### `c2_m3` — Sturmfront *(Wetter-Duell · `bge_storm_fury`)*
- **Briefing:** *Aufgepeitschte Fallwinde jagen über das Plateau und treiben jede Einheit mit unnatürlicher Wucht nach vorn.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_kira`, *alert*): „Halt die Karten fest — dieser Sturm drückt jede Runde härter!“

### `c2_m4` — Der Wolkengrat *(Miniboss · Windwächter Falk)*
- **Briefing:** *Am schmalen Grat verwehrt Windwächter Falk den Aufstieg, weil graue Nebelschwaden aus dem Süden den Himmel verdunkeln.*
- **Pre-Dialog:**
  1. `npc_sw_falk` *(alert)*: „Kein Schritt weiter auf den Grat! Schaut nach Süden — graue, tote Wolken kriechen den Hang herauf und ersticken unsere Winde!“
  2. `comp_kira` *(alert)*: „Falk, das ist kein normaler Nebel aus dem Sumpf. Der junge Fährtenleser und der Professor haben ihn auch unter dem Berg gesehen!“
  3. `npc_sw_falk` *(determined)*: „Märchen aus der Tiefe! Sturmjägerin Nyx hat befohlen, jeden Fremden abzuweisen — und meine Klauen kennen keine Ausnahmen!“
  4. `prof_uhu` *(determined)*: „Dann bleibt uns nur ein rasches Gefecht, ehe uns das Wetter hier oben erfrieren lässt.“
- **In-Battle-Barks:**
  - `battle_start` (`npc_sw_falk`, *determined*): „Niemand überquert meinen Grat ungestraft!“
  - `low_hp` (`npc_sw_falk`, *alert*): „Wie… wie kannst du im Sturzflug noch die Deckung halten?“
  - `victory` (`comp_kira`, *neutral*): „Atme durch, Falk. Wir jagen denselben Schatten wie ihr.“
- **Post-Dialog:**
  1. `npc_sw_falk` *(alert)*: „Uff… deine Flanken sind schneller als mein bester Sturzflug.“
  2. `prof_uhu` *(neutral)*: „Wann haben diese grauen Wolkenbänke angefangen?“
  3. `npc_sw_falk` *(alert)*: „Vor zwei Nächten. Sie riechen nicht einmal nach Regen oder Sumpf — sie riechen nach gar nichts. Totenstille Luft über dem Donnerhorst.“
- **Kodex-Freischaltung:** `codex_r2_winds`

### `c2_m5` — Donnerklippe *(Taktik-Gefecht)*
- **Briefing:** *Hoch über dem Nebelmeer lauert eine Elite-Schwinge auf den Klippen, deren Angriffe jeden zögerlichen Aufbau zerfetzen.*

### `c2_m6` — Blitzpfad *(Taktik-Rätsel 2)*
- **Briefing:** *Zuckende Entladungen blockieren den schmalen Gratweg — finde die eine exakte Zugfolge, die die Luftlinie öffnet.*
- **Uhu-Hinweis (`hintTextKey`):** *„Achte auf die Reihenfolge von Stärkung und Direktschaden: Erst buffen, dann die gefährlichste Einheit ausschalten!“*

### `c2_m7` — Vorhof des Donnerhorsts *(Surge-Wetter-Elite · `Surge` + `bge_storm_fury`)*
- **Briefing:** *Die Ehrenwache des Horsts stürzt sich im Sturzflug auf jeden Angreifer, während die Sturmfront über die Gipfel peitscht!*

### `c2_m8` — Donnerhorst *(Regions-Boss · Sturmjägerin Nyx)*
- **Briefing:** *Auf der höchsten Plattform des Donnerhorsts erwartet dich Sturmjägerin Nyx, bereit, mit einem Gegenschlag gen Süden zu ziehen.*
- **Pre-Dialog:**
  1. `cmd_sw_nyx` *(alert)*: „Endlich jemand, der den Sturm überlebt hat. Und wenn du für Eisenbau sprichst: Sag Brann, sein Berg ist nicht der Einzige, der erstickt!“
  2. `prof_uhu` *(alert)*: „Nyx, wir wissen, dass ihr nichts von der Erz-Ader genommen habt. Genauso wenig, wie Brann eure Aufwinde gestohlen hat.“
  3. `cmd_sw_nyx` *(determined)*: „Dann bleibt nur der Giftzahn-Klan im Moor! Ihre Nebel fressen sich unsere Klippen hoch und machen unsere Schwingen schwer wie Blei!“
  4. `comp_kira` *(alert)*: „Nyx, hör auf die Eule! Wenn wir jetzt gegen den Sumpf ziehen, fliegen wir blind in eine Falle!“
  5. `cmd_sw_nyx` *(determined)*: „Ich lasse mir von niemandem die Klauen binden, der meine Geschwindigkeit nicht einmal im Duell erreicht! Zeig, was du kannst!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_sw_nyx`, *determined*): „Wer zu langsam blinzelt, verliert gegen den Blitz!“
  - `low_hp` (`cmd_sw_nyx`, *alert*): „Stark… du fängst sogar meine schnellsten Flanken ab!“
  - `boss_phase` (`cmd_sw_nyx`, *determined*): „Alle Schwingen sammeln! Jetzt schlägt der Donnerhorst zu!“
  - `victory` (`cmd_sw_nyx`, *neutral*): „Halt… du hast recht. Wut allein trägt keine Schwinge.“
- **Post-Dialog:**
  1. `cmd_sw_nyx` *(alert)*: „Sieh dir diese Feder an. Sie ist heute Morgen auf dem Horst gelandet — völlig ausgebleicht und kalt wie Wintereisen.“
  2. `prof_uhu` *(alert)*: „Dasselbe Auskühlen wie im Steinkamm… Nur diesmal trieft ein dunkler Tau daran.“
  3. `comp_kira` *(determined)*: „Der Tau kommt aus dem Giftmoos-Sumpf im Süden — aber wenn kein Tier diese Kälte erschaffen hat, was liegt dann dort im Moor?“
  4. `cmd_sw_nyx` *(determined)*: „Findet es heraus, bevor ich meinen Fehler wiederhole. Ich halte die Winde hier oben zurück, solange ich kann.“
  5. `prof_uhu` *(determined)*: „Danke, Nyx. Wir steigen hinab in den Sumpf — und Kira, bleib auf den Klippen wachsam!“
- **Kodex-Freischaltung:** `codex_cmd_nyx`

---

## 7. Region 2: Akt-2-Rückkehr (*Blick über den Horizont*)

*(Freigeschaltet in Akt 2 nach dem Fund des ersten ausgebrannten Sternensplitters am Ende von Region 3.)*

### `c2_r2_1` — Sturm-Warte *(Rückkehr-Gefecht)*
- **Briefing:** *Auf der höchsten Spitze der Wolkenklippen sammelt die kühle Strategin Veyra neue Stoßtrupps und sperrt die Passwege gegen jede Unordnung.*
- **Pre-Dialog:**
  1. `comp_kira` *(alert)*: „Hey! Gut, dass ihr wieder hochgekommen seid! Seit der Nachricht von dem grauen Splitter hat sich oben auf der Warte alles verändert.“
  2. `prof_uhu` *(alert)*: „Ist Himmelsspäherin Veyra von den Eisgipfeln zurückgekehrt?“
  3. `comp_kira` *(determined)*: „Ja — und sie hat gesagt, sie habe am Horizont etwas gesehen, das noch schlimmer ist als tote Aufwinde.“

### `c2_r2_2` — Prüfung der Himmelsspäherin *(Rückkehr-Boss · Himmelsspäherin Veyra)*
- **Briefing:** *Himmelsspäherin Veyra duldet keine Schwäche im Bündnis — nur ein Deck von höchster Präzision überzeugt die Strategin der Gipfel.*
- **Pre-Dialog:**
  1. `cmd_sw_veyra` *(neutral)*: „Von der Nordspitze aus sieht man weit über das Tal. Der Himmel über dem Sternenkrater hat bereits begonnen, Farbe zu verlieren.“
  2. `prof_uhu` *(alert)*: „Dann ist der Riss schon von den Gipfeln aus sichtbar…“
  3. `cmd_sw_veyra` *(determined)*: „Ja. Und ein Bündnis aus halben Kämpfern wird dort oben in Sekunden zerfetzt. Ich prüfe nicht deinen Mut, Fährtenleser — ich prüfe dein Tempo.“
  4. `cmd_sw_veyra` *(determined)*: „Wenn du meine Luftlinie brichst, fliege ich mit dir. Wenn nicht, bleib im Tal!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_sw_veyra`, *determined*): „Jeder Zug zu spät ist bereits eine Niederlage.“
  - `low_hp` (`cmd_sw_veyra`, *alert*): „Beeindruckend… deine Kombinationen schneiden sauber durch den Gegenwind.“
  - `victory` (`cmd_sw_veyra`, *neutral*): „Präzise. Keine verschwendete Bewegung.“
- **Post-Dialog:**
  1. `cmd_sw_veyra` *(neutral)*: „Du verstehst es, unterschiedliche Kräfte im selben Augenblick zuschlagen zu lassen. Das habe ich lange nicht gesehen.“
  2. `comp_kira` *(happy)*: „Hab ich dir doch gesagt, Veyra! Unser Fährtenleser lässt nicht mal einen Falken entkommen!“
  3. `cmd_sw_veyra` *(determined)*: „Nimm mein Zeichen. Wenn die Schatten über den Krater steigen, gehören die Wolkenklippen dir.“
  4. `prof_uhu` *(happy)*: „Mit Eisenbau und Sturmschwinge im Verbund wächst endlich echte Hoffnung.“
- **Kodex-Freischaltung:** `codex_cmd_veyra`

---

## 8. Region 2: Akt-3-Rückkehr (*Der Sturm-Anker*)

*(Freigeschaltet in Akt 3, wenn alle fünf Reiche ihre Schutz-Anker für die Konvergenz am Sternenkrater schmieden.)*

### `c2_r3_1` — Zerrissene Wolken *(Rückkehr-Gefecht)*
- **Briefing:** *Wild zuckende Polarlichter vom Sternenkrater verzerren den Himmel über den Klippen — Nyx und Kira schützen die Blitz-Säulen vor dem Absturz.*
- **Pre-Dialog:**
  1. `comp_kira` *(alert)*: „Schau nach Osten — der ganze Himmel sieht aus wie zersprungenes Glas! Die Blitz-Säulen halten die Luftströme kaum noch zusammen.“
  2. `cmd_sw_nyx` *(determined)*: „Dann weichen wir eben nicht von der Stelle! Solange noch ein Aufwind weht, zünden wir den Sturm-Anker!“
  3. `prof_uhu` *(determined)*: „Haltet die wilden Entladungen auf Distanz, bis die Säulen geladen sind!“

### `c2_r3_2` — Prüfung des Sturm-Ankers *(Rückkehr-Prüfung)*
- **Briefing:** *Im Auge des Sturms fordern Nyx, Veyra und Kira das letzte Quäntchen Geschwindigkeit, um den Sturm-Anker voll zu entfachen.*
- **Pre-Dialog:**
  1. `cmd_sw_veyra` *(determined)*: „Die Säulen tragen den Funken, aber der Sturm-Anker reagiert nur auf einen Schlag, der schneller ist als das Zögern.“
  2. `cmd_sw_nyx` *(determined)*: „Wir wollen sehen, wie hoch dein Bündnis fliegen kann! Keine Schonung mehr, Fährtenleser!“
  3. `comp_kira` *(happy)*: „Zeig uns deinen schnellsten Flug! Wenn wir das schaffen, holen wir gemeinsam den Himmel zurück!“
  4. `prof_uhu` *(determined)*: „Alle Flügel bereit — entzünden wir den zweiten Anker!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_sw_nyx`, *determined*): „Wie ein Blitz aus heiterem Himmel — los!“
  - `boss_phase` (`cmd_sw_veyra`, *alert*): „Die Luftströmung kippt! Halt das Tempo hoch!“
  - `victory` (`comp_kira`, *happy*): „Jaaa! Siehst du den goldenen Wirbel über dem Horst?!“
- **Post-Dialog:**
  1. `comp_kira` *(happy)*: „Der Sturm-Anker singt! Meine Ohren kribbeln wieder wie an einem klaren Sommermorgen!“
  2. `cmd_sw_nyx` *(determined)*: „Der Himmel gehört wieder den Schwingen. Nimm diesen Anker mit zum Krater — unsere Flotte folgt deinem Zeichen.“
  3. `cmd_sw_veyra` *(neutral)*: „Ich fliege voraus und halte Ausschau. Bis zum Finale, Fährtenleser.“
  4. `prof_uhu` *(happy)*: „Zwei Anker leuchten. Weiter — der Rest der Welt braucht uns jetzt.“
- **Kodex-Freischaltung:** `codex_r2_anchor`

---

## 9. Kodex-Einträge Region 2 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r2_cliffs` | *Kiras Kletter-Notiz* | „Alle lachen immer, weil ein Flinkfuchs auf Klippen wohnt. Aber weißt du, wie still ein Berg wird, wenn plötzlich kein Wind mehr pfeift? Kein Rascheln, kein Flügelschlag — nur kaltes Schweigen zwischen den Seilbrücken. Da wusste ich: Wenn das so bleibt, stürzen unsere Horste bald ins Leere.“ |
| `codex_r2_winds` | *Uhus Feldnotiz #2* | „Falk beschrieb die grauen Wolken als geruchlos und schwer. Tatsächlich sinken sie wie kaltes Wasser ins Tal hinab, statt aufzusteigen. Das Gleichgewicht der Elemente verliert seinen Auftrieb — genau wie in der Mine verliert die Natur schlicht ihre eigene Kraft.“ |
| `codex_cmd_nyx` | *Spähbericht vom Donnerhorst* | „Lange habe ich geglaubt, Geschwindigkeit löse jedes Problem. Wer angreift, bevor der Gegner blinzelt, muss niemandem vertrauen. Doch dieser junge Fährtenleser hat meinen besten Angriff abgewehrt — und mir statt eines Gegenschlags eine eiskalte Wahrheit gezeigt. Ich schulde den Tiefen des Sumpfes einen fairen Blick.“ |
| `codex_cmd_veyra` | *Veyras Höhenkarte* | „Aus dreitausend Schritt Höhe sieht man Dinge, die im Tal niemand ahnt. Seit Wochen weicht das Sternenlicht am Krater einem grauen Schleier, als zöge jemand ein Tuch über die Welt. Stärke allein genügt nicht gegen ein Loch im Himmel — wir brauchen Verbündete, die schneller denken als der Sturm.“ |
| `codex_r2_anchor` | *Chronik des Sturm-Ankers* | „Als der Sturm-Anker erwachte, sprang plötzlich wieder ein warmer Westwind über den Donnerhorst. Keine wütende Böe, sondern ein klarer, tragender Strom, der selbst die schwerste Schwinge mühelos hebt. Zwei von fünf Lichtern sind entzündet.“ |

---

## 10. Region 3: Giftmoos-Sumpf (*Giftzahn-Klan* · Akt 1 · Hauptpfad)

### `c3_m1` — Wurzelpfad *(Einstiegs-Duell)*
- **Briefing:** *Unheimliche Stille liegt über dem Wurzelpfad des Giftmoos-Sumpfes, während misstrauische Schleichpatrouillen jeden Schritt belauern.*
- **Pre-Dialog:**
  1. `comp_vex` *(neutral)*: „Psst. Tritt nicht auf das graue Moos — es zerbröselt unter den Pfoten wie Asche. Willkommen im Giftmoos-Sumpf, ihr zwei.“
  2. `prof_uhu` *(alert)*: „Du bist Vex, richtig? Wo sind all die Stimmen des Moores — keine Unke, kein Zirpen?“
  3. `comp_vex` *(alert)*: „Alles still seit drei Nächten. Und weil sonst niemand Schuld sein will, zeigen natürlich alle wieder mit den Klauen auf uns.“
  4. `comp_vex` *(determined)*: „Fürst Krax lässt niemanden aus den anderen Reichen ins Herz des Moores. Wenn ihr nicht im Treibsand landen wollt, zeigt mir erst, ob ihr wachsam genug seid!“
- **Post-Dialog:**
  1. `comp_vex` *(neutral)*: „Gar nicht übel. Ihr tappt nicht wie blinde Dachse in jede Falle.“
  2. `prof_uhu` *(determined)*: „Vex, wir haben sowohl im Steinkamm als auch auf den Wolkenklippen Spuren einer seltsamen Kälte gefunden. Führt uns etwas hierher?“
  3. `comp_vex` *(alert)*: „Vor zwei Nächten ist etwas lautlos mitten ins schwarze Moor gestürzt. Seitdem kippt das Wasser um — und Moorhüterin Zora bewacht die Furt mit Zähnen und Gift.“
- **Kodex-Freischaltung:** `codex_r3_mire`

### `c3_m2` — Treibsand-Furt *(Taktik-Rätsel 1)*
- **Briefing:** *Trügerischer Morast zieht deine Verteidiger hinab — beende das Gefecht schnell, bevor das Gift der Vorhut greift!*
- **Uhu-Hinweis (`hintTextKey`):** *„Gift wird erst am Ende der Runde gefährlich. Schlage so hart zu, dass der Gegner fällt, bevor seine Zeit abläuft!“*

### `c3_m3` — Sumpfnebel *(Wetter-Duell · `bge_mire_decay`)*
- **Briefing:** *Kalte, faulige Schwaden steigen aus dem umgekippten Moor auf und zehren jede Runde an der Widerstandskraft.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_vex`, *alert*): „Dieser Nebel brennt nicht wie Gift — er frisst die Kraft einfach auf. Halt Abstand!“

### `c3_m4` — Die Nebelfurt *(Miniboss · Moorhüterin Zora)*
- **Briefing:** *An der letzten Brücke vor dem schwarzen Tümpel stellt Moorhüterin Zora ihre Giftvipern auf, überzeugt von einem Angriff der Berg- und Himmelsklans.*
- **Pre-Dialog:**
  1. `npc_vf_zora` *(alert)*: „Stehen bleiben, Federvieh! Erst verschwindet der Waldgesang, dann vergiftet irgendetwas unsere Quellen — und jetzt schleicht ihr durch unser Schilf?“
  2. `comp_vex` *(alert)*: „Zora, senk die Giftzähne. Diese beiden sind nicht gekommen, um das Moor zu plündern — sie suchen denselben Fremdkörper, der vorgestern vom Himmel fiel.“
  3. `npc_vf_zora` *(determined)*: „Gerede schützt keine Brut! Fürst Krax vertraut niemandem mehr jenseits der Wurzeln — und ich lasse keinen durch!“
  4. `prof_uhu` *(determined)*: „Dann brechen wir deine Blockade, Zora — und schauen danach gemeinsam ins schwarze Wasser!“
- **In-Battle-Barks:**
  - `battle_start` (`npc_vf_zora`, *determined*): „Wer die Furt betritt, spürt das Gift der Tiefe!“
  - `low_hp` (`npc_vf_zora`, *alert*): „Zisch… ihr weicht meinen besten Schlingen aus!“
  - `victory` (`comp_vex`, *neutral*): „Genug gezischt, Zora. Lass uns zu Krax durch.“
- **Post-Dialog:**
  1. `npc_vf_zora` *(alert)*: „Geht weiter… aber nehmt euch in Acht. Das Wasser hinter der nächsten Biegung ist eiskalt, selbst mitten am Tag.“
  2. `prof_uhu` *(alert)*: „Hast du gesehen, wohin das Ding gestürzt ist?“
  3. `npc_vf_zora` *(neutral)*: „Direkt neben Krax’ Thronwurzel. Er starrt schon seit Stunden hinein und lässt niemanden in die Nähe.“
- *(Hinweis: Der tiefere Lore-Fund folgt beim Akt-1-Wendepunkt in `c3_m8`.)*

### `c3_m5` — Giftmoos-Senke *(Taktik-Gefecht)*
- **Briefing:** *Zwischen faulenden Wurzelbögen lauern getarnte Hinterhalte, die jeden angeschlagenen Angreifer mit Gegengift bestrafen.*

### `c3_m6` — Schlangennest *(Taktik-Rätsel 2)*
- **Briefing:** *Eingekreist von Konter-Schuppen und Giftpfeilen — finde den einzigen Zug, der die Falle knackt, ohne dich selbst zu zerstören!*
- **Uhu-Hinweis (`hintTextKey`):** *„Greife keine Einheit mit Konter frontal an, wenn es einen besseren Weg durch Fähigkeiten gibt!“*

### `c3_m7` — Schwarzer Tümpel *(Surge-Wetter-Elite · `Surge` + `bge_mire_decay`)*
- **Briefing:** *Dichter Sumpfnebel legt sich über den schwarzen Tümpel, während Krax’ Leibgarde sofort aus der Deckung losschlägt!*

### `c3_m8` — Herz des Moores *(Regions-Boss · Sumpffürst Krax — Akt-1-Wendepunkt)*
- **Briefing:** *Über der sterbenden Thronwurzel verteidigt Sumpffürst Krax das Herz des Moores — und hütet unwissentlich den ersten grauen Splitter.*
- **Pre-Dialog:**
  1. `cmd_vf_krax` *(alert)*: „Also schicken Eisenbau und Sturmschwinge am Ende doch jemanden in mein Moor! Immer sind es die Schlangen im Sumpf, denen ihr die Schuld gebt!“
  2. `prof_uhu` *(alert)*: „Fürst Krax, bitte — wir haben Brann und Nyx selbst aufgehalten! Keines der drei Reiche hat diese Fäulnis geschickt.“
  3. `cmd_vf_krax` *(determined)*: „Und warum stirbt mein Wasser genau unter dieser Wurzel, Eule?! Mein Volk erstickt im eigenen Zuhause!“
  4. `comp_vex` *(alert)*: „Krax, sieh hinter dich ins Wasser! Etwas liegt da unten im Schlamm und trinkt das Licht aus dem ganzen Sumpf!“
  5. `cmd_vf_krax` *(determined)*: „Niemand rührt das Herz meines Reiches an — schon gar kein Fremder! Zeig mir erst, ob du stark genug bist, die Wahrheit zu tragen!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_vf_krax`, *determined*): „Der Sumpf vergisst keinen Verrat — und keine Schwäche!“
  - `low_hp` (`cmd_vf_krax`, *alert*): „Grr… du stehst noch, obwohl das Gift schon an dir nagt!“
  - `boss_phase` (`cmd_vf_krax`, *determined*): „Aus den tiefsten Wurzeln — erhebt euch!“
  - `victory` (`cmd_vf_krax`, *neutral*): „Genug… meine Kräfte schwinden schneller als sonst. Zieht es endlich heraus…“
- **Post-Dialog:**
  1. `comp_vex` *(alert)*: „Ich hab’s! Schaut euch das an — ein Stein aus dem Himmel? Aber er glüht überhaupt nicht… er ist völlig grau und eisig!“
  2. `prof_uhu` *(alert)*: „Ein ausgebrannter Sternensplitter! So wie die Legenden über das **Weltengeist-Herz** im Sternenkrater berichten…“
  3. `cmd_vf_krax` *(alert)*: „Das Herz der Welt selbst zerbricht? Dann haben wir drei Reiche unsere Klingen gegeneinander gehoben, während der Boden unter uns verfault…“
  4. `prof_uhu` *(determined)*: „Noch ist es nicht zu spät, Krax. Aber ein Splitter allein verrät nicht, warum das Herz bricht. Seine tiefste Energie-Spur führt hinab in die **Kristall-Grotte** des Tiefschwarms.“
  5. `cmd_vf_krax` *(determined)*: „Dann schließt den Kreis mit Brann und Nyx. Der Giftzahn-Klan hält den Rücken frei — bringt Licht in die Tiefe!“
- **Kodex-Freischaltungen:** `codex_r3_shard`, `codex_cmd_krax`

---

## 11. Region 3: Akt-2-Rückkehr (*Ruf aus dem tiefen Moor*)

*(Freigeschaltet in Akt 2 nach dem Fund des ersten ausgebrannten Sternensplitters am Ende von Region 3.)*

### `c3_r2_1` — Versunkener Altar *(Rückkehr-Gefecht)*
- **Briefing:** *Tief unter dem Moor kehren uralte Ritualwächter aus den Schatten zurück, seit die Kunde vom zerbrechenden Herzen die Sümpfe durchdringt.*
- **Pre-Dialog:**
  1. `comp_vex` *(alert)*: „Gut, dass du zurück bist. Unten beim alten Wurzel-Altar ist ein Name aufgetaucht, den hier seit zwanzig Wintern niemand laut ausspricht.“
  2. `prof_uhu` *(alert)*: „Blutrufer Malakor?“
  3. `comp_vex` *(determined)*: „Ja. Er sagt, ein sanftes Bündnis überlebt den Zerfall niemals — und will deinen Mut auf die dunkelste Probe stellen.“

### `c3_r2_2` — Prüfung des Blutrufers *(Rückkehr-Boss · Blutrufer Malakor)*
- **Briefing:** *Blutrufer Malakor kennt kein Mitleid — nur ein Deck, das selbst Schmerz, Schwächung und Verrat überdauert, überzeugt den Veteranen des Sumpfes.*
- **Pre-Dialog:**
  1. `cmd_vf_malakor` *(neutral)*: „Also das ist die junge Hoffnung der drei Reiche. Sag mir: Weißt du überhaupt, wie tief der Schatten reicht, gegen den wir antreten?“
  2. `prof_uhu` *(determined)*: „Tiefer als jeder Sumpf, Malakor. Gerade deshalb zählt jede geschmiedete Hand, die nicht zerbricht.“
  3. `cmd_vf_malakor` *(alert)*: „Hübsche Worte verblassen, wenn die Kraft ausgeht. Nur was Schmerz und Verfall übersteht, verdient einen Platz im letzten Gefecht.“
  4. `cmd_vf_malakor` *(determined)*: „Beweis mir, dass dein Deck nicht beim ersten Riss einknickt!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_vf_malakor`, *determined*): „Mal sehen, wie lange dein Licht im Dunkeln brennt.“
  - `low_hp` (`cmd_vf_malakor`, *alert*): „Hah… zäher als gedacht. Selbst im Gift stehst du fest.“
  - `victory` (`cmd_vf_malakor`, *neutral*): „Genug. Du fürchtest die Dunkelheit nicht.“
- **Post-Dialog:**
  1. `cmd_vf_malakor` *(neutral)*: „Selten habe ich gesehen, wie jemand Schwäche in Stärke verwandelt. Du bist kein Träumer, Fährtenleser.“
  2. `comp_vex` *(happy)*: „Das aus Malakors Mund? Ein halbes Wunder!“
  3. `cmd_vf_malakor` *(determined)*: „Schweig, Viper. Nimm meinen Stab als Zeichen — wenn wir in den Krater ziehen, wird selbst der Tod zweimal überlegen.“
  4. `prof_uhu` *(determined)*: „Willkommen im Bündnis, Malakor. Deine Kälte wird unsere Schutzmauer härten.“
- **Kodex-Freischaltung:** `codex_cmd_malakor`

---

## 12. Region 3: Akt-3-Rückkehr (*Der Moor-Anker*)

*(Freigeschaltet in Akt 3, wenn alle fünf Reiche ihre Schutz-Anker für die Konvergenz am Sternenkrater schmieden.)*

### `c3_r3_1` — Vergiftete Quelle *(Rückkehr-Gefecht)*
- **Briefing:** *Schwarze Funken vom aufgerissenen Kraterhimmel schlagen ins Wasser ein — Krax und Vex halten die Uralte Quelle für den dritten Anker sauber.*
- **Pre-Dialog:**
  1. `comp_vex` *(alert)*: „Pass auf, wo du hintrittst — alles Leben flieht aus dem oberen Schilf! Nur hier an der Uralten Quelle schlägt noch ein schwacher Puls.“
  2. `cmd_vf_krax` *(determined)*: „Wir gießen den Moor-Anker aus dem letzten reinen Tropfen dieses Sumpfes. Niemand löscht meine Heimat aus!“
  3. `prof_uhu` *(determined)*: „Haltet die wilden Schatten zurück, bis das Ritual steht!“

### `c3_r3_2` — Prüfung des Moor-Ankers *(Rückkehr-Prüfung)*
- **Briefing:** *Zwischen Sumpfnebel und uralten Wurzeln fordern Krax, Malakor und Vex eine letzte Probe, ehe der Moor-Anker in smaragdgrünem Licht erwacht.*
- **Pre-Dialog:**
  1. `cmd_vf_malakor` *(determined)*: „Leben wächst nicht aus Ruhe, sondern aus Überleben. Der Moor-Anker verlangt ein letztes, echtes Gefecht.“
  2. `cmd_vf_krax` *(determined)*: „Zeig uns, wie unsere Schuppen, Schwingen und Schilde inzwischen zusammenspielen, Freund!“
  3. `comp_vex` *(happy)*: „Kein Zurückhalten mehr — zeigen wir dem Himmel, dass der Giftzahn-Klan niemals stirbt!“
  4. `prof_uhu` *(determined)*: „Schließen wir den dritten Anker!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_vf_krax`, *determined*): „Aus tiefstem Schlamm wächst die stärkste Wurzel!“
  - `boss_phase` (`cmd_vf_malakor`, *alert*): „Der Puls der Quelle steigt! Halte durch!“
  - `victory` (`comp_vex`, *happy*): „Seht nur — grünes Licht unter dem Wasser! Die Unken singen wieder!“
- **Post-Dialog:**
  1. `cmd_vf_krax` *(happy)*: „Hörst du das? Das Moor atmet wieder… zum ersten Mal seit Wochen!“
  2. `comp_vex` *(happy)*: „Der Moor-Anker gehört dir. Und vergiss nicht, wie du tief im Sumpf gekämpft hast — bis bald am Krater!“
  3. `cmd_vf_malakor` *(neutral)*: „Drei Anker brennen. Fehlen nur noch Tiefe und Licht.“
  4. `prof_uhu` *(determined)*: „Vorwärts! Jeder leuchtende Anker nimmt der Dunkelheit über dem Krater etwas von ihrer Kälte.“
- **Kodex-Freischaltung:** `codex_r3_anchor`

---

## 13. Kodex-Einträge Region 3 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r3_mire` | *Vex’ Späher-Blatt* | „Wer unseren Sumpf nie bei Nacht gesehen hat, hält ihn bloß für grünen Matsch. In Wahrheit singt dieses Moor jede Nacht — tausend Frösche, Grillen, raschelndes Schilf. Heute Abend ist nur das Klatschen von Tropfen auf totem Holz zu hören. Wenn selbst die Mücken fliehen, weißt du, dass etwas Krankes im Wasser liegt.“ |
| `codex_r3_shard` | *Uhus Feldnotiz #3 (Der Graue Splitter)* | „Endlich liegt der Beweis auf meinem Tisch. Der Splitter aus Krax’ Tümpel ist kein geschmiedetes Werkzeug, sondern ein abgebrochenes Stück aus dem Innersten des Sternenkraters. Seine Oberfläche fühlt sich an wie Asche nach einem erloschenen Kaminfeuer. Das Weltengeist-Herz stirbt nicht durch Krieg — es bricht von innen heraus.“ |
| `codex_cmd_krax` | *Krax’ Schwur auf Rinde* | „Immer sind wir die Schuldigen. Fällt ein Stollen ein, soll unser Gift schuld sein; bricht der Wind ab, waren es unsere Nebel. Dieser Fährtenleser war der Erste, der erst hingeschaut hat, bevor er zuschlug. Vielleicht wird der Giftzahn-Klan eines Tages nicht mehr allein gelassen.“ |
| `codex_cmd_malakor` | *Malakors Ritual-Notiz* | „Schwäche tötet leise — das habe ich in zwei Kriegen gelernt. Ich wollte das Kind mit meinen härtesten Flüchen brechen, damit es nicht erst vor dem Sternenkrater zerschellt. Stattdessen stand es noch, als mein letzter Zauber verpuffte. Zum ersten Mal seit Jahren bin ich neugierig, wie dieser Kampf endet.“ |
| `codex_r3_anchor` | *Chronik des Moor-Ankers* | „Kaum berührte der Anker das dunkle Wasser, kehrte ein schwaches Schimmern ins Giftmoos zurück — nicht grell, sondern tief und lebendig wie junges Laub nach langem Regen. Drei von fünf Lichtern sind entzündet.“ |

---

## 14. Region 4: Kristall-Grotte (*Tiefschwarm* · Akt 2 · Hauptpfad)

### `c4_m1` — Eingangsschacht *(Einstiegs-Duell)*
- **Briefing:** *Tief unter der Oberfläche flackern die sonst so hellen Leuchtkristalle nur noch schwach, während erste Späher des Tiefschwarms den Zugang sichern.*
- **Pre-Dialog:**
  1. `comp_krag` *(alert)*: „Leise, Fremde. Hört ihr das? Normalerweise singen die Kristallwände in der Tiefe einen klaren Ton — heute klingen sie wie gesprungenes Glas.“
  2. `prof_uhu` *(alert)*: „Du bist Krag, nicht wahr? Wir tragen diesen grauen Splitter aus dem Moor bei uns — seine Spur führt genau in eure Grotte.“
  3. `comp_krag` *(determined)*: „Ein Splitter vom Himmel, hier unten? Kein Wunder, dass unsere Pilze verblassen. Schwarmmutter Skarr glaubt allerdings, die Oberwelt wolle unsere Lichtadern plündern.“
  4. `comp_krag` *(neutral)*: „Zeig mir erst am Brett, dass ihr euch im Schwarm-Gewimmel nicht selbst vergiftet — dann öffne ich den Tunnel.“
- **Post-Dialog:**
  1. `comp_krag` *(neutral)*: „Beeindruckend. Ihr behaltet sogar im Halbdunkel einen klaren Kopf.“
  2. `prof_uhu` *(determined)*: „Wie tief liegt das Nest von Schwarmmutter Skarr?“
  3. `comp_krag` *(alert)*: „Drei Wabenebenen tiefer — aber hinter der ersten Biegung steht Chitin-Wächter Vorak. Und der lässt nicht einmal ein Glühwürmchen ohne Kampf vorbei.“
- **Kodex-Freischaltung:** `codex_r4_grotto`

### `c4_m2` — Waben-Labyrinth *(Taktik-Rätsel 1)*
- **Briefing:** *Schlüpfende Larven und enge Wabengänge kesseln deine Einheiten ein — löse die Falle in wenigen Zügen, bevor dich die Überzahl überrollt!*
- **Uhu-Hinweis (`hintTextKey`):** *„Schwärme wachsen mit jedem Zug. Schalte zuerst die Einheit aus, die neue Verstärkung ruft!“*

### `c4_m3` — Sporen-Nebel *(Wetter-Duell · `bge_spore_mist`)*
- **Briefing:** *Kranke Leuchtsporen schweben träge durch die Höhlenluft und legen einen schweren, dämpfenden Schleier über jede Schlachtreihe.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_krag`, *alert*): „Atmet flach! Diese Sporen leuchten nicht aus Freude — sie warnen vor der Kälte.“

### `c4_m4` — Der Sporen-Tunnel *(Miniboss · Chitin-Wächter Vorak)*
- **Briefing:** *Zwischen glimmenden Kristallbögen versperrt Chitin-Wächter Vorak die große Halle, fest entschlossen, jeden Besucher aus dem Licht zurückzuschlagen.*
- **Pre-Dialog:**
  1. `npc_hh_vorak` *(alert)*: „Halt! Kein Schritt weiter ins Nest! Seit Monaten flüstern die Tunnel von Erdbeben — und plötzlich stehen Wesen von oben vor unserer Tür!“
  2. `comp_krag` *(alert)*: „Vorak, mach die Augen auf! Diese beiden suchen keinen Kristall — sie tragen die Kälte von oben in einem Glas, damit wir ihren Ursprung finden.“
  3. `npc_hh_vorak` *(determined)*: „Mir egal, was in euren Gläsern steckt! Wenn Schwarmmutter Skarr sagt, die Tiefe bleibt verschlossen, dann bricht kein Deck durch meinen Panzer!“
  4. `prof_uhu` *(determined)*: „Hartes Chitin lässt sich nicht überreden. Bereit machen, Fährtenleser!“
- **In-Battle-Barks:**
  - `battle_start` (`npc_hh_vorak`, *determined*): „Der Schwarm kennt keine Furcht vor der Oberwelt!“
  - `low_hp` (`npc_hh_vorak`, *alert*): „Krrk… meine Panzerplatten reißen! Wer seid ihr überhaupt?“
  - `victory` (`comp_krag`, *neutral*): „Genug geklappert, Vorak. Wir bringen keine Fackeln — wir bringen Antworten.“
- **Post-Dialog:**
  1. `npc_hh_vorak` *(alert)*: „Geht schon… aber schaut euch die großen Säulen im Vorhof an.“
  2. `prof_uhu` *(alert)*: „Was ist mit ihnen?“
  3. `npc_hh_vorak` *(alert)*: „Sie sterben von der Decke herab nach unten. Die Dunkelheit kommt nicht aus unseren Höhlen — sie tropft durch die Erde hinein.“
- **Kodex-Freischaltung:** `codex_r4_spores`

### `c4_m5` — Leuchtpilz-Halle *(Taktik-Gefecht)*
- **Briefing:** *Unter blassen Pilzkuppeln koordinieren Schwarm-Einheiten ihre Angriffe mit gezielten Schwächungen und stetem Nachschub.*

### `c4_m6` — Schwarm-Falle *(Taktik-Rätsel 2)*
- **Briefing:** *Eine Wand aus Chitin und heilenden Sporen blockiert den Schacht — finde den einen Zug, der die Regeneration bricht!*
- **Uhu-Hinweis (`hintTextKey`):** *„Schwäche die stärkste Front zuerst oder nutze durchdringenden Schaden, damit Heilung ins Leere läuft!“*

### `c4_m7` — Waben-Bastion *(Surge-Wetter-Elite · `Surge` + `bge_spore_mist`)*
- **Briefing:** *Im dichten Sporen-Nebel schwärmt Skarrs Leibgarde ohne Verzögerung aus den Waben und setzt sofort zum Gegenschlag an!*

### `c4_m8` — Das Kristall-Herz *(Regions-Boss · Schwarmmutter Skarr)*
- **Briefing:** *Vor dem größten, fast erloschenen Kristall-Thron der Grotte tritt dir Schwarmmutter Skarr entgegen, bereit, ihr letztes Licht zu verteidigen.*
- **Pre-Dialog:**
  1. `cmd_hh_skarr` *(alert)*: „Ihr wagt es tief in mein Reich, obwohl unsere Waben schon dunkel werden? Glaubt ihr, ihr könnt euch den letzten Rest der Kristalle holen?“
  2. `prof_uhu` *(alert)*: „Schwarmmutter Skarr, wir haben den grauen Splitter aus dem Moor mitgebracht. Seht genau hin — die Kälte kommt nicht von uns!“
  3. `cmd_hh_skarr` *(determined)*: „Ein Stein beweist nichts, Eule! Meine Larven frieren in Brutkammern, die seit tausend Jahren warm waren. Ich vertraue niemandem, der die Oberwelt nicht selbst gezähmt hat!“
  4. `comp_krag` *(alert)*: „Königin Skarr, die drei Reiche oben haben bereits Frieden geschlossen. Dieser junge Fährtenleser spricht nicht mit gespaltener Zunge.“
  5. `cmd_hh_skarr` *(determined)*: „Dann prüfe ich seine Stärke so, wie der Schwarm seit Urzeiten prüft: Im offenen Kampf vor dem Kristall-Herz!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_hh_skarr`, *determined*): „Wer das Nest bedroht, wird vom Schwarm verschlungen!“
  - `low_hp` (`cmd_hh_skarr`, *alert*): „Ksssh… du zerlegst meine Reihen, ohne ins Chaos zu geraten!“
  - `boss_phase` (`cmd_hh_skarr`, *determined*): „Erwacht, Kinder der Tiefe! Zeigt ihm den Zorn der Grotte!“
  - `victory` (`cmd_hh_skarr`, *neutral*): „Haltet ein… dein Deck greift nicht aus Gier an. Es kämpft sauber.“
- **Post-Dialog:**
  1. `cmd_hh_skarr` *(neutral)*: „Seltsam… als dein Splitter unsere letzte Kristallsäule berührte, hörte ich ein schwaches Echo — wie ein Ruf aus dem Osten.“
  2. `prof_uhu` *(alert)*: „Nach Osten… das führt genau hinauf zur **Goldenen Lichtung** des Sonnenhains!“
  3. `comp_krag` *(determined)*: „Der Sonnenhain soll der Ort sein, an dem das alte Licht noch brennt. Wenn selbst dort etwas nicht stimmt, wird die Zeit verdammt knapp.“
  4. `cmd_hh_skarr` *(determined)*: „Reist weiter nach Osten, Fährtenleser. Der Tiefschwarm wird die unteren Tunnel sichern, bis euer Ruf ertönt.“
  5. `prof_uhu` *(determined)*: „Danke, Königin Skarr. Auf ans Tageslicht — zu einer alten Freundin im Sonnenhain!“
- **Kodex-Freischaltung:** `codex_cmd_skarr`

---

## 15. Region 4: Akt-3-Rückkehr (*Der Kristall-Anker*)

*(Freigeschaltet in Akt 3, wenn alle fünf Reiche ihre Schutz-Anker für die Konvergenz am Sternenkrater schmieden.)*

### `c4_r3_1` — Erlöschende Ader *(Rückkehr-Gefecht)*
- **Briefing:** *Schwarze Resonanzen vom zerrissenen Himmel lassen die Waben erzittern — Krag und Skarr schützen die letzte summende Kristallader.*
- **Pre-Dialog:**
  1. `comp_krag` *(alert)*: „Endlich wieder da! Oben reißt der Himmel auf, und hier unten fühlt sich jeder Herzschlag an, als würde jemand die Kristalle ausblasen.“
  2. `cmd_hh_skarr` *(determined)*: „Wir gießen den Kristall-Anker aus dem letzten unberührten Kern der Grotte — halt die Schatten von den Säulen fern!“
  3. `prof_uhu` *(determined)*: „Kein Durchbruch, solange der Kern lädt! Alle Reihen schließen!“

### `c4_r3_2` — Prüfung des Kristall-Ankers *(Rückkehr-Prüfung)*
- **Briefing:** *Im gedämpften Glanz des Kristall-Herzens verlangen Skarr und Krag eine letzte Probe im Takt des Schwarms, um den vierten Anker zu erwecken.*
- **Pre-Dialog:**
  1. `cmd_hh_skarr` *(determined)*: „Ein Kristall leuchtet erst, wenn tausend Facetten zusammenwirken — genauso wie deine Verbündeten aus allen Reichen.“
  2. `comp_krag` *(happy)*: „Los, Fährtenleser! Lass den ganzen Berg noch einmal hören, wie unser Schwarm klingt, wenn er zusammenhält!“
  3. `prof_uhu` *(determined)*: „Zeigen wir der Tiefe, dass ihr Licht nicht verloren ist!“
  4. `cmd_hh_skarr` *(determined)*: „Dann prüfe das Kristall-Herz — mit allem, was du hast!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_hh_skarr`, *determined*): „Hört den Gesang der Tiefe — greift an!“
  - `boss_phase` (`comp_krag`, *alert*): „Der Kern summt immer lauter! Halt durch!“
  - `victory` (`cmd_hh_skarr`, *happy*): „Sieh nur! Ein klares, violettes Licht durchflutet die ganze Grotte!“
- **Post-Dialog:**
  1. `comp_krag` *(happy)*: „Hörst du das Summen? Keine gesprungene Saite mehr — reiner Klang bis in die tiefsten Gänge!“
  2. `cmd_hh_skarr` *(determined)*: „Der Kristall-Anker gehört dir. Vier Lichter gegen die Dunkelheit. Fehlt nur noch der Sonnenhain.“
  3. `prof_uhu` *(happy)*: „Habt Dank, Skarr und Krag. Wir sehen uns an den Toren des Sternenkraters!“
  4. `comp_krag` *(neutral)*: „Versprochen. Und passt mir auf mein Lieblings-Eulenglas auf!“
- **Kodex-Freischaltung:** `codex_r4_anchor`

---

## 16. Kodex-Einträge Region 4 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r4_grotto` | *Krags Summ-Register* | „Menschen und Eulen sehen mit den Augen; wir Skarabäen hören mit dem Panzer. Jeder große Kristall der Grotte hält normalerweise einen warmen, tiefen Ton, der selbst im Dunkeln den Weg weist. Heute früh waren drei ganze Säulen stumm. Dunkelheit ist nichts Schlimmes — aber Stille unter der Erde macht selbst einem Käfer Angst.“ |
| `codex_r4_spores` | *Uhus Feldnotiz #4* | „Voraks Beobachtung passt exakt zu allem, was wir oben gefunden haben: Die Kristalle sterben von oben nach unten. Was auch immer das Weltengeist-Herz ausblutet, zieht die Lebenskraft durch alle Schichten der Erde zugleich — vom höchsten Gipfel bis in den tiefsten Sporentunnel.“ |
| `codex_cmd_skarr` | *Skarrs Waben-Siegel* | „Ich bin verantwortlich für Tausende, die nie die Sonne gesehen haben. Wenn Fremde kommen, denke ich zuerst an die Brutkammern. Doch dieser junge Fährtenleser hat weder geplündert noch geprahlt. Seine Verbündeten aus Berg, Himmel und Sumpf kämpften Seite an Seite wie ein einziger, ruhiger Schwarm.“ |
| `codex_r4_anchor` | *Chronik des Kristall-Ankers* | „Als der vierte Anker erwachte, kehrte der Grundton der Grotte zurück — ein sanftes, violettes Pulsieren, das sofort von den Wänden bis in den entferntesten Nebenschacht beantwortet wurde. Vier von fünf Lichtern sind entzündet.“ |

---

## 17. Region 5: Goldene Lichtung (*Sonnenhain* · Akt 2 · Hauptpfad)

### `c5_m1` — Sonnenpfad *(Einstiegs-Duell)*
- **Briefing:** *Obwohl der Sonnenhain sonst in ewigem Gold strahlt, werfen die uralten Bäume heute lange, kühle Schatten über den Pfad.*
- **Pre-Dialog:**
  1. `comp_lina` *(happy)*: „Professor Uhu! Ich wusste, dass euch meine Botenfedern irgendwann hierherführen — auch wenn ich mir schönere Zeiten gewünscht hätte.“
  2. `prof_uhu` *(happy)*: „Lina! Meine beste Schülerin… aber warum liegen so dunkle Schatten auf dem Goldenen Laub? Steht die Sonne nicht direkt über uns?“
  3. `comp_lina` *(alert)*: „Doch. Genau das macht mir Angst. Selbst im hellsten Licht kühlt der Boden aus — und Hainwächter Oron glaubt, nur uralte Abgeschiedenheit könne den Wald retten.“
  4. `comp_lina` *(determined)*: „Komm, zeig mir erst in einem kurzen Gefecht, wie weit ihr seit meinem Abschied gekommen seid!“
- **Post-Dialog:**
  1. `comp_lina` *(happy)*: „Wahnsinn! Ihr spielt so abgestimmt, als hättet ihr schon fünf Reiche vereint!“
  2. `prof_uhu` *(determined)*: „Beinahe, Lina. Vier warten bereits auf ein Zeichen. Was sagt Oron über das Weltengeist-Herz?“
  3. `comp_lina` *(alert)*: „Er spricht nur noch in alten Versen — und lässt niemanden auf die Lichtung, bevor er nicht an der Runenbrücke von Tarek geprüft wurde.“
- **Kodex-Freischaltung:** `codex_r5_grove`

### `c5_m2` — Licht-Spiegel *(Taktik-Rätsel 1)*
- **Briefing:** *Gebündelte Sonnenstrahlen stärken die Wächter des Hains unaufhörlich — durchbrich die heilende Reihe, bevor sie unangreifbar wird!*
- **Uhu-Hinweis (`hintTextKey`):** *„Der Sonnenhain heilt sich jede Runde. Schalte zuerst die heilenden Unterstützer aus oder überwältige ein Ziel auf einen Schlag!“*

### `c5_m3` — Lebensquell *(Wetter-Duell · `bge_grove_mend`)*
- **Briefing:** *Die warmen Quellen des Hains kämpfen verzweifelt gegen den Frost und heilen jede aktive Reihe mit letzter, flackernder Kraft.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_lina`, *alert*): „Selbst der Lebensquell überanstrengt sich — jeder Schlag hier wird sofort beantwortet!“

### `c5_m4` — Die Runenbrücke *(Miniboss · Geweih-Hüter Tarek)*
- **Briefing:** *Auf der alten Steinbrücke über dem Lichtbach stellt Geweih-Hüter Tarek seine goldene Vorhut auf und fordert eine ehrenhafte Prüfung.*
- **Pre-Dialog:**
  1. `npc_sc_tarek` *(neutral)*: „Halt, Uhu und junger Fährtenleser. Lina hat uns angekündigt — doch der Sonnenhain öffnet seine Brücke aus Prinzip nicht aus Mitleid.“
  2. `comp_lina` *(alert)*: „Tarek, die Schatten an den alten Eichen werden jede Stunde länger. Wir haben keine Zeit für endlose Rituale!“
  3. `npc_sc_tarek` *(determined)*: „Gerade wenn der Himmel fällt, hält man sich an Ehre und Ordnung, Schneeeule! Zeigt mir, dass euer Bündnis würdig ist, vor Hainwächter Oron zu treten!“
  4. `prof_uhu` *(determined)*: „Ehre beantworten wir mit Ehre. Zeig ihm die volle Stärke deiner Sammlung!“
- **In-Battle-Barks:**
  - `battle_start` (`npc_sc_tarek`, *determined*): „Wer die Runenbrücke überquert, muss stark wie die älteste Eiche sein!“
  - `low_hp` (`npc_sc_tarek`, *alert*): „Stark… wie Gold im Abendlicht weicht ihr nicht zurück!“
  - `victory` (`comp_lina`, *happy*): „Wundervoll gekämpft! Tarek verneigt sich nur vor den Besten.“
- **Post-Dialog:**
  1. `npc_sc_tarek` *(neutral)*: „Ein fairer, sauberer Sieg. Der Weg über die Runenbrücke ist frei.“
  2. `prof_uhu` *(alert)*: „Tarek, spürst du das Zittern im Osten? Es wird immer stärker.“
  3. `npc_sc_tarek` *(alert)*: „Ja… seit dem Mittag werfen die Steine im Osten keinen klaren Schatten mehr, sondern einen doppelten. Etwas reißt am Rand des Himmels.“
- **Kodex-Freischaltung:** `codex_r5_shadows`

### `c5_m5` — Alte Eichen *(Taktik-Gefecht)*
- **Briefing:** *Zwischen den uralten Stämmen formieren sich strahlende Geschwader des Sonnenhains, die einander unaufhörlich verstärken.*

### `c5_m6` — Runenkreis *(Taktik-Rätsel 2)*
- **Briefing:** *Ein geschlossener Schutzring aus Gold und Heilung bewacht den Pfad — finde die exakte Kombination, die ihn sprengt!*
- **Uhu-Hinweis (`hintTextKey`):** *„Stärke deinen Hauptangreifer zuerst und nutze die volle Reihenfolge, bevor der Gegner zurückheilt!“*

### `c5_m7` — Sonnentor *(Surge-Wetter-Elite · `Surge` + `bge_grove_mend`)*
- **Briefing:** *Vor dem Herz der Lichtung stürmt die Ehrenwache des Sonnenhains im Schutz des Lebensquells vor — kein Fehler bleibt ungestraft!*

### `c5_m8` — Herz der Lichtung *(Regions-Boss · Hainwächter Oron — Akt-2-Finale)*
- **Briefing:** *Unter dem großen Sonnenbaum erwartet dich Hainwächter Oron — entschlossen zu prüfen, ob die fünf Reiche endlich für das große Bündnis bereit sind.*
- **Pre-Dialog:**
  1. `cmd_sc_oron` *(neutral)*: „Vier Reiche hinter dir, junger Fährtenleser — und doch bist du erst am Tor der eigentlichen Wahrheit angelangt.“
  2. `prof_uhu` *(determined)*: „Oron, du warst immer der Bewahrer der alten Schriften. Weißt du, warum das Weltengeist-Herz zu brechen droht?“
  3. `cmd_sc_oron` *(alert)*: „Weil der Riss kein Angriff von außen ist — sondern das uralte Gleichgewicht selbst, das unter der Angst der Welt nachgibt. Allein kann **Sylva** ihn nicht mehr halten.“
  4. `comp_lina` *(alert)*: „Sie hält den Krater allein?! Wie lange noch?“
  5. `cmd_sc_oron` *(determined)*: „Kaum noch. Bevor ich dir das Geheimnis der **fünf Anker** anvertraue, beweise im Kampf, dass dieses Bündnis nicht beim ersten Riss zerbricht!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_sc_oron`, *determined*): „Im Licht der Lichtung bleibt keine Schwäche verborgen!“
  - `low_hp` (`cmd_sc_oron`, *alert*): „Wahrhaftig… alle fünf Lebensströme fließen bereits durch deine Hand!“
  - `boss_phase` (`cmd_sc_oron`, *determined*): „Erhebt euch, Wächter des Hains! Zeigt dem Bündnis das volle Licht!“
  - `victory` (`cmd_sc_oron`, *neutral*): „Es ist vollbracht. Die Prüfung des Sonnenhains ist bestanden.“
- **Post-Dialog:**
  1. `comp_lina` *(alert)*: „Seht nach Osten!! Der Himmel… der ganze Himmel über den Bergen reißt auseinander!“
  2. `prof_uhu` *(alert)*: „Ein violett-grauer Spalt direkt über dem **Sternenkrater**! Das Weltengeist-Herz gibt nach!“
  3. `cmd_sc_oron` *(determined)*: „Jetzt hör mir genau zu, Fährtenleser: Du kannst den Riss nicht mit bloßen Waffen schließen. Alle fünf Reiche müssen ihre **Schutz-Anker** in ihren tiefsten Heiligtümern schmieden!“
  4. `prof_uhu` *(determined)*: „Die Schutz-Anker… dann kehren wir in alle fünf Reiche zurück, entzünden jedes einzelne Licht und ziehen gemeinsam zum Krater!“
  5. `cmd_sc_oron` *(determined)*: „Eilt euch! Jeder Atemzug entscheidet darüber, ob der Sternenkrater hält oder die Welt in Kälte versinkt.“
- **Kodex-Freischaltung:** `codex_cmd_oron`

---

## 18. Region 5: Akt-3-Rückkehr (*Der Sonnen-Anker*)

*(Freigeschaltet in Akt 3, wenn der Himmel über dem Sternenkrater aufreißt und der letzte der fünf Schutz-Anker geschmiedet wird.)*

### `c5_r3_1` — Verdunkelter Hain *(Rückkehr-Gefecht)*
- **Briefing:** *Kalte Polarlichter verdunkeln selbst die Goldene Lichtung — Lina und Oron halten einen letzten Lichtkreis offen, bis der Sonnen-Anker geschmiedet ist.*
- **Pre-Dialog:**
  1. `comp_lina` *(alert)*: „Professor! Die Blätter fallen grau zu Boden! Nur hier unter der großen Krone hält Orons Licht noch dagegen.“
  2. `cmd_sc_oron` *(determined)*: „Haltet die Vorhut der Kälte zurück! Wenn der fünfte Anker brennt, gehört der Weg zum Sternenkrater endlich uns.“
  3. `prof_uhu` *(determined)*: „Ein letztes Mal für die Lichtung — alle Reihen vor!“

### `c5_r3_2` — Prüfung des Sonnen-Ankers *(Rückkehr-Prüfung)*
- **Briefing:** *Unter flackernden Goldstrahlen fordern Oron, Tarek und Lina die letzte große Probe des Bündnisses, um den Sonnen-Anker voll zu entfachen.*
- **Pre-Dialog:**
  1. `cmd_sc_oron` *(determined)*: „Vier Anker brennen bereits in deiner Hand. Der Sonnen-Anker ist das Band, das sie alle zusammenführt.“
  2. `comp_lina` *(happy)*: „Ich fliege mit euch zum Krater, sobald dieses Licht erwacht! Zeig uns deinen glänzendsten Sieg!“
  3. `prof_uhu` *(determined)*: „Entzünden wir das fünfte Licht — für alle Reiche zugleich!“
  4. `cmd_sc_oron` *(determined)*: „Möge das goldene Licht dich tragen — kämpfe!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_sc_oron`, *determined*): „Aus fünf Strömen wird ein einziger Lichtstrahl!“
  - `boss_phase` (`comp_lina`, *alert*): „Die Krone erstrahlt! Halte die Formation!“
  - `victory` (`comp_lina`, *happy*): „Es leuchtet! Goldener als je zuvor!“
- **Post-Dialog:**
  1. `cmd_sc_oron` *(happy)*: „Alle fünf Schutz-Anker sind geschmiedet. Selbst die Schatten hier weichen zurück!“
  2. `comp_lina` *(determined)*: „Barto, Kira, Vex und Krag sind bereits unterwegs zum Kraterrand. Alle warten auf dich!“
  3. `prof_uhu` *(happy)*: „Dann lasst uns keine Sekunde verlieren. Das Weltengeist-Herz ruft — auf in den Sternenkrater!“
  4. `cmd_sc_oron` *(neutral)*: „Geht im Licht, meine Freunde. Das Schicksal aller Tierreiche liegt in eurem Deck.“
- **Kodex-Freischaltung:** `codex_r5_anchor`

---

## 19. Kodex-Einträge Region 5 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r5_grove` | *Linas Feder-Tagebuch* | „Als Professor Uhu mich damals in den Sonnenhain schickte, sagte er, hier lerne man Geduld. Jahre lang hat kein Blatt je gefroren. Heute Morgen fand ich Reif auf einer frisch aufgeblühten Sonnenblume. Ich habe es niemandem gezeigt, aber meine Flügel zittern seit Stunden.“ |
| `codex_r5_shadows` | *Uhus Feldnotiz #5* | „Doppelte Schatten im Osten — Tareks Beschreibung lässt mir keine Ruhe. Das bedeutet, dass am Sternenkrater neben unserer eigenen Sonne bereits ein zweites, kaltes Licht brennt: der offene Riss selbst. Wir nähern uns dem Zentrum des Sturms.“ |
| `codex_cmd_oron` | *Orons Pergament der Fünf* | „In den alten Tafeln steht: Erz trägt, Wind trägt weiter, Sumpf erneuert, Tiefe bewahrt und Licht verbindet. Kein einzelnes Reich darf den Riss berühren, sonst zerbricht es. Nur ein Fährtenleser ohne Vorurteil konnte fünf zerstrittene Banner auf einen Tisch legen.“ |
| `codex_r5_anchor` | *Chronik des Sonnen-Ankers* | „Im Augenblick des fünften Funkens brachen alle Wolken über dem Sonnenhain für einen Moment auf. Es war keine Wärme wie ein Feuer, sondern wie der erste Morgen nach einem langen Winter. Alle fünf Lichter sind entzündet.“ |

---

## 20. Region 6: Sternenkrater (*Urgeister* · Akt 3 · Das große Finale)

### `c6_m1` — Der Kraterrand *(Einstiegs-Duell)*
- **Briefing:** *Unter einem aufgerissenen Himmel aus Polarlichtern und kalten Funken schweben Felsbrocken über dem Sternenkrater — und Aurelius erwartet dich bereits.*
- **Pre-Dialog:**
  1. `comp_aurelius` *(neutral)*: „Willkommen am Ende aller Pfade, junger Fährtenleser — und alter Freund Uhu. Die Sterne hier oben erinnern sich noch an euren Namen.“
  2. `prof_uhu` *(alert)*: „Aurelius! Wie geht es Sylva? Hält das Weltengeist-Herz noch?“
  3. `comp_aurelius` *(alert)*: „Kaum. Seit Tagen trägt sie die Last allein. Und weil ihre Angst um das Herz größer ist als jedes Vertrauen, lässt sie niemanden mehr in die innere Arena.“
  4. `comp_aurelius` *(determined)*: „Bevor wir vor die Monolithe treten, prüfe ich, ob eure fünf Anker im Krater-Echo nicht selbst zerbrechen.“
- **Post-Dialog:**
  1. `comp_aurelius` *(happy)*: „Wunderbar… die fünf Ströme singen in deinem Deck wie ein einziger Akkord.“
  2. `prof_uhu` *(determined)*: „Warum stellt sich Sylva uns in den Weg, wenn wir doch Hilfe bringen?“
  3. `comp_aurelius` *(alert)*: „Weil ein falsch geschlossener Riss das Herz endgültig sprengen würde. Sie will Gewissheit — und die gibt es hier nur im Spiegel des Kampfes.“
- **Kodex-Freischaltung:** `codex_r6_crater`

### `c6_m2` — Schwebende Monolithe *(Taktik-Rätsel 1)*
- **Briefing:** *Schwebende Runensteine lenken jede Attacke ab — nutze die Kräfte der Urgeister präzise, um den Durchgang in wenigen Zügen zu öffnen!*
- **Uhu-Hinweis (`hintTextKey`):** *„Die Einheiten der Urgeister spiegeln und verstärken Zauber. Achte auf das Timing, bevor die Abwehr schließt!“*

### `c6_m3` — Sternen-Echo *(Wetter-Duell · `bge_star_echo`)*
- **Briefing:** *Das mächtige Sternen-Echo hallt durch den Krater und wirft jeden Funken Magie verstärkt über das gesamte Spielfeld zurück.*
- **In-Battle-Bark:**
  - `battle_start` (`comp_aurelius`, *alert*): „Hör genau hin — hier oben hallt jeder Zug zweimal nach!“

### `c6_m4` — Der Sternenpfad *(Miniboss · Echo-Wächter Solon)*
- **Briefing:** *Zwischen zerbrochenen Kristall-Säulen bewacht Echo-Wächter Solon den Abstieg ins Kraterzentrum und prüft die Reinheit eures Bündnisses.*
- **Pre-Dialog:**
  1. `npc_pr_solon` *(neutral)*: „Tausend Jahre stand der Sternenpfad unberührt. Jetzt kommen fünf Reiche zugleich — getragen von einem einzigen Kind.“
  2. `comp_aurelius` *(determined)*: „Es ist kein einzelnes Kind, Solon. Hinter ihm stehen Barto, Kira, Vex, Krag und Lina — und die fünf geschmiedeten Anker.“
  3. `npc_pr_solon` *(alert)*: „Das Weltengeist-Herz kennt keine Ausreden. Wer nicht einmal mein Echo besteht, wird vor Sylva in Staub zerfallen!“
  4. `prof_uhu` *(determined)*: „Dann beweisen wir dir, wie stark fünf verbündete Reiche wirklich sind!“
- **In-Battle-Barks:**
  - `battle_start` (`npc_pr_solon`, *determined*): „Tritt ein in das Echo der Urzeit!“
  - `low_hp` (`npc_pr_solon`, *alert*): „Unglaublich… selbst die alten Säulen neigen sich vor deinem Spiel!“
  - `victory` (`comp_aurelius`, *neutral*): „Der Pfad öffnet sich. Du bist weiter gekommen als jeder Sucher vor dir.“
- **Post-Dialog:**
  1. `npc_pr_solon` *(neutral)*: „Die Monolithe weichen. Geht hinab — aber verletzt Sylva nicht aus Zorn.“
  2. `prof_uhu` *(determined)*: „Keine Sorge, Solon. Wir kommen nicht, um zu zerstören, sondern um zu heilen.“
  3. `npc_pr_solon` *(alert)*: „Dann beeilt euch. Die letzte Barriere flackert bereits.“
- **Kodex-Freischaltung:** `codex_r6_echo`

### `c6_m5` — Splitterfeld *(Taktik-Gefecht)*
- **Briefing:** *Zwischen schwebenden grauen Bruchstücken verteidigen die letzten Urgeister-Wächter den inneren Ring mit voller Welle-3-Wucht.*

### `c6_m6` — Konvergenz-Tor *(Taktik-Rätsel 2)*
- **Briefing:** *Vor dem inneren Tor bündeln sich alle Kräfte des Kraters — finde die einzige perfekte Zugfolge durch die letzte Barriere!*
- **Uhu-Hinweis (`hintTextKey`):** *„Die Lösung liegt in der Verbindung mehrerer Fähigkeiten in einem Zug — keine Karte darf verschwendet werden!“*

### `c6_m7` — Schwelle des Herzens *(Surge-Wetter-Elite · `Surge` + `bge_star_echo` — Wiedersehen der Begleiter)*
- **Briefing:** *Der Himmel dröhnt über dem inneren Krater — deine sechs Gefährten aus allen Reichen halten gemeinsam die Barriere offen, während die letzte Wache angreift!*
- **Pre-Dialog:**
  1. `comp_barto` *(happy)*: „Hah! Hab ich doch gewusst, dass du es bis ganz nach oben schaffst! Die Schilde von Eisenbau halten dir den Rücken frei!“
  2. `comp_kira` *(happy)*: „Und falls von oben ein Blitz kommt, fang ich ihn ab — versprochen! Du warst nie allein auf dieser Reise!“
  3. `comp_vex` *(neutral)*: „Alle fünf Anker leuchten am Kraterrand. Selbst Malakor nickt anerkennend — das will etwas heißen.“
  4. `comp_krag` *(determined)*: „Lina, Aurelius und wir halten die schwebenden Steine fest, damit sich das Tor nicht schließt. Aber die letzte Vorhut vor dem Herzen musst du allein brechen!“
  5. `prof_uhu` *(determined)*: „Alle zusammen! Auf in das vorletzte Gefecht — öffnet den Weg zu Sylva!“

### `c6_m8` — Das Weltengeist-Herz *(Großes Finale · Weltengeist Sylva)*
- **Briefing:** *Direkt vor dem zerrissenen Weltengeist-Herz steht Weltengeist Sylva — gezeichnet von der Anstrengung, bereit, ein letztes Mal alles gegen das Bündnis zu werfen.*
- **Pre-Dialog:**
  1. `cmd_pr_sylva` *(alert)*: „Bleib stehen! Weißt du überhaupt, was geschieht, wenn du diesen Riss mit halber Kraft berührst?! Das Herz zerspringt für immer!“
  2. `prof_uhu` *(determined)*: „Sylva, schau hinter uns! Siehst du die fünf Lichter am Rand des Kraters? Nicht ein Reich allein trägt diese Last — alle fünf stehen hier!“
  3. `cmd_pr_sylva` *(alert)*: „Fünf Reiche, die sich vor Tagen noch bekämpft haben?! Wie soll ich glauben, dass euer Band stärker ist als die Kälte, die an meiner Kraft nagt?“
  4. `comp_aurelius` *(neutral)*: „Glaube nicht unseren Worten, alte Freundin. Sieh selbst, wie dieses Bündnis kämpft.“
  5. `cmd_pr_sylva` *(determined)*: „Gut… wenn eure Hoffnung echt ist, dann besteht gegen das Weltengeist-Herz selbst! Zeig mir, dass diese Welt gerettet werden will!“
- **In-Battle-Barks:**
  - `battle_start` (`cmd_pr_sylva`, *determined*): „Das Gleichgewicht duldet keinen Irrtum — tritt an!“
  - `low_hp` (`cmd_pr_sylva`, *alert*): „Wie… meine Kälte weicht vor euren Angriffen zurück?!“
  - `boss_phase` (`cmd_pr_sylva`, *determined*): „Alle Sterne beben! Zeig mir deine letzte Entschlossenheit!“
  - `victory` (`cmd_pr_sylva`, *happy*): „Es hält… die fünf Lichter tragen den Riss! Seht nur!“
- **Post-Dialog:**
  1. `cmd_pr_sylva` *(happy)*: „Die grauen Splitter schmelzen in warmes Gold… Zum ersten Mal seit Wochen atmet das Weltengeist-Herz wieder ruhig!“
  2. `comp_aurelius` *(happy)*: „Der Himmel über dem Krater schließt sich. Du hast nicht nur einen Kampf gewonnen — du hast fünf Reiche wieder zusammengenäht.“
  3. `cmd_pr_sylva` *(neutral)*: „Nimm meinen Dank und mein Zeichen, junger Fährtenleser. Wo immer deine Reise weitergeht, wachen die Urgeister über deine Karten.“
  4. `prof_uhu` *(happy)*: „Von zitternden Minen bis zum höchsten Sternenkrater… was für ein Abenteuer! Und schau dort am Horizont — der **Prüfungsturm** leuchtet jetzt im klaren Sternenlicht.“
  5. `prof_uhu` *(determined)*: „Die Welt ist gerettet, aber als Meister-Fährtenleser stehen dir jetzt noch alle Rückkehr-Prüfungen, die Arena und endlose Turm-Stockwerke offen!“
- **Kodex-Freischaltungen:** `codex_cmd_sylva`, `codex_r6_epilogue`

---

## 21. Kodex-Einträge Region 6 *(Ich-Perspektive)*

| Kodex-ID | Titel | Text *(DE)* |
| --- | --- | --- |
| `codex_r6_crater` | *Aurelius’ Sternenblatt* | „Der Krater war niemals ein Ort des Schreckens, sondern der Ort, an dem alle fünf Elemente geboren wurden. Als der erste Riss entstand, wollten wir niemandem Angst machen und schwiegen zu lange. Manchmal braucht selbst die älteste Wache die Hand eines Fremden, der fragt: *Wie können wir helfen?*“ |
| `codex_r6_echo` | *Uhus Feldnotiz #6* | „Solons Monolithe werfen nicht einfach Magie zurück — sie erinnern uns an jede Lektion unserer Reise: Branns Ausdauer, Nyx’ Mut, Krax’ Zähigkeit, Skarrs Zusammenhalt und Orons Weitblick. Jede Karte im Deck hat uns bis hierher getragen.“ |
| `codex_cmd_sylva` | *Sylvas Geständnis* | „Ich habe geglaubt, allein stark sein zu müssen, bis meine eigene Angst beinahe das Herz zerrissen hätte. Als der junge Fährtenleser mit den fünf Ankern vor mir stand, sah ich keinen Krieger — sondern genau das Gleichgewicht, das ich tausend Jahre lang zu beschützen schwor.“ |
| `codex_r6_epilogue` | *Letzte Seite des Reise-Tagebuchs* | „Die Minen summen wieder, die Aufwinde tragen, im Sumpf singen die Frösche, die Kristalle leuchten violett und das Laub der Lichtung strahlt warm. Aber mein Tintenfass ist noch nicht leer: Hoch über den Wolken lockt der Prüfungsturm jeden, der wissen will, wie stark ein Bündnis wirklich werden kann. *(Gezeichnet: Professor Uhu & sein bester Fährtenleser)*“ |

---

## 22. Fortschritts-Übersicht (Regionen 1–6)

| Region | Akt | Stationen | Status |
| --- | --- | :---: | --- |
| **R1: Steinkamm-Minen** *(Eisenbau)* | Akt 1 + R2/R3 | 12 | **Ausgearbeitet** |
| **R2: Wolkenklippen** *(Sturmschwinge)* | Akt 1 + R2/R3 | 12 | **Ausgearbeitet** |
| **R3: Giftmoos-Sumpf** *(Giftzahn-Klan)* | Akt 1 + R2/R3 | 12 | **Ausgearbeitet** |
| **R4: Kristall-Grotte** *(Tiefschwarm)* | Akt 2 + R3 | 10 | **Ausgearbeitet** |
| **R5: Goldene Lichtung** *(Sonnenhain)* | Akt 2 + R3 | 10 | **Ausgearbeitet** |
| **R6: Sternenkrater** *(Urgeister)* | Akt 3 | 8 | **Ausgearbeitet** |
| **Gesamt** | **Akt 1–3** | **64** | **Abgeschlossen** |
