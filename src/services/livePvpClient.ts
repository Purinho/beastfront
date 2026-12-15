import type { LiveEmoteId } from '@/engine/livePvp';
import type { BattleAction, BattleConfig, DeckDefinition, PlayerSide } from '@/engine/types';

export interface LiveRoomRecord {
  id: string;
  room_code: string;
  room_type: 'friend' | 'ranked';
  host_id: string;
  guest_id: string | null;
  host_name: string;
  guest_name: string | null;
  host_avatar_id: string;
  guest_avatar_id: string | null;
  host_rating: number;
  guest_rating: number | null;
  seed: number;
  config: BattleConfig;
  host_deck: DeckDefinition;
  guest_deck: DeckDefinition | null;
  actions: BattleAction[];
  current_turn_side: PlayerSide;
  turn_deadline_at: string | null;
  status: 'waiting' | 'active' | 'finished' | 'abandoned';
  winner: 'player' | 'enemy' | 'draw' | null;
}

export type LiveClientResult<T> =
  | { online: false }
  | { online: true; ok: true; data: T }
  | { online: true; ok: false; error: string };

interface SessionState {
  accessToken: string;
  userId: string;
}

const SESSION_STORAGE_KEY = 'beastfront.supabase.anon.v1';

function getEnv(): { url: string; anonKey: string } | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const url = env?.VITE_SUPABASE_URL?.trim();
  const anonKey = env?.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/+$/, ''), anonKey };
}

export function isLiveOnlineConfigured(): boolean {
  return getEnv() !== null;
}

function loadCachedSession(): SessionState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionState>;
    if (typeof parsed.accessToken === 'string' && typeof parsed.userId === 'string') {
      return { accessToken: parsed.accessToken, userId: parsed.userId };
    }
  } catch {
    /* ignore storage errors */
  }
  return null;
}

function saveCachedSession(session: SessionState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* ignore storage errors */
  }
}

