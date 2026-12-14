-- Phase 7A: Beastfront Cloud-Save & Asynchronous PvP Arena Schema (docs/12 §7.4)

-- 1. Player Profiles & Cloud Save
CREATE TABLE IF NOT EXISTS public.profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name        text NOT NULL CHECK (char_length(display_name) BETWEEN 3 AND 24),
  rating              integer NOT NULL DEFAULT 1000 CHECK (rating >= 800),
  save_data           jsonb NOT NULL,
  save_schema_version integer NOT NULL DEFAULT 1,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Public Leaderboard View (never exposes private save_data)
CREATE OR REPLACE VIEW public.leaderboard_public AS
  SELECT id, display_name, rating
  FROM public.profiles;

-- 2. PvP Seasons & Battleground Effects (BGEs)
CREATE TABLE IF NOT EXISTS public.seasons (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz NOT NULL,
  bges       jsonb NOT NULL DEFAULT '[]'::jsonb,
  mode       text NOT NULL DEFAULT 'surge' CHECK (mode IN ('standard', 'surge')),
  is_active  boolean NOT NULL DEFAULT false
);

-- 3. Submitted Defense Decks (server-side validated snapshot)
CREATE TABLE IF NOT EXISTS public.defense_decks (
  user_id          uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  deck_snapshot    jsonb NOT NULL,
  deck_power_score integer NOT NULL,
  wave             smallint NOT NULL DEFAULT 1,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 4. Asynchronous PvP Matches (frozen seed, config & decks at match start)
CREATE TABLE IF NOT EXISTS public.pvp_matches (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id             text NOT NULL REFERENCES public.seasons(id),
  attacker_id           uuid NOT NULL REFERENCES public.profiles(id),
  defender_id           uuid NOT NULL REFERENCES public.profiles(id),
  seed                  integer NOT NULL,
  config                jsonb NOT NULL,
  attacker_deck         jsonb NOT NULL,
  defender_deck         jsonb NOT NULL,
  status                text NOT NULL CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
  winner                text CHECK (winner IN ('player', 'enemy', 'draw')),
  attacker_rating_delta integer,
  reward_gold           integer NOT NULL DEFAULT 0,
  reward_sp             integer NOT NULL DEFAULT 0,
  created_at            timestamptz NOT NULL DEFAULT now(),
  completed_at          timestamptz
);

CREATE INDEX IF NOT EXISTS idx_pvp_matches_attacker ON public.pvp_matches(attacker_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pvp_matches_defender ON public.pvp_matches(defender_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_rating ON public.profiles(rating DESC);

-- 5. Verified Match Replays
CREATE TABLE IF NOT EXISTS public.match_replays (
  match_id    uuid PRIMARY KEY REFERENCES public.pvp_matches(id) ON DELETE CASCADE,
  payload     jsonb NOT NULL,
  turn_count  smallint NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Row-Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.defense_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pvp_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_replays ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read and update only their own row
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Seasons & Defense Decks: readable by authenticated players (writes via Edge Functions)
CREATE POLICY seasons_select_all ON public.seasons
  FOR SELECT TO authenticated USING (true);
CREATE POLICY defense_decks_select_all ON public.defense_decks
  FOR SELECT TO authenticated USING (true);

-- PvP Matches & Replays: readable by match participants (writes via Edge Functions)
CREATE POLICY pvp_matches_select_participant ON public.pvp_matches
  FOR SELECT TO authenticated
  USING (auth.uid() = attacker_id OR auth.uid() = defender_id);

CREATE POLICY match_replays_select_participant ON public.match_replays
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pvp_matches m
      WHERE m.id = match_id
        AND (m.attacker_id = auth.uid() OR m.defender_id = auth.uid())
    )
  );

-- Seed Season 1
INSERT INTO public.seasons (id, name, starts_at, ends_at, bges, mode, is_active)
VALUES (
  'season_1',
  'Sturmfront-Saison 1',
  now(),
  now() + interval '28 days',
  '[{"id":"bge_storm_fury","name":"Sturmfront","scope":"activeSide","skill":{"id":"Inspire","trigger":"onTurnStart","all":true,"value":1}}]'::jsonb,
  'surge',
  true
)
ON CONFLICT (id) DO NOTHING;
