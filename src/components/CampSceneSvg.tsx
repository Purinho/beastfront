interface WoodenSignProps {
  x: number;
  y: number;
  title: string;
  badge: string;
  tone?: 'amber' | 'green' | 'red' | 'pulse';
}

const SIGN_BADGE_FILL: Readonly<
  Record<NonNullable<WoodenSignProps['tone']>, { bg: string; stroke: string; text: string }>
> = {
  amber: { bg: '#1C1410', stroke: '#D97706', text: '#FDE68A' },
  green: { bg: '#14532D', stroke: '#22C55E', text: '#86EFAC' },
  red: { bg: '#7F1D1D', stroke: '#EF4444', text: '#FCA5A5' },
  pulse: { bg: '#F59E0B', stroke: '#FEF08A', text: '#1C1917' },
};

function WoodenSign({ x, y, title, badge, tone = 'amber' }: WoodenSignProps) {
  const titleW = Math.max(92, title.length * 7.2 + 16);
  const badgeW = Math.max(46, badge.length * 6.4 + 14);
  const totalW = titleW + badgeW + 14;
  const left = x - totalW / 2;
  const st = SIGN_BADGE_FILL[tone];

  return (
    <g transform={`translate(0, ${y})`} pointerEvents="none">
      {/* Wooden posts */}
      <rect x={x - 36} y="-6" width="6" height="16" fill="#451A03" stroke="#1C1410" strokeWidth="1" />
      <rect x={x + 30} y="-6" width="6" height="16" fill="#451A03" stroke="#1C1410" strokeWidth="1" />
      {/* Sign shadow */}
      <rect x={left + 2} y="3" width={totalW} height="26" rx="6" fill="#000" opacity="0.45" />
      {/* Wooden plank */}
      <rect
        x={left}
        y="0"
        width={totalW}
        height="26"
        rx="6"
        fill="url(#woodPlank)"
        stroke="#B45309"
        strokeWidth="2"
      />
      {/* Wood grain & iron nails */}
      <line x1={left + 8} y1="7" x2={left + totalW - 8} y2="7" stroke="#2B1A10" strokeWidth="0.8" opacity="0.45" />
      <circle cx={left + 6} cy="13" r="1.7" fill="#94A3B8" />
      <circle cx={left + totalW - 6} cy="13" r="1.7" fill="#94A3B8" />
      {/* Title */}
      <text
        x={left + 12}
        y="17"
        fill="#F5EBD6"
        fontSize="12"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {title}
      </text>
      {/* Status Badge */}
      <rect
        x={left + titleW + 4}
        y="4"
        width={badgeW}
        height="18"
        rx="4"
        fill={st.bg}
        stroke={st.stroke}
        strokeWidth="1.2"
      />
      <text
        x={left + titleW + 4 + badgeW / 2}
        y="16.5"
        textAnchor="middle"
        fill={st.text}
        fontSize="10.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {badge}
      </text>
    </g>
  );
}

function PineTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="2" rx="14" ry="4" fill="#0C0A09" opacity="0.45" />
      <rect x="-3.5" y="-12" width="7" height="14" fill="#451A03" />
      <path d="M-20 -10 L0 -42 L20 -10 Z" fill="#143322" stroke="#0B1F14" strokeWidth="1" />
      <path d="M-16 -24 L0 -54 L16 -24 Z" fill="#19422C" stroke="#0B1F14" strokeWidth="1" />
      <path d="M-11 -38 L0 -64 L11 -38 Z" fill="#215438" />
      <path d="M0 -64 L11 -38 L3 -38 Z" fill="#2E6F49" opacity="0.55" />
    </g>
  );
}

export interface CampSceneProps {
  campaignTitle: string;
  campaignBadge: string;
  campaignLocked?: boolean | undefined;
  arenaTitle: string;
  arenaBadge: string;
  arenaLocked?: boolean | undefined;
  forgeTitle: string;
  forgeBadge: string;
  forgeValid: boolean;
  forgeLocked?: boolean | undefined;
  trainingTitle: string;
  trainingLocked?: boolean | undefined;
  shopTitle: string;
  shopBadge: string;
  shopReady: boolean;
  shopLocked?: boolean | undefined;
  towerTitle: string;
  towerBadge: string;
  towerLocked?: boolean | undefined;
  highlightTarget?: 'shop' | 'forge' | 'campaign' | null | undefined;
  uhuAriaLabel: string;
  onNavigateCampaign: () => void;
  onNavigateArena: () => void;
  onNavigateForge: () => void;
  onNavigateTraining: () => void;
  onNavigateShop: () => void;
  onNavigateTower: () => void;
  onToggleTip: () => void;
}

