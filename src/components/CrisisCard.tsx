import { LifeBuoy, Phone, UserRound } from 'lucide-react';
import { CounsellorCards } from './CounsellorCards';

/**
 * Tappable numbers. On a phone this is the difference between reading a number
 * and being able to dial it, so each one is a tel: link rather than prose.
 */
const EMERGENCY_NUMBERS = [
  { number: '112', where: 'EU & UK' },
  { number: '911', where: 'US & Canada' },
  { number: '999', where: 'UK' },
  { number: '000', where: 'Australia' },
];

/**
 * Shown instead of a breathing exercise when the lexicon detects a crisis.
 * Static and local on purpose: no network call, no telemetry, nothing that can
 * fail or log what the person wrote. Numbers are the common ones; localise
 * before shipping to a real audience.
 */
export function CrisisCard() {
  return (
    <>
      <section
        className="mt-3 rounded-2xl border border-danger/30 bg-danger/10 p-4"
        aria-label="Urgent support options"
      >
        <h3 className="flex items-center gap-2 text-[16px] font-semibold">
          <LifeBuoy size={18} aria-hidden className="text-danger" />
          If you need help right now
        </h3>
        <ul className="settle mt-2 space-y-2 text-[15px] leading-6">
          <li className="flex gap-2">
            <Phone size={16} aria-hidden className="mt-[5px] shrink-0 text-danger" />
            <span>
              <strong>Emergency:</strong>{' '}
              {EMERGENCY_NUMBERS.map((n) => (
                <a
                  key={n.number}
                  href={`tel:${n.number}`}
                  aria-label={`Call ${n.number}, the emergency number in ${n.where}`}
                  className="mr-2 inline-flex items-baseline gap-1 font-semibold underline decoration-danger/60 underline-offset-2 hover:text-danger"
                >
                  {n.number}
                  <span className="text-[13px] font-normal text-muted no-underline">{n.where}</span>
                </a>
              ))}
              <br />
              If you have already hurt yourself, call now.
            </span>
          </li>
          <li className="flex gap-2">
            <UserRound size={16} aria-hidden className="mt-[5px] shrink-0 text-danger" />
            <span>
              <strong>Tell a person nearby.</strong> A parent, teacher, or a friend's parent. “I'm not okay” is a complete
              sentence; you don't have to explain.
            </span>
          </li>
          <li className="flex gap-2">
            <LifeBuoy size={16} aria-hidden className="mt-[5px] shrink-0 text-danger" />
            <span>
              <strong>Stay with people</strong> until you have spoken to someone. Being alone makes this harder than it needs
              to be.
            </span>
          </li>
        </ul>
        <p className="settle mt-3 text-[14px] text-muted">
          This is a prototype. It is not monitored, and nobody is alerted when you write here. Please use the numbers above
          or a person you trust.
        </p>
      </section>
      <CounsellorCards />
    </>
  );
}
