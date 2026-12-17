import type { FactionId } from '@/engine/types';

export interface LocalizedFactionText {
  name: string;
  archetype: string;
  animals: string;
  structures: string;
}

export const FACTION_TEXT_DE: Readonly<Record<FactionId, LocalizedFactionText>> = {
  ironburrow: {
    name: 'Eisenbau',
    archetype: 'Ordnung & Panzerung',
    animals: 'Dachse, Bären, Schildkröten, Biber',
    structures: 'Palisaden, Steinwälle, Schreine',
  },
  stormwing: {
    name: 'Sturmschwinge',
    archetype: 'Tempo & Direktschaden',
    animals: 'Falken, Füchse, Wiesel, Luchse, Adler',
    structures: 'Wind-Schreine, Spähtürme, Katapulte',
  },
  venomfang: {
    name: 'Giftzahn-Klan',
    archetype: 'Lebensraub & Gift',
    animals: 'Vipern, Wildschweine, Wölfe, Skorpione, Hyänen',
    structures: 'Sumpf-Totems, Dornenwälle',
  },
  hollowhive: {
    name: 'Tiefschwarm',
    archetype: 'Kontrolle & Schwächung',
    animals: 'Käfer, Spinnen, Krähen, Motten, Mantis',
    structures: 'Chitin-Wälle, Sporen-Pilze',
  },
  suncrest: {
    name: 'Sonnenhain',
    archetype: 'Fraktions-Synergie & Buffs',
    animals: 'Elche, Wisente, Eulen, Kraniche',
    structures: 'Sonnen-Obelisken, Runenbäume',
  },
  primordial: {
    name: 'Urgeister',
    archetype: 'Fraktions-Wildcard',
    animals: 'Elementare Tiergeister, Chimären',
    structures: 'Runen-Monolithe',
  },
};

export const FACTION_TEXT_EN: Readonly<Record<FactionId, LocalizedFactionText>> = {
  ironburrow: {
    name: 'Ironburrow',
    archetype: 'Order & Armor',
    animals: 'Badgers, Bears, Tortoises, Beavers',
    structures: 'Palisades, Stone Walls, Shrines',
  },
  stormwing: {
    name: 'Stormwing',
    archetype: 'Tempo & Direct Damage',
    animals: 'Falcons, Foxes, Weasels, Lynxes, Eagles',
    structures: 'Wind Shrines, Watchtowers, Catapults',
  },
  venomfang: {
    name: 'Venomfang',
    archetype: 'Sustain & Venom',
    animals: 'Vipers, Boars, Wolves, Scorpions, Hyenas',
    structures: 'Mire Totems, Thornwalls',
  },
  hollowhive: {
    name: 'Hollowhive',
    archetype: 'Control & Debuffs',
    animals: 'Beetles, Spiders, Crows, Moths, Mantises',
    structures: 'Chitin Walls, Spore Caps',
  },
  suncrest: {
    name: 'Suncrest',
    archetype: 'Faction Synergy & Buffs',
    animals: 'Elks, Bison, Owls, Cranes',
    structures: 'Sun Obelisks, Runetrees',
  },
  primordial: {
    name: 'Primordial',
    archetype: 'Faction Wildcard',
    animals: 'Elemental Beast Spirits, Chimeras',
    structures: 'Rune Monoliths',
  },
};

export interface LocalizedChapterText {
  name: string;
  subtitle: string;
}

export const CHAPTER_TEXT_DE: Readonly<Record<string, LocalizedChapterText>> = {
  chapter_1: {
    name: 'R1: Steinkamm-Minen',
    subtitle: 'Eisenbau · Defensive Bollwerke & Panzerung',
  },
  chapter_2: {
    name: 'R2: Wolkenklippen',
    subtitle: 'Sturmschwinge · Tempo & Direktschaden',
  },
  chapter_3: {
    name: 'R3: Giftmoos-Sumpf',
    subtitle: 'Giftzahn-Klan · Lebensraub & Gift',
  },
  chapter_4: {
    name: 'R4: Kristall-Grotte',
    subtitle: 'Tiefschwarm · Kontrolle & Schwächung',
  },
  chapter_5: {
    name: 'R5: Goldene Lichtung',
    subtitle: 'Sonnenhain · Fraktions-Synergie & Buffs',
  },
  chapter_6: {
    name: 'R6: Sternenkrater',
    subtitle: 'Urgeister · Konvergenz & Finale',
  },
};

