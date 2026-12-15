import { useEffect, useState } from 'react';
import { FactionEmblem } from '@/components/FactionEmblem';
import { TutorialBanner } from '@/components/TutorialOverlay';
import { getCardArtworkUrl } from '@/data/artworks';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { ACTIVE_PVP_SEASON, type ArenaDefender } from '@/data/pvpSeason';
import { ACTIVE_RELEASE_CONFIG } from '@/data/releaseConfig';
import { calculateDeckPower } from '@/engine/deckPower';
import {
  generateLiveBotOpponent,
  generateRoomCode,
  getMatchmakingWindow,
  isValidRoomCode,
  LIVE_BOT_FALLBACK_SECONDS,
  normalizeRoomCode,
} from '@/engine/livePvp';
import {
  calculateEloDelta,
  getLeagueForRating,
  PVP_DAILY_BONUS_MAX_WINS,
  PVP_SEASON_REWARDS,
} from '@/engine/pvp';
import { createSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import { validateDeck } from '@/engine/validation';
import { formatValidationError } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import {
  createFriendRoom,
  isLiveOnlineConfigured,
  joinFriendRoom,
  pollMatchmaking,
  type LiveRoomRecord,
} from '@/services/livePvpClient';
import { getMatchedOpponents, useArenaStore, type ArenaTab } from '@/store/useArenaStore';
import { useBattleStore } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { AppView } from './HubPage';

const registry = createRegistry();

interface Props {
  onNavigate(view: AppView): void;
}

function getInitialRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const raw = new URLSearchParams(window.location.search).get('room') ?? '';
  const normalized = normalizeRoomCode(raw);
  return isValidRoomCode(normalized) ? normalized : '';
}

