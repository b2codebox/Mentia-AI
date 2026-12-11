import type { Support } from '../lib/spoken';
import { cx } from '../lib/utils';
import { BreathingCard } from './BreathingCard';
import { CounsellorCards } from './CounsellorCards';
import { CrisisCard } from './CrisisCard';

/**
 * The help shown under a voice conversation: the same cards the chat uses, side
 * by side on a laptop so nothing important is below the fold.
 */
export function VoiceSupport({ support }: { support: Support }) {
  if (support.crisis) {
    return (
      <div className="grid w-full max-w-6xl shrink-0 items-start gap-x-3 text-left lg:grid-cols-[2fr_3fr]">
        <CrisisCard compact />
      </div>
    );
  }
  if (!support.breathing && !support.counsellor) return null;

  const both = support.breathing && support.counsellor;
  return (
    <div className={cx('grid w-full shrink-0 items-start gap-3 text-left', both ? 'max-w-5xl lg:grid-cols-2' : 'max-w-xl')}>
      {support.breathing && (
        <div className="settle">
          <BreathingCard />
        </div>
      )}
      {support.counsellor && (
        <div className="settle">
          {/* The agent says this aloud; a screen reader needs to hear that the cards arrived. */}
          <p role="status" className="sr-only">
            Here are some licensed professionals you could reach out to.
          </p>
          <CounsellorCards compact urgent={false} />
        </div>
      )}
    </div>
  );
}
