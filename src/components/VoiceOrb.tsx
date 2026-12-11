import { useEffect, useRef, type MutableRefObject } from 'react';
import { cx } from '../lib/utils';
import { ease, loudness, type LevelSource } from '../lib/voiceGlow';
import { MentiaMark } from './Icons';

/**
 * What the orb listens to. Written by the voice screens many times a second,
 * read once per frame here, so nothing goes through React state.
 */
export interface OrbLevels {
  /** Microphone loudness (RMS). 0 while muted or not listening. */
  user: number;
  /** Mentia's speech as it plays, or null when nothing can be measured. */
  voice: LevelSource | null;
}

export function useOrbLevels() {
  return useRef<OrbLevels>({ user: 0, voice: null });
}

/**
 * The person's voice moves the circle (it grows as they talk). Mentia's voice
 * moves the glow behind it: it swells, brightens and spreads with her words,
 * and a second, counter-turning layer blooms out on the louder ones. With
 * nobody talking the glow breathes slowly so the call never looks frozen.
 */
export function VoiceOrb({ levels, spinning, reduced }: { levels: MutableRefObject<OrbLevels>; spinning: boolean; reduced: boolean }) {
  const halo = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const bloom = useRef<HTMLSpanElement>(null);
  const core = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    let last = performance.now();
    let user = 0;
    let voice = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      user = ease(user, loudness(levels.current.user), dt);
      voice = ease(voice, loudness(levels.current.voice?.() ?? 0, 7), dt);
      // Fades out as either voice takes over.
      const breath = (1 - Math.max(user, voice)) * 0.035 * Math.sin((now / 1000) * ((2 * Math.PI) / 4.5));

      if (halo.current) halo.current.style.transform = `scale(${1 + breath + user * 0.35 + voice * 0.5})`;
      if (glow.current) {
        glow.current.style.opacity = String(0.6 + voice * 0.4);
        glow.current.style.filter = `blur(${24 + voice * 14}px) saturate(${1 + voice * 0.7}) brightness(${1 + voice * 0.12})`;
      }
      if (bloom.current) {
        bloom.current.style.opacity = String(voice * 0.75);
        bloom.current.style.transform = `scale(${1.05 + voice * 0.45})`;
      }
      if (core.current) core.current.style.transform = `scale(${1 + user * 0.22 + voice * 0.03})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [levels, reduced]);

  return (
    <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
      {/* Scaling sits on wrappers so it does not fight the spin animation. */}
      <span ref={halo} className="absolute inset-0" aria-hidden>
        <span
          ref={glow}
          className={cx('absolute inset-0 rounded-full bg-mentia-ring opacity-70 blur-xl', !reduced && spinning && 'animate-ring-spin')}
        />
        {!reduced && (
          <span ref={bloom} className="absolute inset-0 opacity-0">
            <span
              className={cx('absolute -inset-3 rounded-full bg-mentia-ring blur-2xl', spinning && 'animate-ring-spin')}
              style={{ animationDirection: 'reverse', animationDuration: '9s' }}
            />
          </span>
        )}
      </span>
      <span ref={core} className="relative flex h-32 w-32 items-center justify-center rounded-full bg-surface shadow-pop">
        <MentiaMark size={64} />
      </span>
    </div>
  );
}
