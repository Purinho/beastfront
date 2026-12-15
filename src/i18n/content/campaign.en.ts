import type { FactionId } from '@/engine/types';

export interface LocalizedFactionText {
  name: string;
  archetype: string;
  animals: string;
  structures: string;
}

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

export const CHAPTER_TEXT_EN: Readonly<Record<string, LocalizedChapterText>> = {
  chapter_1: {
    name: 'Ch. 1: Stonecrest',
    subtitle: 'Ironburrow · Defensive Bulwarks & Armor',
  },
  chapter_2: {
    name: 'Ch. 2: Windcliffs',
    subtitle: 'Stormwing · Tempo & Direct Damage',
  },
  chapter_3: {
    name: 'Ch. 3: Venombog',
    subtitle: 'Venomfang · Sustain & Poison',
  },
  chapter_4: {
    name: 'Ch. 4: Hollowhive Nest',
    subtitle: 'Hollowhive & Venomfang Expansion · Wave 2',
  },
  chapter_5: {
    name: 'Ch. 5: Suncrest Grove',
    subtitle: 'Suncrest & Faction Expansion · Wave 2',
  },
  chapter_6: {
    name: 'Ch. 6: Primordial Threshold',
    subtitle: 'Primordial & Expert Cards · Wave 3',
  },
};

export interface LocalizedMissionText {
  name: string;
  summary: string;
}

export const MISSION_TEXT_EN: Readonly<Record<string, LocalizedMissionText>> = {
  c1_m1: {
    name: 'Border Outpost',
    summary: 'First patrol of Shieldbadgers, Palisades, and Bastion Shrines.',
  },
  c1_m2: {
    name: 'Palisade Pass',
    summary: 'Fortified pass where Cavern Beavers tear down enemy walls.',
  },
  c1_m3: {
    name: 'Shieldwall of Badgers',
    summary: 'Steady frontline of Shieldbadgers and Ironbadger Guards with Counter.',
  },
  c1_m4: {
    name: 'Boss: Runeforged Chamber',
    summary: "Brann's seasoned Ironburrow guard with armored Guards, Palisades, and Shrines.",
  },
  c2_m1: {
    name: 'Watchtower Ridge',
    summary: 'Fast Delay-0 scouts covered by Wind Watchtowers.',
  },
  c2_m2: {
    name: 'Falcon Dive',
    summary: 'Focused Pierce & Strike assaults against armored targets.',
  },
  c2_m3: {
    name: 'Siege Gorge',
    summary: 'Lightning Weasels and Catapults keep structures under constant fire.',
  },
  c2_m4: {
    name: 'Boss: Griffin Eyrie',
    summary: 'Stormhuntress Nyx leads her swift Stormwing squad alongside the Skylord Griffin.',
  },
  c3_m1: {
    name: 'Thorn Thicket',
    summary: 'Thornwalls and Vipers punish every melee strike.',
  },
  c3_m2: {
    name: 'Totem Clearing',
    summary: 'Mire Totems blanket the board while Bog Boars counterattack.',
  },
  c3_m3: {
    name: 'Pack Hunt',
    summary: 'Fierce pack with Dual Growlwolves, Alpha Shadowwolves, and Dune Scorpions.',
  },
  c3_m4: {
    name: 'Boss: Manticore Cauldron',
    summary: 'Wave-1 finale against Krax with Dual reinforcements and the Blade Manticore.',
  },
  c4_m1: {
    name: 'Spore Tunnels',
    summary: 'Enfeeble and Weaken swarms inside narrow tunnels.',
  },
  c4_m2: {
    name: 'Bloodfang Ambush',
    summary: "Malakor's Berserk pack led by Bloodfang Alpha.",
  },
  c4_m3: {
    name: 'Web Catacombs',
    summary: 'Snare control by Web Weavers and Acid Scarabs.',
  },
  c4_m4: {
    name: 'Boss: Broodmother Lair',
    summary: 'Broodmother Skarr shields her brood with Evade and Tomb Tarantula.',
  },
  c5_m1: {
    name: 'Morningdew Glade',
    summary: 'Cranes, Owls, and Runetrees bolster their formation in lockstep.',
  },
  c5_m2: {
    name: 'Summit Gale',
    summary: "Veyra's Frenzy and Cleave squadron sweeps unprepared lines.",
  },
  c5_m3: {
    name: 'Citadel of Elders',
    summary: "Torin's unyielding Fortress Badgers and Ancient Bear Citadel.",
  },
  c5_m4: {
    name: 'Boss: Elder-Oak Sanctuary',
    summary: 'Grovewarden Oron defends the sanctuary with Pack, Bison, and Elder-Oak Elk.',
  },
  c6_m1: {
    name: 'Aether Rift',
    summary: "Sylva's Aether Kirins, Primordial Behemoths, and Rune Bastions unite multiple factions.",
  },
  c6_m2: {
    name: 'Blight Convergence',
    summary: 'Spellban Mantises and Cursefang Hyenas afflict targets with Silence, Sap, Curse, and Venom.',
  },
  c6_m3: {
    name: 'Trial of the Patriarch',
    summary: 'Dusk Owls, Chimeras, and Mortar Wings combine Reflect, Vengeance, and Barrage.',
  },
  c6_m4: {
    name: 'Final Boss: Worldspirit Heart',
    summary: 'Primordial Oracle Sylva unleashes Rune Monoliths, Spark Phoenixes, and Worldspirit Leviathan.',
  },
};

export const DECK_NAMES_EN: Readonly<Record<string, { de: string; en: string }>> = {
  deck_starter_three_claws: {
    de: 'Drei-Klauen-Vorhut',
    en: 'Three-Claw Vanguard',
  },
  ai_ironburrow_bulwark: {
    de: 'Eisenbau-Bollwerk',
    en: 'Ironburrow Bulwark',
  },
  ai_stormwing_blitz: {
    de: 'Sturmschwingen-Blitz',
    en: 'Stormwing Blitz',
  },
  ai_venomfang_swarm: {
    de: 'Giftzahn-Meute',
    en: 'Venomfang Pack',
  },
  ai_hollowhive_swarm: {
    de: 'Tiefschwarm-Netz',
    en: 'Hollowhive Web',
  },
  ai_suncrest_grove: {
    de: 'Sonnenhain-Garde',
    en: 'Suncrest Groveguard',
  },
  ai_primordial_aether: {
    de: 'Urgeist-Konvergenz',
    en: 'Primordial Convergence',
  },
};
