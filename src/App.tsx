import { useEffect, useState } from 'react';
import { RotateOverlay } from '@/components/RotateOverlay';
import { SettingsModal } from '@/components/SettingsModal';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { BattleArena, QuickBattleSetup } from '@/pages/BattleArena';
import { CampaignPage } from '@/pages/CampaignPage';
import { DeckBuilderPage } from '@/pages/DeckBuilderPage';
import { HubPage, type AppView } from '@/pages/HubPage';
import { ShopPage } from '@/pages/ShopPage';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

export function App() {
  const { locale, setLocale, t } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const battlePhase = useBattleStore((s) => s.phase);
  const hasBattleState = useBattleStore((s) => s.state !== null);

  const [view, setView] = useState<AppView>('hub');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t('app.title');
  }, [locale, t]);

  useEffect(() => {
    if (hasBattleState && battlePhase !== 'idle' && view !== 'arena') {
      setView('arena');
    }
  }, [hasBattleState, battlePhase, view]);

  if (view === 'arena' && hasBattleState && battlePhase !== 'idle') {
    return <BattleArena onNavigate={setView} />;
  }

  const nextLocale =
    SUPPORTED_LOCALES[
      (SUPPORTED_LOCALES.findIndex((l) => l.code === locale) + 1) % SUPPORTED_LOCALES.length
    ]?.code ?? 'de';

  const navBtn = (target: AppView, label: string) => (
    <button
      type="button"
      onClick={() => setView(target)}
      className={
        'min-h-[44px] rounded-md px-3 text-xs font-semibold ' +
        (view === target
          ? 'bg-[#D97706] text-[#1C1917]'
          : 'text-[#D6D3D1] hover:bg-[#44403C]/40')
      }
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-[100dvh] bg-[#1C1917] text-[#F5F5F4]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#44403C] bg-[#292524] px-3 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setView('hub')}
            className="min-h-[44px] pr-2 text-base font-extrabold tracking-tight text-[#D97706]"
          >
            {t('app.name')}
          </button>
          {navBtn('hub', t('nav.hub'))}
          {navBtn('campaign', t('nav.campaign'))}
          {navBtn('quick_battle', t('nav.quickBattle'))}
          {navBtn('deckbuilder', t('nav.deckbuilder'))}
          {navBtn('shop', t('nav.shop'))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-md bg-[#1C1917] px-2.5 py-1.5 font-semibold text-[#FDE68A]">
            🪙 {t('common.gold', { amount: save.gold })}
          </span>
          <span className="rounded-md bg-[#1C1917] px-2.5 py-1.5 font-semibold text-[#DDD6FE]">
            ✨ {t('common.sp', { amount: save.sp })}
          </span>
          <button
            type="button"
            onClick={() => setLocale(nextLocale)}
            className="min-h-[44px] min-w-[44px] rounded-md border border-[#57534E] bg-[#1C1917] px-2.5 text-xs font-bold uppercase text-[#F5F5F4]"
            aria-label={t('nav.languageToggleAria', { locale: locale.toUpperCase() })}
            title={t('nav.languageToggleAria', { locale: locale.toUpperCase() })}
          >
            {locale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="min-h-[44px] min-w-[44px] rounded-md border border-[#57534E] bg-[#1C1917] px-2.5 text-xs"
            aria-label={t('nav.settingsAria')}
          >
            ⚙
          </button>
        </div>
      </header>

      <main className="pb-6">
        {view === 'hub' && <HubPage onNavigate={setView} />}
        {view === 'campaign' && <CampaignPage onNavigate={setView} />}
        {view === 'quick_battle' && <QuickBattleSetup onNavigate={setView} />}
        {view === 'deckbuilder' && <DeckBuilderPage onNavigate={setView} />}
        {view === 'shop' && <ShopPage onNavigate={setView} />}
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <RotateOverlay />
    </div>
  );
}
