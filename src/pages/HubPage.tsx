import { useState } from 'react';
import { CampSceneSvg } from '@/components/CampSceneSvg';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { ALL_CAMPAIGN_MISSIONS, isMissionBlockedByConfig } from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { getProgressionUnlocks } from '@/data/progression';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { calculateDeckPower } from '@/engine/deckPower';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { useI18n } from '@/i18n/useI18n';
import { useArenaStore } from '@/store/useArenaStore';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

export type AppView =
  | 'welcome'
  | 'hub'
  | 'quick_battle'
  | 'campaign'
  | 'tower'
  | 'pvp_arena'
  | 'arena'
  | 'deckbuilder'
  | 'shop';

const registry = createRegistry();

const TIP_KEYS = [
  'hub.uhuTip1',
  'hub.uhuTip2',
  'hub.uhuTip3',
  'hub.uhuTip4',
] as const;

interface Props {
  onNavigate(view: AppView): void;
}

export function HubPage({ onNavigate }: Props) {
  const { t } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const savedMatch = useBattleStore((s) => s.savedMatch);
  const arenaRating = useArenaStore((s) => s.arena.rating);
  const resumeSaved = useBattleStore((s) => s.resumeSaved);
  const discardSaved = useBattleStore((s) => s.discardSaved);
  const endTutorial = usePlayerStore((s) => s.endTutorial);

  const [tipOpen, setTipOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [confirmEndTutorial, setConfirmEndTutorial] = useState(false);

  const activeDeck =
    save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
  const validation = validateDeck(
    activeDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );
  const deckPower = calculateDeckPower(activeDeck, CARD_CATALOG_BY_ID).total;

  const handleResume = (): void => {
    resumeSaved();
    onNavigate('arena');
  };

  const activeWaveTotal = ALL_CAMPAIGN_MISSIONS.filter(
    (m) => !isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG)
  ).length;
  const activeWaveDone = ALL_CAMPAIGN_MISSIONS.filter(
    (m) =>
      !isMissionBlockedByConfig(m.id, ACTIVE_RELEASE_CONFIG) &&
      save.campaignProgress.completedMissionIds.includes(m.id)
  ).length;

  const unlocks = getProgressionUnlocks(save);
  const tutorialActive = !save.tutorial.skipped && save.tutorial.completedStep < 4;
  const highlightTarget: 'shop' | 'forge' | 'campaign' | null = !tutorialActive
    ? null
    : save.tutorial.completedStep === 1
      ? 'shop'
      : save.tutorial.completedStep === 2
        ? 'forge'
        : save.tutorial.completedStep === 3
          ? 'campaign'
          : null;

  const packAvailable = save.gold >= 100 || (tutorialActive && save.tutorial.completedStep === 1);
  const epicLeft = Math.max(1, 8 - save.pity.packsSinceEpicOrHigher);
  const tipKey = TIP_KEYS[tipIndex % TIP_KEYS.length]!;

  return (
    <div className="safe-frame relative h-full w-full overflow-hidden bg-[#1B120C]">
      {highlightTarget && (
        <div className="absolute inset-x-0 top-0 z-30">
          <TutorialBanner
            stepLabel={t('tutorial.stepCounter', {
              current: save.tutorial.completedStep + 1,
              total: 4,
            })}
            message={
              highlightTarget === 'shop'
                ? t('tutorial.hubShopHint')
                : highlightTarget === 'forge'
                  ? t('tutorial.hubForgeHint')
                  : t('tutorial.hubCampaignHint')
            }
            actionLabel={
              highlightTarget === 'shop'
                ? t('tutorial.hubGoShop')
                : highlightTarget === 'forge'
                  ? t('tutorial.hubGoForge')
                  : t('tutorial.hubGoCampaign')
            }
            onAction={() =>
              onNavigate(
                highlightTarget === 'shop'
                  ? 'shop'
                  : highlightTarget === 'forge'
                    ? 'deckbuilder'
                    : 'campaign'
              )
            }
          />
        </div>
      )}

      {/* Unified Grounded SVG Camp World */}
      <CampSceneSvg
        campaignTitle={t('hub.signCampaign')}
        campaignBadge={`★ ${activeWaveDone}/${activeWaveTotal}`}
        campaignLocked={!unlocks.campaign}
        arenaTitle={t('hub.signArena')}
        arenaBadge={t('hub.pvpRatingBadge', { rating: arenaRating })}
        arenaLocked={!unlocks.pvpArena}
        forgeTitle={t('hub.signForge')}
        forgeBadge={`${activeDeck.cards.length}/10 · ⚔${deckPower}`}
        forgeValid={validation.valid}
        forgeLocked={!unlocks.deckbuilder}
        trainingTitle={t('hub.trainingTitle')}
        trainingLocked={!unlocks.quickBattle}
        shopTitle={t('hub.signShop')}
        shopBadge={
          tutorialActive && save.tutorial.completedStep === 1
            ? t('tutorial.freePackBadge')
            : packAvailable
              ? t('hub.packReady')
              : t('hub.pityShort', { epic: epicLeft })
        }
        shopReady={packAvailable}
        shopLocked={!unlocks.shop}
        towerTitle={t('hub.signTower')}
        towerBadge={
          save.towerProgress.activeRun
            ? t('tower.floorLabel', { floor: save.towerProgress.activeRun.currentFloor })
            : t('tower.bestShort', { floor: save.towerProgress.highestFloor })
        }
        towerLocked={!unlocks.tower}
        highlightTarget={highlightTarget}
        uhuAriaLabel={t('hub.uhuNextTip')}
        onNavigateCampaign={() => onNavigate('campaign')}
        onNavigateArena={() => onNavigate('pvp_arena')}
        onNavigateForge={() => onNavigate('deckbuilder')}
        onNavigateTraining={() => onNavigate('quick_battle')}
        onNavigateShop={() => onNavigate('shop')}
        onNavigateTower={() => onNavigate('tower')}
        onToggleTip={() => {
          if (!tipOpen) setTipOpen(true);
          else setTipIndex((i) => i + 1);
        }}
      />

      {/* Resume Match Floating Banner */}
      {savedMatch && (
        <div className="adventure-panel absolute left-1/2 top-2 z-30 flex w-[92%] max-w-xl -translate-x-1/2 items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs shadow-xl">
          <p className="truncate font-bold text-[#FDE68A]">{t('hub.savedMatchTitle')}</p>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={handleResume}
              className="min-h-[32px] rounded-lg bg-[#D97706] px-3 text-xs font-extrabold text-[#1C1917]"
            >
              {t('hub.resumeMatch')}
            </button>
            <button
              type="button"
              onClick={discardSaved}
              className="min-h-[32px] rounded-lg border border-[#DC2626]/70 bg-[#450A0A]/75 px-2.5 text-xs font-semibold text-[#FCA5A5]"
            >
              {t('hub.surrenderMatch')}
            </button>
          </div>
        </div>
      )}

      {/* Professor Uhu Speech Bubble (shown only when tapped) */}
      {tipOpen && (
        <div className="adventure-panel absolute left-1/2 top-1/2 z-30 w-64 -translate-x-1/2 -translate-y-[120%] rounded-xl border-2 p-2.5 text-xs shadow-2xl">
          <div className="mb-1 flex items-center justify-between gap-2">
            <strong className="text-[#FBBF24]">Prof. Uhu</strong>
            <button
              type="button"
              onClick={() => setTipOpen(false)}
              className="rounded px-1.5 text-[11px] text-[#D6D3D1] hover:text-[#FDE68A]"
              aria-label={t('common.close')}
            >
              ✕
            </button>
          </div>
          <p className="leading-snug text-[#F5EBD6]">{t(tipKey)}</p>
          <button
            type="button"
            onClick={() => setTipIndex((i) => i + 1)}
            className="mt-1.5 text-[10px] font-bold text-[#F59E0B] underline"
          >
            {t('hub.uhuNextTip')}
          </button>
        </div>
      )}

      {/* End Tutorial Floating Button in Hub (when active without top banner) */}
      {!save.tutorial.skipped && !highlightTarget && (
        <div className="safe-frame pointer-events-auto absolute bottom-2 left-2 z-30">
          {!confirmEndTutorial ? (
            <button
              type="button"
              onClick={() => setConfirmEndTutorial(true)}
              className="min-h-[32px] rounded-lg border border-[#7C5832] bg-[#1C1410]/90 px-2.5 text-[11px] font-semibold text-[#D6D3D1] shadow-lg hover:border-[#F59E0B] hover:text-[#FDE68A]"
            >
              {t('tutorial.endBtn')}
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#DC2626]/70 bg-[#450A0A]/90 px-2.5 py-1 text-[11px] shadow-lg">
              <span className="font-semibold text-[#FCA5A5]">{t('tutorial.endConfirmQuestion')}</span>
              <button
                type="button"
                onClick={() => {
                  endTutorial();
                  setConfirmEndTutorial(false);
                }}
                className="min-h-[26px] rounded bg-[#DC2626] px-2 font-extrabold text-white"
              >
                {t('tutorial.endConfirmYes')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmEndTutorial(false)}
                className="min-h-[26px] rounded border border-[#7C5832] bg-[#1C1410] px-2 font-bold text-[#F5EBD6]"
              >
                {t('tutorial.endConfirmNo')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
