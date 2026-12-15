export type SfxKind =
  | 'play'
  | 'attack'
  | 'skill'
  | 'heal'
  | 'poison'
  | 'destroy'
  | 'victory'
  | 'defeat'
  | 'reveal'
  | 'packRip'
  | 'epicReveal'
  | 'legendaryFanfare'
  | 'tick'
  | 'emote';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

interface ToneSpec {
  freq: number;
  endFreq?: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
}

const SFX_PATTERNS: Readonly<Record<SfxKind, readonly ToneSpec[]>> = {
  play: [{ freq: 240, endFreq: 360, duration: 0.08, type: 'triangle', gain: 0.07 }],
  attack: [{ freq: 180, endFreq: 75, duration: 0.1, type: 'sawtooth', gain: 0.06 }],
  skill: [{ freq: 440, endFreq: 660, duration: 0.11, type: 'sine', gain: 0.055 }],
  heal: [
    { freq: 523.25, duration: 0.09, type: 'sine', gain: 0.05 },
    { freq: 659.25, duration: 0.12, type: 'sine', gain: 0.05, delay: 0.06 },
  ],
  poison: [{ freq: 210, endFreq: 135, duration: 0.14, type: 'triangle', gain: 0.05 }],
  destroy: [{ freq: 140, endFreq: 48, duration: 0.18, type: 'sawtooth', gain: 0.07 }],
  reveal: [
    { freq: 587.33, duration: 0.08, type: 'triangle', gain: 0.05 },
    { freq: 880, duration: 0.14, type: 'triangle', gain: 0.05, delay: 0.06 },
  ],
  packRip: [
    { freq: 180, endFreq: 760, duration: 0.14, type: 'sawtooth', gain: 0.045 },
    { freq: 420, endFreq: 980, duration: 0.12, type: 'triangle', gain: 0.045, delay: 0.08 },
  ],
  epicReveal: [
    { freq: 523.25, duration: 0.1, type: 'triangle', gain: 0.055 },
    { freq: 783.99, duration: 0.16, type: 'sine', gain: 0.06, delay: 0.07 },
  ],
  legendaryFanfare: [
    { freq: 523.25, duration: 0.09, type: 'triangle', gain: 0.06 },
    { freq: 659.25, duration: 0.09, type: 'triangle', gain: 0.06, delay: 0.08 },
    { freq: 783.99, duration: 0.1, type: 'triangle', gain: 0.065, delay: 0.16 },
    { freq: 1046.5, duration: 0.24, type: 'sine', gain: 0.075, delay: 0.25 },
  ],
  victory: [
    { freq: 523.25, duration: 0.1, type: 'triangle', gain: 0.06 },
    { freq: 659.25, duration: 0.1, type: 'triangle', gain: 0.06, delay: 0.09 },
    { freq: 783.99, duration: 0.2, type: 'triangle', gain: 0.06, delay: 0.18 },
  ],
  defeat: [
    { freq: 311.13, duration: 0.14, type: 'sawtooth', gain: 0.045 },
    { freq: 233.08, duration: 0.24, type: 'sawtooth', gain: 0.045, delay: 0.13 },
  ],
  tick: [{ freq: 880, endFreq: 640, duration: 0.045, type: 'triangle', gain: 0.035 }],
  emote: [
    { freq: 520, endFreq: 780, duration: 0.065, type: 'sine', gain: 0.045 },
  ],
};

export function playSfx(kind: SfxKind, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    for (const tone of SFX_PATTERNS[kind]) {
      const start = now + (tone.delay ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.freq, start);
      if (tone.endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, tone.endFreq), start + tone.duration);
      }
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(tone.gain, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + tone.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + tone.duration + 0.02);
    }
  } catch {
    /* ignore audio runtime errors */
  }
}
