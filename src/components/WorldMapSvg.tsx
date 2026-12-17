import type { CampaignChapter, CampaignMission, CampaignNodeKind, RegionChestReward } from '@/data/campaign';
import { FACTIONS } from '@/data/factions';
import type { FactionId } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';

interface Props {
  chapter: CampaignChapter;
  selectedMissionId: string;
  completedMissionIds: readonly string[];
  missionStars: Readonly<Record<string, 1 | 2 | 3>>;
  claimedChests: readonly string[];
  earnedStars: number;
  isMissionUnlockedFn: (missionId: string) => boolean;
  isMissionBlockedByConfigFn: (missionId: string) => boolean;
  onSelectMission: (missionId: string) => void;
  onClaimChest: (chest: RegionChestReward) => void;
}

const BIOME_GRADIENTS: Readonly<
  Record<FactionId, { top: string; bottom: string; path: string; accent: string }>
> = {
  ironburrow: { top: '#27221E', bottom: '#181412', path: '#78716C', accent: '#D97706' },
  stormwing: { top: '#0F2942', bottom: '#161B2E', path: '#38BDF8', accent: '#F59E0B' },
  venomfang: { top: '#132A1B', bottom: '#0D1912', path: '#4ADE80', accent: '#EF4444' },
  hollowhive: { top: '#291538', bottom: '#160E21', path: '#C084FC', accent: '#84CC16' },
  suncrest: { top: '#3B2B0D', bottom: '#1E1A10', path: '#FACC15', accent: '#10B981' },
  primordial: { top: '#102D30', bottom: '#121829', path: '#2DD4BF', accent: '#F472B6' },
};

const MAIN_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 75, y: 205 },
  { x: 165, y: 120 },
  { x: 265, y: 200 },
  { x: 375, y: 108 },
  { x: 485, y: 196 },
  { x: 590, y: 112 },
  { x: 700, y: 195 },
  { x: 810, y: 115 },
];

const RETURN_ACT2_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 190, y: 295 },
  { x: 315, y: 295 },
];

const RETURN_ACT3_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 545, y: 295 },
  { x: 675, y: 295 },
];

const CHEST_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 215, y: 52 },
  { x: 530, y: 52 },
  { x: 845, y: 245 },
];

function nodeIcon(kind: CampaignNodeKind): string {
  switch (kind) {
    case 'puzzle':
      return '🧩';
    case 'weather':
      return '🌪️';
    case 'miniboss':
      return '🛡️';
    case 'boss':
      return '👑';
    default:
      return '⚔️';
  }
}

