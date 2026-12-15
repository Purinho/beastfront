import { useState } from 'react';
import { FactionEmblem } from '@/components/FactionEmblem';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { getCardArtworkUrl } from '@/data/artworks';
import { getProgressionUnlocks, isCampaignChapterUnlocked } from '@/data/progression';
import {
  ALL_CAMPAIGN_MISSIONS,
  CAMPAIGN_CHAPTERS,
  getCampaignConfigStopIndex,
  getUnseenMissionSkills,
  isMissionBlockedByConfig,
  isMissionUnlocked,
  type CampaignMission,
} from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { CAMPAIGN_DAILY_REPEAT_LIMIT } from '@/data/economy';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { areAllEnabledSkillsSeen } from '@/data/tutorial';
import { createRegistry } from '@/engine/skills/registry';
import type { AiDifficulty } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { formatValidationError, getSkillName } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

export function CampaignPage({ onNavigate }: Props) {
  const { locale, t, cardName, chapterText, missionText, deckName, skillDescription } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const completeTutorialStep = usePlayerStore((s) => s.completeTutorialStep);
  const startMatch = useBattleStore((s) => s.startMatch);

  const diffLabel = (d: AiDifficulty): string => t(`difficulty.${d}`);

  const completed = save.campaignProgress.completedMissionIds;
  const progression = getProgressionUnlocks(save);
  const configStopIndex = getCampaignConfigStopIndex(ACTIVE_RELEASE_CONFIG);
  const allowedMissions = ALL_CAMPAIGN_MISSIONS.slice(0, configStopIndex);
  const completedInAllowed = allowedMissions.filter((m) =>
    completed.includes(m.id)
  ).length;

  const defaultMission: CampaignMission =
    allowedMissions.find(
      (m) => !completed.includes(m.id) && isMissionUnlocked(m.id, completed, ACTIVE_RELEASE_CONFIG)
    ) ??
    allowedMissions[0] ??
    ALL_CAMPAIGN_MISSIONS[0]!;

  const [selectedChapterId, setSelectedChapterId] = useState(defaultMission.chapterId);
  const [selectedMissionId, setSelectedMissionId] = useState(defaultMission.id);

  const chapter =
    CAMPAIGN_CHAPTERS.find((c) => c.id === selectedChapterId) ?? CAMPAIGN_CHAPTERS[0]!;
  const mission =
    chapter.missions.find((m) => m.id === selectedMissionId) ?? chapter.missions[0]!;

  const activeDeck =
    save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
  const deckValidation = validateDeck(
    activeDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const missionBlockedByConfig = isMissionBlockedByConfig(mission.id, ACTIVE_RELEASE_CONFIG);
  const chapterUnlocked = isCampaignChapterUnlocked(chapter.id, save, ACTIVE_RELEASE_CONFIG);
  const missionUnlocked =
    chapterUnlocked &&
    !missionBlockedByConfig &&
    isMissionUnlocked(mission.id, completed, ACTIVE_RELEASE_CONFIG);
  const missionCompleted = completed.includes(mission.id);
  const unseenSkills =
    !save.tutorial.skipped &&
    !missionBlockedByConfig &&
    !areAllEnabledSkillsSeen(save.tutorial.seenSkillIds, ACTIVE_RELEASE_CONFIG)
      ? getUnseenMissionSkills(mission, save.tutorial.seenSkillIds, ACTIVE_RELEASE_CONFIG)
      : [];
  const isTutorialStep4 = !save.tutorial.skipped && save.tutorial.completedStep === 3;
  const enemyCmdDef = CARD_CATALOG_BY_ID[mission.enemyDeck.commanderId];
  const cardDropDef = mission.firstClearReward.cardDropId
    ? CARD_CATALOG_BY_ID[mission.firstClearReward.cardDropId]
    : undefined;
  const commanderDropDef = mission.firstClearReward.commanderUnlockId
    ? CARD_CATALOG_BY_ID[mission.firstClearReward.commanderUnlockId]
    : undefined;

  const chText = chapterText(chapter);
  const mText = missionText(mission);

  const handleStart = (): void => {
    if (!chapterUnlocked || !missionUnlocked || !deckValidation.valid) return;
    if (isTutorialStep4) {
      completeTutorialStep(4);
    }
    startMatch(
      {
        playerDeckId: activeDeck.id,
        enemyDeckId: mission.enemyDeck.id,
        difficulty: mission.difficulty,
        mode: mission.mode,
        matchType: 'campaign',
        missionId: mission.id,
      },
      activeDeck,
      mission.enemyDeck
    );
    onNavigate('arena');
  };

  return (
    <div className="safe-frame mx-auto flex w-full max-w-6xl flex-col gap-2 p-2 tall-landscape:gap-3 tall-landscape:p-4">
      {isTutorialStep4 && (
        <TutorialBanner
          stepLabel={t('tutorial.stepCounter', { current: 4, total: 4 })}
          message={t('tutorial.campaignStep4Hint')}
          actionLabel={t('tutorial.gotIt')}
          onAction={() => completeTutorialStep(4)}
        />
      )}

      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
        <div>
          <h1 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">{t('campaign.title')}</h1>
          <p className="text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
            {t('campaign.progress', { wave: ACTIVE_RELEASE_CONFIG.activeWave })}{' '}
            <strong className="text-[#F5F5F4]">
              {completedInAllowed} / {allowedMissions.length}
            </strong>{' '}
            {t('campaign.missionsCompleted')}
          </p>
        </div>
        {configStopIndex < ALL_CAMPAIGN_MISSIONS.length && (
          <span className="rounded-lg border border-[#F59E0B]/50 bg-[#1C1410] px-2.5 py-1 text-[11px] font-semibold text-[#FDE68A]">
            {t('campaign.configStopNotice')}
          </span>
        )}
      </div>

      {/* Chapter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {CAMPAIGN_CHAPTERS.map((ch) => {
          const lockedByConfig = ch.missions.every((m) =>
            isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG)
          );
          const unlockedByProgress = isCampaignChapterUnlocked(ch.id, save, ACTIVE_RELEASE_CONFIG);
          const locked = lockedByConfig || !unlockedByProgress;
          const doneCount = ch.missions.filter((m) => completed.includes(m.id)).length;
          const active = ch.id === chapter.id;
          const cLoc = chapterText(ch);
          return (
            <button
              key={ch.id}
              type="button"
              disabled={locked}
              onClick={() => {
                if (!unlockedByProgress) return;
                setSelectedChapterId(ch.id);
                setSelectedMissionId(ch.missions[0]!.id);
              }}
              className={
                'flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ' +
                (active
                  ? 'border-[#D97706] bg-[#D97706] text-[#1C1917]'
                  : locked
                    ? 'border-[#44403C]/60 bg-[#1C1917]/60 text-[#78716C]'
                    : 'border-[#57534E] bg-[#292524] text-[#F5F5F4]')
              }
              aria-disabled={locked}
              title={locked && !lockedByConfig ? t('campaign.chapterLocked') : undefined}
            >
              <FactionEmblem faction={ch.faction} size={14} />
              <span>{cLoc.name}</span>
              <span className="text-[10px] opacity-80">
                {lockedByConfig ? '🔒' : locked ? '🔒' : `${doneCount}/4`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-12">
        {/* Missions List */}
        <section className="adventure-panel space-y-2 rounded-2xl border p-2.5 sm:col-span-6 tall-landscape:p-3">
          <p className="text-xs text-[#A8A29E]">{chText.subtitle}</p>
          <div className="space-y-2">
            {chapter.missions.map((m) => {
              const blockedByCfg = isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG);
              const unlocked = !blockedByCfg && isMissionUnlocked(m.id, completed, ACTIVE_RELEASE_CONFIG);
              const done = completed.includes(m.id);
              const selected = m.id === mission.id;
              const mLoc = missionText(m);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMissionId(m.id)}
                  className={
                    'flex min-h-[64px] w-full items-center justify-between gap-2 rounded-lg border p-3 text-left text-xs transition ' +
                    (selected
                      ? 'border-[#D97706] bg-[#1C1917]'
                      : 'border-[#44403C] bg-[#1C1917]/65 hover:border-[#78716C]')
                  }
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#F5F5F4]">
                        {m.index}. {mLoc.name}
                      </span>
                      {m.isBoss && (
                        <span className="rounded bg-[#7F1D1D] px-1.5 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                          {t('campaign.bossBadge')}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#A8A29E]">
                      {m.mode === 'surge' ? t('mode.surge') : t('mode.standard')} ·{' '}
                      {t('campaign.aiShort', { difficulty: diffLabel(m.difficulty) })}
                    </p>
                  </div>
                  <span
                    className={
                      'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ' +
                      (done
                        ? 'bg-[#14532D]/60 text-[#86EFAC]'
                        : unlocked
                          ? 'bg-[#D97706]/20 text-[#FDE68A]'
                          : 'bg-[#292524] text-[#78716C]')
                    }
                  >
                    {done
                      ? t('campaign.statusDefeated')
                      : unlocked
                        ? t('campaign.statusReady')
                        : blockedByCfg
                          ? t('campaign.statusConfigLocked')
                          : t('campaign.statusLocked')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Mission Details */}
        <section className="adventure-panel flex flex-col justify-between gap-2.5 rounded-2xl border p-3 sm:col-span-6 tall-landscape:p-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              {enemyCmdDef && getCardArtworkUrl(enemyCmdDef.id) ? (
                <img
                  src={getCardArtworkUrl(enemyCmdDef.id)!}
                  alt={cardName(enemyCmdDef.id, enemyCmdDef.name)}
                  className="h-24 w-20 shrink-0 rounded-lg border border-[#D97706]/60 object-cover"
                />
              ) : (
                <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-lg border border-[#44403C] bg-[#1C1917]">
                  <FactionEmblem faction={chapter.faction} size={36} />
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold text-[#D97706]">{mText.name}</h2>
                <p className="text-xs text-[#D6D3D1]">
                  {t('campaign.enemyLine', {
                    name: enemyCmdDef
                      ? cardName(enemyCmdDef.id, enemyCmdDef.name)
                      : mission.enemyDeck.commanderId,
                    level: mission.enemyDeck.commanderLevel,
                  })}
                </p>
                <p className="mt-1 text-xs text-[#A8A29E]">{mText.summary}</p>
              </div>
            </div>

            {unseenSkills.length > 0 && (
              <div className="rounded-lg border border-[#F59E0B]/70 bg-[#2D1D13]/85 p-2.5 text-xs">
                <p className="font-extrabold text-[#FDE68A]">
                  🦉 {t('tutorial.campaignNewSkillsTitle')}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {unseenSkills.map((skillId) => (
                    <li key={skillId} className="rounded bg-[#1C1410]/85 px-2 py-1">
                      <span className="font-bold text-[#F59E0B]">
                        {getSkillName(skillId, locale)}:
                      </span>{' '}
                      <span className="text-[#F5EBD6]">{skillDescription(skillId)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
              <p className="font-semibold text-[#F5F5F4]">
                {missionCompleted
                  ? t('campaign.repeatRewardTitle')
                  : t('campaign.firstClearRewardTitle')}
              </p>
              {missionCompleted ? (
                <div className="mt-1 space-y-0.5">
                  <p className="text-[#A8A29E]">{t('campaign.repeatRewardDesc')}</p>
                  <p className="font-semibold text-[#FDE68A]">
                    {t('campaign.repeatLimitCounter', {
                      used:
                        save.campaignProgress.dailyRepeatsDate ===
                        new Date().toISOString().slice(0, 10)
                          ? (save.campaignProgress.dailyRepeatsCount ?? 0)
                          : 0,
                      max: CAMPAIGN_DAILY_REPEAT_LIMIT,
                    })}
                  </p>
                </div>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <span className="rounded bg-[#292524] px-2 py-1 text-[#FDE68A]">
                    🪙 +{mission.firstClearReward.gold} Gold
                  </span>
                  <span className="rounded bg-[#292524] px-2 py-1 text-[#DDD6FE]">
                    ✨ +{mission.firstClearReward.sp} SP
                  </span>
                  {cardDropDef && (
                    <span className="rounded bg-[#292524] px-2 py-1 text-[#86EFAC]">
                      🃏 {t('campaign.dropLabel', { name: cardName(cardDropDef.id, cardDropDef.name) })}
                    </span>
                  )}
                  {commanderDropDef && (
                    <span className="rounded bg-[#292524] px-2 py-1 text-[#FBBF24]">
                      🛡{' '}
                      {t('campaign.commanderLabel', {
                        name: cardName(commanderDropDef.id, commanderDropDef.name),
                      })}
                    </span>
                  )}
                </div>
              )}
            </div>

            {unseenSkills.length > 0 && (
              <div className="rounded-lg border border-[#F59E0B]/70 bg-[#2D1D13]/85 p-2.5 text-xs">
                <p className="font-extrabold text-[#FDE68A]">
                  🦉 {t('tutorial.campaignNewSkillsTitle')}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {unseenSkills.map((skillId) => (
                    <li key={skillId} className="rounded bg-[#1C1410]/85 px-2 py-1">
                      <span className="font-bold text-[#F59E0B]">
                        {getSkillName(skillId, locale)}:
                      </span>{' '}
                      <span className="text-[#F5EBD6]">{skillDescription(skillId)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span>
                  {t('campaign.activeDeckLabel')} <strong>{deckName(activeDeck)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('deckbuilder')}
                  className="underline text-[#D97706]"
                >
                  {t('campaign.changeDeck')}
                </button>
              </div>
              {!deckValidation.valid && deckValidation.errors[0] && (
                <p className="mt-1 text-[#FCA5A5]">
                  {t('campaign.deckInvalidNote', {
                    detail: formatValidationError(deckValidation.errors[0], locale),
                  })}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!progression.campaign || !chapterUnlocked || !missionUnlocked || !deckValidation.valid}
            onClick={handleStart}
            className="min-h-[48px] w-full rounded-lg bg-[#D97706] text-base font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
          >
            {missionBlockedByConfig
              ? t('campaign.configLockedBtn')
              : !progression.campaign || !chapterUnlocked
                ? t('campaign.chapterLocked')
                : !missionUnlocked
                ? t('campaign.unlockPrevious')
                : !deckValidation.valid
                  ? t('campaign.activeDeckInvalid')
                  : missionCompleted
                    ? t('campaign.repeatMission')
                    : t('campaign.startMission')}
          </button>
        </section>
      </div>
    </div>
  );
}