export const CHAPTER_TEXT_EN: Readonly<Record<string, LocalizedChapterText>> = {
  chapter_1: {
    name: 'R1: Stonecrest Mines',
    subtitle: 'Ironburrow · Defensive Bulwarks & Armor',
  },
  chapter_2: {
    name: 'R2: Cloudcliffs',
    subtitle: 'Stormwing · Tempo & Direct Damage',
  },
  chapter_3: {
    name: 'R3: Venombog Mire',
    subtitle: 'Venomfang · Sustain & Poison',
  },
  chapter_4: {
    name: 'R4: Crystal Grotto',
    subtitle: 'Hollowhive · Control & Debuffs',
  },
  chapter_5: {
    name: 'R5: Golden Glade',
    subtitle: 'Suncrest · Faction Synergy & Buffs',
  },
  chapter_6: {
    name: 'R6: Star Crater',
    subtitle: 'Primordial · Convergence & Finale',
  },
};

export interface LocalizedMissionText {
  name: string;
  summary: string;
}

export const MISSION_TEXT_DE: Readonly<Record<string, LocalizedMissionText>> = {
  // Region 1
  c1_m1: {
    name: 'Grenzposten',
    summary: 'Erste Patrouille aus Schilddachsen, Palisaden und Bastions-Schreinen.',
  },
  c1_m2: {
    name: 'Eingestürzter Stollen',
    summary: 'Taktik-Rätsel: Durchbrich die Schildreihe mit Verheeren in 3 Zügen.',
  },
  c1_m3: {
    name: 'Eisenbau-Bollwerk',
    summary: 'Wetter-Duell: Runensteine verleihen allen Einheiten Schutz 1.',
  },
  c1_m4: {
    name: 'Das Eisentor',
    summary: 'Miniboss Schildwache Grumm riegelt den Hauptschacht ab.',
  },
  c1_m5: {
    name: 'Tiefenschacht',
    summary: 'Nervöse Patrouillen mit Erz-Maulwürfen und Schnappschildkröten.',
  },
  c1_m6: {
    name: 'Der Runen-Amboss',
    summary: 'Taktik-Rätsel: Zerschmettere Palisade und Wache in maximal 3 Zügen.',
  },
  c1_m7: {
    name: 'Vorhof der Bastion',
    summary: 'Surge-Wetter-Elite: Branns Vorhut im vollen Schutz des Bollwerks.',
  },
  c1_m8: {
    name: 'Hallen des Steinkamms',
    summary: 'Regions-Boss Bärenhauptmann Brann samt Runenpanzer-Grizzly.',
  },
  c1_r2_1: {
    name: 'Die verriegelte Tiefenkammer',
    summary: 'Rückkehr-Gefecht: Granit-Widder und Festungs-Dachse sichern die Tiefenkammer.',
  },
  c1_r2_2: {
    name: 'Prüfung des Veterans',
    summary: 'Rückkehr-Boss Bastionsmeister Torin samt Uralter Bären-Zitadelle.',
  },
  c1_r3_1: {
    name: 'Bebende Grundfeste',
    summary: 'Rückkehr-Gefecht: Schmiede-Kolosse und Runen-Bastionen schützen den Erd-Anker.',
  },
  c1_r3_2: {
    name: 'Schmiede des Erd-Ankers',
    summary: 'Härtetest gegen die volle Macht Eisenbaus mit Titanen-Bär und Schmiede-Koloss.',
  },

  // Region 2
  c2_m1: {
    name: 'Gipfelpass',
    summary: 'Schnelle Delay-0-Späher unter Deckung von Wind-Spähtürmen.',
  },
  c2_m2: {
    name: 'Windbrücke',
    summary: 'Taktik-Rätsel: Überrenne die schnelle Vorhut in max. 2 Zügen.',
  },
  c2_m3: {
    name: 'Sturmfront',
    summary: 'Wetter-Duell: Sturmfront gewährt jeder Einheit zu Zugbeginn Ansporn 1.',
  },
  c2_m4: {
    name: 'Der Wolkengrat',
    summary: 'Miniboss Windwächter Falk verteidigt den schmalen Grat.',
  },
  c2_m5: {
    name: 'Donnerklippe',
    summary: 'Blitz-Wiesel und Belagerungs-Katapulte halten den Grat unter Dauerfeuer.',
  },
  c2_m6: {
    name: 'Blitzpfad',
    summary: 'Taktik-Rätsel: Durchschlage die Panzerung in maximal 2 Zügen.',
  },
  c2_m7: {
    name: 'Vorhof des Donnerhorsts',
    summary: 'Surge-Wetter-Elite: Die Ehrenwache des Horsts greift im Sturzflug an.',
  },
  c2_m8: {
    name: 'Donnerhorst',
    summary: 'Regions-Boss Sturmjägerin Nyx mit dem Himmelsfürst-Greif.',
  },
  c2_r2_1: {
    name: 'Sturm-Warte',
    summary: 'Rückkehr-Gefecht: Wolken-Bussarde und Orkan-Falken sichern die Warte.',
  },
  c2_r2_2: {
    name: 'Prüfung der Himmelsspäherin',
    summary: 'Rückkehr-Boss Himmelsspäherin Veyra prüft Tempo und Präzision.',
  },
  c2_r3_1: {
    name: 'Zerrissene Wolken',
    summary: 'Rückkehr-Gefecht: Äther-Harpyien und Mörser-Schwingen sichern die Blitz-Säulen.',
  },
  c2_r3_2: {
    name: 'Prüfung des Sturm-Ankers',
    summary: 'Im Auge des Sturms erwacht der Sturm-Anker gegen Sturm-Felsadler und Äther-Harpyien.',
  },

  // Region 3
  c3_m1: {
    name: 'Wurzelpfad',
    summary: 'Vipern, Moor-Kröten und Dornenwälle belauern jeden Schritt.',
  },
  c3_m2: {
    name: 'Treibsand-Furt',
    summary: 'Taktik-Rätsel: Schlage hart genug zu, bevor das Gift der Vipern wirkt.',
  },
  c3_m3: {
    name: 'Sumpfnebel',
    summary: 'Wetter-Duell: Sumpfnebel entkräftet zufällige Ziele am Zugbeginn.',
  },
  c3_m4: {
    name: 'Die Nebelfurt',
    summary: 'Miniboss Moorhüterin Zora verteidigt die letzte Brücke.',
  },
  c3_m5: {
    name: 'Giftmoos-Senke',
    summary: 'Starkes Rudel mit Dual-Wölfen, Alpha-Schattenwölfen und Skorpionen.',
  },
  c3_m6: {
    name: 'Schlangennest',
    summary: 'Taktik-Rätsel: Umgehe die Konter-Falle in maximal 3 Zügen.',
  },
  c3_m7: {
    name: 'Schwarzer Tümpel',
    summary: 'Surge-Wetter-Elite: Krax’ Leibgarde stürmt aus dem dichten Sumpfnebel.',
  },
  c3_m8: {
    name: 'Herz des Moores',
    summary: 'Akt-1-Wendepunkt: Sumpffürst Krax mit der Klingen-Mantikore.',
  },
  c3_r2_1: {
    name: 'Versunkener Altar',
    summary: 'Rückkehr-Gefecht: Moderkrokodile und Säure-Kobras am Wurzel-Altar.',
  },
  c3_r2_2: {
    name: 'Prüfung des Blutrufers',
    summary: 'Rückkehr-Boss Blutrufer Malakor mit Blutzahn-Alpha und Tollwut-Keilern.',
  },
  c3_r3_1: {
    name: 'Vergiftete Quelle',
    summary: 'Rückkehr-Gefecht: Schatten-Schakale und Fluch-Hyänen an der Uralten Quelle.',
  },
  c3_r3_2: {
    name: 'Prüfung des Moor-Ankers',
    summary: 'Entfache den Moor-Anker gegen Gift-Basilisken und Blutzahn-Alphas.',
  },

  // Region 4
  c4_m1: {
    name: 'Eingangsschacht',
    summary: 'Enfeeble- und Weaken-Schwärme am Eingang der Kristall-Grotte.',
  },
  c4_m2: {
    name: 'Waben-Labyrinth',
    summary: 'Taktik-Rätsel: Schwäche den Schwarm und brich in max. 3 Zügen durch.',
  },
  c4_m3: {
    name: 'Sporen-Nebel',
    summary: 'Wetter-Duell: Sporen-Nebel schwächt zufällige Einheiten zu Zugbeginn.',
  },
  c4_m4: {
    name: 'Der Sporen-Tunnel',
    summary: 'Miniboss Chitin-Wächter Vorak mit Netz-Weberinnen und Säure-Skarabäen.',
  },
  c4_m5: {
    name: 'Leuchtpilz-Halle',
    summary: 'Nebel-Krähen, Schatten-Hornissen und Sporen-Pilze unter blassen Kuppeln.',
  },
  c4_m6: {
    name: 'Schwarm-Falle',
    summary: 'Taktik-Rätsel: Schmelze die gepanzerte Front in max. 3 Zügen.',
  },
  c4_m7: {
    name: 'Waben-Bastion',
    summary: 'Surge-Wetter-Elite: Skarrs Leibgarde schwärmt im dichten Sporen-Nebel.',
  },
  c4_m8: {
    name: 'Das Kristall-Herz',
    summary: 'Regions-Boss Schwarmmutter Skarr mit Grab-Tarantel und Nebel-Krähen.',
  },
  c4_r3_1: {
    name: 'Erlöschende Ader',
    summary: 'Rückkehr-Gefecht: Kristall-Skorpione und Bann-Mantisse sichern die Ader.',
  },
  c4_r3_2: {
    name: 'Prüfung des Kristall-Ankers',
    summary: 'Erwecke den Kristall-Anker gegen Seuchen-Königinnen und Kristall-Skorpione.',
  },

  // Region 5
  c5_m1: {
    name: 'Sonnenpfad',
    summary: 'Kraniche, Bernstein-Eulen und Runenbäume stärken ihre Formation.',
  },
  c5_m2: {
    name: 'Licht-Spiegel',
    summary: 'Taktik-Rätsel: Überwältige die heilende Reihe in max. 3 Zügen.',
  },
  c5_m3: {
    name: 'Lebensquell',
    summary: 'Wetter-Duell: Lebensquell heilt alle verletzten Einheiten am Zugbeginn.',
  },
  c5_m4: {
    name: 'Die Runenbrücke',
    summary: 'Miniboss Geweih-Hüter Tarek fordert eine ehrenhafte Prüfung.',
  },
  c5_m5: {
    name: 'Alte Eichen',
    summary: 'Sonnen-Wisente, Goldfeder-Kraniche und Sonnenhorn-Hirsche im Gleichschritt.',
  },
  c5_m6: {
    name: 'Runenkreis',
    summary: 'Taktik-Rätsel: Durchbrich Wall und Heiler in maximal 3 Zügen.',
  },
  c5_m7: {
    name: 'Sonnentor',
    summary: 'Surge-Wetter-Elite: Die Ehrenwache des Hains im vollen Lebensquell.',
  },
  c5_m8: {
    name: 'Herz der Lichtung',
    summary: 'Akt-2-Finale: Hainwächter Oron mit Sonnen-Wisenten und dem Alteiche-Elch.',
  },
  c5_r3_1: {
    name: 'Verdunkelter Hain',
    summary: 'Rückkehr-Gefecht: Kronen-Kraniche und Dämmerungs-Eulen halten die Krone.',
  },
  c5_r3_2: {
    name: 'Prüfung des Sonnen-Ankers',
    summary: 'Entzünde das fünfte Licht gegen Sonnen-Elch Patriarchen und Kronen-Kraniche.',
  },

  // Region 6
  c6_m1: {
    name: 'Der Kraterrand',
    summary: 'Aurelius prüft die fünf Anker gegen Äther-Kirins, Behemoths und Runen-Bastionen.',
  },
  c6_m2: {
    name: 'Schwebende Monolithe',
    summary: 'Taktik-Rätsel: Nutze Stille und Sperrfeuer gegen reflektierende Chimären.',
  },
  c6_m3: {
    name: 'Sternen-Echo',
    summary: 'Wetter-Duell: Sternen-Echo feuert zu Zugbeginn 1 Blitz-Schaden ab.',
  },
  c6_m4: {
    name: 'Der Sternenpfad',
    summary: 'Miniboss Echo-Wächter Solon mit Runen-Monolithen, Chimären und Patriarchen.',
  },
  c6_m5: {
    name: 'Splitterfeld',
    summary: 'Seuchen-Königinnen, Funken-Phönixe und Krater-Drachen verteidigen den Ring.',
  },
  c6_m6: {
    name: 'Konvergenz-Tor',
    summary: 'Taktik-Rätsel: Durchbrich die Astral-Schildkröte in maximal 3 Zügen.',
  },
  c6_m7: {
    name: 'Schwelle des Herzens',
    summary: 'Surge-Wetter-Elite: Alle sechs Gefährten halten die Barriere vor dem Finale offen.',
  },
  c6_m8: {
    name: 'Das Weltengeist-Herz',
    summary: 'Großes Finale: Weltengeist Sylva entfesselt Monolithe, Phönixe, Drachen und den Leviathan.',
  },
};

