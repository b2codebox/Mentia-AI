/**
 * Phase 7 interface sounds — opt-in experiment (docs/inspirations-guideline.md §9).
 *
 * Three rules, all enforced here rather than at call sites:
 * 1. **Default off.** Nothing plays unless `enabled` was explicitly turned on
 *    in Settings. The store owns that flag; this module only honours it.
 * 2. **Never on crisis/error paths.** Call sites pass only `send`, `receive`,
 *    and `toggle`. There is deliberately no error/crisis sound in the API.
 * 3. **Created on a gesture, never before.** The AudioContext is built lazily
 *    on the first `play()` call (which, in practice, follows a click/keypress
 *    — send and toggle are both gestures; receive landing follows send).
 *    Browser autoplay policies therefore never block us, and we never try.
 *
 * Sounds are synthesised — no audio assets, no licence surface. Levels are
 * deliberately quiet (peak gain ≤0.08) with short envelopes so they read as
 * feedback, not notification noise in a classroom.
 */

export type UiSound = 'send' | 'receive' | 'toggle';

/** Peak gains per sound. Exported for tests so "quiet" is asserted, not vibes. */
export const SOUND_GAIN: Record<UiSound, number> = {
  send: 0.06,
  receive: 0.05,
  toggle: 0.04,
};

/** Fundamental frequencies (Hz). Exported for tests/determinism. */
export const SOUND_FREQ: Record<UiSound, { from: number; to: number }> = {
  send: { from: 660, to: 880 },
  receive: { from: 523, to: 392 },
  toggle: { from: 440, to: 440 },
};

interface CtxLike {
  currentTime: number;
  destination: unknown;
  createOscillator: () => {
    type: OscillatorType;
    frequency: { setValueAtTime: (v: number, t: number) => void; exponentialRampToValueAtTime: (v: number, t: number) => void };
    connect: (n: unknown) => void;
    start: (t: number) => void;
    stop: (t: number) => void;
  };
  createGain: () => {
    gain: { setValueAtTime: (v: number, t: number) => void; exponentialRampToValueAtTime: (v: number, t: number) => void };
    connect: (n: unknown) => void;
  };
  resume?: () => Promise<void>;
  state?: string;
}

let ctx: CtxLike | null = null;
let enabled = false;

export function setUiSoundEnabled(on: boolean): void {
  enabled = on;
}

export function uiSoundEnabled(): boolean {
  return enabled;
}

/** Node-env / test hook: inject a fake context or reset to lazy browser creation. */
export function _setAudioContextForTests(fake: CtxLike | null): void {
  ctx = fake;
}

function browserContext(): CtxLike | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const AC = (window as unknown as { AudioContext?: new () => CtxLike; webkitAudioContext?: new () => CtxLike }).AudioContext
    ?? (window as unknown as { webkitAudioContext?: new () => CtxLike }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

/**
 * Plays one micro-sound if enabled. Safe to call anywhere: no-op when off,
 * when no AudioContext exists, or if creation/resume fails. Never throws —
 * a sound must never break a send.
 */
export function playUiSound(sound: UiSound): void {
  if (!enabled) return;
  const ac = browserContext();
  if (!ac) return;
  try {
    if (ac.state === 'suspended' && ac.resume) void ac.resume();
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const { from, to } = SOUND_FREQ[sound];
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + 0.09);
    gain.gain.setValueAtTime(SOUND_GAIN[sound], t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  } catch {
    // Intentionally silent: audio failure is never user-facing.
  }
}
