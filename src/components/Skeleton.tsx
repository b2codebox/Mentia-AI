import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/utils';
import { gradientSvg } from '../lib/placeholder';

const SkeletonCtx = createContext<{ ready: boolean }>({ ready: true });

/** Skeleton loaders: a shimmering block at the exact shape of the content it
 *  stands in for. Wrap the region; children render once `ready`, so the layout
 *  never jumps. Honours reduced-motion (shimmer off, blocks still reserve space). */
export function SkeletonRegion({ ready, fallback, children }: { ready: boolean; fallback: ReactNode; children: ReactNode }) {
  return <SkeletonCtx.Provider value={{ ready }}>{ready ? children : fallback}</SkeletonCtx.Provider>;
}

export function useSkeletonReady() {
  return useContext(SkeletonCtx).ready;
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton-block rounded-xl bg-hover', className)} />;
}

/** Pulsing reply-shaped placeholder shown while the assistant is thinking,
 *  so the thread keeps its rhythm instead of jumping when text lands. */
export function MessageSkeleton() {
  return (
    <div className="flex items-start gap-3" role="status" aria-label="Loading">
      <span aria-hidden className="skeleton-block mt-0.5 hidden h-8 w-8 shrink-0 rounded-xl bg-hover sm:block" />
      <div className="min-w-0 flex-1 space-y-2">
        <SkeletonBlock className="h-4 w-3/4" />
        <SkeletonBlock className="h-4 w-1/2" />
        <SkeletonBlock className="h-4 w-2/3" />
      </div>
    </div>
  );
}

/** Image with a pre-rendered low-detail placeholder (same seed, tiny + blurred)
 *  shown until the full graphic decodes — no blank flash, no layout shift.
 *  `decoding="sync"` + a 1px layout box reserve via aspect ratio in CSS. */
export function PreRenderedImage({
  seed,
  src,
  alt,
  className,
  imgClassName,
}: {
  seed: number;
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const lowRef = useRef(gradientSvg(seed * 13 + 5, 48, 48));
  useEffect(() => setLoaded(false), [src]);
  return (
    <span className={cx('relative block overflow-hidden rounded-xl bg-hover', className)}>
      <img
        src={lowRef.current}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-md"
        decoding="async"
      />
      <img
        src={src}
        alt={alt}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={cx(
          'relative block h-full w-full object-cover transition-opacity duration-300 ease-move',
          loaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </span>
  );
}
