import type { CSSProperties, PointerEvent } from 'react';

export const TILT_MAX_DEG = 4;
export const TILT_PERSPECTIVE = 700;

/**
 * Pure tilt maths, kept separate so tests can assert the cap without a DOM.
 * Pointer position is normalised to [-1, 1] across the element; rotation is
 * capped at TILT_MAX_DEG on each axis (Phase 3 spec: ≤4°).
 */
export function tiltFor(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): { rx: number; ry: number } {
  const px = rect.width > 0 ? ((clientX - rect.left) / rect.width) * 2 - 1 : 0;
  const py = rect.height > 0 ? ((clientY - rect.top) / rect.height) * 2 - 1 : 0;
  const clamp = (v: number) => Math.max(-TILT_MAX_DEG, Math.min(TILT_MAX_DEG, v));
  return { rx: clamp(-py * TILT_MAX_DEG), ry: clamp(px * TILT_MAX_DEG) };
}

/** True tilt is pointer-fine only: mouse/trackpad, no touch, no reduced motion. */
export function tiltAllowed(env?: { hover?: boolean; pointer?: string; reduced?: boolean }): boolean {
  if (env) return env.hover === true && env.pointer === 'fine' && env.reduced !== true;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Phase 3 pointer-fine tilt (docs/inspirations-guideline.md §3, docs/motion.md).
 * Attach to a `<button>` via spread props. Transform is written straight to
 * the node's style on pointermove (no React re-render per move) and cleared
 * on leave; transition lives in `.tilt-card` so return-to-rest eases over
 * 200ms while tracking stays immediate-ish. Never fights `.press-lift`:
 * while pressed the global `:active` rule owns the transform — callers keep
 * `press-lift`, which overrides via stylesheet order in index.css.
 */
interface TiltHandlers {
  onPointerMove: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave: (e: PointerEvent<HTMLElement>) => void;
  style: CSSProperties;
}

export function useTilt(): TiltHandlers {

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    if (!tiltAllowed()) return;
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const rect = el.getBoundingClientRect();
    const { rx, ry } = tiltFor(rect, e.clientX, e.clientY);
    el.style.transform = `perspective(${TILT_PERSPECTIVE}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const onPointerLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = '';
  };

  return { onPointerMove, onPointerLeave, style: { transformStyle: 'preserve-3d' } };
}
