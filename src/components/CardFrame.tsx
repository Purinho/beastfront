import { useEffect, useState } from 'react';
import { getCardArtworkUrl } from '@/data/artworks';
import { FACTIONS } from '@/data/factions';
import type {
  CardType,
  FactionId,
  FusionTier,
  Rarity,
  SkillDefinition,
} from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import { FactionEmblem } from './FactionEmblem';
import { compactSkillBadge } from './skillIcons';
import { skillLabel } from './skillLabel';

export type CardFrameSize = 'field' | 'hand' | 'commander' | 'collection' | 'shop' | 'detail';

export interface CardFrameStatuses {
  wall?: boolean;
  poison?: number;
  ward?: number;
  barrier?: number;
  inspire?: number;
  enfeeble?: number;
  weaken?: number;
  snare?: boolean;
  acid?: number;
  unleash?: boolean;
  empower?: number;
  silence?: number;
  sap?: number;
  wither?: number;
  cripple?: number;
  curse?: number;
  evade?: number;
  evadeMax?: number | undefined;
  absorb?: number;
  absorbMax?: number | undefined;
  reflect?: number;
  reflectMax?: number | undefined;
}

export interface CardFrameProps {
  definitionId: string;
  name: string;
  faction: FactionId;
  type: CardType;
  rarity: Rarity;
  attack: number;
  baseAttack?: number;
  hp: number;
  maxHp: number;
  delay: number;
  level: number;
  fusionTier?: FusionTier | null;
  skills: readonly SkillDefinition[];
  statuses?: CardFrameStatuses;
  size: CardFrameSize;
  selected?: boolean;
  activating?: boolean;
}

const SIZE_CLASSES: Readonly<Record<CardFrameSize, string>> = {
  field: 'h-full w-full aspect-[5/6] text-[10px]',
  hand: 'h-full w-full aspect-[5/6] text-[10px] tall-landscape:text-xs',
  commander: 'h-full w-full aspect-[4/5] text-[10px] tall-landscape:text-xs',
  collection: 'h-full w-full text-[10px] tall-landscape:text-[11px]',
  shop: 'h-[192px] tall-landscape:h-[240px] w-full text-xs',
  detail: 'h-[180px] tall-landscape:h-[250px] w-[144px] tall-landscape:w-[200px] text-xs',
};

export const RARITY_FRAME: Readonly<
  Record<Rarity, { hex: string; gemColor: string; label: string }>
> = {
  common: {
    hex: '#A8A29E',
    gemColor: 'text-[#A8A29E]',
    label: 'Common',
  },
  rare: {
    hex: '#3B82F6',
    gemColor: 'text-[#60A5FA]',
    label: 'Rare',
  },
  epic: {
    hex: '#A855F7',
    gemColor: 'text-[#C084FC]',
    label: 'Epic',
  },
  legendary: {
    hex: '#F59E0B',
    gemColor: 'text-[#FBBF24]',
    label: 'Legendary',
  },
};

export function tierBadge(type: CardType, level: number, tier?: FusionTier | null): string {
  if (type === 'commander') return `Lv${level}`;
  if (tier === 'quad') return `★★★ L${level}`;
  if (tier === 'dual') return `★★ L${level}`;
  return `★ L${level}`;
}

