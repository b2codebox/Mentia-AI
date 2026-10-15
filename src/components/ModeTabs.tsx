import { useRef } from 'react';
import { Sparkle } from 'lucide-react';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import type { Mode } from '../types';
import { MentiaMark } from './Icons';

const TABS: Array<{ id: Mode; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'work', label: 'Work' },
  { id: 'mentia', label: 'Mentia AI' },
];

/** Segmented control: Chat · Work · Mentia AI. Arrow keys move between tabs. */
export function ModeTabs({ fullWidth = false }: { fullWidth?: boolean }) {
  const { mode, setMode, view, setView } = useStore();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const select = (m: Mode) => {
    if (view !== 'chat' && view !== 'checkin') setView('chat');
    if (m !== mode) setMode(m);
    else if (view !== 'chat') setView('chat');
  };

  return (
    <div
      role="tablist"
      aria-label="Mode"
      className={cx('flex items-center rounded-full bg-track p-1', fullWidth ? 'w-full' : '')}
      onKeyDown={(e) => {
        const i = TABS.findIndex((t) => t.id === mode);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
          select(TABS[next].id);
          refs.current[next]?.focus();
        }
      }}
    >
      {TABS.map((t, i) => {
        const active = t.id === mode;
        const isMentia = t.id === 'mentia';
        const inner = (
          <span
            className={cx(
              'flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors',
              fullWidth ? 'h-11 px-3 text-[17px]' : 'h-[46px] px-4 text-[18px] xl:px-8',
              active ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {t.id === 'work' && <Sparkle size={15} aria-hidden />}
            {isMentia && <MentiaMark size={20} />}
            {t.label}
          </span>
        );
        return (
          <button
            key={t.id}
            ref={(el) => (refs.current[i] = el)}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => select(t.id)}
            className={cx('relative rounded-full', fullWidth && 'flex-1')}
          >
            {isMentia && active ? (
              // pastel rainbow ring + soft glow, as in the design
              <span className="relative block rounded-full p-[3px]">
                <span className="absolute -inset-0.5 rounded-full bg-mentia-ring blur-[7px]" aria-hidden />
                <span className="absolute inset-0 rounded-full bg-mentia-ring" aria-hidden />
                <span className="relative block rounded-full bg-surface">{inner}</span>
              </span>
            ) : (
              inner
            )}
          </button>
        );
      })}
    </div>
  );
}
