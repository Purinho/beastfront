import type { FactionId } from '@/engine/types';

interface BiomePalette {
  skyTop: string;
  skyMid: string;
  ground: string;
  accent: string;
  glow: string;
}

const BIOME_PALETTES: Readonly<Record<FactionId, BiomePalette>> = {
  ironburrow: {
    skyTop: '#1E293B',
    skyMid: '#334155',
    ground: '#29201B',
    accent: '#F59E0B',
    glow: '#94A3B8',
  },
  stormwing: {
    skyTop: '#0C4A6E',
    skyMid: '#0369A1',
    ground: '#1E293B',
    accent: '#FBBF24',
    glow: '#38BDF8',
  },
  venomfang: {
    skyTop: '#14532D',
    skyMid: '#1E3A24',
    ground: '#1B2418',
    accent: '#4ADE80',
    glow: '#22C55E',
  },
  hollowhive: {
    skyTop: '#3B0764',
    skyMid: '#581C87',
    ground: '#1F162B',
    accent: '#A3E635',
    glow: '#C084FC',
  },
  suncrest: {
    skyTop: '#713F12',
    skyMid: '#065F46',
    ground: '#1E2A1B',
    accent: '#FACC15',
    glow: '#34D399',
  },
  primordial: {
    skyTop: '#0F172A',
    skyMid: '#134E4A',
    ground: '#161F2C',
    accent: '#2DD4BF',
    glow: '#E2E8F0',
  },
};

export function BiomeArenaBackdrop({ faction }: { faction: FactionId }) {
  const pal = BIOME_PALETTES[faction];

  return (
    <svg
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-hidden
    >
      <defs>
        <linearGradient id={`bg_${faction}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="55%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.ground} />
        </linearGradient>
        <radialGradient id={`glow_${faction}`} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity="0.28" />
          <stop offset="100%" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="600" fill={`url(#bg_${faction})`} />
      <circle cx="600" cy="270" r="460" fill={`url(#glow_${faction})`} />

      {/* Biome-specific background silhouettes */}
      {faction === 'ironburrow' && (
        <g opacity="0.45">
          <path d="M0 160 L210 70 L410 185 L0 260 Z" fill="#0F172A" />
          <path d="M1200 140 L970 65 L780 190 L1200 250 Z" fill="#0F172A" />
          <circle cx="240" cy="180" r="22" fill={pal.accent} opacity="0.65" />
          <circle cx="960" cy="165" r="22" fill={pal.accent} opacity="0.65" />
        </g>
      )}
      {faction === 'stormwing' && (
        <g opacity="0.4">
          <ellipse cx="220" cy="140" rx="190" ry="48" fill="#E0F2FE" />
          <ellipse cx="950" cy="120" rx="220" ry="52" fill="#E0F2FE" />
          <path d="M580 40 L545 140 L595 140 L560 245 L645 120 L595 120 Z" fill={pal.accent} opacity="0.55" />
        </g>
      )}
      {faction === 'venomfang' && (
        <g opacity="0.45">
          <path d="M60 0 Q120 140 70 280" stroke="#4ADE80" strokeWidth="14" fill="none" />
          <path d="M1130 0 Q1060 150 1120 290" stroke="#4ADE80" strokeWidth="14" fill="none" />
          <circle cx="260" cy="490" r="36" fill={pal.accent} opacity="0.35" />
          <circle cx="930" cy="480" r="28" fill={pal.accent} opacity="0.35" />
        </g>
      )}
      {faction === 'hollowhive' && (
        <g opacity="0.45">
          <polygon points="120,0 165,150 95,130" fill={pal.accent} />
          <polygon points="1060,0 1110,165 1020,145" fill={pal.glow} />
          <circle cx="280" cy="460" r="40" fill={pal.accent} opacity="0.3" />
          <circle cx="920" cy="450" r="46" fill={pal.glow} opacity="0.3" />
        </g>
      )}
      {faction === 'suncrest' && (
        <g opacity="0.42">
          <circle cx="600" cy="95" r="95" fill={pal.accent} />
          <path d="M600 95 L240 420 L420 420 Z" fill="#FEF08A" opacity="0.22" />
          <path d="M600 95 L780 420 L960 420 Z" fill="#FEF08A" opacity="0.22" />
        </g>
      )}
      {faction === 'primordial' && (
        <g opacity="0.5">
          <polygon points="170,120 210,70 245,125 205,190" fill={pal.accent} />
          <polygon points="990,110 1035,60 1070,120 1025,180" fill={pal.glow} />
          <circle cx="600" cy="140" r="110" stroke={pal.accent} strokeWidth="2" fill="none" strokeDasharray="8 8" />
        </g>
      )}

      {/* Arena Floor Vignette */}
      <rect y="0" width="1200" height="600" fill="#0C0A09" opacity="0.28" />
      <ellipse cx="600" cy="300" rx="520" ry="215" fill="none" stroke={pal.accent} strokeOpacity="0.16" strokeWidth="3" />
    </svg>
  );
}
