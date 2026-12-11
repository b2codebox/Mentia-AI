import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx, usePrefersReducedMotion } from './utils';

/**
 * Phase 5 reveal-once (docs/inspirations-guideline.md §5, docs/motion.md).
 * Wraps a section: hidden (opacity 0, +6px) until it first scrolls into
 * view, then plays the existing `row-in` travel exactly once and stays.
 * Reuses the house animation — no new motion language.
 *
 * Gates:
 * - `prefers-reduced-motion` → rendered visible immediately. (The global
 *   CSS clamp also zeroes the animation, but opacity would still start at 0,
 *   so we skip the hidden state entirely.)
 * - No IntersectionObserver (SSR, old browser, unit env) → visible.
 * - `delay` staggers siblings at the house 50ms step, capped by the caller.
 * - `as` is fixed to a `<div>` wrapper: sections keep their own semantics
 *   inside; we never restyle headings or landmarks here.
 */
interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Extra entrance delay in ms (house stagger is 50ms steps). */
  delay?: number;
}

export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  if (visible) {
    return (
      <div ref={ref} className={cx('stagger-row', className)} style={{ animationDelay: `${delay}ms` }}>
        {children}
      </div>
    );
  }
  return (
    <div ref={ref} className={cx('opacity-0', className)} aria-hidden={false}>
      {children}
    </div>
  );
}
