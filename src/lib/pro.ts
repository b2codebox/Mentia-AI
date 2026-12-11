// "Register as a professional": a demo of how a licensed professional would
// sign up, prove who they are and see who is waiting for them.
//
// Nothing here is real. There is no account server, no identity provider and
// no licence register: verification is a timed animation, and every request on
// the dashboard is a made-up sample. Pure functions only, so
// `npm run test:pro` can check them without a browser.

import { ROLES, type Country, type RoleId } from '../data/support.ts';

/** What is kept on the device after sign-up. Deliberately has no password. */
export interface ProProfile {
  name: string;
  email: string;
  roleId: RoleId;
  country: Country;
  licenceNo: string;
  issuer: string;
  since: number;
  verifiedAt: number;
}

/** What the sign-up form holds while it is open. The password never leaves it. */
export interface ProForm {
  name: string;
  email: string;
  password: string;
  roleId: RoleId;
  country: Country;
  licenceNo: string;
  since: string;
}

export const EMPTY_FORM: ProForm = {
  name: '',
  email: '',
  password: '',
  roleId: 'freelance',
  country: 'RO',
  licenceNo: '',
  since: '',
};

/** The one-click demo professional. A made-up person on a reserved domain. */
export const DEMO_FORM: ProForm = {
  name: 'Dr. Ana Popescu',
  email: 'ana.popescu@example.com',
  password: 'demo-password',
  roleId: 'freelance',
  country: 'RO',
  licenceNo: 'RO-48213',
  since: '2016',
};

/** Who issues the licence in each region. Shown as text only, with no logo. */
export const ISSUERS: Record<Country, string> = {
  RO: 'College of Psychologists of Romania',
  DE: 'State Chamber of Psychotherapists',
};

/** Two letters for the country, a dash, five digits. A demo format, not a real one. */
export const LICENCE_FORMAT = /^[A-Z]{2}-\d{5}$/;

export type FormErrors = Partial<Record<keyof ProForm, string>>;

export function accountErrors(f: ProForm): FormErrors {
  const e: FormErrors = {};
  if (f.name.trim().length < 3) e.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email.';
  if (f.password.length < 8) e.password = 'Use at least 8 characters.';
  if (!ROLES.some((r) => r.id === f.roleId)) e.roleId = 'Choose a role.';
  return e;
}

export function licenceErrors(f: ProForm, year = new Date().getFullYear()): FormErrors {
  const e: FormErrors = {};
  const no = f.licenceNo.trim().toUpperCase();
  if (!LICENCE_FORMAT.test(no)) e.licenceNo = 'Format: two letters, a dash, five digits (e.g. RO-48213).';
  else if (!no.startsWith(f.country)) e.licenceNo = `A ${f.country} licence starts with ${f.country}-.`;
  const since = Number(f.since);
  if (!Number.isInteger(since) || since < 1960 || since > year) e.since = `Enter a year between 1960 and ${year}.`;
  return e;
}

/** The steps the Digital ID check walks through, in order. Timing is cosmetic. */
export const VERIFY_STEPS = [
  { id: 'document', label: 'ID document scanned', ms: 900 },
  { id: 'face', label: 'Face matched to the document', ms: 1100 },
  { id: 'register', label: 'Licence found in the register', ms: 1000 },
  { id: 'active', label: 'Licence is active', ms: 700 },
] as const;

/** Turn a finished form into what is stored. The password is dropped here. */
export function profileFrom(f: ProForm, now: number): ProProfile {
  return {
    name: f.name.trim(),
    email: f.email.trim(),
    roleId: f.roleId,
    country: f.country,
    licenceNo: f.licenceNo.trim().toUpperCase(),
    issuer: ISSUERS[f.country],
    since: Number(f.since),
    verifiedAt: now,
  };
}

export type Channel = 'chat' | 'video';
export type RequestStatus = 'waiting' | 'in-call' | 'completed';

/** A made-up request for the dashboard. Never built from a real conversation. */
export interface SampleRequest {
  id: string;
  sample: true;
  /** No names: a first initial and an age, like a real queue would show. */
  who: string;
  age: number;
  topic: string;
  /** One line in the person's own words, written for the demo. */
  note: string;
  channel: Channel;
  roleId: RoleId;
  waitingMin: number;
  priority: 'routine' | 'soon';
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'req-1',
    sample: true,
    who: 'M.',
    age: 16,
    topic: 'Exam stress',
    note: 'Finals in two weeks and I can’t sleep before tests.',
    channel: 'video',
    roleId: 'freelance',
    waitingMin: 4,
    priority: 'soon',
  },
  {
    id: 'req-2',
    sample: true,
    who: 'L.',
    age: 15,
    topic: 'Friendships',
    note: 'My group stopped talking to me and I don’t know why.',
    channel: 'chat',
    roleId: 'school',
    waitingMin: 9,
    priority: 'routine',
  },
  {
    id: 'req-3',
    sample: true,
    who: 'S.',
    age: 17,
    topic: 'Low mood',
    note: 'Feeling flat for a few weeks, nothing seems fun.',
    channel: 'video',
    roleId: 'freelance',
    waitingMin: 12,
    priority: 'soon',
  },
  {
    id: 'req-4',
    sample: true,
    who: 'A.',
    age: 14,
    topic: 'Family arguments',
    note: 'Lots of shouting at home lately. Want to talk it through.',
    channel: 'chat',
    roleId: 'graduate',
    waitingMin: 18,
    priority: 'routine',
  },
  {
    id: 'req-5',
    sample: true,
    who: 'D.',
    age: 18,
    topic: 'Sleep',
    note: 'Up until 3am on my phone most nights.',
    channel: 'chat',
    roleId: 'freelance',
    waitingMin: 26,
    priority: 'routine',
  },
];

export const roleOf = (id: RoleId) => ROLES.find((r) => r.id === id) ?? ROLES[0];

export function averageWait(reqs: Pick<SampleRequest, 'waitingMin'>[]): number {
  if (!reqs.length) return 0;
  return Math.round(reqs.reduce((s, r) => s + r.waitingMin, 0) / reqs.length);
}

/** mm:ss for the call timer. */
export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
