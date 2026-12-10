import { Clock, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';

// Mockup. None of these people exist, and the screen has to say so: someone in a
// crisis must not sit waiting for a reply.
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
            <ul className="mt-2 space-y-1 self-stretch text-left text-[13px] leading-5 text-muted">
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
          </li>
        ))}
      </ul>

      <p className="mt-3 text-[14px] text-muted">These are examples, not real people. For help now, use the call button above.</p>
    </section>
  );
}
