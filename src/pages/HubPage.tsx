import { FactionEmblem } from '@/components/FactionEmblem';
import { ALL_CAMPAIGN_MISSIONS } from '@/data/campaign';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { STARTER_DECK } from '@/data/starterDecks';
import { useI18n } from '@/i18n/useI18n';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

export type AppView = 'hub' | 'quick_battle' | 'campaign' | 'arena' | 'deckbuilder' | 'shop';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

export function HubPage({ onNavigate }: Props) {
  const { t, cardName, deckName } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const claimStarterPack = usePlayerStore((s) => s.claimStarterPack);
  const savedMatch = useBattleStore((s) => s.savedMatch);
  const resumeSaved = useBattleStore((s) => s.resumeSaved);
  const discardSaved = useBattleStore((s) => s.discardSaved);

  const activeDeck =
    save.decks.find((d) => d.id === save.activeDeckId) ?? save.decks[0]!;
  const commanderDef = CARD_CATALOG_BY_ID[activeDeck.commanderId];
  const validation = validateDeck(
    activeDeck,
    save.inventory,
    save.commanders,
    CARD_CATALOG_BY_ID,
    ACTIVE_RELEASE_CONFIG,
    registry
  );

  const handleResume = (): void => {
    resumeSaved();
    onNavigate('arena');
  };

  const activeWaveTotal = ALL_CAMPAIGN_MISSIONS.filter(
    (m) => m.wave <= ACTIVE_RELEASE_CONFIG.activeWave
  ).length;
  const activeWaveDone = ALL_CAMPAIGN_MISSIONS.filter(
    (m) =>
      m.wave <= ACTIVE_RELEASE_CONFIG.activeWave &&
      save.campaignProgress.completedMissionIds.includes(m.id)
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 p-3 sm:p-4">
      {savedMatch && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D97706] bg-[#292524] p-3 text-sm">
          <div>
            <p className="font-bold text-[#D97706]">{t('hub.savedMatchTitle')}</p>
            <p className="text-xs text-[#A8A29E]">{t('hub.savedMatchDesc')}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleResume}
              className="min-h-[44px] rounded-lg bg-[#D97706] px-4 text-xs font-bold text-[#1C1917]"
            >
              {t('hub.resumeMatch')}
            </button>
            <button
              type="button"
              onClick={discardSaved}
              className="min-h-[44px] rounded-lg border border-[#7F1D1D] px-4 text-xs text-[#FCA5A5]"
            >
              {t('hub.surrenderMatch')}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {/* Active Deck + Primary CTA */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#44403C] bg-[#292524] p-4 md:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {commanderDef && <FactionEmblem faction={commanderDef.faction} size={28} />}
              <div>
                <p className="text-xs text-[#A8A29E]">{t('hub.activeDeck')}</p>
                <h1 className="text-lg font-bold text-[#F5F5F4]">{deckName(activeDeck)}</h1>
                <p className="text-xs text-[#D6D3D1]">
                  {t('hub.commanderLine', {
                    name: commanderDef
                      ? cardName(commanderDef.id, commanderDef.name)
                      : activeDeck.commanderId,
                    level: activeDeck.commanderLevel,
                  })}
                </p>
              </div>
            </div>
            <span
              className={
                'rounded-full px-2.5 py-1 text-xs font-semibold ' +
                (validation.valid
                  ? 'bg-[#14532D]/60 text-[#86EFAC]'
                  : 'bg-[#7F1D1D]/60 text-[#FCA5A5]')
              }
            >
              {activeDeck.cards.length}/10 ·{' '}
              {validation.valid ? t('hub.deckReady') : t('hub.deckInvalid')}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#44403C] pt-3 text-xs text-[#A8A29E]">
            <span>
              {t('hub.record')}{' '}
              <strong className="text-[#F5F5F4]">{save.stats.matchesWon}</strong>{' '}
              {t('hub.winsWord')} /{' '}
              <strong className="text-[#F5F5F4]">{save.stats.matchesPlayed}</strong>{' '}
              {t('hub.matchesWord')}
            </span>
            <span>
              {t('hub.deckSlots')}{' '}
              <strong className="text-[#F5F5F4]">{save.decks.length}/5</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('quick_battle')}
            className="min-h-[48px] w-full rounded-lg bg-[#D97706] text-base font-bold text-[#1C1917] transition hover:bg-[#F59E0B]"
          >
            {t('hub.startQuickBattle')}
          </button>
        </div>

        {/* Navigation Tiles */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
          <button
            type="button"
            onClick={() => onNavigate('deckbuilder')}
            className="flex min-h-[72px] flex-col justify-center rounded-xl border border-[#44403C] bg-[#292524] p-3 text-left transition hover:border-[#D97706]"
          >
            <span className="text-sm font-bold text-[#F5F5F4]">{t('hub.deckbuilderTitle')}</span>
            <span className="text-xs text-[#A8A29E]">{t('hub.deckbuilderDesc')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="flex min-h-[72px] flex-col justify-center rounded-xl border border-[#44403C] bg-[#292524] p-3 text-left transition hover:border-[#D97706]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#F5F5F4]">{t('hub.shopTitle')}</span>
              {save.gold >= 100 && (
                <span className="rounded bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-[#1C1917]">
                  {t('hub.packReady')}
                </span>
              )}
            </div>
            <span className="text-xs text-[#A8A29E]">
              {t('hub.shopDesc', {
                epic: 8 - save.pity.packsSinceEpicOrHigher,
                legendary: 25 - save.pity.packsSinceLegendary,
              })}
            </span>
          </button>
        </div>
      </div>

      {/* Campaign & Phase 7 Arena */}
      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('campaign')}
          className="flex min-h-[72px] flex-col justify-center rounded-xl border border-[#44403C] bg-[#292524] p-3 text-left transition hover:border-[#D97706]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#F5F5F4]">{t('hub.campaignTitle')}</span>
            <span className="rounded bg-[#1C1917] px-2 py-0.5 text-[11px] font-semibold text-[#FDE68A]">
              {activeWaveDone}/{activeWaveTotal}
            </span>
          </div>
          <span className="text-xs text-[#A8A29E]">{t('hub.campaignDesc')}</span>
        </button>
        <div className="flex min-h-[72px] flex-col justify-center rounded-xl border border-[#44403C]/60 bg-[#292524]/50 p-3 text-[#78716C]">
          <p className="font-semibold text-[#A8A29E]">{t('hub.pvpTitle')}</p>
          <p>{t('hub.pvpDesc')}</p>
        </div>
      </div>

      {/* Onboarding Overlay */}
      {!save.starterPackClaimed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg space-y-3 rounded-xl border border-[#D97706] bg-[#292524] p-5 text-sm">
            <h2 className="text-xl font-bold text-[#D97706]">{t('hub.welcomeTitle')}</h2>
            <p className="text-xs text-[#D6D3D1]">{t('hub.welcomeDesc')}</p>
            <ul className="grid grid-cols-2 gap-2 rounded-lg bg-[#1C1917] p-3 text-xs">
              <li>
                🪙 <strong>{t('hub.starterGold')}</strong> {t('hub.starterGoldNote')}
              </li>
              <li>
                ✨ <strong>{t('hub.starterSp')}</strong> {t('hub.starterSpNote')}
              </li>
              <li>
                🛡 <strong>{t('hub.starterCommanders')}</strong> (Lv 1)
              </li>
              <li>
                🃏 <strong>{t('hub.starterCards')}</strong>{' '}
                {t('hub.starterDeckRef', { deckName: deckName(STARTER_DECK) })}
              </li>
            </ul>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  claimStarterPack();
                  onNavigate('quick_battle');
                }}
                className="min-h-[44px] flex-1 rounded-lg bg-[#D97706] px-4 font-bold text-[#1C1917]"
              >
                {t('hub.startFirstMatch')}
              </button>
              <button
                type="button"
                onClick={() => {
                  claimStarterPack();
                  onNavigate('shop');
                }}
                className="min-h-[44px] flex-1 rounded-lg border border-[#D97706] px-4 font-semibold text-[#D97706]"
              >
                {t('hub.openStarterBoosters')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
