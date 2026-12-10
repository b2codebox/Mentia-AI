import { useState } from 'react';
import { Clock, Lock, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';

// Mockup. None of these people exist and nothing is ever sent, and the screen has
// to say so: someone in a crisis must not sit waiting for a reply.
const COUNSELLORS = [
  {
    id: 'university',
    title: 'Verified counsellor',
    service: 'University Counselling Service',
    languages: 'English, Romanian, German',
    reply: 'Replies in about 15 min',
    look: { bg: '#FBE6CF', skin: '#E9B48F', hair: '#4A2E23', shirt: '#2F6F62', long: true },
  },
  {
    id: 'youth',
    title: 'Youth therapist',
    service: 'Community Wellbeing Centre',
    languages: 'English, Romanian',
    reply: 'Replies in about 30 min',
    look: { bg: '#DCEBF5', skin: '#B97F5A', hair: '#1F1A17', shirt: '#3B5C8C', long: false },
  },
  {
    id: 'school',
    title: 'School counsellor',
    service: 'Student Support Team',
    languages: 'English, German',
    reply: 'Replies within 1 hour',
    look: { bg: '#E6EFDD', skin: '#F2C7A5', hair: '#A8602F', shirt: '#8A4F7D', long: true },
  },
];

const FIELDS = [
  { key: 'concern', label: 'Main concern' },
  { key: 'urgency', label: 'Urgency' },
  { key: 'contact', label: 'Preferred' },
] as const;

type PassNote = Record<(typeof FIELDS)[number]['key'], string>;

function Avatar({ look }: { look: (typeof COUNSELLORS)[number]['look'] }) {
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 rounded-full" aria-hidden>
      <rect width="64" height="64" fill={look.bg} />
      {look.long && <path d="M17 29c0-22 30-22 30 0v18H17z" fill={look.hair} />}
      <path d="M12 64c0-24 40-24 40 0z" fill={look.shirt} />
      <rect x="28" y="36" width="8" height="10" rx="4" fill={look.skin} />
      <circle cx="32" cy="29" r="11" fill={look.skin} />
      <path d="M21 28c0-17 22-17 22 0-6 0-11-3-13-7-2 4-5 6-9 7z" fill={look.hair} />
      <circle cx="28" cy="30" r="1.3" fill="#2B1D17" />
      <circle cx="36" cy="30" r="1.3" fill="#2B1D17" />
      <path d="M28 34.5q4 3.5 8 0" fill="none" stroke="#2B1D17" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** Shown under the emergency numbers: people the person could talk to next. */
export function CounsellorCards() {
  const [note, setNote] = useState<PassNote>({ concern: 'feeling unsafe', urgency: 'high', contact: 'anonymous chat' });
  const [editing, setEditing] = useState<keyof PassNote | null>(null);
  const [shared, setShared] = useState(false);

  return (
    <section className="mt-3 rounded-2xl border border-line bg-surface p-4 text-left" aria-label="Example counsellors">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex items-center gap-2 text-[16px] font-semibold">
          <Sparkles size={18} aria-hidden className="text-brand-ink" />
          Recommended for you
        </h3>
        <span className="rounded-full bg-track px-2 py-0.5 text-[12px] font-medium text-muted">Example profiles</span>
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {COUNSELLORS.map((c) => (
          <li key={c.id} className="flex flex-col items-center rounded-xl border border-line bg-canvas p-3 text-center">
            <Avatar look={c.look} />
            <p className="mt-2 text-[14px] font-semibold leading-5">
              {c.title} – {c.service}
            </p>
            <ul className="mb-3 mt-2 space-y-1 self-stretch text-left text-[13px] leading-5 text-muted">
              <li className="flex gap-1.5">
                <MessageCircle size={14} aria-hidden className="mt-[3px] shrink-0" />
                Speaks: {c.languages}
              </li>
              <li className="flex gap-1.5">
                <Clock size={14} aria-hidden className="mt-[3px] shrink-0" />
                {c.reply}
              </li>
              <li className="flex gap-1.5 text-brand-ink">
                <ShieldCheck size={14} aria-hidden className="mt-[3px] shrink-0" />
                Verified &amp; trusted
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setShared(true)}
              aria-label={`Share my PassNote with ${c.title}, ${c.service}`}
              className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-2 py-2 text-[13px] font-medium text-white"
            >
              <Lock size={14} aria-hidden className="shrink-0" />
              Share my PassNote
            </button>
          </li>
        ))}
      </ul>

      {shared && (
        <p role="status" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[14px] text-red-700 dark:bg-red-950 dark:text-red-300">
          Nothing was sent. These are examples, so nobody will reply. If you need help now, call a number above or tell someone
          nearby.
        </p>
      )}

      <div className="mt-3 rounded-xl border border-line p-3">
        <p className="text-[14px] font-semibold">Your PassNote preview</p>
        <ul className="mt-2 space-y-1.5">
          {FIELDS.map((f) => (
            <li key={f.key} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-1.5 text-[14px]">
              {editing === f.key ? (
                <label className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="shrink-0">{f.label}:</span>
                  <input
                    autoFocus
                    value={note[f.key]}
                    onChange={(e) => setNote({ ...note, [f.key]: e.target.value })}
                    onKeyDown={(e) => {
                      // Escape would otherwise also close voice mode.
                      if (e.key === 'Enter' || e.key === 'Escape') {
                        e.stopPropagation();
                        setEditing(null);
                      }
                    }}
                    className="min-w-0 flex-1 rounded border border-line bg-canvas px-2 outline-none focus:border-brand"
                  />
                </label>
              ) : (
                <span>
                  {f.label}: {note[f.key]}
                </span>
              )}
              <button
                type="button"
                onClick={() => setEditing(editing === f.key ? null : f.key)}
                aria-label={`${editing === f.key ? 'Save' : 'Edit'} ${f.label.toLowerCase()}`}
                className="shrink-0 text-[13px] font-medium text-brand-ink"
              >
                {editing === f.key ? 'Done' : 'Edit'}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
