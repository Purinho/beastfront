import { useState } from 'react';
import { CodexModal } from '@/components/CodexModal';
import { FactionEmblem } from '@/components/FactionEmblem';
import { StoryDialogueModal } from '@/components/StoryDialogueModal';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { WorldMapSvg } from '@/components/WorldMapSvg';
import { getCardArtworkUrl } from '@/data/artworks';
import { getBgeById } from '@/data/bges';
import {
  ALL_CAMPAIGN_MISSIONS,
  CAMPAIGN_CHAPTERS,
  getCampaignConfigStopIndex,
  getChapterStarStats,
  getUnseenMissionSkills,
  isMissionBlockedByConfig,
  isMissionUnlocked,
  MAIN_CAMPAIGN_MISSIONS,
  type CampaignMission,
  type RegionChestReward,
} from '@/data/campaign';
import { CODEX_ENTRIES } from '@/data/campaignStory';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { CAMPAIGN_DAILY_REPEAT_LIMIT } from '@/data/economy';
import { getProgressionUnlocks, isCampaignChapterUnlocked } from '@/data/progression';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { areAllEnabledSkillsSeen } from '@/data/tutorial';
import { createRegistry } from '@/engine/skills/registry';
import type { AiDifficulty } from '@/engine/types';
import { validateDeck } from '@/engine/validation';
import { formatValidationError, getSkillName } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import type { RegionChestClaimResult } from '@/store/saveSchema';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

