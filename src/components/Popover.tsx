import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { cx, onMenuKeyDown, useDismiss } from '../lib/utils';
import { useExit } from '../lib/useExit';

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

  // Exit is shorter than entrance (100ms out vs 150ms in). We stay mounted
  // through the exit, then tell the parent to actually close.
  const { mounted, exiting, requestClose } = useExit(open, onClose, 100);

  const close = () => {
    const inside = panelRef.current?.contains(document.activeElement);
    requestClose();
    if (inside) anchorRef.current?.focus();
  };

  useDismiss(mounted, close, [panelRef, anchorRef]);

  useLayoutEffect(() => {
    if (!mounted || !anchorRef.current) return;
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
  }, [mounted, placement, anchorRef]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!mounted || exiting) return;
    const first = panelRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]:not([disabled]),[role="menuitemradio"]:not([aria-disabled="true"])',
    );
    first?.focus();
    const onResize = () => onCloseRef.current();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mounted, exiting]);

  if (!mounted) return null;
  const origin =
    placement === 'bottom-end'
      ? 'top right'
      : placement === 'right-start'
        ? 'left center'
        : placement === 'top-start'
          ? 'bottom left'
          : 'top left';
  return createPortal(
    <div
      ref={panelRef}
      role="menu"
      aria-label={label}
      style={{ position: 'fixed', maxWidth: 'calc(100vw - 16px)', transformOrigin: origin, ...style }}
      className={cx('menu', exiting && 'menu-exit', className)}
      onKeyDown={(e) => {
        onMenuKeyDown(e);
        if (e.key === 'Tab') close();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
