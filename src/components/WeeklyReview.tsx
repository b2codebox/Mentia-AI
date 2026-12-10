import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { MOOD_LEVELS } from '../data/moods';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { describeDue, nextWeekly, summariseWeek, weekKey } from '../lib/schedule';
import { MoodFace } from './Icons';

const PROMPTS = [
  'What took the most out of you this week?',
  'What helped, even a little?',
  'What would make next week lighter?',
];

/**
 * The weekly check-up: the same numbers as the chart, said in words, plus one
 * note saved per week. Distinct from the daily tap: that asks how today was, this
 * asks what the week was like, which is the question people cannot answer in one
 * button.
 */
export function WeeklyReview() {
  const { moods, reviews, saveReview, showToast, settings } = useStore();
  const summary = useMemo(() => summariseWeek(moods), [moods]);
  const key = weekKey();
  const saved = reviews[key] ?? '';
  const [draft, setDraft] = useState(saved);
  const [dirty, setDirty] = useState(false);

  // A saved note can change underneath us (wipe data), so re-sync when the week
  // or the stored value changes and there is nothing unsaved to lose.
  useEffect(() => {
    if (!dirty) setDraft(saved);
  }, [saved, dirty]);

  const startsOn = new Date(`${key}T00:00:00`);

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="weekly-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="weekly-title" className="flex items-center gap-2 text-[18px] font-semibold">
          <CalendarCheck size={18} aria-hidden /> Weekly check-up
        </h2>
        <span className="text-[14px] text-muted">Week of {startsOn.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
      </div>

      {summary.days === 0 ? (
        <p className="mt-2 text-[16px] leading-6 text-muted">
          No check-ins in the last seven days yet. The daily tap is the input for this page — once there are a
          few, this turns into a summary instead of a form.
        </p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-hover px-2 py-2.5">
              <dt className="text-[14px] text-muted">Days logged</dt>
              <dd className="text-[20px] font-semibold tabular-nums">{summary.days}/7</dd>
            </div>
            <div className="rounded-xl bg-hover px-2 py-2.5">
              <dt className="text-[14px] text-muted">Average</dt>
              <dd className="text-[20px] font-semibold tabular-nums">
                {summary.average ? summary.average.toFixed(1) : '—'}
                <span className="text-[14px] font-normal text-muted"> /5</span>
              </dd>
            </div>
            <div className="rounded-xl bg-hover px-2 py-2.5">
              <dt className="text-[14px] text-muted">Streak</dt>
              <dd className="text-[20px] font-semibold tabular-nums">{summary.streak}d</dd>
            </div>
          </dl>

          <p className="mt-3 text-[16px] leading-6">
            {summary.average && summary.average < 2.5
              ? 'This week has been heavy. That is worth saying out loud, and worth telling someone who can check in on you.'
              : summary.missed > 3
                ? 'Most days went unlogged. That is not a failure — it is information about how the week went.'
                : summary.streak >= 3
                  ? 'A few days in a row now. The pattern matters more than any single day.'
                  : 'Mix of days. Looking at them together is usually more useful than remembering the worst one.'}
          </p>

          {summary.best && summary.worst && summary.best.date !== summary.worst.date && (
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                Best <MoodFace level={summary.best.level} size={20} /> {MOOD_LEVELS[summary.best.level - 1].label}
              </span>
              <span className="inline-flex items-center gap-1.5">
                Hardest <MoodFace level={summary.worst.level} size={20} /> {MOOD_LEVELS[summary.worst.level - 1].label}
              </span>
            </p>
          )}
        </>
      )}

      <div className="mt-4">
        <label htmlFor="weekly-note" className="text-[15px] font-medium">
          A note for this week
        </label>
        <p className="mt-0.5 text-[14px] text-muted">
          {PROMPTS.join(' ')} Anything you write stays on this device.
        </p>
        <textarea
          id="weekly-note"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setDirty(true);
          }}
          rows={3}
          placeholder="One or two lines is enough…"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-[16px] leading-6 outline-none placeholder:text-subtle focus:border-brand"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="primary-btn"
            disabled={!dirty && draft.trim() === saved.trim()}
            onClick={() => {
              saveReview(draft);
              setDirty(false);
              showToast(draft.trim() ? 'Weekly check-up saved' : 'Weekly note cleared');
            }}
          >
            <Sparkles size={16} aria-hidden /> {saved ? 'Update weekly check-up' : 'Save weekly check-up'}
          </button>
          {saved && !dirty && (
            <span className="inline-flex items-center gap-1.5 text-[14px] text-muted">
              <CheckCircle2 size={15} className="text-chart-green" aria-hidden /> Saved for this week
            </span>
          )}
          {dirty && <span className="text-[14px] text-subtle">Unsaved changes</span>}
        </div>
      </div>

      <p className={cx('mt-3 text-[14px] text-subtle')}>
        {settings.schedule.weekly.on
          ? `Next weekly check-up ${describeDue(nextWeekly(settings.schedule), new Date())}. You can open this page any time.`
          : 'Weekly reminders are off. This review still works whenever you want it.'}
      </p>
    </section>
  );
}