export const MISSION_TEXT_EN: Readonly<Record<string, LocalizedMissionText>> = {
  // Region 1
  c1_m1: {
    name: 'Border Outpost',
    summary: 'First patrol of Shieldbadgers, Palisades, and Bastion Shrines.',
  },
  c1_m2: {
    name: 'Collapsed Tunnel',
    summary: 'Tactical Puzzle: Break through the shield wall with Raze within 3 turns.',
  },
  c1_m3: {
    name: 'Ironburrow Bulwark',
    summary: 'Weather Duel: Runestones grant Ward 1 to all units.',
  },
  c1_m4: {
    name: 'The Irongate',
    summary: 'Miniboss Shieldguard Grumm seals off the main shaft.',
  },
  c1_m5: {
    name: 'Deep Shaft',
    summary: 'Nervous patrols with Ore Moles and Snapping Tortoises.',
  },
  c1_m6: {
    name: 'The Rune Anvil',
    summary: 'Tactical Puzzle: Shatter Palisade and Guard in at most 3 turns.',
  },
  c1_m7: {
    name: 'Bastion Forecourt',
    summary: "Surge Weather Elite: Brann's vanguard protected by the Bulwark.",
  },
  c1_m8: {
    name: 'Halls of Stonecrest',
    summary: 'Region Boss Bear Captain Brann with the Runeforged Grizzly.',
  },
  c1_r2_1: {
    name: 'Locked Deep Chamber',
    summary: 'Return Skirmish: Granite Rams and Fortress Badgers guard the deep vault.',
  },
  c1_r2_2: {
    name: 'Trial of the Veteran',
    summary: 'Return Boss Bastionmaster Torin with the Ancient Bear Citadel.',
  },
  c1_r3_1: {
    name: 'Quaking Foundation',
    summary: 'Return Skirmish: Forge Colossi and Rune Bastions guard the Earth Anchor.',
  },
  c1_r3_2: {
    name: 'Forge of the Earth Anchor',
    summary: 'Hardest trial against Ironburrow with Titan Bear and Forge Colossus.',
  },

  // Region 2
  c2_m1: {
    name: 'Summit Pass',
    summary: 'Fast Delay-0 scouts covered by Wind Watchtowers.',
  },
  c2_m2: {
    name: 'Windbridge',
    summary: 'Tactical Puzzle: Overrun the swift vanguard within 2 turns.',
  },
  c2_m3: {
    name: 'Stormfront',
    summary: 'Weather Duel: Stormfront grants Inspire 1 at turn start.',
  },
  c2_m4: {
    name: 'The Cloudridge',
    summary: 'Miniboss Windwarden Falk guards the narrow ridge.',
  },
  c2_m5: {
    name: 'Thundercliff',
    summary: 'Lightning Weasels and Siege Catapults keep the ridge under fire.',
  },
  c2_m6: {
    name: 'Lightning Trail',
    summary: 'Tactical Puzzle: Punch through enemy armor within 2 turns.',
  },
  c2_m7: {
    name: 'Eyrie Forecourt',
    summary: 'Surge Weather Elite: The Eyrie honor guard swoops into battle.',
  },
  c2_m8: {
    name: 'Thunder Eyrie',
    summary: 'Region Boss Stormhuntress Nyx with the Skylord Griffin.',
  },
  c2_r2_1: {
    name: 'Storm Lookout',
    summary: 'Return Skirmish: Cloud Buzzards and Gale Falcons guard the lookout.',
  },
  c2_r2_2: {
    name: 'Trial of the Skyscout',
    summary: 'Return Boss Skyscout Veyra tests tempo and precision.',
  },
  c2_r3_1: {
    name: 'Torn Clouds',
    summary: 'Return Skirmish: Aether Harpies and Mortarwings shield the lightning spires.',
  },
  c2_r3_2: {
    name: 'Trial of the Storm Anchor',
    summary: 'Ignite the Storm Anchor against Stormrock Eagles and Aether Harpies.',
  },

  // Region 3
  c3_m1: {
    name: 'Root Trail',
    summary: 'Vipers, Mire Toads, and Thornwalls ambush every step.',
  },
  c3_m2: {
    name: 'Quicksand Ford',
    summary: 'Tactical Puzzle: Strike hard enough before the viper poison settles.',
  },
  c3_m3: {
    name: 'Mire Decay',
    summary: 'Weather Duel: Mire Decay enfeebles random targets at turn start.',
  },
  c3_m4: {
    name: 'The Mistford',
    summary: 'Miniboss Mirekeeper Zora defends the final bridge.',
  },
  c3_m5: {
    name: 'Venombog Basin',
    summary: 'Fierce pack of Dual Growlwolves, Alpha Shadowwolves, and Scorpions.',
  },
  c3_m6: {
    name: 'Serpent Nest',
    summary: 'Tactical Puzzle: Bypass the Counter trap within 3 turns.',
  },
  c3_m7: {
    name: 'Black Pool',
    summary: "Surge Weather Elite: Krax's honor guard lunges out of thick bog mist.",
  },
  c3_m8: {
    name: 'Heart of the Mire',
    summary: 'Act 1 Turning Point: Boglord Krax with the Blade Manticore.',
  },
  c3_r2_1: {
    name: 'Sunken Altar',
    summary: 'Return Skirmish: Bog Crocodiles and Acid Cobras at the root altar.',
  },
  c3_r2_2: {
    name: 'Trial of the Bloodcaller',
    summary: 'Return Boss Bloodcaller Malakor with Bloodfang Alpha and Rabid Tuskboars.',
  },
  c3_r3_1: {
    name: 'Poisoned Spring',
    summary: 'Return Skirmish: Shadow Jackals and Cursefang Hyenas at the Ancient Spring.',
  },
  c3_r3_2: {
    name: 'Trial of the Mire Anchor',
    summary: 'Awaken the Mire Anchor against Venom Basilisks and Bloodfang Alphas.',
  },

  // Region 4
  c4_m1: {
    name: 'Entrance Shaft',
    summary: 'Enfeeble and Weaken swarms guarding the Crystal Grotto entrance.',
  },
  c4_m2: {
    name: 'Honeycomb Maze',
    summary: 'Tactical Puzzle: Weaken the swarm and break through within 3 turns.',
  },
  c4_m3: {
    name: 'Spore Mist',
    summary: 'Weather Duel: Spore Mist weakens random units at turn start.',
  },
  c4_m4: {
    name: 'The Spore Tunnel',
    summary: 'Miniboss Chitin Guard Vorak with Web Weavers and Acid Scarabs.',
  },
  c4_m5: {
    name: 'Glowcap Hall',
    summary: 'Mist Crows, Shadow Hornets, and Sporecaps beneath pale domes.',
  },
  c4_m6: {
    name: 'Swarm Trap',
    summary: 'Tactical Puzzle: Melt the armored frontline within 3 turns.',
  },
  c4_m7: {
    name: 'Comb Bastion',
    summary: "Surge Weather Elite: Skarr's honor guard swarms through thick Spore Mist.",
  },
  c4_m8: {
    name: 'The Crystal Heart',
    summary: 'Region Boss Broodmother Skarr with Tomb Tarantula and Mist Crows.',
  },
  c4_r3_1: {
    name: 'Fading Vein',
    summary: 'Return Skirmish: Crystal Scorpions and Spellban Mantises guard the vein.',
  },
  c4_r3_2: {
    name: 'Trial of the Crystal Anchor',
    summary: 'Awaken the Crystal Anchor against Blight Queens and Crystal Scorpions.',
  },

  // Region 5
  c5_m1: {
    name: 'Sunpath',
    summary: 'Cranes, Amber Owls, and Runetrees bolster their formation.',
  },
  c5_m2: {
    name: 'Light Mirror',
    summary: 'Tactical Puzzle: Overwhelm the healing line within 3 turns.',
  },
  c5_m3: {
    name: 'Grove Spring',
    summary: 'Weather Duel: Grove Spring heals injured units at turn start.',
  },
  c5_m4: {
    name: 'The Runebridge',
    summary: 'Miniboss Antler Guard Tarek demands an honorable trial.',
  },
  c5_m5: {
    name: 'Elder Oaks',
    summary: 'Suncrest Bison, Goldfeather Cranes, and Sunhorn Stags in lockstep.',
  },
  c5_m6: {
    name: 'Rune Circle',
    summary: 'Tactical Puzzle: Break through Wall and healer within 3 turns.',
  },
  c5_m7: {
    name: 'Sungate',
    summary: "Surge Weather Elite: The grove's honor guard charges in full Grove Spring.",
  },
  c5_m8: {
    name: 'Heart of the Glade',
    summary: 'Act 2 Finale: Grovewarden Oron with Suncrest Bison and Elder-Oak Elk.',
  },
  c5_r3_1: {
    name: 'Darkened Grove',
    summary: 'Return Skirmish: Crown Cranes and Dusk Owls hold the Sun Crown.',
  },
  c5_r3_2: {
    name: 'Trial of the Sun Anchor',
    summary: 'Kindle the fifth light against Sunelk Patriarchs and Crown Cranes.',
  },

  // Region 6
  c6_m1: {
    name: 'The Crater Rim',
    summary: 'Aurelius tests the five anchors against Aether Kirins, Behemoths, and Rune Bastions.',
  },
  c6_m2: {
    name: 'Floating Monoliths',
    summary: 'Tactical Puzzle: Use Silence and Barrage against reflecting Chimeras.',
  },
  c6_m3: {
    name: 'Star Echo',
    summary: 'Weather Duel: Star Echo fires 1 Strike damage at turn start.',
  },
  c6_m4: {
    name: 'The Starpath',
    summary: 'Miniboss Echo Warden Solon with Rune Monoliths, Chimeras, and Patriarchs.',
  },
  c6_m5: {
    name: 'Shardfield',
    summary: 'Blight Queens, Spark Phoenixes, and Crater Dragons defend the inner ring.',
  },
  c6_m6: {
    name: 'Convergence Gate',
    summary: 'Tactical Puzzle: Break past the Astral Tortoise within 3 turns.',
  },
  c6_m7: {
    name: 'Threshold of the Heart',
    summary: 'Surge Weather Elite: All six companions hold the barrier open before the finale.',
  },
  c6_m8: {
    name: 'The Worldspirit Heart',
    summary: 'Grand Finale: Worldspirit Sylva unleashes Monoliths, Phoenixes, Dragons, and Leviathan.',
  },
};

export const DECK_NAMES_DE: Readonly<Record<string, string>> = {
  deck_starter_three_claws: 'Drei-Klauen-Vorhut',
  ai_ironburrow_bulwark: 'Eisenbau-Bollwerk',
  ai_stormwing_blitz: 'Sturmschwingen-Blitz',
  ai_venomfang_swarm: 'Giftzahn-Meute',
  ai_hollowhive_swarm: 'Tiefschwarm-Netz',
  ai_suncrest_grove: 'Sonnenhain-Garde',
  ai_primordial_aether: 'Urgeist-Konvergenz',
};

export const DECK_NAMES_EN: Readonly<Record<string, string>> = {
  deck_starter_three_claws: 'Three-Claw Vanguard',
  ai_ironburrow_bulwark: 'Ironburrow Bulwark',
  ai_stormwing_blitz: 'Stormwing Blitz',
  ai_venomfang_swarm: 'Venomfang Pack',
  ai_hollowhive_swarm: 'Hollowhive Web',
  ai_suncrest_grove: 'Suncrest Groveguard',
  ai_primordial_aether: 'Primordial Convergence',
};
