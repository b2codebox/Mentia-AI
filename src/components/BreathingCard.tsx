import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles, Wind } from 'lucide-react';
import { cx, usePrefersReducedMotion } from '../lib/utils';

const PHASES = [
  { label: 'Breathe in', secs: 4, scale: 1 },
  { label: 'Hold', secs: 7, scale: 1 },
  { label: 'Breathe out', secs: 8, scale: 0.62 },
] as const;

const TOTAL_CYCLES = 4;

/** Never shrink past this: the count has to stay inside the disc. */
const MIN_SCALE = 0.62;

interface BreathState {
  running: boolean;
  phase: number;
  left: number;
  cycle: number;
  done: boolean;
}

const INITIAL: BreathState = { running: false, phase: 0, left: PHASES[0].secs, cycle: 1, done: false };

/** One-second step of the 4-7-8 timer (pure, so StrictMode double calls are safe). */
function step(s: BreathState): BreathState {
  if (!s.running) return s;
  if (s.left > 1) return { ...s, left: s.left - 1 };
  const next = (s.phase + 1) % PHASES.length;
  if (next === 0 && s.cycle >= TOTAL_CYCLES) return { ...s, running: false, done: true, left: 0 };
  return { ...s, phase: next, left: PHASES[next].secs, cycle: next === 0 ? s.cycle + 1 : s.cycle };
}

/**
 * Guided 4-7-8 breathing.
 *
 * The disc is always drawn in the Mentia pastels: colour is not motion. Only the
 * scaling is motion, so a reduced-motion visitor sees the same card, unsqueezed
 * and unprompted, with the count as the guide. They can opt in to the animation
 * with one button rather than being stuck with a dashed empty circle.
 */
export function BreathingCard({ compact = false }: { compact?: boolean }) {
  const prefersReduced = usePrefersReducedMotion();
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  const animate = motionOverride ?? !prefersReduced;

  const [s, setS] = useState<BreathState>(INITIAL);
  const { running, phase, left, cycle, done } = s;
  const tick = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    tick.current = window.setInterval(() => setS(step), 1000);
    return () => {
      if (tick.current) window.clearInterval(tick.current);
    };
  }, [running]);

  const reset = () => setS(INITIAL);
  const setRunning = (fn: (r: boolean) => boolean) => setS((st) => ({ ...st, running: fn(st.running) }));

  const current = PHASES[phase];
  const idle = !running && !done && phase === 0 && left === PHASES[0].secs && cycle === 1;
  const scale = idle || done ? 0.78 : Math.max(current.scale, MIN_SCALE);

  return (
    <section
      aria-label="4-7-8 breathing exercise"
      className={cx('card overflow-hidden', compact ? 'max-w-[420px]' : '')}
    >
      <div className="flex items-center justify-between gap-3 bg-card-2 px-4 py-2.5 text-onpastel">
        <span className="inline-flex items-center gap-2 text-[16px] font-semibold">
          <Wind size={18} aria-hidden /> 4-7-8 breathing
        </span>
        <span className="text-[14px]">
          Cycle {cycle} of {TOTAL_CYCLES}
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 px-4 py-5 sm:flex-row sm:items-center sm:gap-6">
        <div className="relative flex h-[150px] w-[150px] shrink-0 items-center justify-center">
          {/* full-size track, so you can see the edge of the breath */}
          <div className="absolute inset-0 rounded-full border border-dashed border-line opacity-70" aria-hidden />

          {/* the breath itself: Mentia pastels, always visible */}
          <div
            aria-hidden
            className={cx(
              'absolute inset-[9px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#FEEC8B,#BBF1F8_48%,#FCB5EB)] shadow-card',
              animate && 'breath-move',
            )}
            style={{
              transform: `scale(${animate ? scale : 0.92})`,
              // Duration lives in the CSS variable so .breath-move can override the
              // global reduced-motion clamp when the user opts in to the animation.
              ['--breath-ms' as string]: `${running ? current.secs : 0.42}s`,
            }}
          />

          {/* fixed inner disc keeps the count legible at any scale */}
          <span
            className="relative flex h-[74px] w-[74px] items-center justify-center rounded-full bg-surface/70 text-[30px] font-semibold tabular-nums text-ink shadow-sm backdrop-blur-[2px]"
            aria-hidden
          >
            {done ? '✓' : left}
          </span>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-[20px] font-semibold" aria-live="polite">
            {done ? 'Nice work. Notice how you feel.' : idle ? 'Ready when you are' : `${current.label}…`}
          </p>
          <p className="mt-1 text-[16px] text-muted">
            Inhale for 4 seconds, hold for 7, exhale slowly for 8.
          </p>

          {!animate && (
            <button
              type="button"
              onClick={() => setMotionOverride(true)}
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-brand-ink underline underline-offset-2 hover:no-underline"
            >
              <Sparkles size={14} aria-hidden /> Animate the circle
            </button>
          )}

          <div className="mt-3 flex justify-center gap-2 sm:justify-start">
            {done ? (
              <button type="button" className="primary-btn" onClick={reset}>
                <RotateCcw size={16} aria-hidden /> Again
              </button>
            ) : (
              <button type="button" className="primary-btn" data-demo="breathe" onClick={() => setRunning((r) => !r)}>
                {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                {running ? 'Pause' : idle ? 'Start' : 'Resume'}
              </button>
            )}
            {!idle && !done && (
              <button type="button" className="pill-btn" onClick={reset}>
                <RotateCcw size={16} aria-hidden /> Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