export function CardFrame({
  definitionId,
  name,
  faction,
  type,
  rarity,
  attack,
  baseAttack,
  hp,
  maxHp,
  delay,
  level,
  fusionTier,
  skills,
  statuses,
  size,
  selected = false,
  activating = false,
}: CardFrameProps) {
  const { locale, t, cardName, skillName, statusName } = useI18n();
  const displayName = cardName(definitionId, name);
  const artworkUrl = getCardArtworkUrl(definitionId);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [artworkUrl]);

  const meta = FACTIONS[faction];
  const rarityStyle = RARITY_FRAME[rarity];
  const isFieldOnly = size === 'field';
  const isCompact = size === 'field' || size === 'hand' || size === 'commander';
  const wrapName = size === 'detail' || size === 'shop';
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;

  const atkColor =
    baseAttack !== undefined && attack > baseAttack
      ? 'text-[#4ADE80]'
      : baseAttack !== undefined && attack < baseAttack
        ? 'text-[#F87171]'
        : 'text-[#FCA5A5]';

  const hpColor = hp < maxHp ? 'text-[#FCD34D]' : 'text-[#86EFAC]';

  const poison = statuses?.poison ?? 0;
  const ward = statuses?.ward ?? 0;
  const barrier = statuses?.barrier ?? 0;
  const inspire = statuses?.inspire ?? 0;
  const enfeeble = statuses?.enfeeble ?? 0;
  const weaken = statuses?.weaken ?? 0;
  const snared = statuses?.snare === true;
  const acid = statuses?.acid ?? 0;
  const unleashed = statuses?.unleash === true;
  const empower = statuses?.empower ?? 0;
  const silence = statuses?.silence ?? 0;
  const sap = statuses?.sap ?? 0;
  const wither = statuses?.wither ?? 0;
  const cripple = statuses?.cripple ?? 0;
  const curse = statuses?.curse ?? 0;
  const evade = statuses?.evade ?? 0;
  const absorb = statuses?.absorb ?? 0;
  const reflect = statuses?.reflect ?? 0;
  const hasWall = statuses?.wall === true;

  const statusPills: Array<{ key: string; label: string; title: string; cls: string }> = [];
  if (hasWall) statusPills.push({ key: 'wall', label: '🧱', title: skillName('Wall'), cls: 'bg-[#334155]/95 text-[#F8FAFC]' });
  if (snared) statusPills.push({ key: 'snare', label: '❄', title: statusName('snare'), cls: 'bg-[#0284C7]/95 text-[#E0F2FE]' });
  if (unleashed) statusPills.push({ key: 'unleash', label: '⚡', title: statusName('unleash'), cls: 'bg-[#C026D3]/95 text-[#FAE8FF]' });
  if (poison > 0) statusPills.push({ key: 'poison', label: `☠${poison}`, title: `${statusName('poison')} ${poison}`, cls: 'bg-[#4D7C0F]/95 text-[#ECFCCB]' });
  if (ward > 0) statusPills.push({ key: 'ward', label: `🛡${ward}`, title: `${statusName('ward')} ${ward}`, cls: 'bg-[#1D4ED8]/95 text-[#DBEAFE]' });
  if (barrier > 0) statusPills.push({ key: 'barrier', label: `⛨${barrier}`, title: `${statusName('barrier')} ${barrier}`, cls: 'bg-[#0E7490]/95 text-[#CFFAFE]' });
  if (inspire > 0) statusPills.push({ key: 'inspire', label: `+${inspire}`, title: `${statusName('inspire')} +${inspire}`, cls: 'bg-[#B45309]/95 text-[#FEF3C7]' });
  if (empower > 0) statusPills.push({ key: 'empower', label: `▲${empower}`, title: `${statusName('empower')} +${empower}`, cls: 'bg-[#D97706]/95 text-[#FEF3C7]' });
  if (enfeeble > 0) statusPills.push({ key: 'enfeeble', label: `💢${enfeeble}`, title: `${statusName('enfeeble')} ${enfeeble}`, cls: 'bg-[#7E22CE]/95 text-[#F3E8FF]' });
  if (weaken > 0) statusPills.push({ key: 'weaken', label: `-${weaken}`, title: `${statusName('weaken')} -${weaken}`, cls: 'bg-[#4B5563]/95 text-[#F3F4F6]' });
  if (acid > 0) statusPills.push({ key: 'acid', label: `⚗${acid}`, title: `${statusName('acid')} ${acid}`, cls: 'bg-[#65A30D]/95 text-[#ECFCCB]' });
  if (silence > 0) statusPills.push({ key: 'silence', label: `🔇${silence}`, title: `${statusName('silence')} ${silence}`, cls: 'bg-[#6D28D9]/95 text-[#EDE9FE]' });
  if (sap > 0) statusPills.push({ key: 'sap', label: `▼${sap}`, title: `${statusName('sap')} -${sap}`, cls: 'bg-[#52525B]/95 text-[#E4E4E7]' });
  if (wither > 0) statusPills.push({ key: 'wither', label: `🥀${wither}`, title: `${statusName('wither')} ${wither}`, cls: 'bg-[#78350F]/95 text-[#FEF3C7]' });
  if (cripple > 0) statusPills.push({ key: 'cripple', label: `🩹${cripple}`, title: `${statusName('cripple')} ${cripple}`, cls: 'bg-[#9F1239]/95 text-[#FFE4E6]' });
  if (curse > 0) statusPills.push({ key: 'curse', label: `🎯${curse}`, title: `${statusName('curse')} +${curse}`, cls: 'bg-[#B91C1C]/95 text-[#FEE2E2]' });
  const poolFraction = (cur: number, max?: number): string =>
    max !== undefined && max > 0 ? `${cur}/${max}` : String(cur);
  if (evade > 0) statusPills.push({ key: 'evade', label: `💨${evade}`, title: `${skillName('Evade')} ${poolFraction(evade, statuses?.evadeMax)}`, cls: 'bg-[#0F766E]/95 text-[#CCFBF1]' });
  if (absorb > 0) statusPills.push({ key: 'absorb', label: `💠${absorb}`, title: `${skillName('Absorb')} ${poolFraction(absorb, statuses?.absorbMax)}`, cls: 'bg-[#0369A1]/95 text-[#E0F2FE]' });
  if (reflect > 0) statusPills.push({ key: 'reflect', label: `🪞${reflect}`, title: `${skillName('Reflect')} ${poolFraction(reflect, statuses?.reflectMax)}`, cls: 'bg-[#4338CA]/95 text-[#E0E7FF]' });

  return (
    <div
      className={
        'relative flex flex-col justify-between overflow-hidden rounded-lg border bg-[#1C1410] text-left leading-tight shadow-md ' +
        SIZE_CLASSES[size] +
        ' ' +
        (selected
          ? 'border-[#F59E0B] ring-2 ring-[#F59E0B]'
          : activating
            ? 'border-[#FBBF24] ring-2 ring-[#FBBF24]/90 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
            : 'border-[#7C5832]/80')
      }
      style={{
        borderTopColor: rarityStyle.hex,
        borderTopWidth: isCompact ? 4 : 6,
      }}
    >
      {/* Layer 1: Card artwork or faction gradient + emblem fallback */}
      {artworkUrl && !imgFailed ? (
        <img
          src={artworkUrl}
          alt={displayName}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center"
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#2E1F16] via-[#1C1410] to-[#0C0A09]"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 42%, ${meta.primaryColor}33 0%, #1C1410 74%)`,
          }}
        >
          <div className="opacity-45">
            <FactionEmblem faction={faction} size={isCompact ? 26 : 54} />
          </div>
        </div>
      )}

      {/* Layer 2: Contrast vignette for crisp typography */}
      <div
        className={
          'pointer-events-none absolute inset-0 bg-gradient-to-b ' +
          (isFieldOnly
            ? 'from-[#1C1410]/45 via-transparent to-[#1C1410]/90'
            : 'from-[#1C1410]/85 via-[#1C1410]/10 to-[#1C1410]/95')
        }
      />

      {/* Layer 3: Unified overlay frame & live stats */}
      <div className="relative z-10 flex h-full flex-col justify-between">
        {/* Header: Field-only uses ultra-clean Emblem + Hourglass Delay; others include Name + Stars */}
        <div className="flex items-start justify-between gap-1 px-1 pt-1 tall-landscape:px-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <span className="shrink-0 drop-shadow">
              <FactionEmblem faction={faction} size={isCompact ? 13 : 16} />
            </span>
            {!isFieldOnly && (
              <span
                className={
                  'font-bold text-[#F5F5F4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ' +
                  (wrapName ? 'line-clamp-2 break-words text-[11px] leading-tight' : 'truncate')
                }
              >
                {displayName}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {!isFieldOnly && (
              <span
                className={
                  'flex items-center gap-0.5 rounded border border-[#78716C]/80 bg-[#1C1410]/90 px-1 py-0.5 font-bold leading-none text-[#FDE68A] ' +
                  (isCompact ? 'text-[8px] tall-landscape:text-[9px]' : 'text-[10px]')
                }
                title={t(`rarity.${rarity}`)}
              >
                <span className={rarityStyle.gemColor}>◆</span>
                <span>{tierBadge(type, level, fusionTier)}</span>
              </span>
            )}
            {delay > 0 && (
              <span
                className={
                  'flex items-center justify-center gap-0.5 rounded-full border border-[#1C1410] bg-[#F59E0B] font-extrabold text-[#1C1410] shadow ' +
                  (isCompact
                    ? 'h-4 min-w-[18px] px-1 text-[9px] tall-landscape:h-5 tall-landscape:text-[11px]'
                    : 'h-5 min-w-[22px] px-1.5 text-[11px]')
                }
                title={t('common.delayTitle', { delay })}
              >
                {isFieldOnly ? `⏳${delay}` : delay}
              </span>
            )}
          </div>
        </div>

        {/* Status pills */}
        {statusPills.length > 0 && (
          <div className="flex flex-wrap gap-0.5 px-1 text-[9px] font-bold">
            {statusPills.slice(0, isCompact ? 3 : 8).map((pill) => (
              <span key={pill.key} title={pill.title} className={`rounded px-1 ${pill.cls}`}>
                {pill.label}
              </span>
            ))}
          </div>
        )}

        {/* Footer: Skill icons (compact field) or labels (hand/collection/shop) + ATK / HP + HP bar */}
        <div className="px-1 pb-1 tall-landscape:px-1.5">
          {skills.length > 0 && (
            isFieldOnly ? (
              <div className="mb-0.5 flex flex-wrap gap-0.5">
                {skills.slice(0, 3).map((s, idx) => (
                  <span
                    key={idx}
                    className="rounded bg-[#1C1410]/85 px-1 py-0.5 text-[9px] font-extrabold leading-none text-[#FDE68A] shadow"
                  >
                    {compactSkillBadge(s)}
                  </span>
                ))}
              </div>
            ) : size === 'collection' ? (
              <>
                <div className="mb-0.5 flex flex-wrap gap-0.5 tall-landscape:hidden">
                  {skills.slice(0, 3).map((s, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-[#1C1410]/85 px-1 py-0.5 text-[8px] font-extrabold leading-none text-[#FDE68A] shadow"
                    >
                      {compactSkillBadge(s)}
                    </span>
                  ))}
                </div>
                <div className="mb-0.5 hidden truncate text-[10px] text-[#E7E5E4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tall-landscape:block">
                  {skills.map((s) => skillLabel(s, locale)).join(' · ')}
                </div>
              </>
            ) : (
              <div
                className={
                  'mb-0.5 truncate text-[#E7E5E4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ' +
                  (isCompact ? 'text-[9px] tall-landscape:text-[10px]' : 'text-[10px]')
                }
              >
                {skills.map((s) => skillLabel(s, locale)).join(' · ')}
              </div>
            )
          )}

          <div className="flex items-end justify-between gap-1">
            {type === 'assault' ? (
              <span
                className={
                  'rounded bg-[#1C1410]/90 px-1 py-0.5 font-extrabold leading-none shadow ' +
                  (isCompact ? 'text-[11px] tall-landscape:text-xs ' : 'text-xs ') +
                  atkColor
                }
              >
                ⚔{attack}
              </span>
            ) : (
              <span className="rounded bg-[#1C1410]/80 px-1 py-0.5 text-[8px] font-bold uppercase text-[#D6D3D1]">
                {type === 'commander' ? 'CMD' : 'STR'}
              </span>
            )}

            <span
              className={
                'rounded bg-[#1C1410]/90 px-1 py-0.5 font-extrabold leading-none shadow ' +
                (isCompact ? 'text-[11px] tall-landscape:text-xs ' : 'text-xs ') +
                hpColor
              }
            >
              ♥{hp}
            </span>
          </div>

          <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1C1410]/90">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct > 50 ? '#22C55E' : hpPct > 25 ? '#F59E0B' : '#EF4444',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
