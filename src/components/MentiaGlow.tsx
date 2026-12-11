import type { ReactNode } from 'react';
import { cx } from '../lib/utils';

/**
 * The pastel ring and soft halo that identify Mentia AI.
 *
 * The gradient's angle is animated in CSS (`.mentia-glow` in src/index.css), so
 * the glow slowly travels around the shape instead of sitting still. Both the
 * Mentia tab and the Chat/Work handoff pill use this component, so the two read
 * as the same thing rather than two lookalikes that drift apart.
 *
 * Nothing here is interactive: the spans are aria-hidden decoration and the
 * caller keeps the button semantics.
 */
export function MentiaGlow({
  children,
  className,
  /** Ring thickness. The pill is smaller than the tab, so it takes a thinner ring. */
  pad = 'p-[3px]',
  /** Blur radius of the halo behind the ring. */
  halo = 'blur-[7px]',
}: {
  children: ReactNode;
  className?: string;
  pad?: string;
  halo?: string;
}) {
  return (
    <span className={cx('relative block rounded-full', className)}>
      {/* halo: same gradient, blurred, sitting behind the crisp ring */}
      <span
        className={cx('pointer-events-none absolute -inset-0.5 rounded-full mentia-glow mentia-halo', halo)}
        aria-hidden
      />
      {/* the ring itself */}
      <span className={cx('relative block rounded-full mentia-glow', pad)}>
        <span className="block rounded-full bg-surface">{children}</span>
      </span>
    </span>
  );
}
