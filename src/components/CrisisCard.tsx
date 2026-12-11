import { LifeBuoy, Phone, UserRound } from 'lucide-react';
import { SUPPORT } from '../data/support';
import { useStore } from '../store';
import { cx } from '../lib/utils';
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
 * known by the time it renders. `compact` is for the voice screen, where the
 * card has to fit beside the counsellors on a laptop.
 */
export function CrisisCard({ compact = false }: { compact?: boolean }) {
  const { region } = useStore();
  const local = region === 'OTHER' ? null : SUPPORT[region];
  const where = local?.label ?? PRIMARY.where;
  const more = local
    ? local.helplines.map((h) => ({ number: h.number, where: `${h.name} · ${h.hours}` }))
    : OTHER_NUMBERS;

  return (
    <>
      <section
        className={cx('mt-3 rounded-2xl border border-danger/30 bg-danger/10 dark:border-danger/50 dark:bg-danger/10', compact ? 'p-3' : 'p-4')}
        aria-label="Urgent support options"
      >
        <h3 className={cx('flex items-center gap-2 font-semibold', compact ? 'text-[15px]' : 'text-[16px]')}>
          <LifeBuoy size={18} aria-hidden className="text-danger" />
          If you need help right now
        </h3>

        <a
          href={`tel:${PRIMARY.number}`}
          aria-label={`Call ${PRIMARY.number}, the emergency number in ${where}`}
          className={cx('flex w-full items-center justify-center gap-2 rounded-xl bg-danger px-4 font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger', compact ? 'mt-2 py-2 text-[16px]' : 'mt-3 py-3 text-[17px]')}
        >
          <Phone size={18} aria-hidden /> Call {PRIMARY.number}
        </a>
        <p className={cx('text-center text-muted', compact ? 'mt-1 text-[13px]' : 'mt-1.5 text-[14px]')}>{where}</p>

        <details className={cx('border-t border-danger/30 pt-2 dark:border-danger/50', compact ? 'mt-2' : 'mt-3')}>
          <summary data-demo="more-numbers" className="cursor-pointer text-[15px] font-medium">More numbers</summary>
          <ul className="mt-2 space-y-1.5">
            {more.map((n) => (
              <li key={n.number}>
                <a
                  href={`tel:${n.number.replace(/\s/g, '')}`}
                  aria-label={`Call ${n.number}, ${local ? n.where : `the emergency number in ${n.where}`}`}
                  className="inline-flex items-baseline gap-1.5 font-semibold underline decoration-danger underline-offset-2 hover:text-danger"
                >
                  <span className="whitespace-nowrap">{n.number}</span>
                  <span className="text-[13px] font-normal text-muted">{n.where}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[14px] text-muted">If you have already hurt yourself, call now.</p>
        </details>

        <div className={cx('border-t border-danger/30 dark:border-danger/50', compact ? 'mt-2 space-y-1 pt-2 text-[13px] leading-5' : 'mt-3 space-y-2 pt-3 text-[15px] leading-6')}>
          <p className="flex gap-2">
            <UserRound size={16} aria-hidden className={cx('shrink-0 text-danger', compact ? 'mt-[2px]' : 'mt-[5px]')} />
            <span>
              <strong>Tell a person nearby.</strong> A parent, teacher, or a friend's parent. “I'm not okay” is a complete
              sentence; you don't have to explain.
            </span>
          </p>
          <p className="flex gap-2">
            <LifeBuoy size={16} aria-hidden className={cx('shrink-0 text-danger', compact ? 'mt-[2px]' : 'mt-[5px]')} />
            <span>
              <strong>Stay with people</strong> until you have spoken to someone. Being alone makes this harder than it needs
              to be.
            </span>
          </p>
        </div>
      </section>
      <CounsellorCards compact={compact} />
    </>
  );
}
