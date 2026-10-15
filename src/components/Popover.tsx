import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { cx, onMenuKeyDown, useDismiss } from '../lib/utils';

type Placement = 'bottom-start' | 'bottom-end' | 'top-start' | 'right-start' | 'bottom-center';

interface Props {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement>;
  placement?: Placement;
  label: string;
  className?: string;
  children: React.ReactNode;
}

/** Fixed-position menu rendered in a portal so scroll containers never clip it. */
export function Popover({ open, onClose, anchorRef, placement = 'bottom-start', label, className, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });

  const close = () => {
    const inside = panelRef.current?.contains(document.activeElement);
    onClose();
    if (inside) anchorRef.current?.focus();
  };

  useDismiss(open, close, [panelRef, anchorRef]);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = panelRef.current?.offsetWidth ?? 240;
    const clampLeft = (x: number) => Math.max(8, Math.min(x, vw - width - 8));
    let s: CSSProperties = {};
    switch (placement) {
      case 'bottom-start':
        s = { top: r.bottom + 6, left: clampLeft(r.left) };
        break;
      case 'bottom-center':
        s = { top: r.bottom + 6, left: clampLeft(r.left + r.width / 2 - width / 2) };
        break;
      case 'bottom-end':
        s = { top: r.bottom + 6, left: clampLeft(r.right - width) };
        break;
      case 'top-start':
        s = { bottom: vh - r.top + 6, left: clampLeft(r.left) };
        break;
      case 'right-start':
        s = { top: Math.min(r.top, vh - 260), left: r.right + 6 > vw - width ? clampLeft(r.left - width - 6) : r.right + 6 };
        break;
    }
    setStyle(s);
  }, [open, placement, anchorRef]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const first = panelRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([disabled]),[role="menuitemradio"]:not([aria-disabled="true"])',
    );
    first?.focus();
    const onResize = () => onCloseRef.current();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      ref={panelRef}
      role="menu"
      aria-label={label}
      style={{ position: 'fixed', maxWidth: 'calc(100vw - 16px)', ...style }}
      className={cx('menu', className)}
      onKeyDown={(e) => {
        onMenuKeyDown(e);
        if (e.key === 'Tab') onClose();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
