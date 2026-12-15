-- Phase 10: Beastfront 1vs1 Live-PvP & Supabase Realtime Schema (docs/15 §5.2)

-- 1. Live PvP Rooms (Friend Duels & Online Ranked Matches)
CREATE TABLE IF NOT EXISTS public.live_rooms (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code         text UNIQUE NOT NULL,
  room_type         text NOT NULL CHECK (room_type IN ('friend', 'ranked')),
  host_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_id          uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  host_name         text NOT NULL DEFAULT 'Abenteurer',
  guest_name        text,
  host_avatar_id    text NOT NULL DEFAULT 'cmd_ib_brann',
  guest_avatar_id   text,
  host_rating       integer NOT NULL DEFAULT 1000,
  guest_rating      integer,
  seed              integer NOT NULL,
  config            jsonb NOT NULL,
  host_deck         jsonb NOT NULL,
  guest_deck        jsonb,
  actions           jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_turn_side text NOT NULL DEFAULT 'player' CHECK (current_turn_side IN ('player', 'enemy')),
  turn_deadline_at  timestamptz,
  host_timeouts     smallint NOT NULL DEFAULT 0,
  guest_timeouts    smallint NOT NULL DEFAULT 0,
  status            text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'finished', 'abandoned')),
  winner            text CHECK (winner IN ('player', 'enemy', 'draw')),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_live_rooms_code ON public.live_rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_live_rooms_status ON public.live_rooms(status, updated_at DESC);

-- 2. Online Matchmaking Queue
CREATE TABLE IF NOT EXISTS public.matchmaking_queue (
  user_id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name     text NOT NULL,
  avatar_id        text NOT NULL DEFAULT 'cmd_ib_brann',
  rating           integer NOT NULL DEFAULT 1000 CHECK (rating >= 800),
  deck_power_score integer NOT NULL CHECK (deck_power_score >= 0),
  deck_snapshot    jsonb NOT NULL,
  joined_at        timestamptz NOT NULL DEFAULT now(),
  matched_room_id  uuid REFERENCES public.live_rooms(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_queue_joined ON public.matchmaking_queue(joined_at ASC);

-- Row-Level Security (RLS)
ALTER TABLE public.live_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_queue ENABLE ROW LEVEL SECURITY;

-- Live rooms: readable by participants or waiting rooms by code lookup
CREATE POLICY live_rooms_select_participant_or_waiting ON public.live_rooms
  FOR SELECT TO authenticated
  USING (
    status = 'waiting'
    OR auth.uid() = host_id
    OR auth.uid() = guest_id
  );

-- Matchmaking queue: users can read and manage only their own queue row (matching runs in Edge Function)
CREATE POLICY matchmaking_queue_select_own ON public.matchmaking_queue
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY matchmaking_queue_delete_own ON public.matchmaking_queue
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Enable Realtime broadcasts & postgres changes on live_rooms
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.live_rooms;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
