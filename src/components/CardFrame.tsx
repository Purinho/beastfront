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
import { FactionEmblem } from './FactionEmblem';
import { skillLabel } from './skillLabel';
import { useI18n } from '@/i18n/useI18n';

export type CardFrameSize = 'field' | 'hand' | 'commander' | 'collection' | 'shop' | 'detail';

export interface CardFrameStatuses {
  wall?: boolean;
  poison?: number;
  ward?: number;
  inspire?: number;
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
}

const SIZE_CLASSES: Readonly<Record<CardFrameSize, string>> = {
  field: 'h-full w-full min-w-[64px] aspect-[5/6] text-[9px] sm:text-[10px] md:text-xs',
  hand: 'h-full w-full min-w-[74px] aspect-[5/6] text-[10px] sm:text-[11px] md:text-xs',
  commander: 'h-full w-full min-w-[76px] aspect-[4/5] text-[10px] sm:text-xs md:text-sm',
  collection: 'h-[176px] sm:h-[196px] w-full text-[11px] sm:text-xs',
  shop: 'h-[220px] sm:h-[250px] w-full text-xs md:text-sm',
  detail: 'h-[240px] sm:h-[270px] w-full sm:w-[210px] text-xs md:text-sm',
};

const RARITY_FRAME: Readonly<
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

function tierBadge(type: CardType, level: number, tier?: FusionTier | null): string {
  if (type === 'commander') return `Lv${level}`;
  if (tier === 'quad') return `◆◆◆◆ L${level}`;
  if (tier === 'dual') return `◆◆ L${level}`;
  return `L${level}`;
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
}: CardFrameProps) {
  const { locale, t, cardName, skillName } = useI18n();
  const displayName = cardName(definitionId, name);
  const artworkUrl = getCardArtworkUrl(definitionId);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [artworkUrl]);

  const meta = FACTIONS[faction];
  const rarityStyle = RARITY_FRAME[rarity];
  const isCompact = size === 'field' || size === 'hand' || size === 'commander';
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
  const inspire = statuses?.inspire ?? 0;
  const hasWall = statuses?.wall === true;

  return (
    <div
      className={
        'relative flex flex-col justify-between overflow-hidden rounded-lg border bg-[#1C1917] text-left leading-tight ' +
        SIZE_CLASSES[size] +
        ' ' +
        (selected ? 'border-[#F59E0B] ring-2 ring-[#F59E0B]' : 'border-[#57534E]')
      }
      style={{
        borderTopColor: rarityStyle.hex,
        borderTopWidth: isCompact ? 5 : 6,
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
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#292524] via-[#1C1917] to-[#0C0A09]"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 42%, ${meta.primaryColor}2E 0%, #1C1917 72%)`,
          }}
        >
          <div className="opacity-35">
            <FactionEmblem faction={faction} size={isCompact ? 28 : 56} />
          </div>
        </div>
      )}

      {/* Layer 2: Contrast vignette for crisp typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1C1917]/90 via-[#1C1917]/10 to-[#1C1917]/95" />

      {/* Layer 3: Unified overlay frame & live stats */}
      <div className="relative z-10 flex h-full flex-col justify-between">
        {/* Header: Emblem, Name, Rarity gem, Neutral Level badge, Delay */}
        <div className="flex items-start justify-between gap-1 px-1.5 pt-1 md:px-2 md:pt-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <span className="shrink-0 drop-shadow">
              <FactionEmblem faction={faction} size={isCompact ? 13 : 16} />
            </span>
            <span className="truncate font-bold text-[#F5F5F4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {displayName}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <span
              className={
                'flex items-center gap-0.5 rounded border border-[#78716C]/80 bg-[#1C1917]/90 px-1 py-0.5 font-bold leading-none text-[#F5F5F4] ' +
                (isCompact ? 'text-[8px] md:text-[10px]' : 'text-[10px] md:text-xs')
              }
              title={t(`rarity.${rarity}`)}
            >
              <span className={rarityStyle.gemColor}>◆</span>
              <span>{tierBadge(type, level, fusionTier)}</span>
            </span>
            {delay > 0 && (
              <span
                className={
                  'flex items-center justify-center rounded-full border border-[#1C1917] bg-[#D97706] font-extrabold text-[#1C1917] shadow ' +
                  (isCompact
                    ? 'h-4 w-4 text-[9px] md:h-6 md:w-6 md:text-xs'
                    : 'h-5 min-w-[20px] px-1 text-[11px]')
                }
                title={t('common.delayTitle', { delay })}
              >
                {delay}
              </span>
            )}
          </div>
        </div>

        {/* Status pills (middle-bottom when active) */}
        {(hasWall || poison > 0 || ward > 0 || inspire > 0) && (
          <div className="flex flex-wrap gap-0.5 px-1.5 text-[8px] font-bold md:px-2 md:text-[10px]">
            {hasWall && (
              <span className="rounded bg-[#334155]/90 px-1 text-[#F8FAFC]">
                {skillName('Wall')}
              </span>
            )}
            {poison > 0 && <span className="rounded bg-[#4D7C0F]/95 px-1 text-[#ECFCCB]">☠{poison}</span>}
            {ward > 0 && <span className="rounded bg-[#1D4ED8]/95 px-1 text-[#DBEAFE]">🛡{ward}</span>}
            {inspire > 0 && <span className="rounded bg-[#B45309]/95 px-1 text-[#FEF3C7]">+{inspire}</span>}
          </div>
        )}

        {/* Footer: Skills + Attack/HP plaques + HP bar */}
        <div className="px-1.5 pb-1 md:px-2 md:pb-1.5">
          {skills.length > 0 && (
            <div
              className={
                'mb-0.5 truncate text-[#E7E5E4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ' +
                (isCompact ? 'text-[8px] sm:text-[9px] md:text-[11px]' : 'text-[10px] md:text-xs')
              }
            >
              {skills.map((s) => skillLabel(s, locale)).join(' · ')}
            </div>
          )}

          <div className="flex items-end justify-between gap-1">
            {type === 'assault' ? (
              <span
                className={
                  'rounded bg-[#1C1917]/85 px-1.5 py-0.5 font-extrabold leading-none ' +
                  (isCompact ? 'text-[10px] sm:text-xs md:text-sm lg:text-base ' : 'text-xs md:text-sm ') +
                  atkColor
                }
              >
                ⚔{attack}
              </span>
            ) : (
              <span className="rounded bg-[#1C1917]/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase text-[#A8A29E] md:text-[10px]">
                {type === 'commander' ? 'CMD' : 'STR'}
              </span>
            )}

            <span
              className={
                'rounded bg-[#1C1917]/85 px-1.5 py-0.5 font-extrabold leading-none ' +
                (isCompact ? 'text-[10px] sm:text-xs md:text-sm lg:text-base ' : 'text-xs md:text-sm ') +
                hpColor
              }
            >
              ♥{hp}
            </span>
          </div>

          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#1C1917]/90 md:h-1.5">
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
