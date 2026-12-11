// Email reminder opt-in, kept as pure functions so the rules can be tested
// offline (npm run test:notify) and cannot drift from the UI.
//
// This build has no server. The opt-in is recorded on the device: what the
// person agreed to, at what address, and when. Delivery is the part that
// arrives with hosted accounts, and the UI says so rather than pretending.

import type { CheckinSchedule, EmailReminders } from '../types';

/** Deliberately forgiving: one @, a dotted domain, no spaces. */
export function isValidEmail(value: string): boolean {
  const v = value.trim();
  if (!v || /\s/.test(v)) return false;
  if (v.length > 254) return false;
  return /^[^@]{1,64}@[^@.]+(\.[^@.]+)+$/.test(v);
}

/** The message to show under the field, or null when it is fine or empty. */
export function emailProblem(value: string): string | null {
  if (!value.trim()) return null;
  if (/\s/.test(value.trim())) return 'An email address cannot contain spaces.';
  if (!value.includes('@')) return 'Add the part after the @, like school.org.';
  return isValidEmail(value) ? null : 'That address does not look complete yet.';
}

/** Trim and lower-case the domain; leave the local part as typed. */
export function normaliseEmail(value: string): string {
  const v = value.trim();
  const at = v.lastIndexOf('@');
  if (at < 0) return v;
  return `${v.slice(0, at)}@${v.slice(at + 1).toLowerCase()}`;
}

export interface ReminderState {
  /** 'off' = not opted in, 'needs-email' = opted in but no usable address, 'ready'. */
  status: 'off' | 'needs-email' | 'ready';
  /** The reminders that would be emailed, in a stable order. */
  active: Array<'daily' | 'weekly'>;
  /** True when at least one reminder is switched on in the schedule itself. */
  hasSchedule: boolean;
}

/**
 * What the opt-in currently amounts to. A half-finished opt-in is reported as
 * such: it is never silently treated as "on", and it is never dropped either,
 * so returning to the page shows exactly what was left.
 */
export function reminderState(reminders: EmailReminders, schedule: CheckinSchedule): ReminderState {
  const hasSchedule = schedule.daily.on || schedule.weekly.on;
  const active = (['daily', 'weekly'] as const).filter(
    (kind) => reminders[kind] && schedule[kind].on,
  );
  if (!reminders.on) return { status: 'off', active, hasSchedule };
  if (!isValidEmail(reminders.email)) return { status: 'needs-email', active, hasSchedule };
  return { status: 'ready', active, hasSchedule };
}

/** "Daily check-in and weekly check-up", used in the confirmation line. */
export function describeActive(active: Array<'daily' | 'weekly'>): string {
  if (active.length === 0) return 'no reminders';
  if (active.length === 2) return 'the daily check-in and the weekly check-up';
  return active[0] === 'daily' ? 'the daily check-in' : 'the weekly check-up';
}

/** Default opt-in: present but off, so nothing is implied before a choice. */
export const DEFAULT_REMINDERS: EmailReminders = {
  email: '',
  on: false,
  daily: true,
  weekly: true,
};
