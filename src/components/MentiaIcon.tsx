import type { LucideIcon } from 'lucide-react';
import { cx } from '../lib/utils';

/**
 * Mentia's colours as an icon stroke.
 *
 * The pastel ring in `MentiaGlow` is a *fill*: the same colours drawn as a thin
 * stroke disappear on a white surface, so the stops are deepened in light mode
 * and kept pastel in dark mode. The stops are styled in `src/index.css`
 * (`.mentia-stop-*`) rather than inlined, which is what lets the `.dark` class
 * change them.
 */
export const MENTIA_STROKE = 'url(#mentia-stroke)';

/**
 * The gradient definition itself. Mounted once by `App`; every icon refers to it
 * by id, so the SVG costs one node instead of one per icon.
 */
export function MentiaIconDefs() {
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
      <defs>
        <linearGradient id="mentia-stroke" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" className="mentia-stop-1" />
          <stop offset="35%" className="mentia-stop-2" />
          <stop offset="65%" className="mentia-stop-3" />
          <stop offset="100%" className="mentia-stop-4" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** A Lucide icon painted in the Mentia gradient. */
export function MentiaIcon({
  icon: Icon,
  size = 19,
  className,
}: {
  icon: LucideIcon;
  size?: number;
  className?: string;
}) {
  return (
    <Icon
      size={size}
      color={MENTIA_STROKE}
      strokeWidth={2.1}
      aria-hidden
      className={cx('shrink-0', className)}
    />
  );
}

/**
 * Scheduled: a plain calendar whose *check* alone is in Mentia colours, so the
 * row reads as part of the same family without tinting the whole icon.
 * The paths mirror Lucide's `CalendarCheck`.
 */
export function ScheduledIcon({ size = 19, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cx('shrink-0', className)}
    >
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
      <path d="m9 16 2 2 4-4" stroke={MENTIA_STROKE} strokeWidth={2.3} />
    </svg>
  );
}
