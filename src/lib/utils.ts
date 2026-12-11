import { useEffect, useState } from 'react';
import type { Mode } from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

/**
 * Retention policy for on-device history: keep the newest 50 chats, and drop
 * anything untouched for 30 days. Temporary chats are never stored, so they
 * never reach this function.
 */
export const MAX_CHATS = 50;
export const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function pruneChats<T extends { updatedAt: number }>(chats: T[], now = Date.now()): T[] {
  const fresh = chats.filter((c) => now - c.updatedAt < MAX_AGE_MS);
  return fresh.length > MAX_CHATS
    ? [...fresh].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS)
    : fresh;
}

export function todayISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Chat title from the first thing said, so Recents stays readable. */
export const titleFrom = (text: string) => {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > 38 ? t.slice(0, 36) + '…' : t || 'New chat';
};

/**
 * Titles for Mentia chats.
 *
 * The sidebar is in plain view of anyone who looks at the screen, so a Mentia
 * title must never repeat what the person wrote: a chat that starts "I want to
 * kill myself" would display that sentence in the chat list. The titles are
 * neutral, carry no mood label, and stay short.
 */
export const MENTIA_TITLES = [
  'A hard day',
  'Something on your mind',
  'Talking it through',
  'A quiet check-in',
  'Time for yourself',
] as const;

/** Rotate the list so several Mentia rows stay distinguishable. */
export const mentiaTitle = (index = 0) =>
  MENTIA_TITLES[Math.abs(Math.trunc(index)) % MENTIA_TITLES.length];

/**
 * Title for a new chat. Only Chat and Work may quote the first message; a
 * Mentia chat gets a discreet title instead.
 */
export const chatTitle = (mode: Mode, text: string, mentiaIndex = 0) =>
  mode === 'mentia' ? mentiaTitle(mentiaIndex) : titleFrom(text);

export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mql: MediaQueryList;
    try {
      mql = window.matchMedia(query);
    } catch {
      return;
    }
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mql: MediaQueryList;
    try {
      mql = window.matchMedia(query);
    } catch {
      return;
    }
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, [query]);
  return matches;
}

/** Close on Escape and on a click outside `ref`. */
export function useDismiss(
  open: boolean,
  onClose: () => void,
  refs: Array<React.RefObject<HTMLElement>>,
) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (refs.some((r) => r.current?.contains(t))) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);
}

/** Arrow-key navigation between [role=menuitem] elements inside a menu. */
export function onMenuKeyDown(e: React.KeyboardEvent<HTMLElement>) {
  const items = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled]),[role="menuitemradio"]:not([aria-disabled="true"])'),
  );
  if (!items.length) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    items[(i + 1) % items.length].focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    items[(i - 1 + items.length) % items.length].focus();
  } else if (e.key === 'Home') {
    e.preventDefault();
    items[0].focus();
  } else if (e.key === 'End') {
    e.preventDefault();
    items[items.length - 1].focus();
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
