import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { effectiveAttack, hasSkill } from '@/engine/stats';
import type { BattleCardInstance } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import { CardFrame } from './CardFrame';
import { skillLabel } from './skillLabel';

interface Props {
  card: BattleCardInstance;
  canPlay: boolean;
  onPlay: () => void;
  onClose: () => void;
}

export function CardDetailModal({ card, canPlay, onPlay, onClose }: Props) {
  const { locale, t, factionName } = useI18n();
  const rarity = CARD_CATALOG_BY_ID[card.definitionId]?.rarity ?? 'common';
  const typeLabel = t(`cardType.${card.type}`);
  const poison = card.statuses.poison;
  const ward = card.statuses.ward.reduce((a, m) => a + m.amount, 0);
  const inspire = card.statuses.inspire.reduce((a, m) => a + m.amount, 0);

  return (
    <aside className="absolute right-3 top-14 z-40 w-64 rounded-xl border border-[#D97706]/60 bg-[#292524] p-3 text-xs shadow-2xl md:w-72">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#A8A29E]">
          {typeLabel} · {factionName(card.faction)}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="h-8 w-8 rounded border border-[#44403C] text-[#A8A29E]"
          aria-label={t('common.close')}
        >
          ✕
        </button>
      </div>

      <div className="flex justify-center">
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
          size="shop"
        />
      </div>

      <ul className="mt-2 space-y-0.5 text-[#D6D3D1]">
        {card.skills.map((s, i) => (
          <li key={i}>• {skillLabel(s, locale)}</li>
        ))}
      </ul>

      {canPlay && (
        <button
          type="button"
          onClick={onPlay}
          className="mt-3 min-h-[44px] w-full rounded-md bg-[#D97706] font-semibold text-[#1C1917]"
        >
          {t('cardModal.play')}
        </button>
      )}
    </aside>
  );
}