export function CampSceneSvg({
  campaignTitle,
  campaignBadge,
  campaignLocked = false,
  arenaTitle,
  arenaBadge,
  arenaLocked = false,
  forgeTitle,
  forgeBadge,
  forgeValid,
  forgeLocked = false,
  trainingTitle,
  trainingLocked = false,
  shopTitle,
  shopBadge,
  shopReady,
  shopLocked = false,
  towerTitle,
  towerBadge,
  towerLocked = false,
  highlightTarget = null,
  uhuAriaLabel,
  onNavigateCampaign,
  onNavigateArena,
  onNavigateForge,
  onNavigateTraining,
  onNavigateShop,
  onNavigateTower,
  onToggleTip,
}: CampSceneProps) {
  const keyActivate = (fn: () => void) => (e: React.KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  return (
    <svg
      viewBox="0 0 1200 560"
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full select-none overflow-visible"
      role="img"
      aria-label="Beastfront Abenteurer-Lager"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#141332" />
          <stop offset="38%" stopColor="#3B1B3E" />
          <stop offset="72%" stopColor="#8A3016" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <radialGradient id="sunAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#F59E0B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="campfireLight" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#EA580C" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="meadowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#322316" />
          <stop offset="35%" stopColor="#2A1C12" />
          <stop offset="100%" stopColor="#1B120C" />
        </linearGradient>
        <linearGradient id="hillLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2B4229" />
          <stop offset="55%" stopColor="#22321E" />
          <stop offset="100%" stopColor="#291E15" />
        </linearGradient>
        <linearGradient id="cliffRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#57534E" />
          <stop offset="45%" stopColor="#3F3A36" />
          <stop offset="100%" stopColor="#261C15" />
        </linearGradient>
        <linearGradient id="pathGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8C6640" />
          <stop offset="100%" stopColor="#69482B" />
        </linearGradient>
        <linearGradient id="woodPlank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5C3B24" />
          <stop offset="100%" stopColor="#331F12" />
        </linearGradient>
      </defs>

      {/* ============ LAYER 1: SKY, CLOUDS, STARS & SETTING SUN (bleeds full-screen) ============ */}
      <rect x="-500" y="-320" width="2200" height="650" fill="url(#skyGrad)" />

      {/* Stars */}
      <g fill="#FEF3C7" opacity="0.7">
        <circle cx="95" cy="48" r="1.8" />
        <circle cx="215" cy="28" r="1.3" />
        <circle cx="340" cy="64" r="2.1" />
        <circle cx="485" cy="36" r="1.5" />
        <circle cx="715" cy="32" r="1.7" />
        <circle cx="860" cy="58" r="2.2" />
        <circle cx="1010" cy="38" r="1.5" />
        <circle cx="1135" cy="70" r="1.9" />
      </g>

      {/* Soft Sunset Clouds */}
      <g fill="#FCA5A5" opacity="0.16">
        <ellipse cx="260" cy="112" rx="140" ry="18" />
        <ellipse cx="920" cy="96" rx="165" ry="20" />
        <ellipse cx="600" cy="135" rx="220" ry="22" fill="#FDE68A" />
      </g>

      {/* Setting Sun in the Mountain Saddle */}
      <circle cx="600" cy="212" r="175" fill="url(#sunAura)" />
      <circle cx="600" cy="212" r="46" fill="#FEF3C7" opacity="0.88" />

      {/* ============ LAYER 2: TWO LAYERED MOUNTAIN RANGES ============ */}
      {/* Far Violet Mountains */}
      <path
        d="M-500 320 L-120 175 L80 235 L260 140 L450 235 L600 198 L770 135 L960 228 L1150 155 L1380 230 L1700 320 L1700 420 L-500 420 Z"
        fill="#2C1D35"
      />
      {/* Mid Mountains with Warm Rim Light */}
      <path
        d="M-500 330 L-60 220 L140 265 L350 178 L535 268 L600 245 L675 265 L865 170 L1080 260 L1320 205 L1700 330 L1700 430 L-500 430 Z"
        fill="#211A28"
      />
      <path
        d="M350 178 L535 268 L600 245 L675 265 L865 170"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="2.2"
        opacity="0.45"
      />

      {/* ============ LAYER 3: TERRACED HILLS & CLIFFS (SOLID GROUND UNDER UPPER BUILDINGS) ============ */}
      {/* Left Explorer's Green Plateau Hill (supports Explorer Pavilion at x=230, baseY=258) */}
      <path
        d="M-500 350 Q-120 265 85 248 Q230 235 375 258 Q465 274 525 325 L-500 370 Z"
        fill="url(#hillLeft)"
      />
      <path
        d="M85 248 Q230 235 375 258"
        fill="none"
        stroke="#4D7C48"
        strokeWidth="3"
        opacity="0.7"
      />
      {/* Right Colosseum Rocky Cliff Plateau (supports Colosseum Gate at x=970, baseY=255) */}
      <path
        d="M685 328 Q750 272 840 250 Q970 236 1120 248 Q1320 262 1700 350 L1700 380 L685 380 Z"
        fill="url(#cliffRight)"
      />
      {/* Cliff Rock Faces & Ledges */}
      <path d="M775 276 L830 256 L865 292 L795 312 Z" fill="#292524" opacity="0.65" />
      <path d="M1070 256 L1145 274 L1120 315 L1055 296 Z" fill="#292524" opacity="0.65" />
      <path
        d="M840 250 Q970 236 1120 248"
        fill="none"
        stroke="#A8A29E"
        strokeWidth="2.5"
        opacity="0.45"
      />

      {/* Midground Forest Pines grounding the hills */}
      <PineTree x={68} y={266} scale={0.95} />
      <PineTree x={112} y={258} scale={0.78} />
      <PineTree x={382} y={268} scale={0.85} />
      <PineTree x={425} y={286} scale={0.68} />
      <PineTree x={755} y={292} scale={0.65} />
      <PineTree x={1130} y={266} scale={0.88} />

      {/* ============ LAYER 4: FOREGROUND CAMP MEADOW (bleeds below) ============ */}
      <path
        d="M-500 322 Q120 296 600 312 Q1080 296 1700 322 L1700 900 L-500 900 Z"
        fill="url(#meadowGrad)"
      />
      {/* Soft Grass Banks & Rolling Earth */}
      <ellipse cx="215" cy="462" rx="220" ry="38" fill="#252E1E" opacity="0.6" />
      <ellipse cx="985" cy="462" rx="220" ry="38" fill="#252E1E" opacity="0.55" />

      {/* ============ LAYER 5: TAPERED PERSPECTIVE PATHS & COBBLESTONE PLAZA ============ */}
      {/* Path 1: Central Plaza -> Explorer Pavilion (narrows uphill!) */}
      <path
        d="M555 352 Q430 330 335 295 Q285 278 242 262 L218 264 Q264 286 318 308 Q410 346 530 366 Z"
        fill="url(#pathGrad)"
        stroke="#452E1B"
        strokeWidth="1.5"
      />
      {/* Path 2: Central Plaza -> Colosseum Cliff Steps (narrows uphill!) */}
      <path
        d="M645 352 Q770 330 865 295 Q915 278 958 260 L982 262 Q936 286 882 308 Q790 346 670 366 Z"
        fill="#78716C"
        stroke="#292524"
        strokeWidth="1.5"
      />
      {/* Stone steps carved up the cliff */}
      <g stroke="#292524" strokeWidth="2" opacity="0.65">
        <line x1="875" y1="298" x2="902" y2="306" />
        <line x1="898" y1="286" x2="924" y2="294" />
        <line x1="922" y1="274" x2="948" y2="282" />
      </g>

      {/* Path 3: Central Plaza -> Bear Forge (widens toward foreground) */}
      <path
        d="M540 368 Q405 385 305 426 Q260 445 236 462 L176 466 Q220 434 282 406 Q390 366 525 354 Z"
        fill="url(#pathGrad)"
        stroke="#452E1B"
        strokeWidth="1.5"
      />
      {/* Path 4: Central Plaza -> Treasure Wagon (widens toward foreground) */}
      <path
        d="M660 368 Q795 385 895 426 Q940 445 964 462 L1024 466 Q980 434 918 406 Q810 366 675 354 Z"
        fill="url(#pathGrad)"
        stroke="#452E1B"
        strokeWidth="1.5"
      />
      {/* Path 5: Central Plaza -> Training Gate (widens forward) */}
      <path
        d="M582 378 Q576 420 562 474 L638 474 Q624 420 618 378 Z"
        fill="url(#pathGrad)"
        stroke="#452E1B"
        strokeWidth="1.5"
      />

      {/* Stepping Stones & Path Pebbles */}
      <g fill="#57534E" opacity="0.65">
        <ellipse cx="445" cy="348" rx="9" ry="4" />
        <ellipse cx="372" cy="322" rx="7" ry="3.5" />
        <ellipse cx="425" cy="382" rx="11" ry="4.5" />
        <ellipse cx="330" cy="415" rx="13" ry="5" />
        <ellipse cx="775" cy="382" rx="11" ry="4.5" />
        <ellipse cx="870" cy="415" rx="13" ry="5" />
        <ellipse cx="595" cy="414" rx="10" ry="4" />
        <ellipse cx="606" cy="442" rx="12" ry="4.5" />
      </g>

      {/* Central Round Stone Campfire Plaza */}
      <ellipse cx="600" cy="364" rx="88" ry="26" fill="#443020" stroke="#2D1E13" strokeWidth="2" />
      <ellipse cx="600" cy="364" rx="145" ry="55" fill="url(#campfireLight)" />

      {/* Central Campfire (stones, logs, layered flames, sparks) */}
      <g>
        <g fill="#78716C" stroke="#292524" strokeWidth="1.2">
          <circle cx="582" cy="366" r="5" />
          <circle cx="591" cy="370" r="5.5" />
          <circle cx="603" cy="371" r="5.5" />
          <circle cx="614" cy="368" r="5" />
          <circle cx="618" cy="362" r="4.5" />
          <circle cx="584" cy="360" r="4.5" />
        </g>
        <rect x="586" y="357" width="28" height="5.5" rx="2" transform="rotate(14 600 360)" fill="#5C3B24" />
        <rect x="586" y="357" width="28" height="5.5" rx="2" transform="rotate(-14 600 360)" fill="#451A03" />
        <path d="M587 361 Q593 332 600 326 Q607 332 613 361 Z" fill="#EA580C" />
        <path d="M591 361 Q597 338 600 334 Q605 340 609 361 Z" fill="#FBBF24" />
        <path d="M595 361 Q600 345 605 361 Z" fill="#FEF08A" />
        <circle cx="595" cy="318" r="1.6" fill="#FDE047" />
        <circle cx="606" cy="312" r="1.3" fill="#FB923C" />
        <circle cx="601" cy="304" r="1.1" fill="#FEF08A" />
      </g>

      {/* Small Camp Props (Rocks, Fence Posts, Lanterns) */}
      <g>
        <ellipse cx="486" cy="356" rx="14" ry="7" fill="#44403C" />
        <ellipse cx="498" cy="359" rx="9" ry="5" fill="#57534E" />
        <ellipse cx="722" cy="356" rx="13" ry="6.5" fill="#44403C" />
        {/* Wooden path lantern near center-left */}
        <line x1="518" y1="322" x2="518" y2="352" stroke="#451A03" strokeWidth="3.5" />
        <line x1="518" y1="324" x2="528" y2="324" stroke="#451A03" strokeWidth="2.5" />
        <circle cx="528" cy="332" r="11" fill="#FDE047" opacity="0.24" />
        <rect x="524.5" y="328" width="7" height="9" rx="1.5" fill="#FEF08A" stroke="#78350F" strokeWidth="1" />
      </g>

      {/* ============ PROFESSOR UHU ON MOSSY TREE STUMP NEXT TO FIRE ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={uhuAriaLabel}
        onClick={onToggleTip}
        onKeyDown={keyActivate(onToggleTip)}
        className="camp-landmark cursor-pointer"
      >
        <ellipse cx="662" cy="364" rx="18" ry="5.5" fill="#000" opacity="0.45" />
        {/* Tree stump */}
        <path d="M649 363 L652 342 L672 342 L675 363 Z" fill="#5C3B24" stroke="#2B1A10" strokeWidth="1.5" />
        <ellipse cx="662" cy="342" rx="10" ry="3.5" fill="#92400E" />
        {/* Owl body & wings */}
        <ellipse cx="662" cy="326" rx="14" ry="16" fill="#78350F" stroke="#F59E0B" strokeWidth="1.5" />
        <ellipse cx="662" cy="330" rx="9" ry="10" fill="#B45309" />
        <path d="M648 320 Q644 330 650 338" fill="#5C280B" stroke="#451A03" strokeWidth="1" />
        <path d="M676 320 Q680 330 674 338" fill="#5C280B" stroke="#451A03" strokeWidth="1" />
        {/* Ear tufts */}
        <path d="M651 312 L655 304 L658 313 Z" fill="#78350F" />
        <path d="M673 312 L669 304 L666 313 Z" fill="#78350F" />
        {/* Brass glasses */}
        <circle cx="656.5" cy="320" r="4.8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.6" />
        <circle cx="667.5" cy="320" r="4.8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.6" />
        <line x1="661" y1="320" x2="663" y2="320" stroke="#F59E0B" strokeWidth="1.5" />
        <circle cx="656.5" cy="320" r="1.8" fill="#1C1917" />
        <circle cx="667.5" cy="320" r="1.8" fill="#1C1917" />
        <path d="M659.5 324 L664.5 324 L662 329 Z" fill="#FBBF24" />
        {/* Little "?" tag */}
        <circle cx="678" cy="303" r="8" fill="#1C1410" stroke="#F59E0B" strokeWidth="1.5" />
        <text x="678" y="307" textAnchor="middle" fill="#FDE68A" fontSize="10.5" fontWeight="900">
          ?
        </text>
      </g>

      {/* ============ LANDMARK 1: EXPLORER PAVILION (TOP-LEFT HILL, BASE Y=260) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${campaignTitle} (${campaignLocked ? '🔒' : campaignBadge})`}
        onClick={onNavigateCampaign}
        onKeyDown={keyActivate(onNavigateCampaign)}
        opacity={campaignLocked ? 0.45 : 1}
        className="camp-landmark cursor-pointer"
      >
        {highlightTarget === 'campaign' && (
          <ellipse
            cx="230"
            cy="210"
            rx="116"
            ry="76"
            fill="none"
            stroke="#FDE047"
            strokeWidth="4"
            strokeDasharray="10 6"
            className="pointer-events-none animate-pulse"
          />
        )}
        <g transform="translate(230, 260)">
          {/* Ground Shadow */}
          <ellipse cx="0" cy="2" rx="95" ry="15" fill="#0C0A09" opacity="0.52" />
          {/* Tall Flagpole & Banner */}
          <line x1="0" y1="-155" x2="0" y2="-110" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="0" cy="-157" r="4" fill="#FDE047" />
          <path d="M2 -152 Q32 -160 54 -144 Q30 -134 2 -137 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
          {/* Timber Frame & Tent Walls */}
          <path d="M-72 -62 L72 -62 L64 -4 L-64 -4 Z" fill="#3E200E" stroke="#78350F" strokeWidth="2" />
          <path d="M-46 -62 L46 -62 L42 -4 L-42 -4 Z" fill="#231208" />
          {/* Tent Roof Panels with Fold Depth */}
          <path d="M-88 -58 L0 -122 L88 -58 Z" fill="#9A3412" stroke="#FDE68A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M-56 -58 L0 -122 L28 -58 Z" fill="#C2410C" />
          <path d="M-24 -58 L0 -122 L0 -58 Z" fill="#EA580C" opacity="0.85" />
          <path d="M-92 -58 L92 -58 L84 -50 L-84 -50 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
          {/* Hanging Warm Lantern */}
          <circle cx="0" cy="-42" r="26" fill="#FDE047" opacity="0.22" />
          <rect x="-5" y="-49" width="10" height="14" rx="2.5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.5" />
          {/* Heavy Wooden Map Table & Unrolled Treasure Map */}
          <rect x="-52" y="-24" width="104" height="10" rx="3" fill="#92400E" stroke="#D97706" strokeWidth="1.5" />
          <rect x="-44" y="-14" width="9" height="16" fill="#5C280B" />
          <rect x="35" y="-14" width="9" height="16" fill="#5C280B" />
          <path d="M-38 -32 L34 -34 L39 -22 L-43 -20 Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.5" />
          <path d="M-28 -26 Q-5 -32 18 -25" stroke="#DC2626" strokeWidth="2" strokeDasharray="3 2.5" fill="none" />
          <circle cx="24" cy="-27" r="5.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
          {/* Wooden Trail Signpost on Right */}
          <rect x="74" y="-54" width="6.5" height="56" fill="#5C3B24" stroke="#2B1A10" strokeWidth="1" />
          <path d="M62 -48 L104 -48 L112 -41 L104 -34 L62 -34 Z" fill="#D97706" stroke="#451A03" strokeWidth="1.5" />
          <path d="M52 -30 L92 -30 L85 -23 L92 -16 L52 -16 Z" fill="#B45309" stroke="#451A03" strokeWidth="1.5" />
        </g>
        <WoodenSign
          x={230}
          y={266}
          title={campaignTitle}
          badge={campaignLocked ? '🔒' : campaignBadge}
          tone={highlightTarget === 'campaign' ? 'pulse' : 'amber'}
        />
      </g>

      {/* ============ LANDMARK 2: COLOSSEUM GATE (TOP-RIGHT CLIFF, BASE Y=258) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${arenaTitle} (${arenaLocked ? '🔒' : arenaBadge})`}
        onClick={onNavigateArena}
        onKeyDown={keyActivate(onNavigateArena)}
        opacity={arenaLocked ? 0.45 : 1}
        className="camp-landmark cursor-pointer"
      >
        <g transform="translate(970, 258)">
          <ellipse cx="0" cy="2" rx="96" ry="15" fill="#0C0A09" opacity="0.52" />
          {/* Stone Stairs & Plinth */}
          <rect x="-78" y="-12" width="156" height="14" rx="2" fill="#57534E" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="-64" y="-20" width="128" height="9" rx="1.5" fill="#78716C" stroke="#1C1917" strokeWidth="1.5" />
          {/* Stone Masonry Pillars */}
          <rect x="-72" y="-114" width="32" height="96" rx="2" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
          <rect x="40" y="-114" width="32" height="96" rx="2" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
          {/* Masonry brick lines */}
          <g stroke="#334155" strokeWidth="1.2">
            <line x1="-72" y1="-92" x2="-40" y2="-92" />
            <line x1="-72" y1="-68" x2="-40" y2="-68" />
            <line x1="-72" y1="-44" x2="-40" y2="-44" />
            <line x1="40" y1="-92" x2="72" y2="-92" />
            <line x1="40" y1="-68" x2="72" y2="-68" />
            <line x1="40" y1="-44" x2="72" y2="-44" />
          </g>
          {/* Grand Arch */}
          <path d="M-80 -110 Q0 -158 80 -110 L68 -84 Q0 -120 -68 -84 Z" fill="#94A3B8" stroke="#F59E0B" strokeWidth="2.5" />
          {/* Arena Tunnel */}
          <path d="M-40 -18 L-40 -82 Q0 -110 40 -82 L40 -18 Z" fill="#140E0B" stroke="#D97706" strokeWidth="2" />
          <path d="M-28 -18 L28 -18 L18 -56 L-18 -56 Z" fill="#B45309" opacity="0.45" />
          {/* Golden Shield Crest */}
          <circle cx="0" cy="-120" r="18" fill="#D97706" stroke="#FEF08A" strokeWidth="2.5" />
          <path d="M-8 -128 L8 -112 M8 -128 L-8 -112" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
          {/* Flaming Braziers */}
          <ellipse cx="-56" cy="-118" rx="11" ry="6" fill="#334155" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M-64 -120 Q-56 -144 -48 -120 Z" fill="#F97316" />
          <path d="M-60 -120 Q-56 -136 -52 -120 Z" fill="#FEF08A" />
          <ellipse cx="56" cy="-118" rx="11" ry="6" fill="#334155" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M48 -120 Q56 -144 64 -120 Z" fill="#F97316" />
          <path d="M52 -120 Q56 -136 60 -120 Z" fill="#FEF08A" />
          {/* Flowing War Banners */}
          <path d="M-84 -86 L-70 -86 L-70 -36 L-77 -45 L-84 -36 Z" fill="#0EA5E9" stroke="#FDE68A" strokeWidth="1.5" />
          <path d="M70 -86 L84 -86 L84 -36 L77 -45 L70 -36 Z" fill="#DC2626" stroke="#FDE68A" strokeWidth="1.5" />
        </g>
        <WoodenSign
          x={970}
          y={264}
          title={arenaTitle}
          badge={arenaLocked ? '🔒' : arenaBadge}
          tone="amber"
        />
      </g>

      {/* ============ LANDMARK 3: BEAR FORGE (BOTTOM-LEFT GROUND, BASE Y=466) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${forgeTitle} (${forgeLocked ? '🔒' : forgeBadge})`}
        onClick={onNavigateForge}
        onKeyDown={keyActivate(onNavigateForge)}
        opacity={forgeLocked ? 0.45 : 1}
        className="camp-landmark cursor-pointer"
      >
        {highlightTarget === 'forge' && (
          <ellipse
            cx="215"
            cy="405"
            rx="116"
            ry="76"
            fill="none"
            stroke="#FDE047"
            strokeWidth="4"
            strokeDasharray="10 6"
            className="pointer-events-none animate-pulse"
          />
        )}
        <g transform="translate(215, 466)">
          <ellipse cx="0" cy="4" rx="108" ry="17" fill="#0C0A09" opacity="0.58" />
          {/* Stone Chimney + Smoke Puffs */}
          <rect x="40" y="-142" width="28" height="68" rx="2" fill="#57534E" stroke="#1C1917" strokeWidth="2" />
          <rect x="36" y="-148" width="36" height="8" rx="2" fill="#78716C" stroke="#1C1917" strokeWidth="1.5" />
          <circle cx="56" cy="-160" r="9" fill="#E7E5E4" opacity="0.45" />
          <circle cx="68" cy="-172" r="7" fill="#E7E5E4" opacity="0.3" />
          {/* Timber & Stone Base Workshop */}
          <rect x="-78" y="-82" width="150" height="80" rx="3" fill="#451A03" stroke="#78350F" strokeWidth="2.5" />
          <rect x="-78" y="-22" width="150" height="20" fill="#57534E" stroke="#292524" strokeWidth="1.5" />
          {/* Timber beams */}
          <line x1="-78" y1="-54" x2="72" y2="-54" stroke="#2B1A10" strokeWidth="4" />
          <line x1="16" y1="-82" x2="16" y2="-22" stroke="#2B1A10" strokeWidth="4" />
          {/* Shingled Pitched Roof */}
          <path d="M-94 -78 L-3 -126 L88 -78 Z" fill="#7C2D12" stroke="#F59E0B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M-74 -78 L-3 -116 L68 -78" fill="none" stroke="#9A3412" strokeWidth="3" />
          {/* Bear Crest Shield */}
          <path d="M-17 -112 L11 -112 L11 -92 Q-3 -81 -17 -92 Z" fill="#475569" stroke="#FDE68A" strokeWidth="2" />
          <circle cx="-3" cy="-101" r="5" fill="#FDE68A" />
          {/* Glowing Furnace & Floor Glow */}
          <ellipse cx="-32" cy="2" rx="44" ry="11" fill="#F97316" opacity="0.32" />
          <path d="M-62 -2 L-62 -46 Q-32 -68 -2 -46 L-2 -2 Z" fill="#292524" stroke="#78716C" strokeWidth="2" />
          <path d="M-54 -4 L-54 -38 Q-32 -54 -10 -38 L-10 -4 Z" fill="#EA580C" />
          <path d="M-44 -4 Q-32 -36 -20 -4 Z" fill="#FDE047" />
          {/* Anvil on Tree Stump + Hammer */}
          <rect x="30" y="-20" width="32" height="20" rx="2" fill="#5C3B24" stroke="#2B1A10" strokeWidth="1.5" />
          <path d="M22 -34 L72 -34 L62 -20 L32 -20 Z" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.5" />
          <line x1="36" y1="-56" x2="54" y2="-36" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
          <rect x="27" y="-62" width="18" height="10" rx="2" transform="rotate(-35 36 -57)" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.5" />
          {/* Weapon & Shield Rack */}
          <line x1="78" y1="-44" x2="94" y2="-44" stroke="#78350F" strokeWidth="4" />
          <circle cx="88" cy="-24" r="11" fill="#64748B" stroke="#F59E0B" strokeWidth="1.8" />
        </g>
        <WoodenSign
          x={215}
          y={472}
          title={forgeTitle}
          badge={forgeLocked ? '🔒' : forgeBadge}
          tone={highlightTarget === 'forge' ? 'pulse' : forgeValid ? 'green' : 'red'}
        />
      </g>

      {/* ============ LANDMARK 4: TRAINING GATE (BOTTOM-CENTER, BASE Y=474) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${trainingTitle} (${trainingLocked ? '🔒' : '1v1 KI'})`}
        onClick={onNavigateTraining}
        onKeyDown={keyActivate(onNavigateTraining)}
        opacity={trainingLocked ? 0.45 : 1}
        className="camp-landmark cursor-pointer"
      >
        <g transform="translate(600, 474)">
          <ellipse cx="0" cy="3" rx="96" ry="15" fill="#0C0A09" opacity="0.58" />
          {/* Low Wooden Side Fence */}
          <rect x="-86" y="-32" width="7" height="32" fill="#5C3B24" />
          <rect x="79" y="-32" width="7" height="32" fill="#5C3B24" />
          <line x1="-86" y1="-22" x2="-58" y2="-22" stroke="#78350F" strokeWidth="4" />
          <line x1="58" y1="-22" x2="86" y2="-22" stroke="#78350F" strokeWidth="4" />
          {/* Main Timber Archway */}
          <rect x="-64" y="-104" width="16" height="104" rx="2" fill="#78350F" stroke="#2B1A10" strokeWidth="2" />
          <rect x="48" y="-104" width="16" height="104" rx="2" fill="#78350F" stroke="#2B1A10" strokeWidth="2" />
          <rect x="-76" y="-110" width="152" height="18" rx="4" fill="#92400E" stroke="#F59E0B" strokeWidth="2" />
          {/* Crossed Swords Crest */}
          <line x1="-18" y1="-130" x2="18" y2="-94" stroke="#E7E5E4" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="18" y1="-130" x2="-18" y2="-94" stroke="#E7E5E4" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="0" cy="-112" r="8" fill="#D97706" stroke="#FEF08A" strokeWidth="1.5" />
          {/* Straw Training Dummy with Shield */}
          <line x1="-22" y1="-44" x2="-22" y2="-2" stroke="#5C3B24" strokeWidth="5" />
          <line x1="-42" y1="-40" x2="-2" y2="-40" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          <rect x="-32" y="-50" width="20" height="28" rx="5" fill="#D97706" stroke="#78350F" strokeWidth="1.8" />
          <circle cx="-22" cy="-62" r="10" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
          {/* Bullseye Target with 2 Embedded Arrows */}
          <line x1="28" y1="-20" x2="28" y2="-2" stroke="#5C3B24" strokeWidth="4.5" />
          <circle cx="28" cy="-38" r="18" fill="#F5F5F4" stroke="#78350F" strokeWidth="2" />
          <circle cx="28" cy="-38" r="11" fill="#DC2626" />
          <circle cx="28" cy="-38" r="4.5" fill="#FACC15" />
          <line x1="28" y1="-39" x2="46" y2="-52" stroke="#FDE68A" strokeWidth="2" />
          <line x1="23" y1="-34" x2="41" y2="-44" stroke="#FDE68A" strokeWidth="2" />
        </g>
        <WoodenSign
          x={600}
          y={480}
          title={trainingTitle}
          badge={trainingLocked ? '🔒' : '1v1 KI'}
          tone="amber"
        />
      </g>

      {/* ============ LANDMARK 5: TREASURE WAGON (BOTTOM-RIGHT, BASE Y=466) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${shopTitle} (${shopLocked ? '🔒' : shopBadge})`}
        onClick={onNavigateShop}
        onKeyDown={keyActivate(onNavigateShop)}
        opacity={shopLocked ? 0.45 : 1}
        className="camp-landmark cursor-pointer"
      >
        {highlightTarget === 'shop' && (
          <ellipse
            cx="985"
            cy="408"
            rx="116"
            ry="74"
            fill="none"
            stroke="#FDE047"
            strokeWidth="4"
            strokeDasharray="10 6"
            className="pointer-events-none animate-pulse"
          />
        )}
        <g transform="translate(985, 466)">
          <ellipse cx="0" cy="4" rx="104" ry="16" fill="#0C0A09" opacity="0.58" />
          {/* Curved Canvas Wagon Top with Ribs */}
          <path d="M-74 -84 Q0 -142 74 -84 L70 -36 L-70 -36 Z" fill="#991B1B" stroke="#FDE68A" strokeWidth="2" />
          <path d="M-48 -84 Q0 -128 48 -84" fill="none" stroke="#F59E0B" strokeWidth="2" opacity="0.7" />
          {/* Striped Scalloped Awning */}
          <path d="M-80 -82 L80 -82 L86 -62 L-86 -62 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <rect x="-62" y="-82" width="22" height="20" fill="#DC2626" />
          <rect x="-11" y="-82" width="22" height="20" fill="#DC2626" />
          <rect x="40" y="-82" width="22" height="20" fill="#DC2626" />
          {/* Wooden Wagon Body */}
          <rect x="-74" y="-38" width="148" height="28" rx="4" fill="#78350F" stroke="#D97706" strokeWidth="2" />
          {/* Glowing Booster Packs & Open Gold Chest on Counter */}
          <rect x="-52" y="-60" width="18" height="24" rx="2.5" fill="#3B82F6" stroke="#FDE68A" strokeWidth="1.5" />
          <rect x="-28" y="-64" width="19" height="28" rx="2.5" fill="#A855F7" stroke="#FDE68A" strokeWidth="1.5" />
          <rect x="14" y="-52" width="36" height="16" rx="2" fill="#B45309" stroke="#FDE047" strokeWidth="1.5" />
          <path d="M14 -52 Q32 -66 50 -52 Z" fill="#D97706" stroke="#FDE047" strokeWidth="1.5" />
          <circle cx="32" cy="-54" r="5" fill="#FACC15" />
          {/* Hanging Brass Lantern */}
          <circle cx="78" cy="-46" r="14" fill="#FDE047" opacity="0.28" />
          <rect x="74" y="-54" width="8" height="12" rx="2" fill="#FEF08A" stroke="#92400E" strokeWidth="1.5" />
          {/* 8-Spoke Wooden Wheels resting solidly on ground */}
          {[-46, 46].map((wx) => (
            <g key={wx} transform={`translate(${wx}, -12)`}>
              <circle cx="0" cy="0" r="17" fill="#5C3B24" stroke="#2B1A10" strokeWidth="3.5" />
              <circle cx="0" cy="0" r="13" fill="none" stroke="#B45309" strokeWidth="2" />
              <line x1="-13" y1="0" x2="13" y2="0" stroke="#92400E" strokeWidth="2.2" />
              <line x1="0" y1="-13" x2="0" y2="13" stroke="#92400E" strokeWidth="2.2" />
              <line x1="-9" y1="-9" x2="9" y2="9" stroke="#92400E" strokeWidth="2.2" />
              <line x1="9" y1="-9" x2="-9" y2="9" stroke="#92400E" strokeWidth="2.2" />
              <circle cx="0" cy="0" r="4.5" fill="#FBBF24" stroke="#451A03" strokeWidth="1.2" />
            </g>
          ))}
        </g>
        <WoodenSign
          x={985}
          y={472}
          title={shopTitle}
          badge={shopLocked ? '🔒' : shopBadge}
          tone={highlightTarget === 'shop' || shopReady ? 'pulse' : 'amber'}
        />
      </g>

      {/* ============ LANDMARK 6: TRIAL TOWER (HORIZON RIDGE, X=765, BASE Y=230) ============ */}
      <g
        role="button"
        tabIndex={0}
        aria-label={`${towerTitle} (${towerLocked ? '🔒' : towerBadge})`}
        onClick={onNavigateTower}
        onKeyDown={keyActivate(onNavigateTower)}
        opacity={towerLocked ? 0.5 : 1}
        className="camp-landmark cursor-pointer"
      >
        <g transform="translate(765, 228)">
          <ellipse cx="0" cy="2" rx="48" ry="10" fill="#0C0A09" opacity="0.52" />
          {/* Stone Tower Base & Shaft */}
          <path d="M-26 0 L-20 -116 L20 -116 L26 0 Z" fill="#475569" stroke="#1E293B" strokeWidth="2" />
          <path d="M-20 -116 L20 -116 L24 -126 L-24 -126 Z" fill="#64748B" stroke="#1E293B" strokeWidth="1.5" />
          {/* Crenellations */}
          <rect x="-24" y="-134" width="9" height="8" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
          <rect x="-5" y="-134" width="10" height="8" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
          <rect x="15" y="-134" width="9" height="8" fill="#94A3B8" stroke="#1E293B" strokeWidth="1" />
          {/* Spire Roof */}
          <path d="M-19 -134 L0 -168 L19 -134 Z" fill="#6D28D9" stroke="#C084FC" strokeWidth="1.8" />
          <circle cx="0" cy="-171" r="6" fill="#E9D5FF" />
          {/* Glowing Beacon Windows */}
          <rect x="-5" y="-96" width="10" height="16" rx="5" fill="#C084FC" />
          <rect x="-5" y="-64" width="10" height="16" rx="5" fill="#FDE047" />
          <path d="M-10 0 L-10 -24 Q0 -34 10 -24 L10 0 Z" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.5" />
        </g>
        <WoodenSign
          x={765}
          y={234}
          title={towerTitle}
          badge={towerLocked ? '🔒' : towerBadge}
          tone="amber"
        />
      </g>
    </svg>
  );
}