export async function ensureAnonymousSession(): Promise<LiveClientResult<SessionState>> {
  const env = getEnv();
  if (!env) return { online: false };

  const cached = loadCachedSession();
  if (cached) {
    return { online: true, ok: true, data: cached };
  }

  try {
    const res = await fetch(`${env.url}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: env.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: {} }),
    });
    if (!res.ok) {
      return { online: true, ok: false, error: `Auth failed (${res.status})` };
    }
    const json = (await res.json()) as {
      access_token?: string;
      user?: { id?: string };
    };
    if (!json.access_token || !json.user?.id) {
      return { online: true, ok: false, error: 'Missing anonymous session token' };
    }
    const session: SessionState = {
      accessToken: json.access_token,
      userId: json.user.id,
    };
    saveCachedSession(session);
    return { online: true, ok: true, data: session };
  } catch (err) {
    return { online: true, ok: false, error: String(err) };
  }
}

async function callEdgeFunction<T>(
  fnName: string,
  payload: Record<string, unknown>
): Promise<LiveClientResult<T>> {
  const env = getEnv();
  if (!env) return { online: false };

  const sessionRes = await ensureAnonymousSession();
  if (!sessionRes.online) return { online: false };
  if (!sessionRes.ok) return sessionRes;

  try {
    const res = await fetch(`${env.url}/functions/v1/${fnName}`, {
      method: 'POST',
      headers: {
        apikey: env.anonKey,
        Authorization: `Bearer ${sessionRes.data.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return { online: true, ok: false, error: json.error ?? `HTTP ${res.status}` };
    }
    return { online: true, ok: true, data: json };
  } catch (err) {
    return { online: true, ok: false, error: String(err) };
  }
}

export async function createFriendRoom(params: {
  deck: DeckDefinition;
  displayName: string;
  avatarId: string;
  rating: number;
  mode?: 'standard' | 'surge';
}): Promise<LiveClientResult<{ room: LiveRoomRecord }>> {
  return callEdgeFunction<{ room: LiveRoomRecord }>('live-create-room', params);
}

export async function joinFriendRoom(params: {
  roomCode: string;
  deck: DeckDefinition;
  displayName: string;
  avatarId: string;
  rating: number;
}): Promise<LiveClientResult<{ room: LiveRoomRecord }>> {
  return callEdgeFunction<{ room: LiveRoomRecord }>('live-join-room', params);
}

export type MatchmakeResponse =
  | { status: 'matched'; room: LiveRoomRecord }
  | { status: 'bot_fallback'; seed: number; targetDeckPower: number; targetRating: number }
  | { status: 'searching'; tier: 1 | 2 | 3; elapsedSeconds: number }
  | { status: 'cancelled' | 'not_queued' };

export async function pollMatchmaking(params: {
  action: 'join' | 'poll' | 'cancel';
  displayName?: string;
  avatarId?: string;
  rating?: number;
  deckPowerScore?: number;
  deck?: DeckDefinition;
}): Promise<LiveClientResult<MatchmakeResponse>> {
  return callEdgeFunction<MatchmakeResponse>('live-matchmake', params);
}

export async function submitLiveTurn(params: {
  roomId: string;
  turnIndex: number;
  cardIndex?: number;
  surrender?: boolean;
  timedOut?: boolean;
}): Promise<
  LiveClientResult<{
    ok: boolean;
    action: BattleAction;
    status: string;
    winner: 'player' | 'enemy' | 'draw' | null;
  }>
> {
  return callEdgeFunction('live-submit-turn', params);
}

export interface RoomChannelSubscription {
  sendEmote(emoteId: LiveEmoteId): void;
  close(): void;
}

export function subscribeToRoomChannel(
  roomId: string,
  callbacks: {
    onTurnCommitted?: (payload: { turnIndex: number; action: BattleAction }) => void;
    onEmote?: (payload: { emoteId: LiveEmoteId; senderId?: string }) => void;
    onPresenceChange?: (onlineCount: number) => void;
  }
): RoomChannelSubscription {
  const env = getEnv();
  if (!env || typeof WebSocket === 'undefined') {
    return {
      sendEmote: () => {},
      close: () => {},
    };
  }

  const wsBase = env.url.replace(/^http/, 'ws');
  const wsUrl = `${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(env.anonKey)}&vsn=1.0.0`;
  const topic = `realtime:room:${roomId}`;
  let refSeq = 1;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let ws: WebSocket | null = null;

  try {
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      ws?.send(
        JSON.stringify({
          topic,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: roomId },
            },
          },
          ref: String(refSeq++),
        })
      );
      heartbeatTimer = setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              topic: 'phoenix',
              event: 'heartbeat',
              payload: {},
              ref: String(refSeq++),
            })
          );
        }
      }, 25000);
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as {
          event?: string;
          payload?: Record<string, unknown>;
        };
        if (msg.event === 'broadcast' && msg.payload) {
          const innerEvent = msg.payload.event;
          const innerPayload = msg.payload.payload as Record<string, unknown> | undefined;
          if (innerEvent === 'turn_committed' && innerPayload) {
            callbacks.onTurnCommitted?.(
              innerPayload as { turnIndex: number; action: BattleAction }
            );
          } else if (innerEvent === 'emote' && innerPayload?.emoteId) {
            callbacks.onEmote?.(
              innerPayload as { emoteId: LiveEmoteId; senderId?: string }
            );
          }
        } else if (msg.event === 'presence_state' && msg.payload) {
          callbacks.onPresenceChange?.(Object.keys(msg.payload).length);
        }
      } catch {
        /* ignore malformed ws frame */
      }
    };
  } catch {
    /* ignore ws init failure */
  }

  return {
    sendEmote(emoteId) {
      if (ws?.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          topic,
          event: 'broadcast',
          payload: { type: 'broadcast', event: 'emote', payload: { emoteId } },
          ref: String(refSeq++),
        })
      );
    },
    close() {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      try {
        ws?.close();
      } catch {
        /* ignore close errors */
      }
    },
  };
}
