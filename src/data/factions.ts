import type { FactionId } from '@/engine/types';

export interface FactionMeta {
  id: FactionId;
  name: string;
  englishName: string;
  archetype: string;
  primaryColor: string;
  accentColor: string;
  animals: string;
  structures: string;
  isWildcard: boolean;
}

export const FACTIONS: Readonly<Record<FactionId, FactionMeta>> = {
  ironburrow: {
    id: 'ironburrow',
    name: 'Eisenbau',
    englishName: 'Ironburrow',
    archetype: 'Ordnung & Panzerung',
    primaryColor: '#64748B',
    accentColor: '#C28840',
    animals: 'Dachse, Bären, Schildkröten, Biber',
    structures: 'Palisaden, Steinwälle, Schreine',
    isWildcard: false,
  },
  stormwing: {
    id: 'stormwing',
    name: 'Sturmschwinge',
    englishName: 'Stormwing',
    archetype: 'Tempo & Direktschaden',
    primaryColor: '#0EA5E9',
    accentColor: '#F59E0B',
    animals: 'Falken, Füchse, Wiesel, Luchse, Adler',
    structures: 'Wind-Schreine, Spähtürme, Katapulte',
    isWildcard: false,
  },
  venomfang: {
    id: 'venomfang',
    name: 'Giftzahn-Klan',
    englishName: 'Venomfang',
    archetype: 'Lebensraub & Gift',
    primaryColor: '#22C55E',
    accentColor: '#DC2626',
    animals: 'Vipern, Wildschweine, Wölfe, Skorpione, Hyänen',
    structures: 'Sumpf-Totems, Dornenwälle',
    isWildcard: false,
  },
  hollowhive: {
    id: 'hollowhive',
    name: 'Tiefschwarm',
    englishName: 'Hollowhive',
    archetype: 'Kontrolle & Schwächung',
    primaryColor: '#A855F7',
    accentColor: '#84CC16',
    animals: 'Käfer, Spinnen, Krähen, Motten, Mantis',
    structures: 'Chitin-Wälle, Sporen-Pilze',
    isWildcard: false,
  },
  suncrest: {
    id: 'suncrest',
    name: 'Sonnenhain',
    englishName: 'Suncrest',
    archetype: 'Fraktions-Synergie & Buffs',
    primaryColor: '#EAB308',
    accentColor: '#10B981',
    animals: 'Elche, Wisente, Eulen, Kraniche',
    structures: 'Sonnen-Obelisken, Runenbäume',
    isWildcard: false,
  },
  primordial: {
    id: 'primordial',
    name: 'Urgeister',
    englishName: 'Primordial',
    archetype: 'Fraktions-Wildcard',
    primaryColor: '#2DD4BF',
    accentColor: '#E2E8F0',
    animals: 'Elementare Tiergeister, Chimären',
    structures: 'Runen-Monolithe',
    isWildcard: true,
  },
};

export const ALL_FACTION_IDS: readonly FactionId[] = [
  'ironburrow',
  'stormwing',
  'venomfang',
  'hollowhive',
  'suncrest',
  'primordial',
];
