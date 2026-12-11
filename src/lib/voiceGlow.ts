// Loudness helpers for the voice orb. Pure apart from `levelOf`, so they can be tested.

/** Reads the current loudness (RMS, 0–1) of whatever feeds an analyser. */
export type LevelSource = () => number;

export function levelOf(analyser: AnalyserNode): LevelSource {
  const samples = new Float32Array(analyser.fftSize);
  return () => {
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / samples.length);
  };
}

/** RMS to a 0–1 animation level: speech sits around 0.02–0.15 RMS. */
export function loudness(rms: number, gain = 8): number {
  return Math.min(1, Math.max(0, rms - 0.01) * gain);
}

/**
 * Moves `current` toward `target` over `dt` seconds: quick to rise, slow to
 * fall, so the glow swells with each word and settles between them instead of
 * flickering.
 */
export function ease(current: number, target: number, dt: number): number {
  const rate = target > current ? 14 : 3.5;
  return current + (target - current) * (1 - Math.exp(-rate * Math.min(dt, 0.1)));
}
