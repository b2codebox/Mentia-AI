import { useMemo } from 'react';
import { BellRing, CalendarCheck, CalendarDays, CheckCircle2, Clock3, Moon, Sun } from 'lucide-react';
import { useStore } from '../store';
import { cx, todayISO } from '../lib/utils';
import {
  LONG_WEEKDAYS,
  dailyIsDue,
  describeDue,
  formatTime,
  nextDaily,
  nextWeekly,
  summariseWeek,
  upcoming,
} from '../lib/schedule';
import { MoodFace } from './Icons';

/**
 * Scheduled check-ins, for real.
 *
 * This used to be a mock page of cards with a "placeholder in this demo" toast.
 * It is now the place where the daily prompt and the weekly review are actually
 * configured: the times are stored in settings, the next occurrences are computed
 * from the clock, and the buttons take you to the check-in rather than to a popup.
 */
export function ScheduledView() {
  const { settings, setSchedule, moods, reviews, setView } = useStore();
  const { schedule } = settings;

  const now = new Date();
  const nextRun = useMemo(() => upcoming(schedule, now, 4), [schedule, now.toDateString()]);
  const summary = useMemo(() => summariseWeek(moods, now), [moods, now.toDateString()]);
  const due = dailyIsDue(schedule, moods, now);
  const checkedInToday = moods.some((m) => m.date === todayISO());
  const weekDone = !!reviews[weekKeyOf(now)];
  const nextDailyAt = nextDaily(schedule, now);
  const nextWeeklyAt = nextWeekly(schedule, now);

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 pb-12 pt-4 md:px-8 md:pt-6">
        <header>
          <h1 className="text-[28px] font-semibold tracking-tight">Scheduled</h1>
          <p className="mt-1 max-w-xl text-[16px] text-muted">
            A short daily check-in and a longer weekly one. Times are stored on this device and the next
            occurrence is worked out from your clock.
          </p>
        </header>

        {due && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <BellRing size={20} className="shrink-0 text-ink" aria-hidden />
            <p className="min-w-0 flex-1 text-[16px]">
              Your check-in was due at {formatTime(schedule.daily.time)}. One tap is enough.
            </p>
            <button type="button" className="primary-btn" onClick={() => setView('checkin')}>
              Check in now
            </button>
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {/* ---- daily ---- */}
          <section className="card p-4 sm:p-5" aria-labelledby="sched-daily">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sched-daily" className="flex items-center gap-2 text-[18px] font-semibold">
                  <Sun size={18} aria-hidden /> Daily check-in
                </h2>
                <p className="mt-1 text-[15px] leading-6 text-muted">One tap on a five-point scale.</p>
              </div>
              <Toggle
                label="Daily check-in reminder"
                on={schedule.daily.on}
                onChange={(on) => setSchedule({ daily: { on } })}
              />
            </div>

            <label className="mt-4 flex items-center justify-between gap-3 text-[15px]">
              <span className="text-muted">Time</span>
              <input
                type="time"
                value={formatTime(schedule.daily.time)}
                onChange={(e) => setSchedule({ daily: { time: e.target.value || schedule.daily.time } })}
                disabled={!schedule.daily.on}
                className="rounded-[10px] border border-line bg-surface px-2.5 py-1.5 text-[15px] tabular-nums outline-none focus:border-brand disabled:opacity-50"
              />
            </label>

            <p className="mt-3 flex items-start gap-2 text-[15px] text-muted">
              <Clock3 size={16} className="mt-0.5 shrink-0" aria-hidden />
              {schedule.daily.on ? (
                checkedInToday ? (
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <CheckCircle2 size={16} className="text-chart-green" aria-hidden /> Done today · next {describeDue(nextDailyAt, now)}
                  </span>
                ) : (
                  <span>Next {describeDue(nextDailyAt, now)}</span>
                )
              ) : (
                <span>Reminder off. You can still check in any time.</span>
              )}
            </p>

            <div className="mt-4 flex items-center gap-2 text-[14px] text-subtle">
              {[1, 2, 3, 4, 5].map((l) => (
                <MoodFace key={l} level={l} size={22} />
              ))}
              <span className="ml-1">{summary.days} of the last 7 days logged</span>
            </div>
          </section>

          {/* ---- weekly ---- */}
          <section className="card p-4 sm:p-5" aria-labelledby="sched-weekly">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sched-weekly" className="flex items-center gap-2 text-[18px] font-semibold">
                  <CalendarDays size={18} aria-hidden /> Weekly check-up
                </h2>
                <p className="mt-1 text-[15px] leading-6 text-muted">
                  Seven days at a glance, plus a note to yourself.
                </p>
              </div>
              <Toggle
                label="Weekly check-up reminder"
                on={schedule.weekly.on}
                onChange={(on) => setSchedule({ weekly: { on } })}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-[15px]">
              <label className="flex items-center gap-2 text-muted">
                Day
                <select
                  aria-label="Weekly check-up day"
                  value={schedule.weekly.day}
                  onChange={(e) => setSchedule({ weekly: { day: Number(e.target.value) } })}
                  disabled={!schedule.weekly.on}
                  className="rounded-[10px] border border-line bg-surface px-2 py-1.5 text-[15px] text-ink outline-none focus:border-brand disabled:opacity-50"
                >
                  {LONG_WEEKDAYS.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <input
                type="time"
                aria-label="Weekly check-up time"
                value={formatTime(schedule.weekly.time)}
                onChange={(e) => setSchedule({ weekly: { time: e.target.value || schedule.weekly.time } })}
                disabled={!schedule.weekly.on}
                className="rounded-[10px] border border-line bg-surface px-2.5 py-1.5 text-[15px] tabular-nums outline-none focus:border-brand disabled:opacity-50"
              />
            </div>

            <p className="mt-3 flex items-start gap-2 text-[15px] text-muted">
              <Clock3 size={16} className="mt-0.5 shrink-0" aria-hidden />
              {schedule.weekly.on ? (
                weekDone ? (
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <CheckCircle2 size={16} className="text-chart-green" aria-hidden /> Reviewed this week · next{' '}
                    {describeDue(nextWeeklyAt, now)}
                  </span>
                ) : (
                  <span>Next {describeDue(nextWeeklyAt, now)}</span>
                )
              ) : (
                <span>Reminder off. The review stays available on the Check-in page.</span>
              )}
            </p>

            <button type="button" className="pill-btn mt-4 w-full justify-center" onClick={() => setView('checkin')}>
              <CalendarCheck size={16} aria-hidden /> Open this week&rsquo;s review
            </button>
          </section>
        </div>

        {/* ---- upcoming ---- */}
        <section className="card mt-4 p-4 sm:p-5" aria-labelledby="sched-upcoming">
          <h2 id="sched-upcoming" className="text-[18px] font-semibold">
            Next up
          </h2>
          {nextRun.length === 0 ? (
            <p className="mt-2 text-[16px] text-muted">
              Both reminders are off. Turn one on above, or check in whenever you like — nothing here is
              compulsory.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {nextRun.map((o) => (
                <li key={`${o.kind}-${o.at.toISOString()}`} className="flex items-center gap-3 py-2.5 text-[16px]">
                  {o.kind === 'daily' ? (
                    <Sun size={18} className="shrink-0 text-muted" aria-hidden />
                  ) : (
                    <CalendarDays size={18} className="shrink-0 text-muted" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1">{o.kind === 'daily' ? 'Daily check-in' : 'Weekly check-up'}</span>
                  <span className={cx('shrink-0 tabular-nums', o.label === 'due now' ? 'font-semibold text-ink' : 'text-muted')}>
                    {o.label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="mt-4 flex items-center gap-2 px-1 text-[14px] text-subtle">
          <Moon size={14} aria-hidden /> Reminders appear in the app when it is open; nothing is sent by email or
          notification.
        </p>
      </div>
    </div>
  );
}

/** Local week key, mirroring lib/schedule's weekKey (kept out of render deps). */
function weekKeyOf(d: Date) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() - s.getDay());
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${s.getFullYear()}-${pad(s.getMonth() + 1)}-${pad(s.getDate())}`;
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => onChange(!on)}
      className={cx(
        'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
        on ? 'border-transparent bg-ink' : 'border-line bg-hover',
      )}
    >
      <span
        aria-hidden
        className={cx(
          'inline-block h-4.5 w-4.5 transform rounded-full bg-surface shadow-sm transition-transform',
          on ? 'translate-x-[22px]' : 'translate-x-[3px]',
        )}
        style={{ height: 18, width: 18 }}
      />
    </button>
  );
}