export function ArenaPage({ onNavigate }: Props) {
  const { locale, t, cardName, deckName, bgeText } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const markHintSeen = usePlayerStore((s) => s.markHintSeen);
  const arena = useArenaStore((s) => s.arena);
  const activeTab = useArenaStore((s) => s.activeTab);
  const setActiveTab = useArenaStore((s) => s.setActiveTab);
  const setDefenseDeck = useArenaStore((s) => s.setDefenseDeck);
  const startMatch = useBattleStore((s) => s.startMatch);
  const startLiveMatch = useBattleStore((s) => s.startLiveMatch);

  const [initialRoom] = useState<string>(() => getInitialRoomParam());
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialRoom) {
      setActiveTab('friend');
    }
  }, [initialRoom, setActiveTab]);

  // Online Live PvP Matchmaking State
  const onlineConfigured = isLiveOnlineConfigured();
  const [searching, setSearching] = useState(false);
  const [searchElapsed, setSearchElapsed] = useState(0);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Friend Duel State
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoom);
  const [copiedLink, setCopiedLink] = useState(false);
  const [friendError, setFriendError] = useState<string | null>(null);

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
  const deckPower = calculateDeckPower(activeDeck, CARD_CATALOG_BY_ID).total;

  const currentLeague = getLeagueForRating(arena.rating);
  const peakLeague = getLeagueForRating(arena.peakRating);
  const liveLeague = getLeagueForRating(arena.liveRating);
  const seasonReward = PVP_SEASON_REWARDS[peakLeague];
  const today = new Date().toISOString().slice(0, 10);
  const dailyWinsDone = Math.min(
    PVP_DAILY_BONUS_MAX_WINS,
    arena.dailyWinsDate === today ? arena.dailyWinsCount : 0
  );
  const opponents = getMatchedOpponents(arena);
  const seasonBge = ACTIVE_PVP_SEASON.bges[0];
  const seasonBgeText = seasonBge ? bgeText(seasonBge.id, seasonBge.name) : null;

  const launchBotLiveMatch = (
    mode: 'ranked' | 'friend',
    seedOverride?: number,
    roomCode?: string | null
  ): void => {
    if (!deckValidation.valid) return;
    const matchSeed = seedOverride ?? Math.floor(Math.random() * 0x7fffffff) + 1;
    const bot = generateLiveBotOpponent({
      targetDeckPower: deckPower,
      targetRating: arena.liveRating,
      seed: matchSeed,
      catalog: CARD_CATALOG_BY_ID,
      releaseConfig: ACTIVE_RELEASE_CONFIG,
      registry,
    });
    startLiveMatch({
      mode,
      playerDeck: activeDeck,
      enemyDeck: bot.deck,
      seed: matchSeed,
      difficulty: bot.difficulty,
      roomCode: roomCode ?? null,
      isBotFallback: true,
      opponentName: bot.name,
      opponentAvatarId: bot.avatarId,
      opponentRating: bot.rating,
    });
    onNavigate('arena');
  };

  const launchOnlineRoomMatch = (room: LiveRoomRecord, isHost: boolean): void => {
    const enemyDeck = isHost ? room.guest_deck : room.host_deck;
    if (!enemyDeck) return;
    startLiveMatch({
      mode: room.room_type,
      playerDeck: activeDeck,
      enemyDeck,
      seed: room.seed,
      battleMode: room.config.mode,
      roomId: room.id,
      roomCode: room.room_code,
      isBotFallback: false,
      opponentName: isHost ? room.guest_name ?? 'Gegner' : room.host_name,
      opponentAvatarId: isHost
        ? room.guest_avatar_id ?? 'cmd_sw_nyx'
        : room.host_avatar_id,
      opponentRating: isHost ? room.guest_rating ?? 1000 : room.host_rating,
    });
    onNavigate('arena');
  };

  useEffect(() => {
    if (!searching) return;
    const tick = setInterval(() => {
      setSearchElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(tick);
  }, [searching]);

  useEffect(() => {
    if (!searching) return;
    if (!onlineConfigured) {
      if (searchElapsed >= LIVE_BOT_FALLBACK_SECONDS) {
        setSearching(false);
        launchBotLiveMatch('ranked');
      }
      return;
    }

    const pollTimer = setInterval(async () => {
      const res = await pollMatchmaking({ action: 'poll' });
      if (!res.online) return;
      if (!res.ok) {
        setLiveError(res.error);
        setSearching(false);
        return;
      }
      if (res.data.status === 'matched') {
        setSearching(false);
        launchOnlineRoomMatch(res.data.room, false);
      } else if (res.data.status === 'bot_fallback') {
        setSearching(false);
        launchBotLiveMatch('ranked', res.data.seed);
      }
    }, 2000);

    return () => clearInterval(pollTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, onlineConfigured, searchElapsed]);

  const handleStartOnlineSearch = async (): Promise<void> => {
    if (!deckValidation.valid) return;
    setLiveError(null);
    setSearchElapsed(0);
    if (!onlineConfigured) {
      launchBotLiveMatch('ranked');
      return;
    }
    setSearching(true);
    const res = await pollMatchmaking({
      action: 'join',
      displayName: save.profile.displayName,
      avatarId: save.profile.avatarId,
      rating: arena.liveRating,
      deckPowerScore: deckPower,
      deck: activeDeck,
    });
    if (!res.online) {
      setSearching(false);
      launchBotLiveMatch('ranked');
      return;
    }
    if (!res.ok) {
      setLiveError(res.error);
      setSearching(false);
      return;
    }
    if (res.data.status === 'matched') {
      setSearching(false);
      launchOnlineRoomMatch(res.data.room, false);
    } else if (res.data.status === 'bot_fallback') {
      setSearching(false);
      launchBotLiveMatch('ranked', res.data.seed);
    }
  };

  const handleCancelSearch = async (): Promise<void> => {
    setSearching(false);
    setSearchElapsed(0);
    if (onlineConfigured) {
      await pollMatchmaking({ action: 'cancel' });
    }
  };

  const handleCreateFriendRoom = async (): Promise<void> => {
    if (!deckValidation.valid) return;
    setFriendError(null);
    setCopiedLink(false);
    if (!onlineConfigured) {
      const code = generateRoomCode({ rngState: createSeed(Date.now()) });
      setCreatedRoomCode(code);
      return;
    }
    const res = await createFriendRoom({
      deck: activeDeck,
      displayName: save.profile.displayName,
      avatarId: save.profile.avatarId,
      rating: arena.liveRating,
    });
    if (!res.online) {
      const code = generateRoomCode({ rngState: createSeed(Date.now()) });
      setCreatedRoomCode(code);
      return;
    }
    if (!res.ok) {
      setFriendError(res.error);
      return;
    }
    setCreatedRoomCode(res.data.room.room_code);
  };

  const handleCopyFriendLink = (): void => {
    if (!createdRoomCode || typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(createdRoomCode)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
  };

  const handleJoinFriendRoom = async (): Promise<void> => {
    if (!deckValidation.valid) return;
    const normalized = normalizeRoomCode(joinCodeInput);
    if (!isValidRoomCode(normalized)) {
      setFriendError(t('live.invalidCodeError'));
      return;
    }
    setFriendError(null);
    if (!onlineConfigured) {
      launchBotLiveMatch('friend', createSeed(normalized), normalized);
      return;
    }
    const res = await joinFriendRoom({
      roomCode: normalized,
      deck: activeDeck,
      displayName: save.profile.displayName,
      avatarId: save.profile.avatarId,
      rating: arena.liveRating,
    });
    if (!res.online) {
      launchBotLiveMatch('friend', createSeed(normalized), normalized);
      return;
    }
    if (!res.ok) {
      setFriendError(res.error);
      return;
    }
    launchOnlineRoomMatch(res.data.room, false);
  };

  const handleSaveDefense = (): void => {
    const res = setDefenseDeck(activeDeck);
    if (res.ok) {
      setFeedback(t('arena.defenseUpdated'));
    } else {
      setFeedback(res.reason);
    }
  };

  const handleChallenge = (defender: ArenaDefender): void => {
    if (!deckValidation.valid) return;
    startMatch(
      {
        playerDeckId: activeDeck.id,
        enemyDeckId: defender.deck.id,
        difficulty: 'hard',
        mode: ACTIVE_PVP_SEASON.mode,
        bgeId: seasonBge?.id ?? null,
        matchType: 'pvp',
        pvpDefenderId: defender.id,
      },
      activeDeck,
      defender.deck
    );
    onNavigate('arena');
  };

  const showArenaCoachmark =
    !save.tutorial.skipped &&
    save.tutorial.completedStep >= 4 &&
    !save.tutorial.seenHints.includes('hint_pvp_arena');

  const mmWindow = getMatchmakingWindow(searchElapsed);
  const windowLabel =
    mmWindow.tier === 1
      ? t('live.windowTier1')
      : mmWindow.tier === 2
        ? t('live.windowTier2')
        : t('live.windowTier3');

  const tabClass = (tab: ArenaTab): string =>
    'min-h-[40px] flex-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition sm:text-sm ' +
    (activeTab === tab
      ? 'border-[#F59E0B] bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#1C1917] shadow'
      : 'border-[#7C5832] bg-[#1C1410]/90 text-[#F5EBD6] hover:border-[#F59E0B]/70');

  return (
    <div className="safe-frame mx-auto flex w-full max-w-6xl flex-col gap-2 p-2 tall-landscape:gap-3 tall-landscape:p-4">
      {showArenaCoachmark && (
        <TutorialBanner
          stepLabel={t('tutorial.tipLabel')}
          message={t('tutorial.coachPvpArena')}
          onDismiss={() => markHintSeen('hint_pvp_arena')}
        />
      )}

      <div className="adventure-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
        <div>
          <h1 className="text-sm font-extrabold text-[#FDE68A] tall-landscape:text-lg">{t('arena.title')}</h1>
          <p className="text-[11px] text-[#D6D3D1] tall-landscape:text-xs">{t('arena.subtitle')}</p>
        </div>
        <span className="rounded-lg border border-[#7C5832] bg-[#1C1410] px-2.5 py-1 text-xs font-bold text-[#FDE68A]">
          {t('live.deckPowerLabel', { power: deckPower })}
        </span>
      </div>

      {/* 3-Pillar Colosseum Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className={tabClass('online')} onClick={() => setActiveTab('online')}>
          ⚡ {t('live.tabOnline')}
        </button>
        <button type="button" className={tabClass('friend')} onClick={() => setActiveTab('friend')}>
          🤝 {t('live.tabFriend')}
        </button>
        <button type="button" className={tabClass('async')} onClick={() => setActiveTab('async')}>
          🛡 {t('live.tabAsync')}
        </button>
      </div>

      {!deckValidation.valid && deckValidation.errors[0] && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7F1D1D] bg-[#450A0A]/40 p-3 text-xs text-[#FCA5A5]">
          <span>
            {t('campaign.deckInvalidNote', {
              detail: formatValidationError(deckValidation.errors[0], locale),
            })}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('deckbuilder')}
            className="underline text-[#D97706]"
          >
            {t('campaign.changeDeck')}
          </button>
        </div>
      )}

      {/* PILLAR 1: Online Live PvP */}
      {activeTab === 'online' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="adventure-panel space-y-2 rounded-2xl border p-4 text-xs">
            <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
              {t('live.liveRatingTitle')}
            </p>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-[#F5F5F4]">{arena.liveRating} Elo</span>
              <span className="rounded bg-[#D97706]/20 px-2 py-0.5 font-bold text-[#FDE68A]">
                {t('arena.currentLeague')}: {t(`league.${liveLeague}`)}
              </span>
            </div>
            <p className="text-[#D6D3D1]">
              {t('arena.peakLeague', {
                rating: arena.livePeakRating,
                league: t(`league.${getLeagueForRating(arena.livePeakRating)}`),
              })}
            </p>
            <p className="text-[#FDE68A]">{t('arena.dailyBonus', { done: dailyWinsDone })}</p>
            <p className="text-[#A8A29E]">
              {t('campaign.activeDeckLabel')} <strong className="text-[#F5EBD6]">{deckName(activeDeck)}</strong>
            </p>
          </div>

          <div className="adventure-panel flex flex-col justify-between gap-3 rounded-2xl border p-4 text-xs">
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-[#FDE68A]">{t('live.onlineTitle')}</h2>
              <p className="leading-relaxed text-[#D6D3D1]">{t('live.onlineDesc')}</p>
              {!onlineConfigured && (
                <p className="rounded-lg border border-[#D97706]/50 bg-[#1C1410] p-2 text-[11px] text-[#FDE68A]">
                  {t('live.offlineNotice')}
                </p>
              )}
              {liveError && <p className="text-[#FCA5A5]">{liveError}</p>}
            </div>

            {searching ? (
              <div className="space-y-2 rounded-xl border border-[#F59E0B]/60 bg-[#1C1410] p-3">
                <p className="animate-pulse font-bold text-[#FDE68A]">
                  {t('live.searchingStatus', { sec: searchElapsed, window: windowLabel })}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCancelSearch()}
                  className="min-h-[40px] w-full rounded-lg border border-[#7F1D1D] bg-[#450A0A]/80 font-bold text-[#FCA5A5]"
                >
                  {t('live.cancelSearchBtn')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!deckValidation.valid}
                onClick={() => void handleStartOnlineSearch()}
                className="min-h-[44px] w-full rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-4 text-sm font-extrabold text-[#1C1917] disabled:opacity-45"
              >
                {onlineConfigured ? t('live.searchBtn') : t('live.startPracticeBotBtn')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* PILLAR 2: Friend Duel */}
      {activeTab === 'friend' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="adventure-panel flex flex-col justify-between gap-3 rounded-2xl border p-4 text-xs">
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-[#FDE68A]">{t('live.friendTitle')}</h2>
              <p className="text-[#D6D3D1]">{t('live.friendDesc')}</p>
              <p className="font-semibold text-[#86EFAC]">{t('live.friendNoTimerNote')}</p>
            </div>

            {createdRoomCode ? (
              <div className="space-y-2 rounded-xl border border-[#F59E0B]/60 bg-[#1C1410] p-3 text-center">
                <p className="text-[11px] uppercase tracking-wider text-[#A8A29E]">
                  {t('live.roomCodeLabel')}
                </p>
                <p className="font-mono text-2xl font-black tracking-widest text-[#FDE68A]">
                  {createdRoomCode}
                </p>
                <p className="text-[11px] text-[#D6D3D1]">{t('live.waitingForFriend')}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyFriendLink}
                    className="min-h-[38px] flex-1 rounded-lg border border-[#D97706] bg-[#231812] px-3 font-bold text-[#FDE68A]"
                  >
                    {copiedLink ? t('live.linkCopied') : t('live.copyLinkBtn')}
                  </button>
                  {!onlineConfigured && (
                    <button
                      type="button"
                      disabled={!deckValidation.valid}
                      onClick={() =>
                        launchBotLiveMatch('friend', createSeed(createdRoomCode), createdRoomCode)
                      }
                      className="min-h-[38px] flex-1 rounded-lg bg-[#D97706] px-3 font-extrabold text-[#1C1917]"
                    >
                      {t('live.friendOfflinePracticeBtn')}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!deckValidation.valid}
                onClick={() => void handleCreateFriendRoom()}
                className="min-h-[44px] w-full rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-4 text-sm font-extrabold text-[#1C1917] disabled:opacity-45"
              >
                {t('live.createRoomBtn')}
              </button>
            )}
          </div>

          <div className="adventure-panel flex flex-col justify-between gap-3 rounded-2xl border p-4 text-xs">
            <div className="space-y-2">
              <h2 className="text-base font-extrabold text-[#FDE68A]">{t('live.joinRoomTitle')}</h2>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder={t('live.joinCodePlaceholder')}
                className="min-h-[42px] w-full rounded-xl border border-[#7C5832] bg-[#1C1410] px-3 font-mono text-sm font-bold uppercase tracking-wider text-[#FDE68A] placeholder:text-[#78716C]"
              />
              {friendError && <p className="text-[#FCA5A5]">{friendError}</p>}
            </div>

            <button
              type="button"
              disabled={!deckValidation.valid || joinCodeInput.trim().length === 0}
              onClick={() => void handleJoinFriendRoom()}
              className="min-h-[44px] w-full rounded-xl border-2 border-[#D97706] bg-[#231812] px-4 text-sm font-extrabold text-[#FDE68A] hover:bg-[#D97706] hover:text-[#1C1917] disabled:opacity-45"
            >
              {t('live.joinRoomBtn')}
            </button>
          </div>
        </div>
      )}

      {/* PILLAR 3: Asynchronous Arena (existing Phase 7A) */}
      {activeTab === 'async' && (
        <>
          <p className="text-[11px] text-[#FDE68A]/80">{t('arena.offlineNote')}</p>

          {/* Rating, Season & Defense Deck */}
          <div className="grid gap-2 sm:grid-cols-3 tall-landscape:gap-3">
            <div className="adventure-panel space-y-1 rounded-2xl border p-3 text-xs">
              <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
                {t('arena.ratingTitle')}
              </p>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-[#F5F5F4]">{arena.rating} Elo</span>
                <span className="rounded bg-[#D97706]/20 px-2 py-0.5 font-bold text-[#FDE68A]">
                  {t('arena.currentLeague')}: {t(`league.${currentLeague}`)}
                </span>
              </div>
              <p className="text-[#D6D3D1]">
                {t('arena.peakLeague', {
                  rating: arena.peakRating,
                  league: t(`league.${peakLeague}`),
                })}
              </p>
              <p className="text-[#86EFAC]">
                {t('arena.seasonReward', { gold: seasonReward.gold, sp: seasonReward.sp })}
              </p>
              <p className="text-[#FDE68A]">{t('arena.dailyBonus', { done: dailyWinsDone })}</p>
            </div>

            <div className="adventure-panel space-y-1 rounded-2xl border p-3 text-xs">
              <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
                {t('arena.seasonTitle')}
              </p>
              <p className="text-base font-bold text-[#F5F5F4]">
                {locale === 'en' ? ACTIVE_PVP_SEASON.nameEn : ACTIVE_PVP_SEASON.nameDe}
              </p>
              {seasonBgeText && (
                <p className="font-semibold text-[#FDE68A]">
                  {t('arena.seasonBge', { name: seasonBgeText.name })} ·{' '}
                  <span className="font-normal text-[#D6D3D1]">{seasonBgeText.desc}</span>
                </p>
              )}
              <p className="text-[#A8A29E]">{t('arena.seasonRules')}</p>
            </div>

            <div className="adventure-panel flex flex-col justify-between gap-2 rounded-2xl border p-3 text-xs">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wide text-[#A8A29E]">
                  {t('arena.defenseTitle')}
                </p>
                {arena.defenseDeck ? (
                  <p className="font-semibold text-[#F5F5F4]">
                    {t('arena.defenseSaved', {
                      name: deckName(arena.defenseDeck),
                      level: arena.defenseDeck.commanderLevel,
                    })}
                  </p>
                ) : (
                  <p className="text-[#A8A29E]">{t('arena.defenseMissing')}</p>
                )}
                <p className="text-[11px] text-[#A8A29E]">
                  {t('campaign.activeDeckLabel')} <strong>{deckName(activeDeck)}</strong>
                </p>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  disabled={!deckValidation.valid}
                  onClick={handleSaveDefense}
                  className="min-h-[40px] w-full rounded-lg border border-[#D97706] bg-[#1C1917] px-3 font-semibold text-[#FDE68A] disabled:opacity-45"
                >
                  {t('arena.defenseSaveBtn')}
                </button>
                {feedback && <p className="text-[11px] text-[#86EFAC]">{feedback}</p>}
              </div>
            </div>
          </div>

          {/* Matched Opponents */}
          <section className="adventure-panel space-y-2 rounded-2xl border p-3">
            <h2 className="text-sm font-bold text-[#FDE68A]">{t('arena.opponentsTitle')}</h2>
            <div className="grid gap-2 sm:grid-cols-3 tall-landscape:gap-3">
              {opponents.map((def) => {
                const cmd = CARD_CATALOG_BY_ID[def.deck.commanderId];
                const artUrl = cmd ? getCardArtworkUrl(cmd.id) : null;
                const winElo = calculateEloDelta(arena.rating, def.rating, 'win').attackerDelta;
                const lossElo = calculateEloDelta(arena.rating, def.rating, 'loss').attackerDelta;
                const defLeague = getLeagueForRating(def.rating);
                const displayName = locale === 'en' ? def.nameEn : def.nameDe;
                return (
                  <div
                    key={def.id}
                    className="flex flex-col justify-between gap-2.5 rounded-lg border border-[#44403C] bg-[#1C1917] p-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      {artUrl && cmd ? (
                        <img
                          src={artUrl}
                          alt={cardName(cmd.id, cmd.name)}
                          className="h-16 w-12 shrink-0 rounded border border-[#D97706]/50 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded border border-[#44403C] bg-[#292524]">
                          {cmd && <FactionEmblem faction={cmd.faction} size={24} />}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#F5F5F4]">{displayName}</p>
                        <p className="text-[#FDE68A]">
                          {def.rating} Elo · {t(`league.${defLeague}`)}
                        </p>
                        {cmd && (
                          <p className="truncate text-[11px] text-[#A8A29E]">
                            {cardName(cmd.id, cmd.name)} ({t('common.levelShort', { level: def.deck.commanderLevel })})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#44403C]/60 pt-2">
                      <span className="text-[11px] text-[#A8A29E]">
                        {t('arena.eloPreview', { win: winElo, loss: lossElo })}
                      </span>
                      <button
                        type="button"
                        disabled={!deckValidation.valid}
                        onClick={() => handleChallenge(def)}
                        className="min-h-[40px] rounded-lg bg-[#D97706] px-3 font-bold text-[#1C1917] disabled:bg-[#44403C] disabled:text-[#A8A29E]"
                      >
                        {t('arena.challengeBtn')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Match History */}
          <section className="adventure-panel space-y-2 rounded-2xl border p-3 text-xs">
            <h2 className="text-sm font-bold text-[#F5F5F4]">{t('arena.historyTitle')}</h2>
            {arena.history.length === 0 ? (
              <p className="text-[#A8A29E]">{t('arena.historyEmpty')}</p>
            ) : (
              <div className="space-y-1.5">
                {arena.history.slice(0, 8).map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#44403C]/70 bg-[#1C1917] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ' +
                          (m.outcome === 'win'
                            ? 'bg-[#14532D]/70 text-[#86EFAC]'
                            : 'bg-[#7F1D1D]/70 text-[#FCA5A5]')
                        }
                      >
                        {m.outcome === 'win' ? t('battle.resultWin') : t('battle.resultLoss')}
                      </span>
                      <span className="font-semibold text-[#F5F5F4]">{m.defenderName}</span>
                      <span className="text-[#A8A29E]">({m.defenderRating} Elo)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          'font-bold ' + (m.eloDelta >= 0 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]')
                        }
                      >
                        {m.eloDelta >= 0 ? `+${m.eloDelta}` : m.eloDelta} Elo → {m.newRating}
                      </span>
                      <span className="text-[11px] text-[#86EFAC]">
                        {m.verified ? t('arena.verifiedBadge') : t('arena.unverifiedBadge')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
