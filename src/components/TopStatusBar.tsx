import { useEffect, useState } from 'react';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { calculateDeckPower } from '@/engine/deckPower';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import type { AppView } from '@/pages/HubPage';
import { usePlayerStore } from '@/store/usePlayerStore';
import { FactionEmblem } from './FactionEmblem';

const registry = createRegistry();

interface Props {
  view: AppView;
  onNavigate(view: AppView): void;
  onOpenSettings(): void;
}

const VIEW_TITLE_KEYS: Readonly<
  Record<Exclude<AppView, 'hub' | 'arena' | 'welcome'>, string>
> = {
  campaign: 'nav.campaign',
  tower: 'nav.tower',
  pvp_arena: 'nav.arena',
  quick_battle: 'nav.quickBattle',
  deckbuilder: 'nav.deckbuilder',
  shop: 'nav.shop',
};

export function TopStatusBar({ view, onNavigate, onOpenSettings }: Props) {
  const { locale, setLocale, t, deckName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const dismissPwaHint = usePlayerStore((s) => s.dismissPwaHint);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [showPwaBanner, setShowPwaBanner] = useState(false);

  useEffect(() => {
    const onFsChange = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (save.pwaHintDismissed) {
      setShowPwaBanner(false);
      return;
    }
    const isTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    const isStandalone =
      typeof window !== 'undefined' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as { standalone?: boolean }).standalone === true);
    setShowPwaBanner(isTouch && !isStandalone && view === 'hub');
  }, [save.pwaHintDismissed, view]);

  const toggleFullscreen = async (): Promise<void> => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      /* ignore fullscreen permission rejections (e.g. iOS Safari) */
    }
  };

  const nextLocale =
    SUPPORTED_LOCALES[
      (SUPPORTED_LOCALES.findIndex((l) => l.code === locale) + 1) % SUPPORTED_LOCALES.length
    ]?.code ?? 'de';

  const activeDeck = save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
  const deckPower = calculateDeckPower(activeDeck, CARD_CATALOG_BY_ID).total;
  const deckValid = validateDeck(
    activeDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  ).valid;
  const avatarCard = CARD_CATALOG_BY_ID[save.profile.avatarId];
  const avatarUrl = getCardArtworkUrl(save.profile.avatarId);

  return (
    <>
      <header className="safe-frame relative z-30 flex h-[38px] tall-landscape:h-[44px] shrink-0 items-center justify-between gap-2 border-b border-[#7C5832] bg-gradient-to-b from-[#3A261A] to-[#231812] px-2.5 shadow-md sm:px-4">
        {/* Left: Avatar + Name (Hub) OR Back to Camp (Sub-screens) */}
        <div className="flex min-w-0 items-center gap-2">
          {view === 'hub' ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F59E0B] bg-[#1C1410]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={save.profile.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FactionEmblem faction={avatarCard?.faction ?? 'ironburrow'} size={16} />
                )}
              </div>
              <span className="max-w-[110px] truncate text-xs font-extrabold text-[#FDE68A] sm:max-w-[180px] sm:text-sm">
                {save.profile.displayName}
              </span>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('hub')}
                className="flex min-h-[32px] tall-landscape:min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#D97706]/70 bg-[#1C1410]/85 px-2.5 text-xs font-bold text-[#FDE68A] transition hover:bg-[#D97706] hover:text-[#1C1917]"
              >
                <span aria-hidden>←</span>
                <span>{t('shell.backToCamp')}</span>
              </button>
              {view !== 'arena' && view !== 'welcome' && (
                <span className="truncate text-xs font-extrabold tracking-wide text-[#F5EBD6] sm:text-sm">
                  {t(VIEW_TITLE_KEYS[view] as Parameters<typeof t>[0])}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Center/Right: Resources, Active Deck Badge (Hub), Fullscreen, Locale, Settings */}
        <div className="flex shrink-0 items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
          {view === 'hub' && (
            <button
              type="button"
              onClick={() => onNavigate('deckbuilder')}
              className={
                'hidden min-h-[30px] items-center gap-1.5 rounded-md border px-2 font-bold sm:flex ' +
                (deckValid
                  ? 'border-[#16A34A]/60 bg-[#14532D]/45 text-[#86EFAC]'
                  : 'border-[#DC2626]/70 bg-[#7F1D1D]/55 text-[#FCA5A5]')
              }
              title={deckName(activeDeck)}
            >
              <span className="max-w-[120px] truncate">{deckName(activeDeck)}</span>
              <span className="text-[#FDE68A]">⚔{deckPower}</span>
            </button>
          )}

          <span className="flex min-h-[30px] items-center gap-1 rounded-md border border-[#7C5832]/70 bg-[#1C1410]/90 px-2 font-bold text-[#FDE68A]">
            <span aria-hidden>🪙</span>
            <span>{save.gold}</span>
          </span>
          <span className="flex min-h-[30px] items-center gap-1 rounded-md border border-[#7C5832]/70 bg-[#1C1410]/90 px-2 font-bold text-[#DDD6FE]">
            <span aria-hidden>✨</span>
            <span>{save.sp}</span>
          </span>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex min-h-[32px] min-w-[32px] tall-landscape:min-h-[36px] tall-landscape:min-w-[36px] items-center justify-center rounded-md border border-[#7C5832] bg-[#1C1410]/90 text-xs font-bold text-[#FDE68A]"
            aria-label={isFullscreen ? t('shell.exitFullscreen') : t('shell.enterFullscreen')}
            title={isFullscreen ? t('shell.exitFullscreen') : t('shell.enterFullscreen')}
          >
            {isFullscreen ? '⤢' : '⛶'}
          </button>

          <button
            type="button"
            onClick={() => setLocale(nextLocale)}
            className="flex min-h-[32px] min-w-[32px] tall-landscape:min-h-[36px] tall-landscape:min-w-[36px] items-center justify-center rounded-md border border-[#7C5832] bg-[#1C1410]/90 px-1.5 text-[11px] font-extrabold uppercase text-[#F5F5F4]"
            aria-label={t('nav.languageToggleAria', { locale: locale.toUpperCase() })}
            title={t('nav.languageToggleAria', { locale: locale.toUpperCase() })}
          >
            {locale.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[32px] min-w-[32px] tall-landscape:min-h-[36px] tall-landscape:min-w-[36px] items-center justify-center rounded-md border border-[#7C5832] bg-[#1C1410]/90 text-xs text-[#F5EBD6]"
            aria-label={t('nav.settingsAria')}
            title={t('nav.settingsAria')}
          >
            ⚙
          </button>
        </div>
      </header>

      {showPwaBanner && (
        <div className="safe-frame relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[#D97706]/40 bg-[#2E1F14] px-3 py-1 text-[11px] text-[#FDE68A]">
          <span className="truncate">{t('shell.pwaHint')}</span>
          <button
            type="button"
            onClick={dismissPwaHint}
            className="shrink-0 rounded border border-[#D97706]/60 px-2 py-0.5 text-[10px] font-bold text-[#FDE68A]"
          >
            {t('common.close')}
          </button>
        </div>
      )}
    </>
  );
}
