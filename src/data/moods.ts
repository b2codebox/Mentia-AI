// Seed data for the Weekly Mood History chart (Sun–Sat). Values are on a 1–5 scale.
// Saved daily check-ins (localStorage) replace the "mood" value for their weekday
// when the entry falls inside the current week.

import type { MoodEntry } from '../types';

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export interface WeekPoint {
  day: (typeof WEEKDAYS)[number];
  mood: number;
  calm: number;
  energy: number;
  /** true when "mood" comes from a saved check-in */
  checkedIn?: boolean;
}

export const SEED_WEEK: WeekPoint[] = [
  { day: 'Sun', mood: 2.6, calm: 3.0, energy: 2.2 },
  { day: 'Mon', mood: 3.6, calm: 2.4, energy: 3.2 },
  { day: 'Tue', mood: 2.4, calm: 3.4, energy: 2.6 },
  { day: 'Wed', mood: 3.2, calm: 2.2, energy: 3.8 },
  { day: 'Thu', mood: 4.4, calm: 3.0, energy: 2.8 },
  { day: 'Fri', mood: 3.0, calm: 4.0, energy: 3.6 },
  { day: 'Sat', mood: 3.8, calm: 3.4, energy: 4.2 },
];

export const SERIES = [
  { key: 'mood', label: 'Mood', color: 'rgb(var(--chart-cyan))' },
  { key: 'calm', label: 'Calm', color: 'rgb(var(--chart-pink))' },
  { key: 'energy', label: 'Energy', color: 'rgb(var(--chart-green))' },
] as const;

export const MOOD_LEVELS = [
  { level: 1, label: 'Awful', color: '#F7A8C8' },
  { level: 2, label: 'Low', color: '#E5CEFB' },
  { level: 3, label: 'Okay', color: '#BBF1F8' },
  { level: 4, label: 'Good', color: '#B7F2CE' },
  { level: 5, label: 'Great', color: '#FEEC8B' },
] as const;

function startOfWeek(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() - s.getDay());
  return s;
}

export function buildWeek(entries: MoodEntry[], now = new Date()): WeekPoint[] {
  const start = startOfWeek(now).getTime();
  const end = start + 7 * 86_400_000;
  const week = SEED_WEEK.map((p) => ({ ...p }));
  entries.forEach((e) => {
    const [y, m, d] = e.date.split('-').map(Number);
    const t = new Date(y, m - 1, d).getTime();
    if (t >= start && t < end) {
      const idx = new Date(t).getDay();
      week[idx] = { ...week[idx], mood: e.level, checkedIn: true };
    }
  });
  return week;
}
