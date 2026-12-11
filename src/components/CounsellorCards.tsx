import { Clock, Lock, MessageCircle, ShieldCheck, Sparkles, Video } from 'lucide-react';
import { ROLES } from '../data/support';
import { useStore } from '../store';
import { Character } from './Character';
import { FindHelp } from './FindHelp';

// Mockup. None of these people exist, and the screen has to say so: someone in a
// crisis must not sit waiting for a reply. The roles are shared with the "Talk to
// a person" dialog; the services under "Find someone near you" are real.

/** Shown under the emergency numbers: people the person could talk to next. */
export function CounsellorCards() {
  const { openPerson, voiceOpen } = useStore();

  return (
    <section className="mt-3 rounded-2xl border border-line bg-surface p-4 text-left" aria-label="Licensed support">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex items-center gap-2 text-[16px] font-semibold">
          <Sparkles size={18} aria-hidden className="text-brand-ink" />
          Talk to a licensed professional
        </h3>
        <span className="rounded-full bg-track px-2 py-0.5 text-[12px] font-medium text-muted">Example profiles</span>
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {ROLES.map((r) => (
          <li key={r.id} className="flex flex-col items-center rounded-xl border border-line bg-canvas p-3 text-center">
            <Character role={r.id} className="h-16 w-16 shrink-0 rounded-full" />
            <p className="mt-2 text-[14px] font-semibold leading-5">{r.role}</p>
            <p className="mt-1 text-[13px] leading-5 text-muted">{r.detail}</p>
            <ul className="mb-3 mt-2 space-y-1 self-stretch text-left text-[13px] leading-5 text-muted">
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
            {/* Not during a voice call: the dialog would open behind the call screen. */}
            {!voiceOpen && (
              <button type="button" className="pill-btn mt-auto px-3 py-1.5 text-[14px]" onClick={() => openPerson(r.id)}>
                Choose<span className="sr-only"> {r.role}</span>
              </button>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-3 text-[14px] text-muted">These are examples, not real people. For help now, use the call button above.</p>

      <details className="mt-3 border-t border-line pt-3">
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
