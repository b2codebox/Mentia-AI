import { LifeBuoy, Phone, UserRound } from 'lucide-react';
import { SUPPORT } from '../data/support';
import { useStore } from '../store';
import { CounsellorCards } from './CounsellorCards';

/**
 * The one number the card leads with. 112 reaches the emergency services
 * across the EU, the UK and most of Europe, so it is the safest single action
 * when the person's country is unknown. It is a tap target, not prose.
 */
const PRIMARY = { number: '112', where: 'EU, UK and most of Europe' };

/**
 * Everything else sits behind "More numbers": four numbers in a row is a
 * directory, and a directory is not an action. In a supported region these are
 * the local helplines; elsewhere, other countries' emergency numbers.
 */
const OTHER_NUMBERS = [
  { number: '999', where: 'UK' },
  { number: '911', where: 'US & Canada' },
  { number: '000', where: 'Australia' },
];

/**
 * Shown instead of a breathing exercise when the lexicon detects a crisis, and
 * in every mode. Static and local on purpose: no network call, no telemetry,
 * nothing that can fail or log what the person wrote. The region is already
 * known by the time it renders.
 */
export function CrisisCard() {
  const { region } = useStore();
  const local = region === 'OTHER' ? null : SUPPORT[region];
  const where = local?.label ?? PRIMARY.where;
  const more = local
    ? local.helplines.map((h) => ({ number: h.number, where: `${h.name} · ${h.hours}` }))
    : OTHER_NUMBERS;

  return (
    <>
      <section
        className="mt-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900 dark:bg-red-950/40"
        aria-label="Urgent support options"
      >
        <h3 className="flex items-center gap-2 text-[16px] font-semibold">
          <LifeBuoy size={18} aria-hidden className="text-red-600 dark:text-red-400" />
          If you need help right now
        </h3>

        <a
          href={`tel:${PRIMARY.number}`}
          aria-label={`Call ${PRIMARY.number}, the emergency number in ${where}`}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-[17px] font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <Phone size={18} aria-hidden /> Call {PRIMARY.number}
        </a>
        <p className="mt-1.5 text-center text-[14px] text-muted">{where}</p>

        <details className="mt-3 border-t border-red-200 pt-2 dark:border-red-900">
          <summary data-demo="more-numbers" className="cursor-pointer text-[15px] font-medium">More numbers</summary>
          <ul className="mt-2 space-y-1.5">
            {more.map((n) => (
              <li key={n.number}>
                <a
                  href={`tel:${n.number.replace(/\s/g, '')}`}
                  aria-label={`Call ${n.number}, ${local ? n.where : `the emergency number in ${n.where}`}`}
                  className="inline-flex items-baseline gap-1.5 font-semibold underline decoration-red-400 underline-offset-2 hover:text-red-700 dark:hover:text-red-300"
                >
                  <span className="whitespace-nowrap">{n.number}</span>
                  <span className="text-[13px] font-normal text-muted">{n.where}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[14px] text-muted">If you have already hurt yourself, call now.</p>
        </details>

        <div className="mt-3 space-y-2 border-t border-red-200 pt-3 text-[15px] leading-6 dark:border-red-900">
          <p className="flex gap-2">
            <UserRound size={16} aria-hidden className="mt-[5px] shrink-0 text-red-600 dark:text-red-400" />
            <span>
              <strong>Tell a person nearby.</strong> A parent, teacher, or a friend's parent. “I'm not okay” is a complete
              sentence; you don't have to explain.
            </span>
          </p>
          <p className="flex gap-2">
            <LifeBuoy size={16} aria-hidden className="mt-[5px] shrink-0 text-red-600 dark:text-red-400" />
            <span>
              <strong>Stay with people</strong> until you have spoken to someone. Being alone makes this harder than it needs
              to be.
            </span>
          </p>
        </div>

        <p className="mt-3 text-[14px] text-muted">
          This is a prototype. It is not monitored, and nobody is alerted when you write here. Please use the call button
          above or a person you trust.
        </p>
      </section>
      <CounsellorCards />
    </>
  );
}
