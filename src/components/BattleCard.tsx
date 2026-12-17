import { motion } from 'framer-motion';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { effectiveAttack, hasSkill, skillValue, sumAmounts } from '@/engine/stats';
import type { BattleCardInstance } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import type { Popup } from '@/store/useBattleStore';
import { CardTargetFxOverlay, type CardTargetFx } from './BattleFxOverlay';
import { CardFrame } from './CardFrame';

interface Props {
  card: BattleCardInstance;
  turnNumber?: number;
  popups?: readonly Popup[];
  targetFx?: CardTargetFx | null;
  attacking?: boolean;
  activating?: boolean;
  hit?: boolean;
  blocked?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  size?: 'field' | 'hand' | 'commander';
  overlapLeft?: boolean;
  onClick?: () => void;
}

const BUTTON_SIZES = {
  field: 'h-full max-h-[144px] aspect-[5/6]',
  hand: 'h-full max-h-[148px] aspect-[5/6]',
  commander: 'h-full max-h-[172px] aspect-[4/5]',
} as const;

const POPUP_COLOR = {
  heal: 'text-[#4ADE80]',
  poison: 'text-[#A3E635]',
  damage: 'text-[#F87171]',
  status: 'text-[#FBBF24]',
} as const;

export function BattleCard({
  card,
  turnNumber,
  popups = [],
  targetFx = null,
  attacking,
  activating = false,
  hit,
  blocked = false,
  selected = false,
  dimmed,
  size = 'field',
  overlapLeft = false,
  onClick,
}: Props) {
  const { cardName } = useI18n();
  const displayName = cardName(card.definitionId, card.name);
  const rarity = CARD_CATALOG_BY_ID[card.definitionId]?.rarity ?? 'common';
  const st = card.statuses;
  const snared =
    st.snaredWindow !== null &&
    turnNumber !== undefined &&
    turnNumber >= st.snaredWindow.startsOnTurn &&
    turnNumber <= st.snaredWindow.expiresAfterTurn;
  const unleashed =
    st.unleashUntilTurn !== null &&
    (turnNumber === undefined || turnNumber <= st.unleashUntilTurn);
  const lungeY = attacking ? (card.owner === 'player' ? -12 : 12) : 0;
  const isLowCommanderHp =
    size === 'commander' && card.maxHp > 0 && card.currentHp / card.maxHp < 0.3;

  return (
    <motion.button
      type="button"
      layout
      layoutId={card.instanceId}
      onClick={onClick}
      animate={{
        y: lungeY,
        x: hit ? [0, -5, 5, -3, 0] : 0,
        scale: attacking ? 1.06 : blocked ? [1, 1.06, 1] : activating ? 1.04 : 1,
        opacity: dimmed ? 0.55 : 1,
      }}
      transition={{ duration: 0.22 }}
      className={
        'relative shrink-0 overflow-visible bg-transparent p-0 ' +
        BUTTON_SIZES[size] +
        (overlapLeft ? ' -ml-3 sm:-ml-2' : '') +
        (isLowCommanderHp ? ' rounded-lg ring-2 ring-[#EF4444]/85 animate-pulse' : '')
      }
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
          poison: st.poison,
          ward: sumAmounts(st.ward),
          barrier: sumAmounts(st.barrierWard),
          inspire: sumAmounts(st.inspire),
          enfeeble: sumAmounts(st.enfeeble),
          weaken: sumAmounts(st.weaken),
          snare: snared,
          acid: st.acidDebuff,
          unleash: unleashed,
          empower: sumAmounts(st.empower),
          silence: st.silence.reduce((a, m) => a + m.remaining, 0),
          sap: sumAmounts(st.sap),
          wither: st.witherPool,
          cripple: Math.max(st.crippleAttackPenalty, st.crippleHpPenalty),
          curse: st.curseBonus,
          evade: st.evadeRemaining,
          evadeMax: skillValue(card, 'Evade'),
          absorb: st.absorbRemaining,
          absorbMax: skillValue(card, 'Absorb'),
          reflect: st.reflectRemaining,
          reflectMax: skillValue(card, 'Reflect'),
        }}
        size={size}
        selected={selected}
        activating={activating}
      />

      <CardTargetFxOverlay fx={targetFx} />

      {popups.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, y: 0, scale: 0.9 }}
          animate={{ opacity: 0, y: -22, scale: 1.15 }}
          transition={{ duration: 0.85 }}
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
