import { describe, expect, it } from 'vitest';
import { createSeed, deriveAiSeed, nextFloat, nextInt, shuffleInPlace } from '@/engine/rng';

describe('rng', () => {
  it('is deterministic for equal seeds', () => {
    const a = { rngState: createSeed('x') };
    const b = { rngState: createSeed('x') };
    const sa = Array.from({ length: 20 }, () => nextFloat(a));
    const sb = Array.from({ length: 20 }, () => nextFloat(b));
    expect(sa).toEqual(sb);
  });

  it('nextFloat is in [0,1) and nextInt in range', () => {
    const r = { rngState: createSeed(42) };
    for (let i = 0; i < 500; i++) {
      const f = nextFloat(r);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
      const n = nextInt(r, 7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });

  it('shuffle is deterministic and a permutation', () => {
    const a = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8], { rngState: createSeed(5) });
    const b = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8], { rngState: createSeed(5) });
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('derived AI seeds differ per turn', () => {
    expect(deriveAiSeed(1, 1)).not.toBe(deriveAiSeed(1, 2));
  });
});
