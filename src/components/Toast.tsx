import { useEffect, useState } from 'react';
import { useStore } from '../store';

export function Toast() {
  const { toast } = useStore();
  const [leaving, setLeaving] = useState(false);
  // Exit is shorter than entrance (100ms pop-out) and starts just before the
  // store clears the toast at 2800ms, so it never just vanishes.
  useEffect(() => {
    if (!toast) return;
    setLeaving(false);
    const t = window.setTimeout(() => setLeaving(true), 2700);
    return () => window.clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-[80] flex justify-center px-4 md:bottom-8" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={`pointer-events-auto max-w-md rounded-2xl bg-ink px-4 py-2.5 text-center text-[16px] text-canvas shadow-pop origin-bottom ${leaving ? 'animate-pop-out' : 'animate-pop-in'}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}
