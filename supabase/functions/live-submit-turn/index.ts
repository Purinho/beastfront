import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
      roomId?: string;
      turnIndex?: number;
      cardIndex?: number;
      surrender?: boolean;
      timedOut?: boolean;
    };

    if (!body.roomId) {
      return new Response(JSON.stringify({ error: 'Missing roomId' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: room, error: roomErr } = await admin
      .from('live_rooms')
      .select('*')
      .eq('id', body.roomId)
      .single();

    if (roomErr || !room || room.status !== 'active') {
      return new Response(JSON.stringify({ error: 'Room is not active' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const userId = userData.user.id;
    const isHost = room.host_id === userId;
    const isGuest = room.guest_id === userId;
    if (!isHost && !isGuest) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const playerSide = isHost ? 'player' : 'enemy';
    const actions = Array.isArray(room.actions) ? [...room.actions] : [];

    if (body.surrender) {
      const winner = playerSide === 'player' ? 'enemy' : 'player';
      const action = { type: 'SURRENDER', side: playerSide };
      actions.push(action);
      await admin
        .from('live_rooms')
        .update({ actions, status: 'finished', winner, updated_at: new Date().toISOString() })
        .eq('id', room.id);
      return new Response(JSON.stringify({ ok: true, action, winner }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (room.current_turn_side !== playerSide) {
      return new Response(JSON.stringify({ error: 'Not your turn' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (typeof body.turnIndex === 'number' && body.turnIndex !== actions.length) {
      return new Response(JSON.stringify({ error: 'Stale turn index' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const cardIndex = typeof body.cardIndex === 'number' ? Math.max(0, Math.min(2, body.cardIndex)) : 0;
    const action = { type: 'PLAY_CARD', side: playerSide, handIndex: cardIndex };
    actions.push(action);

    const nextSide = playerSide === 'player' ? 'enemy' : 'player';
    const hostTimeouts = isHost ? (body.timedOut ? (room.host_timeouts as number) + 1 : 0) : (room.host_timeouts as number);
    const guestTimeouts = isGuest ? (body.timedOut ? (room.guest_timeouts as number) + 1 : 0) : (room.guest_timeouts as number);

    let status = 'active';
    let winner: string | null = null;
    if (hostTimeouts >= 3) {
      status = 'finished';
      winner = 'enemy';
    } else if (guestTimeouts >= 3) {
      status = 'finished';
      winner = 'player';
    }

    const nextDeadline = room.room_type === 'ranked'
      ? new Date(Date.now() + 29000).toISOString()
      : null;

    await admin
      .from('live_rooms')
      .update({
        actions,
        current_turn_side: nextSide,
        turn_deadline_at: nextDeadline,
        host_timeouts: hostTimeouts,
        guest_timeouts: guestTimeouts,
        status,
        winner,
        updated_at: new Date().toISOString(),
      })
      .eq('id', room.id);

    const channel = admin.channel(`room:${room.id}`);
    await channel.send({
      type: 'broadcast',
      event: 'turn_committed',
      payload: { turnIndex: actions.length - 1, action, status, winner },
    });

    return new Response(JSON.stringify({ ok: true, action, status, winner }), {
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
