import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function validateDeckShape(deck: unknown): deck is { commanderId: string; commanderLevel: number; cards: unknown[] } {
  if (!deck || typeof deck !== 'object') return false;
  const d = deck as Record<string, unknown>;
  return (
    typeof d.commanderId === 'string' &&
    typeof d.commanderLevel === 'number' &&
    Array.isArray(d.cards) &&
    d.cards.length === 10
  );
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

    const body = await req.json() as {
      roomCode?: string;
      deck?: unknown;
      displayName?: string;
      avatarId?: string;
      rating?: number;
    };

    const roomCode = (body.roomCode ?? '').trim().toUpperCase();
    if (!/^[A-Z]{3,10}-\d{2,3}$/.test(roomCode)) {
      return new Response(JSON.stringify({ error: 'Invalid room code format' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (!validateDeckShape(body.deck)) {
      return new Response(JSON.stringify({ error: 'Invalid 10-card deck' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: room, error: findErr } = await admin
      .from('live_rooms')
      .select('*')
      .eq('room_code', roomCode)
      .eq('status', 'waiting')
      .single();

    if (findErr || !room) {
      return new Response(JSON.stringify({ error: 'Room not found or already started' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (room.host_id === userData.user.id) {
      return new Response(JSON.stringify({ error: 'Cannot join your own room' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const coin = new Uint8Array(1);
    crypto.getRandomValues(coin);
    const startingMode = (coin[0]! % 2 === 0) ? 'standard' : 'surge';
    const nextConfig = {
      ...(room.config as Record<string, unknown>),
      mode: startingMode,
    };

    const { data: updated, error: updateErr } = await admin
      .from('live_rooms')
      .update({
        guest_id: userData.user.id,
        guest_name: (body.displayName ?? 'Abenteurer').slice(0, 24),
        guest_avatar_id: body.avatarId ?? 'cmd_sw_nyx',
        guest_rating: typeof body.rating === 'number' ? body.rating : 1000,
        guest_deck: body.deck,
        config: nextConfig,
        current_turn_side: startingMode === 'surge' ? 'enemy' : 'player',
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', room.id)
      .eq('status', 'waiting')
      .select()
      .single();

    if (updateErr || !updated) {
      return new Response(JSON.stringify({ error: updateErr?.message ?? 'Join failed' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ room: updated }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