export function CampaignPage({ onNavigate }: Props) {
  const {
    locale,
    t,
    cardName,
    chapterText,
    missionText,
    deckName,
    skillDescription,
    bgeText,
    storyText,
  } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const completeTutorialStep = usePlayerStore((s) => s.completeTutorialStep);
  const claimRegionChest = usePlayerStore((s) => s.claimRegionChest);
  const startMatch = useBattleStore((s) => s.startMatch);

  const diffLabel = (d: AiDifficulty): string => t(`difficulty.${d}`);

  const completed = save.campaignProgress.completedMissionIds;
  const progression = getProgressionUnlocks(save);
  const configStopIndex = getCampaignConfigStopIndex(ACTIVE_RELEASE_CONFIG);
  const allowedMain = MAIN_CAMPAIGN_MISSIONS.slice(0, configStopIndex);
  const allowedAll = ALL_CAMPAIGN_MISSIONS.filter(
    (m) => !isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG)
  );
  const completedInAllowed = allowedAll.filter((m) => completed.includes(m.id)).length;
  const totalEarnedStars = Object.values(save.missionStars).reduce((a, b) => a + b, 0);

  const defaultMission: CampaignMission =
    allowedAll.find(
      (m) => !completed.includes(m.id) && isMissionUnlocked(m.id, completed, ACTIVE_RELEASE_CONFIG)
    ) ??
    allowedMain[0] ??
    ALL_CAMPAIGN_MISSIONS[0]!;

  const [selectedChapterId, setSelectedChapterId] = useState(defaultMission.chapterId);
  const [selectedMissionId, setSelectedMissionId] = useState(defaultMission.id);
  const [codexOpen, setCodexOpen] = useState(false);
  const [dialogueMission, setDialogueMission] = useState<CampaignMission | null>(null);
  const [dialogueMode, setDialogueMode] = useState<'launch' | 'replay'>('launch');
  const [chestPreview, setChestPreview] = useState<RegionChestReward | null>(null);
  const [chestResult, setChestResult] = useState<RegionChestClaimResult | null>(null);

  const chapter =
    CAMPAIGN_CHAPTERS.find((c) => c.id === selectedChapterId) ?? CAMPAIGN_CHAPTERS[0]!;
  const mission =
    chapter.missions.find((m) => m.id === selectedMissionId) ?? chapter.missions[0]!;

  const activeDeck = save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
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
  const isPuzzle = mission.nodeKind === 'puzzle' && Boolean(mission.puzzle);
  const canStartWithDeck = isPuzzle || deckValidation.valid;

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
  const chapterStars = getChapterStarStats(chapter, save.missionStars);
  const missionBge = mission.bgeId ? getBgeById(mission.bgeId) : undefined;
  const missionStarCount = save.missionStars[mission.id] ?? 0;

  const launchMissionBattle = (target: CampaignMission): void => {
    if (isTutorialStep4) {
      completeTutorialStep(4);
    }
    const targetIsPuzzle = target.nodeKind === 'puzzle' && Boolean(target.puzzle);
    const pDeck = targetIsPuzzle && target.puzzle ? target.puzzle.playerDeck : activeDeck;
    startMatch(
      {
        playerDeckId: pDeck.id,
        enemyDeckId: target.enemyDeck.id,
        difficulty: target.difficulty,
        mode: target.mode,
        bgeId: target.bgeId ?? null,
        matchType: targetIsPuzzle ? 'puzzle' : 'campaign',
        missionId: target.id,
        puzzleConfig: target.puzzle ?? null,
        bossConfig: target.boss ?? null,
      },
      pDeck,
      target.enemyDeck
    );
    onNavigate('arena');
  };

  const handleStart = (): void => {
    if (!chapterUnlocked || !missionUnlocked || !canStartWithDeck) return;
    if (
      !missionCompleted &&
      mission.story.preDialogue &&
      mission.story.preDialogue.length > 0
    ) {
      setDialogueMode('launch');
      setDialogueMission(mission);
      return;
    }
    launchMissionBattle(mission);
  };

  const handleOpenChest = (chest: RegionChestReward): void => {
    setChestResult(null);
    setChestPreview(chest);
  };

  const handleClaimChest = (): void => {
    if (!chestPreview) return;
    const res = claimRegionChest(chapter.id, chestPreview.starThreshold);
    if (res.ok) {
      setChestResult(res.result);
    }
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

      {/* Top Campaign Banner + Codex Button */}
      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
        <div>
          <h1 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">
            🗺️ {t('campaign.title')}
          </h1>
          <p className="text-[11px] text-[#D6D3D1] tall-landscape:text-xs">
            {t('campaign.progress', { wave: ACTIVE_RELEASE_CONFIG.activeWave })}{' '}
            <strong className="text-[#F5F5F4]">
              {completedInAllowed} / {allowedAll.length}
            </strong>{' '}
            {t('campaign.missionsCompleted')} ·{' '}
            <strong className="text-[#FACC15]">★ {totalEarnedStars}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            className="min-h-[36px] rounded-lg border border-[#F59E0B]/70 bg-[#1C1410] px-3 text-xs font-extrabold text-[#FDE68A] hover:bg-[#3A261A]"
          >
            📖 {t('codex.button', { unlocked: save.unlockedCodexIds.length, total: CODEX_ENTRIES.length })}
          </button>
          {allowedAll.length < ALL_CAMPAIGN_MISSIONS.length && (
            <span className="rounded-lg border border-[#F59E0B]/50 bg-[#1C1410] px-2.5 py-1 text-[11px] font-semibold text-[#FDE68A]">
              {t('campaign.configStopNotice')}
            </span>
          )}
        </div>
      </div>

      {/* Region Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {CAMPAIGN_CHAPTERS.map((ch) => {
          const lockedByConfig = ch.missions.every((m) =>
            isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG)
          );
          const unlockedByProgress = isCampaignChapterUnlocked(ch.id, save, ACTIVE_RELEASE_CONFIG);
          const locked = lockedByConfig || !unlockedByProgress;
          const chStats = getChapterStarStats(ch, save.missionStars);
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
              <span className="text-[10px] opacity-85">
                {locked ? '🔒' : `★ ${chStats.earned}/${chStats.maxMain}`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-2.5 lg:grid-cols-12">
        {/* World Map SVG */}
        <section className="space-y-2 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#D6D3D1]">
            <span>{chText.subtitle}</span>
            <span className="font-bold text-[#FACC15]">
              {t('campaign.regionStars', { earned: chapterStars.earned, max: chapterStars.maxTotal })}
            </span>
          </div>
          <WorldMapSvg
            chapter={chapter}
            selectedMissionId={mission.id}
            completedMissionIds={completed}
            missionStars={save.missionStars}
            claimedChests={save.claimedRegionChests}
            earnedStars={chapterStars.earned}
            isMissionUnlockedFn={(id) => isMissionUnlocked(id, completed, ACTIVE_RELEASE_CONFIG)}
            isMissionBlockedByConfigFn={(id) => isMissionBlockedByConfig(id, ACTIVE_RELEASE_CONFIG)}
            onSelectMission={(id) => setSelectedMissionId(id)}
            onClaimChest={handleOpenChest}
          />
        </section>

        {/* Selected Mission Details */}
        <section className="adventure-panel flex flex-col justify-between gap-2.5 rounded-2xl border p-3 lg:col-span-5">
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              {enemyCmdDef && getCardArtworkUrl(enemyCmdDef.id) ? (
                <img
                  src={getCardArtworkUrl(enemyCmdDef.id)!}
                  alt={cardName(enemyCmdDef.id, enemyCmdDef.name)}
                  className="h-20 w-16 shrink-0 rounded-lg border border-[#D97706]/60 object-cover"
                />
              ) : (
                <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-[#44403C] bg-[#1C1917]">
                  <FactionEmblem faction={chapter.faction} size={30} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-base font-extrabold text-[#FDE68A]">{mText.name}</h2>
                  {mission.isBoss && (
                    <span className="rounded bg-[#7F1D1D] px-1.5 py-0.5 text-[10px] font-bold text-[#FCA5A5]">
                      {t('campaign.bossBadge')}
                    </span>
                  )}
                  {isPuzzle && (
                    <span className="rounded bg-[#0C4A6E] px-1.5 py-0.5 text-[10px] font-bold text-[#BAE6FD]">
                      🧩 {t('campaign.puzzleBadge')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#D6D3D1]">
                  {t('campaign.enemyLine', {
                    name: enemyCmdDef
                      ? cardName(enemyCmdDef.id, enemyCmdDef.name)
                      : mission.enemyDeck.commanderId,
                    level: mission.enemyDeck.commanderLevel,
                  })}
                  {' · '}
                  {mission.mode === 'surge' ? t('mode.surge') : t('mode.standard')} ·{' '}
                  {diffLabel(mission.difficulty)}
                </p>
                {missionStarCount > 0 && (
                  <p className="text-xs tracking-wider text-[#FACC15]">
                    {'★'.repeat(missionStarCount)}
                    <span className="text-[#57534E]">{'★'.repeat(3 - missionStarCount)}</span>
                  </p>
                )}
              </div>
            </div>

            {/* 1-Sentence Story Briefing */}
            <p className="rounded-lg border border-[#7C5832]/60 bg-[#1C1410]/90 p-2 text-xs italic leading-relaxed text-[#F5EBD6]">
              „{storyText(mission.story.briefingTextKey)}“
            </p>

            {/* Regional Weather Banner */}
            {missionBge && (
              <div className="rounded-lg border border-[#38BDF8]/50 bg-[#0C4A6E]/30 px-2.5 py-1.5 text-xs text-[#E0F2FE]">
                <strong>🌪️ {bgeText(missionBge.id, missionBge.name).name}:</strong>{' '}
                <span>{bgeText(missionBge.id, missionBge.name).desc}</span>
              </div>
            )}

            {/* 3-Star Conditions */}
            <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-2 text-[11px] text-[#D6D3D1]">
              <p className="mb-1 font-bold text-[#FACC15]">★ {t('campaign.starGoalsTitle')}</p>
              <p>★ {t('campaign.star1Goal')}</p>
              <p>
                ★★{' '}
                {isPuzzle && mission.puzzle
                  ? t('campaign.star2PuzzleGoal', { max: mission.puzzle.maxTurnsToWin })
                  : t('campaign.star2HpGoal')}
              </p>
              <p>
                ★★★{' '}
                {mission.star3Challenge.type === 'no_losses'
                  ? t('campaign.star3NoLossGoal')
                  : t('campaign.star3TurnsGoal', { max: mission.star3Challenge.maxTurns ?? 8 })}
              </p>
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

            {/* Rewards */}
            <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-2.5 text-xs">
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
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="rounded bg-[#292524] px-2 py-0.5 text-[#FDE68A]">
                    🪙 +{mission.firstClearReward.gold} Gold
                  </span>
                  <span className="rounded bg-[#292524] px-2 py-0.5 text-[#DDD6FE]">
                    ✨ +{mission.firstClearReward.sp} SP
                  </span>
                  {cardDropDef && (
                    <span className="rounded bg-[#292524] px-2 py-0.5 text-[#86EFAC]">
                      🃏 {t('campaign.dropLabel', { name: cardName(cardDropDef.id, cardDropDef.name) })}
                    </span>
                  )}
                  {commanderDropDef && (
                    <span className="rounded bg-[#292524] px-2 py-0.5 text-[#FBBF24]">
                      🛡{' '}
                      {t('campaign.commanderLabel', {
                        name: cardName(commanderDropDef.id, commanderDropDef.name),
                      })}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Active Deck / Preset Puzzle Deck */}
            <div className="rounded-lg border border-[#44403C] bg-[#1C1917] p-2.5 text-xs">
              {isPuzzle ? (
                <p className="font-semibold text-[#BAE6FD]">
                  🧩 {t('campaign.puzzlePresetDeckNotice')}
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      {t('campaign.activeDeckLabel')} <strong>{deckName(activeDeck)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('deckbuilder')}
                      className="text-[#D97706] underline"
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
                </>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            {missionCompleted && mission.story.preDialogue && mission.story.preDialogue.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDialogueMode('replay');
                  setDialogueMission(mission);
                }}
                className="min-h-[46px] rounded-lg border border-[#7C5832] bg-[#1C1410] px-3 text-xs font-bold text-[#FDE68A]"
              >
                💬 {t('story.replayStory')}
              </button>
            )}
            <button
              type="button"
              disabled={!progression.campaign || !chapterUnlocked || !missionUnlocked || !canStartWithDeck}
              onClick={handleStart}
              className="min-h-[46px] flex-1 rounded-lg bg-[#D97706] px-4 text-sm font-extrabold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
            >
              {missionBlockedByConfig
                ? t('campaign.configLockedBtn')
                : !progression.campaign || !chapterUnlocked
                  ? t('campaign.chapterLocked')
                  : !missionUnlocked
                    ? t('campaign.unlockPrevious')
                    : !canStartWithDeck
                      ? t('campaign.activeDeckInvalid')
                      : missionCompleted
                        ? t('campaign.repeatMission')
                        : t('campaign.startMission')}
            </button>
          </div>
        </section>
      </div>

      {/* Story Dialogue Modal */}
      {dialogueMission?.story.preDialogue && (
        <StoryDialogueModal
          title={missionText(dialogueMission).name}
          lines={dialogueMission.story.preDialogue}
          finishLabel={
            dialogueMode === 'launch' ? t('campaign.startMission') : t('common.close')
          }
          onFinish={() => {
            const target = dialogueMission;
            const mode = dialogueMode;
            setDialogueMission(null);
            if (mode === 'launch') launchMissionBattle(target);
          }}
          onSkip={() => {
            const target = dialogueMission;
            const mode = dialogueMode;
            setDialogueMission(null);
            if (mode === 'launch') launchMissionBattle(target);
          }}
        />
      )}

      {/* Region Chest Modal */}
      {chestPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <div className="adventure-panel w-full max-w-md space-y-3 rounded-2xl border-2 border-[#F59E0B] p-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#FDE68A]">
                🧰 {t('campaign.chestTitle', { stars: chestPreview.starThreshold })}
              </h3>
              <button
                type="button"
                onClick={() => setChestPreview(null)}
                className="rounded border border-[#7C5832] px-2 py-1 text-[11px] font-bold"
              >
                ✕
              </button>
            </div>
            {chestResult ? (
              <div className="space-y-2 rounded-xl border border-[#22C55E]/70 bg-[#14532D]/30 p-3">
                <p className="font-extrabold text-[#86EFAC]">{t('campaign.chestClaimedSuccess')}</p>
                <p className="font-bold text-[#FDE68A]">
                  🪙 +{chestResult.gold} Gold · ✨ +{chestResult.sp + chestResult.autoSalvagedSp} SP
                </p>
                {chestResult.guaranteedCard && (
                  <p className="text-[#86EFAC]">
                    🃏 {cardName(chestResult.guaranteedCard.id, chestResult.guaranteedCard.name)}
                  </p>
                )}
                {chestResult.boosterCards.length > 0 && (
                  <p className="text-[#F5EBD6]">
                    {t('campaign.chestBoosterCards', {
                      cards: chestResult.boosterCards
                        .map((c) => cardName(c.id, c.name))
                        .join(', '),
                    })}
                  </p>
                )}
                {chestResult.unlockedAvatarId && (
                  <p className="font-bold text-[#FBBF24]">
                    🐾 {t('campaign.chestAvatarUnlocked')}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-1 rounded-xl border border-[#7C5832] bg-[#1C1410] p-3">
                  <p className="font-bold text-[#FDE68A]">
                    🪙 +{chestPreview.gold} Gold · ✨ +{chestPreview.sp} SP
                  </p>
                  <p className="text-[#D6D3D1]">
                    📦 {chestPreview.boosterCount}×{' '}
                    {chestPreview.boosterType === 'faction'
                      ? t('campaign.chestFactionBooster')
                      : t('campaign.chestStandardBooster')}
                  </p>
                  {CARD_CATALOG_BY_ID[chestPreview.guaranteedCardId] && (
                    <p className="text-[#86EFAC]">
                      🃏{' '}
                      {cardName(
                        chestPreview.guaranteedCardId,
                        CARD_CATALOG_BY_ID[chestPreview.guaranteedCardId]!.name
                      )}
                    </p>
                  )}
                  {chestPreview.unlockAvatarId && (
                    <p className="text-[#FBBF24]">🐾 {t('campaign.chestIncludesAvatar')}</p>
                  )}
                </div>
                {save.claimedRegionChests.includes(chestPreview.id) ? (
                  <p className="text-center font-bold text-[#86EFAC]">
                    ✅ {t('campaign.chestAlreadyClaimed')}
                  </p>
                ) : chapterStars.earned >= chestPreview.starThreshold ? (
                  <button
                    type="button"
                    onClick={handleClaimChest}
                    className="min-h-[42px] w-full rounded-xl bg-[#D97706] text-sm font-extrabold text-[#1C1917]"
                  >
                    {t('campaign.chestClaimBtn')}
                  </button>
                ) : (
                  <p className="text-center font-semibold text-[#FCA5A5]">
                    {t('campaign.chestNeedMoreStars', {
                      missing: chestPreview.starThreshold - chapterStars.earned,
                    })}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Travel Journal / Codex Modal */}
      <CodexModal
        open={codexOpen}
        unlockedCodexIds={save.unlockedCodexIds}
        onClose={() => setCodexOpen(false)}
      />
    </div>
  );
}
