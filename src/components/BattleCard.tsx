import { motion } from 'framer-motion';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { effectiveAttack, hasSkill } from '@/engine/stats';
import type { BattleCardInstance } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import type { Popup } from '@/store/useBattleStore';
import { CardFrame } from './CardFrame';

interface Props {
  card: BattleCardInstance;
  popups?: readonly Popup[];
  attacking?: boolean;
  hit?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  size?: 'field' | 'hand' | 'commander';
  onClick?: () => void;
}

const BUTTON_SIZES = {
  field: 'h-full max-h-[148px] aspect-[5/6]',
  hand: 'h-full max-h-[152px] aspect-[5/6]',
  commander: 'h-full max-h-[184px] aspect-[4/5]',
} as const;

const POPUP_COLOR = {
  heal: 'text-[#4ADE80]',
  poison: 'text-[#A3E635]',
  damage: 'text-[#F87171]',
  status: 'text-[#FBBF24]',
} as const;

export function BattleCard({
  card,
  popups = [],
  attacking,
  hit,
  selected = false,
  dimmed,
  size = 'field',
  onClick,
}: Props) {
  const { cardName } = useI18n();
  const displayName = cardName(card.definitionId, card.name);
  const rarity = CARD_CATALOG_BY_ID[card.definitionId]?.rarity ?? 'common';
  const poison = card.statuses.poison;
  const ward = card.statuses.ward.reduce((a, m) => a + m.amount, 0);
  const inspire = card.statuses.inspire.reduce((a, m) => a + m.amount, 0);
  const lungeY = attacking ? (card.owner === 'player' ? -14 : 14) : 0;

  return (
    <motion.button
      type="button"
      layout
      layoutId={card.instanceId}
      onClick={onClick}
      animate={{ y: lungeY, x: hit ? [0, -5, 5, -3, 0] : 0, opacity: dimmed ? 0.55 : 1 }}
      transition={{ duration: 0.25 }}
      className={'relative shrink-0 overflow-visible bg-transparent p-0 ' + BUTTON_SIZES[size]}
      aria-label={displayName}
    >
      <CardFrame
        definitionId={card.definitionId}
        name={card.name}
        faction={card.faction}
        type={card.type}
        rarity={rarity}
        attack={effectiveAttack(card)}
        baseAttack={card.baseAttack}
        hp={card.currentHp}
        maxHp={card.maxHp}
        delay={card.currentDelay}
        level={card.level}
        fusionTier={card.fusionTier}
        skills={card.skills}
        statuses={{
          wall: hasSkill(card, 'Wall'),
          poison,
          ward,
          inspire,
        }}
        size={size}
        selected={selected}
      />

      {popups.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -22 }}
          transition={{ duration: 0.9 }}
          className={
            'pointer-events-none absolute left-1/2 top-1/3 z-20 -translate-x-1/2 text-base font-extrabold drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ' +
            POPUP_COLOR[p.kind]
          }
        >
          {p.text}
        </motion.span>
      ))}
    </motion.button>
  );
}
