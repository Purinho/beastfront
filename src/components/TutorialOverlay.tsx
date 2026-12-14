import { useState } from 'react';
import { ProfessorUhuIcon } from '@/components/CampPanoramaSvg';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import type { SkillId } from '@/engine/types';
import { getSkillName } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

interface TutorialBannerProps {
  stepLabel?: string | undefined;
  title?: string | undefined;
  message: string;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  dismissLabel?: string | undefined;
  onDismiss?: (() => void) | undefined;
  onEnded?: (() => void) | undefined;
  showEndButton?: boolean | undefined;
}

export function TutorialBanner({
  stepLabel,
  title,
  message,
  actionLabel,
  onAction,
  dismissLabel,
  onDismiss,
  onEnded,
  showEndButton = true,
}: TutorialBannerProps) {
  const { t } = useI18n();
  const endTutorial = usePlayerStore((s) => s.endTutorial);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const handleEnd = (): void => {
    endTutorial();
    setConfirmEnd(false);
    onEnded?.();
  };

  return (
    <aside
      aria-label={title ?? t('tutorial.mentorName')}
      className="safe-frame relative z-30 mx-auto w-full max-w-[1440px] shrink-0 px-1.5 pt-1 tall-landscape:px-3 tall-landscape:pt-2"
    >
      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#2D1D13]/95 via-[#231812]/95 to-[#2D1D13]/95 px-2.5 py-1.5 text-xs shadow-xl tall-landscape:px-3.5 tall-landscape:py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="shrink-0">
            <ProfessorUhuIcon size={32} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {stepLabel && (
                <span className="rounded bg-[#D97706] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1C1917]">
                  {stepLabel}
                </span>
              )}
              <span className="text-[11px] font-extrabold text-[#FDE68A] tall-landscape:text-xs">
                {title ?? t('tutorial.mentorName')}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-[#F5EBD6] tall-landscape:text-xs">
              {message}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[32px] rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3 text-[11px] font-extrabold text-[#1C1917] shadow tall-landscape:min-h-[36px] tall-landscape:text-xs"
            >
              {actionLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[32px] rounded-lg border border-[#D97706]/80 bg-[#1C1410] px-2.5 text-[11px] font-bold text-[#FDE68A] tall-landscape:min-h-[36px] tall-landscape:text-xs"
            >
              {dismissLabel ?? t('tutorial.gotIt')}
            </button>
          )}
          {showEndButton &&
            (!confirmEnd ? (
              <button
                type="button"
                onClick={() => setConfirmEnd(true)}
                className="min-h-[32px] rounded-lg border border-[#7C5832] bg-[#1C1410]/90 px-2.5 text-[10px] font-semibold text-[#D6D3D1] hover:border-[#F59E0B] hover:text-[#FDE68A] tall-landscape:min-h-[36px] tall-landscape:text-[11px]"
              >
                {t('tutorial.endBtn')}
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-lg border border-[#DC2626]/70 bg-[#450A0A]/80 px-2 py-0.5 text-[10px]">
                <span className="font-semibold text-[#FCA5A5]">{t('tutorial.endConfirmQuestion')}</span>
                <button
                  type="button"
                  onClick={handleEnd}
                  className="min-h-[26px] rounded bg-[#DC2626] px-2 font-extrabold text-white"
                >
                  {t('tutorial.endConfirmYes')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  className="min-h-[26px] rounded border border-[#7C5832] bg-[#1C1410] px-2 font-bold text-[#F5EBD6]"
                >
                  {t('tutorial.endConfirmNo')}
                </button>
              </div>
            ))}
        </div>
      </div>
    </aside>
  );
}

export function SkillIntroModal() {
  const { locale, t, cardName, skillDescription } = useI18n();
  const pending = useBattleStore((s) => s.pendingSkillIntro);
  const dismissSkillIntro = useBattleStore((s) => s.dismissSkillIntro);
  const endTutorial = usePlayerStore((s) => s.endTutorial);

  if (!pending) return null;

  const skillId: SkillId = pending.skillId;
  const skillTitle = getSkillName(skillId, locale);
  const cardDef = pending.cardDefId ? CARD_CATALOG_BY_ID[pending.cardDefId] : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="skill-intro-title"
        className="adventure-panel max-h-[88dvh] w-full max-w-md space-y-2.5 overflow-y-auto rounded-2xl border-2 border-[#F59E0B] p-3.5 text-xs shadow-2xl tall-landscape:p-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="shrink-0">
            <ProfessorUhuIcon size={44} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
              {t('tutorial.newSkillBadge')}
            </p>
            <h2 id="skill-intro-title" className="text-base font-black text-[#FDE68A] tall-landscape:text-lg">
              {skillTitle}
            </h2>
            {cardDef && (
              <p className="truncate text-[11px] text-[#D6D3D1]">
                {t('tutorial.newSkillCardSource', {
                  card: cardName(cardDef.id, cardDef.name),
                })}
              </p>
            )}
          </div>
        </div>

        <p className="rounded-xl border border-[#7C5832]/80 bg-[#1C1410]/90 p-2.5 text-xs leading-relaxed text-[#F5EBD6] tall-landscape:text-sm">
          {skillDescription(skillId)}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={dismissSkillIntro}
            className="min-h-[40px] flex-1 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3 text-xs font-extrabold text-[#1C1917] tall-landscape:text-sm"
          >
            {t('tutorial.newSkillContinue')}
          </button>
          <button
            type="button"
            onClick={() => {
              endTutorial();
              dismissSkillIntro();
            }}
            className="min-h-[40px] rounded-xl border border-[#7C5832] bg-[#1C1410] px-3 text-[11px] font-semibold text-[#D6D3D1] hover:text-[#FDE68A]"
          >
            {t('tutorial.endBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
