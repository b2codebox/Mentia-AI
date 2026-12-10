// Check-in scheduling, as pure functions.
//
// Everything here is computed from the current clock rather than stored as a
// timestamp: a saved "next check-in" goes stale the moment the tab is closed, and
// a wrong one is worse than none. The settings only hold the wall-clock time the
// person chose.
import type { CheckinSchedule, MoodEntry } from '../types.ts';

export const LONG_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const DEFAULT_SCHEDULE: CheckinSchedule = {
  daily: { on: true, time: '20:00' },
  weekly: { on: true, time: '18:00', day: 0 },
};

export interface Occurrence {
  kind: 'daily' | 'weekly';
  /** When it is due next. */
  at: Date;
  /** "Tonight at 20:00", "Sunday 18:00". */
  label: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "20:00" -> { h: 20, m: 0 }; falls back to 20:00 on nonsense input. */
export function parseTime(time: string): { h: number; m: number } {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(time.trim());
  if (!m) return { h: 20, m: 0 };
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return { h, m: min };
}

export const formatTime = (time: string) => {
  const { h, m } = parseTime(time);
  return `${pad(h)}:${pad(m)}`;
};

/** The next daily check-in: today at the chosen time, or tomorrow if it has passed. */
export function nextDaily(schedule: CheckinSchedule, now = new Date()): Date {
  const { h, m } = parseTime(schedule.daily.time);
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  return at;
}

/** The next weekly check-up on the chosen weekday and time. */
export function nextWeekly(schedule: CheckinSchedule, now = new Date()): Date {
  const { h, m } = parseTime(schedule.weekly.time);
  const day = ((schedule.weekly.day % 7) + 7) % 7;
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  const delta = (day - at.getDay() + 7) % 7;
  at.setDate(at.getDate() + delta);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 7);
  return at;
}

/** Human wording for a due time, relative to `now`. */
export function describeDue(at: Date, now = new Date()): string {
  const mins = Math.round((at.getTime() - now.getTime()) / 60_000);
  const time = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayOf = new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
  const days = Math.round((dayOf - today) / 86_400_000);

  if (mins <= 0) return 'due now';
  if (mins < 60) return `in ${mins} min`;
  if (days === 0) return `today at ${time}`;
  if (days === 1) return `tomorrow at ${time}`;
  if (days < 7) return `${LONG_WEEKDAYS[at.getDay()]} at ${time}`;
  return `${at.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} at ${time}`;
}

/**
 * The next few check-ins across both types, soonest first. Disabled types are
 * left out entirely rather than shown greyed: a schedule you switched off is not
 * an upcoming event.
 */
export function upcoming(schedule: CheckinSchedule, now = new Date(), count = 4): Occurrence[] {
  const out: Occurrence[] = [];
  // Two of each at most: a list of four consecutive evenings buries the weekly
  // review and makes the schedule look like a chore list.
  const perKind = Math.max(1, Math.ceil(count / 2));
  if (schedule.daily.on) {
    let at = nextDaily(schedule, now);
    for (let i = 0; i < perKind; i++) {
      out.push({ kind: 'daily', at: new Date(at), label: describeDue(at, now) });
      const next = new Date(at);
      next.setDate(next.getDate() + 1);
      at = next;
    }
  }
  if (schedule.weekly.on) {
    let at = nextWeekly(schedule, now);
    for (let i = 0; i < perKind; i++) {
      out.push({ kind: 'weekly', at: new Date(at), label: describeDue(at, now) });
      const next = new Date(at);
      next.setDate(next.getDate() + 7);
      at = next;
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, count);
}

/** ISO-ish week key (yyyy-mm-dd of the Sunday), used to store one review per week. */
export function weekKey(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - d.getDay());
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Last `n` days as ISO dates, oldest first, for streaks and missed days. */
export function lastDays(n: number, now = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - (n - 1 - i));
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
}

export interface WeekSummary {
  /** Number of saved check-ins in the last seven days. */
  days: number;
  /** Mean level of those check-ins, or undefined when there are none. */
  average?: number;
  best?: { date: string; level: number };
  worst?: { date: string; level: number };
  /** Consecutive days ending today with a check-in. */
  streak: number;
  /** How many of the last seven days were missed. */
  missed: number;
}

export function summariseWeek(moods: MoodEntry[], now = new Date()): WeekSummary {
  const days = lastDays(7, now);
  const inWeek = days.map((date) => moods.find((m) => m.date === date)).filter(Boolean) as MoodEntry[];
  const levels = inWeek.map((m) => m.level);
  const sorted = [...inWeek].sort((a, b) => b.level - a.level);

  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (!moods.some((m) => m.date === days[i])) break;
    streak++;
  }

  return {
    days: inWeek.length,
    average: levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : undefined,
    best: sorted[0],
    worst: sorted[sorted.length - 1],
    streak,
    missed: days.length - inWeek.length,
  };
}

/** True once today's check-in is still missing and the chosen time has passed. */
export function dailyIsDue(schedule: CheckinSchedule, moods: MoodEntry[], now = new Date()): boolean {
  if (!schedule.daily.on) return false;
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (moods.some((m) => m.date === today)) return false;
  const { h, m } = parseTime(schedule.daily.time);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}
