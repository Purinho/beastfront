export interface LocalizedBgeText {
  name: string;
  desc: string;
}

export const BGE_TEXT_DE: Readonly<Record<string, LocalizedBgeText>> = {
  bge_iron_ward: {
    name: 'Eisenbau-Bollwerk',
    desc: 'Zugbeginn: Alle eigenen Einheiten erhalten Schutz 1.',
  },
  bge_storm_fury: {
    name: 'Sturmfront',
    desc: 'Zugbeginn: Alle eigenen Einheiten erhalten Ansporn 1.',
  },
  bge_mire_decay: {
    name: 'Sumpfnebel',
    desc: 'Zugbeginn: Eine zufällige gegnerische Einheit erhält Entkräften 1.',
  },
  bge_grove_mend: {
    name: 'Lebensquell',
    desc: 'Zugbeginn: Alle verletzten eigenen Einheiten werden um 1 LP geheilt.',
  },
  bge_spore_mist: {
    name: 'Sporen-Nebel',
    desc: 'Zugbeginn: Eine zufällige gegnerische Einheit erhält Schwächen 1.',
  },
  bge_star_echo: {
    name: 'Sternen-Echo',
    desc: 'Zugbeginn: Ein zufälliger Gegner erleidet 1 Blitz-Schaden.',
  },
};

export const BGE_TEXT_EN: Readonly<Record<string, LocalizedBgeText>> = {
  bge_iron_ward: {
    name: 'Ironburrow Bulwark',
    desc: 'Turn start: All friendly assaults gain Ward 1.',
  },
  bge_storm_fury: {
    name: 'Stormfront',
    desc: 'Turn start: All friendly assaults gain Inspire 1.',
  },
  bge_mire_decay: {
    name: 'Mire Decay',
    desc: 'Turn start: A random enemy assault gains Enfeeble 1.',
  },
  bge_grove_mend: {
    name: 'Grove Spring',
    desc: 'Turn start: All injured friendly assaults heal 1 HP.',
  },
  bge_spore_mist: {
    name: 'Spore Mist',
    desc: 'Turn start: A random enemy assault gains Weaken 1.',
  },
  bge_star_echo: {
    name: 'Star Echo',
    desc: 'Turn start: Deals 1 Strike damage to a random enemy.',
  },
};