export function WorldMapSvg({
  chapter,
  selectedMissionId,
  completedMissionIds,
  missionStars,
  claimedChests,
  earnedStars,
  isMissionUnlockedFn,
  isMissionBlockedByConfigFn,
  onSelectMission,
  onClaimChest,
}: Props) {
  const { t, missionText } = useI18n();
  const palette = BIOME_GRADIENTS[chapter.faction];
  const factionMeta = FACTIONS[chapter.faction];

  const mainMissions = chapter.missions.filter((m) => m.pathType === 'main');
  const r2Missions = chapter.missions.filter((m) => m.pathType === 'return_act2');
  const r3Missions = chapter.missions.filter((m) => m.pathType === 'return_act3');

  const nodeCoords = new Map<string, { x: number; y: number }>();
  mainMissions.forEach((m, idx) => {
    const pt = MAIN_COORDS[idx];
    if (pt) nodeCoords.set(m.id, pt);
  });
  r2Missions.forEach((m, idx) => {
    const pt = RETURN_ACT2_COORDS[idx];
    if (pt) nodeCoords.set(m.id, pt);
  });
  r3Missions.forEach((m, idx) => {
    const pt = RETURN_ACT3_COORDS[idx];
    if (pt) nodeCoords.set(m.id, pt);
  });

  const mainPathD = MAIN_COORDS.slice(0, mainMissions.length)
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  const renderNode = (m: CampaignMission, labelPrefix: string) => {
    const pt = nodeCoords.get(m.id);
    if (!pt) return null;
    const selected = m.id === selectedMissionId;
    const completed = completedMissionIds.includes(m.id);
    const blockedByCfg = isMissionBlockedByConfigFn(m.id);
    const unlocked = !blockedByCfg && isMissionUnlockedFn(m.id);
    const stars = missionStars[m.id] ?? 0;
    const r = m.nodeKind === 'boss' ? 24 : m.nodeKind === 'miniboss' ? 21 : 18;
    const mName = missionText(m).name;

    const fill = blockedByCfg
      ? '#1C1917'
      : completed
        ? '#14532D'
        : unlocked
          ? '#78350F'
          : '#292524';
    const stroke = selected
      ? '#FDE047'
      : blockedByCfg
        ? '#44403C'
        : completed
          ? '#22C55E'
          : unlocked
            ? '#F59E0B'
            : '#57534E';

    return (
      <g
        key={m.id}
        className={blockedByCfg ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'}
        onClick={() => onSelectMission(m.id)}
      >
        {selected && (
          <circle
            cx={pt.x}
            cy={pt.y}
            r={r + 6}
            fill="none"
            stroke="#FDE047"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
        )}
        <circle
          cx={pt.x}
          cy={pt.y}
          r={r}
          fill={fill}
          stroke={stroke}
          strokeWidth={selected ? 3.5 : 2.5}
        />
        <text
          x={pt.x}
          y={pt.y + 5}
          textAnchor="middle"
          fontSize={m.nodeKind === 'boss' ? 17 : 14}
        >
          {blockedByCfg || !unlocked ? '🔒' : nodeIcon(m.nodeKind)}
        </text>
        <text
          x={pt.x}
          y={pt.y - r - 6}
          textAnchor="middle"
          fill="#F5EBD6"
          fontSize="10"
          fontWeight="800"
        >
          {labelPrefix}
        </text>
        <text
          x={pt.x}
          y={pt.y + r + 13}
          textAnchor="middle"
          fill={selected ? '#FDE68A' : '#D6D3D1'}
          fontSize="9.5"
          fontWeight="700"
        >
          {mName.length > 16 ? `${mName.slice(0, 15)}…` : mName}
        </text>
        {stars > 0 && (
          <text
            x={pt.x}
            y={pt.y + r + 24}
            textAnchor="middle"
            fill="#FACC15"
            fontSize="10"
            fontWeight="800"
          >
            {'★'.repeat(stars)}
            {'☆'.repeat(3 - stars)}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-[#7C5832] bg-[#140E0A] shadow-xl">
      <svg
        viewBox="0 0 900 355"
        className="h-auto w-full select-none"
        role="img"
        aria-label={chapter.name}
      >
        <defs>
          <linearGradient id={`bg-${chapter.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="100%" stopColor={palette.bottom} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="900" height="355" fill={`url(#bg-${chapter.id})`} />
        {/* Subtle decorative terrain ridges */}
        <path
          d="M0 290 Q 180 230 360 275 T 720 260 T 900 285 L 900 355 L 0 355 Z"
          fill="#000000"
          opacity="0.22"
        />
        <circle cx="80" cy="55" r="38" fill={factionMeta.primaryColor} opacity="0.12" />
        <circle cx="790" cy="70" r="48" fill={palette.accent} opacity="0.12" />

        {/* Main Path */}
        <path
          d={mainPathD}
          fill="none"
          stroke={palette.path}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="10 7"
          opacity="0.65"
        />

        {/* Return Act-2 Branch */}
        {r2Missions.length > 0 && (
          <g>
            <path
              d={`M ${MAIN_COORDS[2]!.x} ${MAIN_COORDS[2]!.y} L ${RETURN_ACT2_COORDS[0]!.x} ${RETURN_ACT2_COORDS[0]!.y} L ${RETURN_ACT2_COORDS[1]!.x} ${RETURN_ACT2_COORDS[1]!.y}`}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeDasharray="6 6"
              opacity="0.55"
            />
            <text x="145" y="338" fill="#7DD3FC" fontSize="10" fontWeight="800">
              {t('campaign.returnAct2Path')}
            </text>
          </g>
        )}

        {/* Return Act-3 Branch */}
        {r3Missions.length > 0 && (
          <g>
            <path
              d={`M ${MAIN_COORDS[6]!.x} ${MAIN_COORDS[6]!.y} L ${RETURN_ACT3_COORDS[0]!.x} ${RETURN_ACT3_COORDS[0]!.y} L ${RETURN_ACT3_COORDS[1]!.x} ${RETURN_ACT3_COORDS[1]!.y}`}
              fill="none"
              stroke="#F472B6"
              strokeWidth="4"
              strokeDasharray="6 6"
              opacity="0.55"
            />
            <text x="515" y="338" fill="#F9A8D4" fontSize="10" fontWeight="800">
              {t('campaign.returnAct3Path')}
            </text>
          </g>
        )}

        {/* Region Treasure Chests (8★, 16★, 22★) */}
        {chapter.chests.map((chest, idx) => {
          const pt = CHEST_COORDS[idx]!;
          const claimed = claimedChests.includes(chest.id);
          const ready = !claimed && earnedStars >= chest.starThreshold;
          return (
            <g
              key={chest.id}
              className="cursor-pointer"
              onClick={() => onClaimChest(chest)}
            >
              <rect
                x={pt.x - 36}
                y={pt.y - 22}
                width="72"
                height="40"
                rx="10"
                fill={claimed ? '#14532D' : ready ? '#78350F' : '#1C1410'}
                stroke={claimed ? '#22C55E' : ready ? '#FACC15' : '#7C5832'}
                strokeWidth={ready ? 3 : 2}
              />
              <text x={pt.x} y={pt.y - 1} textAnchor="middle" fontSize="15">
                {claimed ? '✅' : '🧰'}
              </text>
              <text
                x={pt.x}
                y={pt.y + 13}
                textAnchor="middle"
                fill={claimed ? '#86EFAC' : ready ? '#FDE047' : '#D6D3D1'}
                fontSize="10"
                fontWeight="800"
              >
                {chest.starThreshold} ★
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {mainMissions.map((m, idx) => renderNode(m, `${idx + 1}`))}
        {r2Missions.map((m, idx) => renderNode(m, `A2-${idx + 1}`))}
        {r3Missions.map((m, idx) => renderNode(m, `A3-${idx + 1}`))}
      </svg>
    </div>
  );
}
