import { Clock, Lock, MessageCircle, ShieldCheck, Sparkles, Video } from 'lucide-react';
import { ROLES, type RoleId } from '../data/support';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { Character } from './Character';
import { FindHelp } from './FindHelp';

// Mockup. None of these people exist, and the screen has to say so: someone in a
// crisis must not sit waiting for a reply. The roles are shared with the "Talk to
// a person" dialog; the services under "Find someone near you" are real.

/**
 * People the person could talk to next. Shown under the emergency numbers
 * (`urgent`), and on its own in a voice call once they have been listened to.
 */
export function CounsellorCards({ urgent = true, compact = false }: { urgent?: boolean; compact?: boolean }) {
  const { openPerson, voiceOpen, setVoiceOpen } = useStore();

  // The dialog would open behind the call screen, so the call ends first. That
  // also saves its words to the chat, ready to be picked for sharing.
  const choose = (role: RoleId) => {
    if (voiceOpen) setVoiceOpen(null);
    openPerson(role);
  };

  return (
    <section className={cx('mt-3 rounded-2xl border border-line bg-surface text-left', compact ? 'p-3' : 'p-4')} aria-label="Licensed support">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className={cx('flex items-center gap-2 font-semibold', compact ? 'text-[15px]' : 'text-[16px]')}>
          <Sparkles size={18} aria-hidden className="text-brand-ink" />
          Talk to a licensed professional
        </h3>
        <span className="rounded-full bg-track px-2 py-0.5 text-[12px] font-medium text-muted">Example profiles</span>
      </div>

      <ul className={cx(compact ? 'mt-2 space-y-1.5' : 'mt-3 space-y-2')}>
        {ROLES.map((r) => (
          <li key={r.id} className={cx('flex flex-wrap items-center rounded-xl border border-line bg-canvas', compact ? 'gap-2.5 p-2' : 'gap-3 p-3')}>
            <Character role={r.id} className={cx('shrink-0 self-start rounded-full', compact ? 'h-10 w-10' : 'h-14 w-14')} />
            {/* The basis makes the button drop to its own line on a narrow phone. */}
            <div className="min-w-0 flex-1 basis-48">
              <p className={cx('font-semibold leading-5', compact ? 'text-[14px]' : 'text-[15px]')}>{r.role}</p>
              {!compact && <p className="mt-0.5 text-[13px] leading-5 text-muted">{r.detail}</p>}
              <ul className={cx('flex flex-wrap gap-x-3 text-muted', compact ? 'mt-0.5 text-[12px] leading-[18px]' : 'mt-1.5 gap-y-1 text-[13px] leading-5')}>
                <li className="flex gap-1.5 text-brand-ink">
                  <ShieldCheck size={14} aria-hidden className="mt-[3px] shrink-0" />
                  {r.licence}
                </li>
                <li className="flex gap-1.5">
                  <MessageCircle size={14} aria-hidden className="mt-[3px] shrink-0" />
                  Speaks: {r.languages}
                </li>
                <li className="flex gap-1.5">
                  <Clock size={14} aria-hidden className="mt-[3px] shrink-0" />
                  {r.wait}
                </li>
                <li className={r.video ? 'flex gap-1.5' : 'flex gap-1.5 opacity-70'}>
                  {r.video ? (
                    <Video size={14} aria-hidden className="mt-[3px] shrink-0" />
                  ) : (
                    <Lock size={14} aria-hidden className="mt-[3px] shrink-0" />
                  )}
                  {r.video ? 'Video calls' : 'Video calls locked'}
                </li>
              </ul>
            </div>
            <button type="button" className="pill-btn ml-auto shrink-0 px-3 py-1.5 text-[14px]" onClick={() => choose(r.id)}>
              Choose<span className="sr-only"> {r.role}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className={cx('text-muted', compact ? 'mt-2 text-[13px] leading-5' : 'mt-3 text-[14px]')}>
        These are examples, not real people.{urgent && ' For help now, use the call button.'}
        {voiceOpen && ' Choosing someone ends this call.'}
      </p>

      <details className={cx('border-t border-line', compact ? 'mt-2 pt-2' : 'mt-3 pt-3')}>
        <summary data-demo="find-help" className="cursor-pointer text-[15px] font-medium">
          Find a real service near you
        </summary>
        <div className="mt-3">
          <FindHelp />
        </div>
      </details>
    </section>
  );
}
