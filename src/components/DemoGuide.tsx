import { useEffect, useRef } from 'react';
import { Presentation, X } from 'lucide-react';
import { DEMO_STEPS } from '../data/demoGuide';
import { useStore } from '../store';

/** Small, non-blocking panel so the presenter can keep clicking through the app. */
export function DemoGuide() {
  const { demoOpen, setDemoOpen } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!demoOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDemoOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [demoOpen, setDemoOpen]);

  if (!demoOpen) return null;
  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="demo-guide-title"
      className="fixed inset-x-3 bottom-[84px] z-50 max-h-[70dvh] overflow-y-auto rounded-3xl border border-line bg-surface p-4 shadow-pop animate-pop-in origin-bottom-right md:inset-x-auto md:bottom-5 md:right-5 md:w-[400px]"
    >
      <div className="flex items-center justify-between">
        <h2 id="demo-guide-title" className="inline-flex items-center gap-2 text-[18px] font-semibold">
          <Presentation size={19} aria-hidden /> Demo guide
        </h2>
        <button ref={closeRef} type="button" className="icon-btn -mr-1" onClick={() => setDemoOpen(false)} aria-label="Close demo guide">
          <X size={20} aria-hidden />
        </button>
      </div>
      <p className="mt-0.5 text-[15px] text-muted">Five steps to show teachers what Mentia AI adds.</p>
      <ol className="mt-3 space-y-3">
        {DEMO_STEPS.map((s, i) => (
          <li key={i} className="stagger-row flex gap-3" style={{ animationDelay: `${i * 50}ms` }}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-card-1 text-[14px] font-semibold text-onpastel">{i + 1}</span>
            <div>
              <p className="text-[16px] font-medium leading-6">{s.click}</p>
              <p className="text-[15px] leading-6 text-muted">{s.shows}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[14px] text-subtle">
        Press <kbd className="rounded border border-line px-1.5 font-mono">?</kbd> to toggle this panel.
      </p>
    </aside>
  );
}
