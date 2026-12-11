import { useCallback, useEffect, useRef, useState } from 'react';

/** Keep a closing surface mounted for its exit animation, then unmount it.
 *  Works however the parent closed it (item click, Escape, backdrop): when
 *  `open` flips false we play the exit for `exitMs` and only then unmount.
 *  Exits are always shorter than entrances, never a hard cut. */
export function useExit(open: boolean, onClose: () => void, exitMs: number) {
  const [mounted, setMounted] = useState(open);
  const [exiting, setExiting] = useState(false);
  const timer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    if (open) {
      setExiting(false);
      setMounted(true);
      return;
    }
    if (mounted) {
      setExiting(true);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setMounted(false);
        setExiting(false);
      }, exitMs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, exitMs]);

  const requestClose = useCallback(() => {
    if (!exiting) onCloseRef.current();
  }, [exiting]);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  return { mounted: mounted || open, exiting, requestClose };
}

/** Stagger delay: 50 ms per row, capped so long lists never crawl. */
export const staggerDelay = (index: number, cap = 8) => `${Math.min(index, cap) * 50}ms`;
