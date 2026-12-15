import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function getWindow(elapsedSeconds: number): { maxPowerRatio: number; maxEloDiff: number; botFallback: boolean } {
  if (elapsedSeconds < 8) return { maxPowerRatio: 0.12, maxEloDiff: 150, botFallback: false };
  if (elapsedSeconds < 20) return { maxPowerRatio: 0.25, maxEloDiff: 300, botFallback: false };
  return { maxPowerRatio: 0.05, maxEloDiff: Infinity, botFallback: true };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const userId = userData.user.id;
    const body = await req.json() as {
      action?: 'join' | 'poll' | 'cancel';
      displayName?: string;
      avatarId?: string;
      rating?: number;
      deckPowerScore?: number;
      deck?: unknown;
    };

    const admin = createClient(supabaseUrl, serviceKey);

    if (body.action === 'cancel') {
      await admin.from('matchmaking_queue').delete().eq('user_id', userId);
      return new Response(JSON.stringify({ status: 'cancelled' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rating = typeof body.rating === 'number' ? Math.max(800, Math.round(body.rating)) : 1000;
    const deckPower = typeof body.deckPowerScore === 'number' ? Math.max(100, Math.round(body.deckPowerScore)) : 140;

    if (body.action === 'join' && body.deck) {
      await admin.from('matchmaking_queue').upsert({
        user_id: userId,
        display_name: (body.displayName ?? 'Abenteurer').slice(0, 24),
        avatar_id: body.avatarId ?? 'cmd_ib_brann',
        rating,
        deck_power_score: deckPower,
        deck_snapshot: body.deck,
        joined_at: new Date().toISOString(),
        matched_room_id: null,
      });
    }

    const { data: selfRow } = await admin
      .from('matchmaking_queue')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (!selfRow) {
      return new Response(JSON.stringify({ status: 'not_queued' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (selfRow.matched_room_id) {
      const { data: matchedRoom } = await admin
        .from('live_rooms')
        .select('*')
        .eq('id', selfRow.matched_room_id)
        .single();
      if (matchedRoom) {
        await admin.from('matchmaking_queue').delete().eq('user_id', userId);
        return new Response(JSON.stringify({ status: 'matched', room: matchedRoom }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const elapsedSeconds = Math.max(
      0,
      (Date.now() - new Date(selfRow.joined_at as string).getTime()) / 1000
    );
    const win = getWindow(elapsedSeconds);

    const { data: candidates } = await admin
      .from('matchmaking_queue')
      .select('*')
      .neq('user_id', userId)
      .is('matched_room_id', null)
      .order('joined_at', { ascending: true })
      .limit(20);

    const opponent = (candidates ?? []).find((c) => {
      const pDiff = Math.abs((c.deck_power_score as number) - (selfRow.deck_power_score as number));
      const rDiff = Math.abs((c.rating as number) - (selfRow.rating as number));
      return pDiff <= Math.max(1, selfRow.deck_power_score as number) * win.maxPowerRatio && rDiff <= win.maxEloDiff;
    });

    if (opponent) {
      const seedArr = new Int32Array(1);
      crypto.getRandomValues(seedArr);
      const seed = Math.abs(seedArr[0]!) || 1;
      const roomCode = `LIVE-${100 + (seed % 900)}`;
      const deadline = new Date(Date.now() + 29000).toISOString();

      const { data: room } = await admin
        .from('live_rooms')
        .insert({
          room_code: roomCode,
          room_type: 'ranked',
          host_id: opponent.user_id,
          guest_id: userId,
          host_name: opponent.display_name,
          guest_name: selfRow.display_name,
          host_avatar_id: opponent.avatar_id,
          guest_avatar_id: selfRow.avatar_id,
          host_rating: opponent.rating,
          guest_rating: selfRow.rating,
          seed,
          config: { mode: 'standard', stalemateRule: 'draw', maxTurns: 50, recordEvents: true, bges: [] },
          host_deck: opponent.deck_snapshot,
          guest_deck: selfRow.deck_snapshot,
          current_turn_side: 'player',
          turn_deadline_at: deadline,
          status: 'active',
        })
        .select()
        .single();

      if (room) {
        await admin
          .from('matchmaking_queue')
          .update({ matched_room_id: room.id })
          .in('user_id', [userId, opponent.user_id]);
        await admin.from('matchmaking_queue').delete().eq('user_id', userId);
        return new Response(JSON.stringify({ status: 'matched', room }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    if (win.botFallback) {
      await admin.from('matchmaking_queue').delete().eq('user_id', userId);
      const seedArr = new Int32Array(1);
      crypto.getRandomValues(seedArr);
      return new Response(
        JSON.stringify({
          status: 'bot_fallback',
          seed: Math.abs(seedArr[0]!) || 1,
          targetDeckPower: selfRow.deck_power_score,
          targetRating: selfRow.rating,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ status: 'searching', tier: win.tier, elapsedSeconds: Math.floor(elapsedSeconds) }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
