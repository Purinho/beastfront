import { useState } from 'react';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { effectiveAttack, hasSkill, skillValue, sumAmounts } from '@/engine/stats';
import type { BattleCardInstance } from '@/engine/types';
import { useI18n } from '@/i18n/useI18n';
import { CardFrame } from './CardFrame';
import { getSkillIcon } from './skillIcons';
import { skillLabel } from './skillLabel';

interface Props {
  card: BattleCardInstance;
  turnNumber?: number;
  canPlay: boolean;
  onPlay: () => void;
  onClose: () => void;
}

export function CardDetailModal({ card, turnNumber, canPlay, onPlay, onClose }: Props) {
  const { locale, t, cardName, factionName, skillDescription, statusName, skillName } = useI18n();
  const [focusedSkillIdx, setFocusedSkillIdx] = useState<number>(0);

  const rarity = CARD_CATALOG_BY_ID[card.definitionId]?.rarity ?? 'common';
  const typeLabel = t(`cardType.${card.type}`);
  const st = card.statuses;
  const ward = sumAmounts(st.ward);
  const barrier = sumAmounts(st.barrierWard);
  const inspire = sumAmounts(st.inspire);
  const enfeeble = sumAmounts(st.enfeeble);
  const weaken = sumAmounts(st.weaken);
  const empower = sumAmounts(st.empower);
  const silence = st.silence.reduce((a, m) => a + m.remaining, 0);
  const sap = sumAmounts(st.sap);
  const snared =
    st.snaredWindow !== null &&
    turnNumber !== undefined &&
    turnNumber >= st.snaredWindow.startsOnTurn &&
    turnNumber <= st.snaredWindow.expiresAfterTurn;
  const unleashed =
    st.unleashUntilTurn !== null &&
    (turnNumber === undefined || turnNumber <= st.unleashUntilTurn);

  const activeStatusLines: string[] = [];
  if (st.poison > 0) activeStatusLines.push(`${statusName('poison')}: ${st.poison}`);
  if (ward > 0) activeStatusLines.push(`${statusName('ward')}: ${ward}`);
  if (barrier > 0) activeStatusLines.push(`${statusName('barrier')}: ${barrier}`);
  if (inspire > 0) activeStatusLines.push(`${statusName('inspire')}: +${inspire}`);
  if (empower > 0) activeStatusLines.push(`${statusName('empower')}: +${empower}`);
  if (enfeeble > 0) activeStatusLines.push(`${statusName('enfeeble')}: +${enfeeble}`);
  if (weaken > 0) activeStatusLines.push(`${statusName('weaken')}: -${weaken}`);
  if (st.acidDebuff > 0) activeStatusLines.push(`${statusName('acid')}: -${st.acidDebuff}`);
  if (snared) activeStatusLines.push(statusName('snare'));
  if (unleashed) activeStatusLines.push(statusName('unleash'));
  if (silence > 0) activeStatusLines.push(`${statusName('silence')}: ${silence}`);
  if (sap > 0) activeStatusLines.push(`${statusName('sap')}: -${sap}`);
  if (st.witherPool > 0) activeStatusLines.push(`${statusName('wither')}: ${st.witherPool}`);
  if (st.crippleAttackPenalty > 0 || st.crippleHpPenalty > 0) {
    activeStatusLines.push(`${statusName('cripple')}: -${st.crippleAttackPenalty}/-${st.crippleHpPenalty}`);
  }
  if (st.curseBonus > 0) activeStatusLines.push(`${statusName('curse')}: +${st.curseBonus}`);
  const evadeMax = skillValue(card, 'Evade');
  const absorbMax = skillValue(card, 'Absorb');
  const reflectMax = skillValue(card, 'Reflect');
  const formatPool = (name: string, current: number, max: number): string =>
    max > 0
      ? t('cardModal.shieldRemaining', { skill: name, current, max })
      : `${name}: ${current}`;
  if (st.evadeRemaining > 0) activeStatusLines.push(formatPool(skillName('Evade'), st.evadeRemaining, evadeMax));
  if (st.absorbRemaining > 0) activeStatusLines.push(formatPool(skillName('Absorb'), st.absorbRemaining, absorbMax));
  if (st.reflectRemaining > 0) activeStatusLines.push(formatPool(skillName('Reflect'), st.reflectRemaining, reflectMax));

  const focusedSkill = card.skills[focusedSkillIdx] ?? card.skills[0];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-2"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="adventure-panel flex max-h-[92dvh] w-full max-w-[580px] tall-landscape:max-w-[620px] flex-col gap-2 overflow-hidden rounded-2xl border-2 p-2.5 text-xs shadow-2xl tall-landscape:p-3.5"
      >
        {/* Top bar */}
        <div className="flex shrink-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="break-words text-sm font-extrabold leading-snug text-[#FDE68A] tall-landscape:text-base">
              {cardName(card.definitionId, card.name)}
            </h2>
            <p className="text-[11px] font-semibold text-[#D6D3D1]">
              {typeLabel} · {factionName(card.faction)}
              {card.currentDelay > 0 ? ` · ⏳ ${card.currentDelay}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#7C5832] bg-[#1C1410] text-[#FDE68A]"
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </div>

        {/* 2-Column Landscape Body */}
        <div className="flex min-h-0 flex-1 gap-3 overflow-y-auto">
          <div className="shrink-0">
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
                ward,
                barrier,
                inspire,
                enfeeble,
                weaken,
                snare: snared,
                acid: st.acidDebuff,
                unleash: unleashed,
                empower,
                silence,
                sap,
                wither: st.witherPool,
                cripple: Math.max(st.crippleAttackPenalty, st.crippleHpPenalty),
                curse: st.curseBonus,
                evade: st.evadeRemaining,
                evadeMax,
                absorb: st.absorbRemaining,
                absorbMax,
                reflect: st.reflectRemaining,
                reflectMax,
              }}
              size="detail"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            {/* Tappable skill symbols + 1-sentence explanation */}
            <div className="space-y-1.5">
              {card.skills.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-1">
                    {card.skills.map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFocusedSkillIdx(i)}
                        className={
                          'min-h-[32px] rounded-lg border px-2 py-1 text-left text-[11px] font-bold transition ' +
                          (focusedSkillIdx === i
                            ? 'border-[#F59E0B] bg-[#D97706]/25 text-[#FDE68A]'
                            : 'border-[#7C5832]/70 bg-[#1C1410]/85 text-[#E7E5E4]')
                        }
                      >
                        <span className="mr-1">{getSkillIcon(s.id)}</span>
                        <span>{skillLabel(s, locale)}</span>
                      </button>
                    ))}
                  </div>
                  {focusedSkill && (
                    <p className="rounded-lg border border-[#7C5832]/60 bg-[#1C1410]/90 p-2 text-[11px] leading-snug text-[#F5EBD6]">
                      {skillDescription(focusedSkill.id)}
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-lg bg-[#1C1410]/80 p-2 text-[11px] text-[#A8A29E]">
                  {t('common.noSkills')}
                </p>
              )}

              {activeStatusLines.length > 0 && (
                <div className="rounded-lg border border-[#7C5832]/60 bg-[#1C1410]/85 p-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#A8A29E]">
                    {t('cardModal.activeStatuses')}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-[#FDE68A]">
                    {activeStatusLines.map((line, idx) => (
                      <span key={idx} className="rounded bg-[#2E1F16] px-1.5 py-0.5">
                        {line}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {canPlay && (
              <button
                type="button"
                onClick={onPlay}
                className="min-h-[40px] w-full shrink-0 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#22C55E] px-3 text-sm font-extrabold text-[#052E16] shadow"
              >
                {t('cardModal.play')}
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
