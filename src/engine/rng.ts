export interface RngBox {
  rngState: number;
}

/**
 * Erzeugt aus einem String- oder Zahlen-Seed einen stabilen, von 0 verschiedenen 32-Bit-Startwert (FNV-1a).
 */
export function createSeed(input: string | number): number {
  if (typeof input === 'number') {
    const normalized = input >>> 0;
    return normalized === 0 ? 0x9e3779b9 : normalized;
  }

  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const normalized = hash >>> 0;
  return normalized === 0 ? 0x9e3779b9 : normalized;
}

function mix32(value: number): number {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  const out = x >>> 0;
  return out === 0 ? 0x6d2b79f5 : out;
}

/**
 * Deterministische Seed-Ableitung für einen KI-Zug (PvP-Validierung & Replays).
 */
export function deriveAiSeed(matchSeed: number, turnNumber: number): number {
  const base = createSeed(matchSeed);
  return mix32(base ^ Math.imul(turnNumber + 1, 0x9e3779b1));
}

/**
 * Deterministische Seed-Ableitung je Handkarten-Kandidat und Monte-Carlo-Rollout.
 */
export function deriveRolloutSeed(
  baseSeed: number,
  handIndex: number,
  rolloutIndex: number
): number {
  const a = Math.imul(handIndex + 1, 0x85ebca6b);
  const b = Math.imul(rolloutIndex + 1, 0xc2b2ae35);
  return mix32((baseSeed >>> 0) ^ a ^ b);
}

/**
 * Mulberry32-Schritt: mutiert rng.rngState in-place und liefert eine Zahl in [0, 1).
 */
export function nextFloat(rng: RngBox): number {
  rng.rngState = (rng.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rng.rngState ^ (rng.rngState >>> 15), 1 | rng.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Liefert eine gleichverteilte Ganzzahl in [0, maxExclusive).
 */
export function nextInt(rng: RngBox, maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError(`nextInt erwartet positive Ganzzahl, erhalten: ${maxExclusive}`);
  }
  return Math.floor(nextFloat(rng) * maxExclusive);
}

/**
 * Fisher-Yates-Shuffle in-place mittels deterministischem PRNG.
 */
export function shuffleInPlace<T>(items: T[], rng: RngBox): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = nextInt(rng, i + 1);
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

/**
 * Wählt deterministisch ein Element aus einem nicht-leeren Array.
 */
export function pickRandom<T>(items: readonly T[], rng: RngBox): T {
  if (items.length === 0) {
    throw new RangeError('pickRandom: Array darf nicht leer sein');
  }
  const index = nextInt(rng, items.length);
  return items[index]!;
}
