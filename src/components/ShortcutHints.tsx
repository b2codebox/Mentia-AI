import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Keyboard } from 'lucide-react';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { staggerDelay } from '../lib/useExit';

/** Keyboard shortcuts that actually exist in the app. Keep this list honest:
 *  every row must name a handler that is wired up today. */
export const SHORTCUTS: Array<{ keys: string; label: string }> = [
  { keys: '?', label: 'Toggle demo guide' },
  { keys: 'Esc', label: 'Close menu, dialog or voice mode' },
  { keys: 'Enter', label: 'Send message (Shift+Enter for a new line)' },
  { keys: '↑ ↓', label: 'Move between menu items' },
  { keys: '← →', label: 'Switch Chat / Work / Mentia AI tabs' },
  { keys: '← →', label: 'Previous / next image (in the viewer)' },
  { keys: 'Tab', label: 'Move through controls' },
];

interface CtxState {
  x: number;
  y: number;
}

const clamp = (v: number, max: number) => Math.max(8, Math.min(v, max));

/** Right-click anywhere shows the shortcut hints at the cursor (instead of the
 *  browser menu only on the app surface) — a discoverable cheat-sheet, with a
 *  one-click way back to the normal menu. Dismisses on click/Esc/scroll. */
export function ShortcutHints() {
  const { showToast } = useStore();
  const [ctx, setCtx] = useState<CtxState | null>(null);
  const [exiting, setExiting] = useState(false);
  const timer = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setExiting(true);
    timer.current = window.setTimeout(() => {
      setCtx(null);
      setExiting(false);
    }, 100);
  }, []);

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      // Let native menus work on text fields and links — hints are for the app chrome.
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"], a')) return;
      e.preventDefault();
      if (timer.current) window.clearTimeout(timer.current);
      setExiting(false);
      setCtx({ x: e.clientX, y: e.clientY });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) close();
    };
    const onScroll = () => close();
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [close]);

  if (!ctx) return null;

  const w = 300;
  const left = clamp(ctx.x, window.innerWidth - w - 8);
  const top = clamp(ctx.y, window.innerHeight - 320);

  return createPortal(
    <div
      ref={panelRef}
      role="menu"
      aria-label="Keyboard shortcuts"
      className={cx('menu fixed w-[300px] animate-pop-in', exiting && 'menu-exit')}
      style={{ left, top, transformOrigin: 'top left', maxWidth: 'calc(100vw - 16px)' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-2 px-3 pb-1 pt-2">
        <Keyboard size={16} aria-hidden className="text-muted" />
        <span className="text-[14px] font-semibold">Shortcuts</span>
      </div>
      <ul className="pb-1">
        {SHORTCUTS.map((s, i) => (
          <li
            key={`${s.keys}-${i}`}
            className="stagger-row flex items-center justify-between gap-3 px-3 py-1.5 text-[14px]"
            style={{ animationDelay: staggerDelay(i) }}
          >
            <span className="text-muted">{s.label}</span>
            <kbd className="shrink-0 rounded-inner border border-line bg-hover px-1.5 py-0.5 font-mono text-[12px] tabular-nums">
              {s.keys}
            </kbd>
          </li>
        ))}
      </ul>
      <button
        type="button"
        role="menuitem"
        className="menu-item border-t border-line"
        onClick={() => {
          close();
          showToast('Tip: right-click again anywhere for these hints');
        }}
      >
        Got it
      </button>
    </div>,
    document.body,
  );
}
