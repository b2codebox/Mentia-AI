import { useStore } from '../store';

export function Toast() {
  const { toast } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-[80] flex justify-center px-4 md:bottom-8" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="pointer-events-auto max-w-md rounded-2xl bg-ink px-4 py-2.5 text-center text-[16px] text-canvas shadow-pop animate-fade-in">
          {toast.text}
        </div>
      )}
    </div>
  );
}
