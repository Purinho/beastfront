import { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/useI18n';

interface Props {
  open: boolean;
  lines: readonly string[];
  onClose: () => void;
}

export function CombatLogDrawer({ open, lines, onClose }: Props) {
  const { t } = useI18n();
  const endRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: 'end' });
  }, [open, lines.length]);

  if (!open) return null;

  return (
    <aside
      className="fixed bottom-0 right-0 top-[44px] z-40 flex w-72 flex-col border-l border-[#44403C] bg-[#1C1917]/95 shadow-2xl backdrop-blur-sm sm:w-80 md:top-[52px]"
      aria-label={t('logDrawer.title')}
    >
      <div className="flex items-center justify-between border-b border-[#44403C] px-3 py-2">
        <span className="text-xs font-bold uppercase tracking-wide text-[#D97706]">
          {t('logDrawer.title')}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] min-w-[36px] rounded border border-[#44403C] text-xs text-[#A8A29E] hover:text-[#F5F5F4]"
          aria-label={t('logDrawer.closeAria')}
        >
          ✕
        </button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-3 text-xs leading-relaxed">
        {lines.map((l, i) => (
          <div
            key={i}
            className={
              l.startsWith('—')
                ? 'mt-2 border-t border-[#44403C]/50 pt-1 font-semibold text-[#D97706]'
                : 'text-[#D6D3D1]'
            }
          >
            {l}
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </aside>
  );
}
