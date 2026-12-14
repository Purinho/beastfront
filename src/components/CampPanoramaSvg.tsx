export function CampPanoramaSvg() {
  return (
    <svg
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-hidden
    >
      <defs>
        <linearGradient id="campSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="45%" stopColor="#4C1D3D" />
          <stop offset="80%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <radialGradient id="campSun" cx="50%" cy="62%" r="45%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fireGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky & Setting Sun */}
      <rect width="1200" height="600" fill="url(#campSky)" />
      <circle cx="600" cy="360" r="320" fill="url(#campSun)" />
      <circle cx="600" cy="340" r="58" fill="#FEF3C7" opacity="0.7" />

      {/* Twinkling stars */}
      <g fill="#FEF3C7" opacity="0.65">
        <circle cx="140" cy="70" r="2" />
        <circle cx="290" cy="45" r="1.5" />
        <circle cx="430" cy="95" r="2.2" />
        <circle cx="770" cy="60" r="1.8" />
        <circle cx="940" cy="85" r="2.5" />
        <circle cx="1070" cy="50" r="1.6" />
      </g>

      {/* Far Mountains */}
      <path
        d="M0 390 L130 270 L260 350 L410 230 L560 340 L720 215 L880 330 L1040 245 L1200 355 L1200 600 L0 600 Z"
        fill="#291D2E"
        opacity="0.88"
      />

      {/* Mid Forest Ridges */}
      <path
        d="M0 430 Q180 365 360 415 T740 400 T1200 420 L1200 600 L0 600 Z"
        fill="#1F241E"
      />

      {/* Stylized Pine & Oak Silhouettes */}
      <g fill="#162119">
        <path d="M55 445 L80 365 L105 445 Z" />
        <path d="M95 450 L125 350 L155 450 Z" />
        <path d="M1045 450 L1075 355 L1105 450 Z" />
        <path d="M1090 455 L1120 370 L1150 455 Z" />
        <circle cx="250" cy="420" r="34" />
        <circle cx="950" cy="418" r="38" />
      </g>

      {/* Warm Camp Ground */}
      <path
        d="M0 465 Q600 430 1200 470 L1200 600 L0 600 Z"
        fill="#231812"
      />
      <ellipse cx="600" cy="520" rx="460" ry="65" fill="#2D1E15" />

      {/* Warm Stone & Dirt Camp Paths connecting the 5 landmarks */}
      <g stroke="#3E2A1C" strokeWidth="26" strokeLinecap="round" fill="none" opacity="0.72">
        <path d="M600 485 Q410 420 250 385" />
        <path d="M600 485 Q790 420 950 385" />
        <path d="M600 500 Q410 520 240 535" />
        <path d="M600 500 Q790 520 960 535" />
        <path d="M600 500 L600 560" />
      </g>

      {/* Central Campfire Glow */}
      <circle cx="600" cy="495" r="110" fill="url(#fireGlow)" />
      <path d="M585 505 Q600 460 615 505 Z" fill="#F59E0B" opacity="0.7" />
      <path d="M592 506 Q600 475 608 506 Z" fill="#FEF08A" opacity="0.85" />
    </svg>
  );
}

export function ProfessorUhuIcon({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <circle cx="32" cy="34" r="26" fill="#78350F" stroke="#F59E0B" strokeWidth="3" />
      {/* Owl ear tufts */}
      <path d="M14 18 L22 10 L26 20 Z" fill="#92400E" />
      <path d="M50 18 L42 10 L38 20 Z" fill="#92400E" />
      {/* Face disc */}
      <ellipse cx="32" cy="36" rx="18" ry="15" fill="#D97706" />
      {/* Glasses */}
      <circle cx="24" cy="34" r="7" fill="#FEF3C7" stroke="#451A03" strokeWidth="2.5" />
      <circle cx="40" cy="34" r="7" fill="#FEF3C7" stroke="#451A03" strokeWidth="2.5" />
      <line x1="31" y1="34" x2="33" y2="34" stroke="#451A03" strokeWidth="2.5" />
      <circle cx="24" cy="34" r="2.6" fill="#1C1917" />
      <circle cx="40" cy="34" r="2.6" fill="#1C1917" />
      {/* Beak */}
      <path d="M29 39 L35 39 L32 46 Z" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
    </svg>
  );
}
