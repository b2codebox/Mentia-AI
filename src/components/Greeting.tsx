import { GREETINGS } from '../data/suggestions';
import { staggerDelay } from '../lib/useExit';
import { usePrefersReducedMotion } from '../lib/utils';
import type { Mode } from '../types';
import { MentiaMark } from './Icons';

/**
 * Phase 2 kinetic greeting (docs/inspirations-guideline.md, docs/motion.md).
 * Mentia mode only — the app's one bold move on the empty state. Each word
 * rises 6px and un-blurs over 320ms, 50ms apart (the house stagger), once.
 * Screen readers get the full sentence via aria-label; the word spans are
 * presentation-only. Under reduced motion — and in Chat/Work, where the
 * greeting is everyday chrome — it renders as plain text, no split.
 */
export function Greeting({ mode }: { mode: Mode }) {
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const text = GREETINGS[mode];
  const reduced = usePrefersReducedMotion();
  const kinetic = mode === 'mentia' && !reduced;
  const words = text.split(' ');

  return (
    <div>
      <p className="settle flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-ink">
        {mode === 'mentia' && <MentiaMark size={18} />}
        {today}
      </p>
      {kinetic ? (
        <h1 aria-label={text} className="mt-2 max-w-[18ch] text-balance text-[2.25rem] leading-[1.12] text-ink md:text-[3rem]">
          {words.map((word, i) => (
            <span
              key={`${i}-${word}`}
              aria-hidden
              className="greeting-word inline-block"
              style={{ animationDelay: staggerDelay(i, 8) }}
            >
              {word}
              {i < words.length - 1 ? '\u00a0' : ''}
            </span>
          ))}
        </h1>
      ) : (
        <h1 className="mt-2 max-w-[18ch] text-balance text-[2.25rem] leading-[1.12] text-ink md:text-[3rem]">{text}</h1>
      )}
    </div>
  );
}
