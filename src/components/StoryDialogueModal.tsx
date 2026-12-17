import { useState } from 'react';
import { getCardArtworkUrl } from '@/data/artworks';
import type { StoryDialogueLine } from '@/data/campaign';
import { STORY_SPEAKERS, type StoryMood } from '@/data/campaignStory';
import { useI18n } from '@/i18n/useI18n';
import { FactionEmblem } from './FactionEmblem';

interface Props {
  title: string;
  lines: readonly StoryDialogueLine[];
  finishLabel: string;
  onFinish: () => void;
  onSkip: () => void;
}

const MOOD_BADGE_STYLE: Readonly<Record<StoryMood, string>> = {
  neutral: 'border-[#7C5832] bg-[#1C1410] text-[#D6D3D1]',
  happy: 'border-[#22C55E]/70 bg-[#14532D]/60 text-[#86EFAC]',
  alert: 'border-[#EF4444]/70 bg-[#7F1D1D]/60 text-[#FCA5A5]',
  determined: 'border-[#F59E0B]/70 bg-[#78350F]/60 text-[#FDE68A]',
};

export function StoryDialogueModal({ title, lines, finishLabel, onFinish, onSkip }: Props) {
  const { t, storyText, speakerName } = useI18n();
  const [index, setIndex] = useState(0);

  if (lines.length === 0) return null;
  const clampedIdx = Math.min(index, lines.length - 1);
  const current = lines[clampedIdx]!;
  const speaker = STORY_SPEAKERS[current.speakerId];
  const portraitUrl = speaker?.portraitCardId
    ? getCardArtworkUrl(speaker.portraitCardId)
    : null;
  const mood: StoryMood = current.mood ?? 'neutral';
  const isLast = clampedIdx >= lines.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="adventure-panel w-full max-w-xl rounded-2xl border-2 border-[#D97706] p-3 shadow-2xl sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-extrabold uppercase tracking-wider text-[#FBBF24]">
            {title}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#A8A29E]">
              {clampedIdx + 1} / {lines.length}
            </span>
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[30px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-2.5 text-[11px] font-bold text-[#D6D3D1] hover:border-[#F59E0B]"
            >
              {t('story.skip')}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#7C5832]/80 bg-[#1C1410]/90 p-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#D97706] bg-[#292524] sm:h-20 sm:w-20">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt={speakerName(current.speakerId)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-2xl">{speaker?.fallbackEmoji ?? '🐾'}</span>
                {speaker && speaker.faction !== 'neutral' && (
                  <FactionEmblem faction={speaker.faction} size={14} />
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-extrabold text-[#FDE68A]">
                {speakerName(current.speakerId)}
              </strong>
              <span
                className={
                  'rounded border px-1.5 py-0.5 text-[10px] font-bold ' +
                  MOOD_BADGE_STYLE[mood]
                }
              >
                {t(`story.mood.${mood}`)}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#F5F5F4] sm:text-sm">
              {storyText(current.textKey)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              if (isLast) onFinish();
              else setIndex((i) => i + 1);
            }}
            className="min-h-[40px] rounded-xl bg-[#D97706] px-5 text-xs font-extrabold text-[#1C1917] shadow-md transition hover:bg-[#F59E0B] sm:text-sm"
          >
            {isLast ? finishLabel : t('story.next')}
          </button>
        </div>
      </div>
    </div>
  );
}
