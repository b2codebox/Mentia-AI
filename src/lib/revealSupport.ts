// "Get support now" behind the crisis follow-up pill.
//
// The pill sits directly under the support card, so a plain scroll usually moves
// nothing and looks broken. This brings the card into view, flashes it once, and
// moves focus to its heading so screen-reader users land somewhere useful.
//
// Kept DOM-agnostic (a minimal document-like interface) so it can be checked in
// Node without a browser.

export interface SupportTarget {
  scrollIntoView?: (opts?: { behavior?: 'auto' | 'smooth'; block?: 'start' | 'center' | 'nearest' | 'end' }) => void;
  classList: { add: (c: string) => void; remove: (c: string) => void };
  querySelector: (sel: string) => unknown;
  setAttribute?: (name: string, value: string) => void;
  focus?: (opts?: { preventScroll?: boolean }) => void;
}

export interface SupportDoc {
  getElementById: (id: string) => SupportTarget | null;
}

export interface SupportWindow {
  matchMedia?: (query: string) => { matches: boolean };
  setTimeout: (fn: () => void, ms: number) => unknown;
}

export const SUPPORT_FLASH_CLASS = 'support-flash';
export const SUPPORT_FLASH_MS = 1600;

/**
 * Returns true when the card was found and revealed. False means the caller
 * should tell the person something useful instead of doing nothing.
 */
export function revealSupport(
  messageId: string,
  doc: SupportDoc = document as unknown as SupportDoc,
  win: SupportWindow = window as unknown as SupportWindow,
): boolean {
  const target = doc.getElementById(`support-${messageId}`);
  if (!target) return false;

  const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  // "nearest" scrolls only if the card is actually off-screen, so pressing the
  // pill when the card is already visible does not jump the conversation.
  target.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });

  // Restart the flash even if it is still running from an earlier press.
  target.classList.remove(SUPPORT_FLASH_CLASS);
  target.classList.add(SUPPORT_FLASH_CLASS);
  win.setTimeout(() => target.classList.remove(SUPPORT_FLASH_CLASS), SUPPORT_FLASH_MS);

  const heading = target.querySelector('h3') as SupportTarget | null;
  const focusable = heading ?? target;
  focusable.setAttribute?.('tabindex', '-1');
  focusable.focus?.({ preventScroll: true });

  return true;
}
