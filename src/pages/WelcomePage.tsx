import { useState } from 'react';
import { FactionEmblem } from '@/components/FactionEmblem';
import { ProfessorUhuIcon } from '@/components/CampPanoramaSvg';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

const STARTER_AVATARS = [
  'cmd_ib_brann',
  'cmd_sw_nyx',
  'cmd_vf_krax',
  'cmd_hh_skarr',
  'cmd_sc_oron',
  'cmd_pm_sylva',
] as const;

const NAME_SUGGESTIONS = {
  de: ['Mutiger Dachs', 'Flinke Kralle', 'Sternenpfote', 'Wald-Wirbel'],
  en: ['Brave Badger', 'Quick Claw', 'Stardust Paw', 'Forest Whirl'],
} as const;

const DEFAULT_PLAYER_NAMES = {
  de: 'Mutiger Dachs',
  en: 'Brave Badger',
} as const;

interface Props {
  onStart(): void;
  onSkip(): void;
}

export function WelcomePage({ onStart, onSkip }: Props) {
  const { locale, setLocale, t, cardName } = useI18n();
  const profile = usePlayerStore((state) => state.save.profile);
  const startTutorial = usePlayerStore((state) => state.startTutorial);
  const skipTutorial = usePlayerStore((state) => state.skipTutorial);
  const isDefaultPlayerName =
    profile.displayName === DEFAULT_PLAYER_NAMES.de ||
    profile.displayName === DEFAULT_PLAYER_NAMES.en;
  const [name, setName] = useState(
    isDefaultPlayerName ? DEFAULT_PLAYER_NAMES[locale] : profile.displayName.slice(0, 20)
  );
  const [avatarId, setAvatarId] = useState<(typeof STARTER_AVATARS)[number]>(
    STARTER_AVATARS.includes(profile.avatarId as (typeof STARTER_AVATARS)[number])
      ? (profile.avatarId as (typeof STARTER_AVATARS)[number])
      : STARTER_AVATARS[0]
  );
  const [suggestionIndex, setSuggestionIndex] = useState(0);

  const selectedProfile = { displayName: name.trim(), avatarId };
  const canStart = selectedProfile.displayName.length >= 3;
  const useSuggestion = (): void => {
    const suggestions = NAME_SUGGESTIONS[locale];
    setName(suggestions[suggestionIndex % suggestions.length]!);
    setSuggestionIndex((index) => index + 1);
  };
  const start = (): void => {
    if (!canStart) return;
    startTutorial(selectedProfile);
    useBattleStore.getState().startTutorialDemoMatch();
    onStart();
  };
  const skip = (): void => {
    if (!canStart) return;
    skipTutorial(selectedProfile);
    onSkip();
  };

  return (
    <main className="safe-frame relative flex h-[100dvh] w-full items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_top,#5B3A1D,#1B120C_70%)] p-3 text-[#F5F5F4] compact-landscape:p-1">
      <section className="adventure-panel grid max-h-[96dvh] w-full max-w-3xl grid-cols-1 gap-2 overflow-y-auto rounded-2xl border-2 p-2 sm:grid-cols-[1fr_1.2fr] compact-landscape:gap-1 compact-landscape:p-1.5 tall-landscape:gap-4 tall-landscape:p-6">
        <div className="relative flex flex-col items-center justify-center text-center">
          <nav
            aria-label={t('settings.language')}
            className="absolute right-0 top-0 z-10 flex gap-1"
          >
            {SUPPORTED_LOCALES.map((supportedLocale) => (
              <button
                key={supportedLocale.code}
                type="button"
                aria-pressed={locale === supportedLocale.code}
                onClick={() => {
                  if (name === DEFAULT_PLAYER_NAMES[locale]) {
                    setName(DEFAULT_PLAYER_NAMES[supportedLocale.code]);
                  }
                  setLocale(supportedLocale.code);
                }}
                className={
                  'min-h-[36px] rounded-md border px-2.5 text-xs font-bold ' +
                  (locale === supportedLocale.code
                    ? 'border-[#D97706] bg-[#D97706] text-[#1C1917]'
                    : 'border-[#7C5832] bg-[#1C1410]/90 text-[#F5F5F4]')
                }
              >
                {supportedLocale.shortLabel}
              </button>
            ))}
          </nav>
          <ProfessorUhuIcon size={88} />
          <h1 className="mt-1 text-base font-black text-[#FDE68A] tall-landscape:mt-2 tall-landscape:text-xl">{t('welcome.title')}</h1>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#F5EBD6] tall-landscape:mt-2 tall-landscape:text-sm">
            {t('welcome.description')}
          </p>
        </div>

        <div className="space-y-2 tall-landscape:space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="player-name" className="text-[11px] font-bold text-[#FDE68A] tall-landscape:text-xs">
                {t('welcome.nameLabel')}
              </label>
              <button
                type="button"
                onClick={useSuggestion}
                className="min-h-[30px] rounded-lg border border-[#7C5832] px-2.5 text-[10px] font-semibold text-[#F5EBD6] tall-landscape:min-h-[36px] tall-landscape:text-[11px]"
              >
                {t('welcome.nameSuggestion')}
              </button>
            </div>
            <input
              id="player-name"
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 20))}
              maxLength={20}
              minLength={3}
              className="min-h-[36px] w-full rounded-lg border border-[#7C5832] bg-[#1C1410] px-3 text-xs text-[#F5F5F4] outline-none focus:border-[#F59E0B] tall-landscape:min-h-[44px] tall-landscape:text-sm"
            />
            {name.trim().length < 3 && (
              <p className="mt-1 text-[11px] text-[#FCA5A5]">{t('welcome.nameTooShort')}</p>
            )}
          </div>

          <fieldset>
            <legend className="mb-1.5 text-xs font-bold text-[#FDE68A]">
              {t('welcome.avatarLabel')}
            </legend>
            <div className="grid grid-cols-3 gap-1 compact-landscape:gap-0.5">
              {STARTER_AVATARS.map((id) => {
                const avatar = CARD_CATALOG_BY_ID[id];
                const artworkUrl = getCardArtworkUrl(id);
                const selected = id === avatarId;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={avatar ? cardName(id, avatar.name) : id}
                    aria-pressed={selected}
                    onClick={() => setAvatarId(id)}
                    className={
                      'flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 text-center text-[10px] font-bold leading-tight transition compact-landscape:min-h-[72px] compact-landscape:gap-0.5 compact-landscape:p-1 compact-landscape:text-[9px] tall-landscape:min-h-[116px] tall-landscape:gap-2 tall-landscape:p-2 tall-landscape:text-xs ' +
                      (selected
                        ? 'border-[#FDE047] bg-[#854D0E]/60 text-[#FEF3C7]'
                        : 'border-[#7C5832]/70 bg-[#1C1410]/70 text-[#D6D3D1]')
                    }
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#D97706]/70 bg-[#1C1410] compact-landscape:h-12 compact-landscape:w-12 tall-landscape:h-[72px] tall-landscape:w-[72px]">
                      {artworkUrl ? (
                        <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FactionEmblem faction={avatar?.faction ?? 'ironburrow'} size={18} />
                      )}
                    </span>
                    <span className="w-full break-words">{avatar ? cardName(id, avatar.name) : id}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={!canStart}
              onClick={start}
              className="min-h-[36px] flex-1 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3 text-xs font-extrabold text-[#1C1917] disabled:opacity-50 tall-landscape:min-h-[46px] tall-landscape:px-4 tall-landscape:text-sm"
            >
              {t('welcome.beginProlog')}
            </button>
            <button
              type="button"
              disabled={!canStart}
              onClick={skip}
              className="min-h-[36px] rounded-xl border border-[#D97706]/70 px-3 text-[10px] font-bold text-[#FDE68A] disabled:opacity-50 tall-landscape:min-h-[46px] tall-landscape:px-4 tall-landscape:text-xs"
            >
              {t('welcome.skip')}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
