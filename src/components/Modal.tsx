import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cx } from '../lib/utils';
import { useExit } from '../lib/useExit';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** hide the visual title (still announced to screen readers) */
  hideTitle?: boolean;
  className?: string;
  children: React.ReactNode;
}

const FOCUSABLE = 'button:not([disabled]),[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';

/** Accessible dialog: Escape closes, focus is trapped inside and restored on close. */
export function Modal({ open, onClose, title, hideTitle, className, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { mounted, exiting } = useExit(open, onClose, 160);

  useEffect(() => {
    if (!mounted || exiting) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
      if (e.key === 'Tab' && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      previous?.focus?.();
    };
  }, [mounted, exiting]);

  if (!mounted) return null;
  return createPortal(
    <div className="sheet-safe fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" >
      <div className={cx("absolute inset-0 bg-black/40 animate-fade-in", exiting && "backdrop-exit")} onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'relative max-h-[92dvh] w-full overflow-hidden rounded-t-3xl border border-line bg-surface shadow-pop animate-modal-in sm:rounded-3xl',
          exiting && 'modal-exit',
          className ?? 'sm:max-w-lg',
        )}
      >
        <div className={cx('flex items-center justify-between px-5 pt-4', hideTitle && 'sr-only')}>
          <h2 className="text-[18px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="icon-btn -mr-2" aria-label="Close">
            <X size={20} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
