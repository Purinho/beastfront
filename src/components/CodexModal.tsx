import { useState } from 'react';
import { CAMPAIGN_CHAPTERS } from '@/data/campaign';
import { CODEX_ENTRIES } from '@/data/campaignStory';
import { useI18n } from '@/i18n/useI18n';
import { FactionEmblem } from './FactionEmblem';

interface Props {
  open: boolean;
  unlockedCodexIds: readonly string[];
  onClose: () => void;
}

export function CodexModal({ open, unlockedCodexIds, onClose }: Props) {
  const { t, chapterText, codexText } = useI18n();
  const [selectedChapterId, setSelectedChapterId] = useState(CAMPAIGN_CHAPTERS[0]!.id);

  if (!open) return null;

  const entries = CODEX_ENTRIES.filter((e) => e.chapterId === selectedChapterId);
  const unlockedSet = new Set(unlockedCodexIds);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div className="adventure-panel flex max-h-[90dvh] w-full max-w-3xl flex-col rounded-2xl border-2 border-[#D97706] p-3 shadow-2xl sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#7C5832]/60 pb-2">
          <div>
            <h2 className="text-base font-extrabold text-[#FDE68A] sm:text-lg">
              📖 {t('codex.title')}
            </h2>
            <p className="text-[11px] text-[#D6D3D1]">
              {t('codex.progress', {
                unlocked: unlockedCodexIds.length,
                total: CODEX_ENTRIES.length,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-bold text-[#FDE68A]"
          >
            {t('common.close')}
          </button>
        </div>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {CAMPAIGN_CHAPTERS.map((ch) => {
            const active = ch.id === selectedChapterId;
            const chEntries = CODEX_ENTRIES.filter((e) => e.chapterId === ch.id);
            const chUnlocked = chEntries.filter((e) => unlockedSet.has(e.id)).length;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChapterId(ch.id)}
                className={
                  'flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold ' +
                  (active
                    ? 'border-[#F59E0B] bg-[#D97706] text-[#1C1917]'
                    : 'border-[#7C5832] bg-[#1C1410] text-[#F5F5F4]')
                }
              >
                <FactionEmblem faction={ch.faction} size={13} />
                <span>{chapterText(ch).name}</span>
                <span className="text-[10px] opacity-80">
                  {chUnlocked}/{chEntries.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {entries.map((entry) => {
            const unlocked = unlockedSet.has(entry.id);
            const localized = codexText(entry.id);
            return (
              <div
                key={entry.id}
                className={
                  'rounded-xl border p-3 text-xs ' +
                  (unlocked
                    ? 'border-[#7C5832] bg-[#1C1410]/90 text-[#F5F5F4]'
                    : 'border-[#44403C]/70 bg-[#140E0A]/70 text-[#78716C]')
                }
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <strong className={unlocked ? 'text-sm text-[#FDE68A]' : 'text-xs text-[#A8A29E]'}>
                    {unlocked ? `📜 ${localized.title}` : `🔒 ${t('codex.lockedTitle')}`}
                  </strong>
                </div>
                <p className="leading-relaxed">
                  {unlocked ? localized.text : t('codex.lockedHint')}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
