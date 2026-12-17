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
