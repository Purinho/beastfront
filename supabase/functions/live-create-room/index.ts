import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ANIMAL_WORDS = [
  'BAER',
  'FUCHS',
  'EULE',
  'DACHS',
  'LUCHS',
  'WOLF',
  'FALKE',
  'ELCH',
  'BIBER',
  'KRANICH',
  'WISENT',
  'GEPARD',
];

function generateAnimalCode(): string {
  const bytes = new Uint32Array(2);
  crypto.getRandomValues(bytes);
  const word = ANIMAL_WORDS[bytes[0]! % ANIMAL_WORDS.length]!;
  const num = 10 + (bytes[1]! % 90);
  return `${word}-${num}`;
}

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
      deck?: unknown;
      displayName?: string;
      avatarId?: string;
      rating?: number;
      mode?: 'standard' | 'surge';
    };

    if (!validateDeckShape(body.deck)) {
      return new Response(JSON.stringify({ error: 'Invalid 10-card deck' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const seedArr = new Int32Array(1);
    crypto.getRandomValues(seedArr);
    const seed = Math.abs(seedArr[0]!) || 1;
    const roomCode = generateAnimalCode();

    const { data: room, error: insertErr } = await admin
      .from('live_rooms')
      .insert({
        room_code: roomCode,
        room_type: 'friend',
        host_id: userData.user.id,
        host_name: (body.displayName ?? 'Abenteurer').slice(0, 24),
        host_avatar_id: body.avatarId ?? 'cmd_ib_brann',
        host_rating: typeof body.rating === 'number' ? body.rating : 1000,
        seed,
        config: {
          mode: body.mode === 'surge' ? 'surge' : 'standard',
          stalemateRule: 'draw',
          maxTurns: 50,
          recordEvents: true,
          bges: [],
        },
        host_deck: body.deck,
        status: 'waiting',
      })
      .select()
      .single();

    if (insertErr || !room) {
      return new Response(JSON.stringify({ error: insertErr?.message ?? 'Create failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ room }), {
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
