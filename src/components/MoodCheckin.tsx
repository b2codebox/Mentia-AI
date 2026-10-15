import { CheckCircle2 } from 'lucide-react';
import { MOOD_LEVELS } from '../data/moods';
import { useStore } from '../store';
import { cx, todayISO } from '../lib/utils';
import { MoodFace } from './Icons';

/** One-tap daily mood scale (5 levels). Saved to localStorage via the store. */
export function MoodCheckin() {
  const { moods, checkIn, showToast } = useStore();
  const today = moods.find((m) => m.date === todayISO());

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="checkin-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="checkin-title" className="text-[18px] font-semibold">
          Daily check-in
        </h2>
        <span className="text-[14px] text-muted">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}
        </span>
      </div>
      <p className="mt-1 text-[16px] text-muted">How are you feeling today? One tap is enough.</p>

      <div role="radiogroup" aria-label="Mood today" className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-3">
        {MOOD_LEVELS.map((m) => {
          const selected = today?.level === m.level;
          return (
            <button
              key={m.level}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                checkIn(m.level);
                showToast(`Check-in saved: ${m.label}`);
              }}
              className={cx(
                'flex flex-col items-center gap-1.5 rounded-2xl border-2 px-0.5 py-2.5 transition-colors',
                selected ? 'border-ink bg-hover' : 'border-transparent hover:bg-hover',
              )}
            >
              <MoodFace level={m.level} size={44} />
              <span className="text-[14px] font-medium sm:text-[15px]">{m.label}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex min-h-[24px] items-center gap-1.5 text-[15px] text-muted" aria-live="polite">
        {today ? (
          <>
            <CheckCircle2 size={17} className="text-chart-green" aria-hidden />
            Saved for today. It now appears on your weekly chart.
          </>
        ) : (
          'Not checked in yet today.'
        )}
      </p>
    </section>
  );
}
