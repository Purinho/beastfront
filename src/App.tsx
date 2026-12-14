import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { RotateOverlay } from '@/components/RotateOverlay';
import { SettingsModal } from '@/components/SettingsModal';
import { TopStatusBar } from '@/components/TopStatusBar';
import { useI18n } from '@/i18n/useI18n';
import { ArenaPage } from '@/pages/ArenaPage';
import { BattleArena, QuickBattleSetup } from '@/pages/BattleArena';
import { CampaignPage } from '@/pages/CampaignPage';
import { DeckBuilderPage } from '@/pages/DeckBuilderPage';
import { HubPage, type AppView } from '@/pages/HubPage';
import { ShopPage } from '@/pages/ShopPage';
import { WelcomePage } from '@/pages/WelcomePage';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { getProgressionUnlocks } from '@/data/progression';

export function App() {
  const { locale, t } = useI18n();
  const battlePhase = useBattleStore((s) => s.phase);
  const hasBattleState = useBattleStore((s) => s.state !== null);
  const tutorial = usePlayerStore((s) => s.save.tutorial);
  const completedMissionCount = usePlayerStore(
    (s) => s.save.campaignProgress.completedMissionIds.length
  );

  const [view, setView] = useState<AppView>(() => {
    const initialSave = usePlayerStore.getState().save;
    if (
      initialSave.tutorial.completedStep >= 4 ||
      initialSave.tutorial.skipped ||
      initialSave.campaignProgress.completedMissionIds.length > 0
    ) {
      return 'hub';
    }
    if (initialSave.tutorial.started) {
      return initialSave.tutorial.completedStep === 0 ? 'arena' : 'hub';
    }
    return 'welcome';
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lockedNotice, setLockedNotice] = useState(false);
  const navigate = (nextView: AppView): void => {
    const currentSave = usePlayerStore.getState().save;
    const unlocks = getProgressionUnlocks(currentSave);
    const allowed =
      nextView === 'welcome' ||
      nextView === 'arena' ||
      (nextView === 'hub' && unlocks.hub) ||
      (nextView === 'campaign' && unlocks.campaign) ||
      (nextView === 'deckbuilder' && unlocks.deckbuilder) ||
      (nextView === 'quick_battle' && unlocks.quickBattle) ||
      (nextView === 'shop' && unlocks.shop) ||
      (nextView === 'pvp_arena' && unlocks.pvpArena);
    if (!allowed) {
      setLockedNotice(true);
      return;
    }
    setLockedNotice(false);
    setView(nextView);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t('app.title');
  }, [locale, t]);

  useEffect(() => {
    if (hasBattleState && battlePhase !== 'idle' && view !== 'arena') {
      setView('arena');
    }
  }, [hasBattleState, battlePhase, view]);

  useEffect(() => {
    const finished =
      tutorial.completedStep >= 4 || tutorial.skipped || completedMissionCount > 0;
    if (finished && view === 'welcome') {
      setView('hub');
      return;
    }
    if (!finished && tutorial.started && tutorial.completedStep === 0) {
      if (!hasBattleState || battlePhase === 'idle') {
        useBattleStore.getState().startTutorialDemoMatch();
      }
      if (view !== 'arena') setView('arena');
      return;
    }
    if (!finished && tutorial.started && tutorial.completedStep >= 1 && view === 'welcome') {
      setView('hub');
      return;
    }
    if (!finished && !tutorial.started && view !== 'welcome') {
      setView('welcome');
    }
  }, [tutorial, completedMissionCount, view, hasBattleState, battlePhase]);

  if (view === 'welcome') {
    return (
      <MotionConfig reducedMotion="user">
        <WelcomePage onStart={() => navigate('arena')} onSkip={() => navigate('hub')} />
      </MotionConfig>
    );
  }

  if (view === 'arena' && hasBattleState && battlePhase !== 'idle') {
    return (
      <MotionConfig reducedMotion="user">
        <BattleArena onNavigate={navigate} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#1C1410] text-[#F5F5F4]">
        <TopStatusBar
          view={view}
          onNavigate={navigate}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main
          className={
            'min-h-0 flex-1 overflow-x-clip ' +
            (view === 'hub' || view === 'deckbuilder' || view === 'shop'
              ? 'overflow-hidden'
              : 'overflow-y-auto')
          }
        >
          {view === 'hub' && <HubPage onNavigate={navigate} />}
          {view === 'campaign' && <CampaignPage onNavigate={navigate} />}
          {view === 'pvp_arena' && <ArenaPage onNavigate={navigate} />}
          {view === 'quick_battle' && <QuickBattleSetup onNavigate={navigate} />}
          {view === 'deckbuilder' && <DeckBuilderPage onNavigate={navigate} />}
          {view === 'shop' && <ShopPage onNavigate={navigate} />}
        </main>

        {lockedNotice && (
          <div className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[#F59E0B]/70 bg-[#231812] px-4 py-2 text-xs font-bold text-[#FDE68A] shadow-xl">
            <span>{t('progression.lockedNotice')}</span>
            <button type="button" onClick={() => setLockedNotice(false)} aria-label={t('common.close')}>
              ✕
            </button>
          </div>
        )}
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <RotateOverlay />
      </div>
    </MotionConfig>
  );
}
