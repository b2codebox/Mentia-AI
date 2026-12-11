import { Play } from 'lucide-react';
import { PERSONAS } from '../data/personas';
import { useStore } from '../store';
import { cx } from '../lib/utils';

/** Sidebar list of the six personas. Picking one plays their conversation. */
export function DemoChats() {
  const { demo, startDemo } = useStore();

  return (
    <>
      <h3 className="mt-6 px-3 pb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Demo chats</h3>
      <ul>
        {PERSONAS.map((p) => {
          const active = demo?.personaId === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={(e) => {
                  // A keyboard press has no pointer position, so start from the row.
                  const r = e.currentTarget.getBoundingClientRect();
                  startDemo(p.id, { x: e.clientX || r.left + 32, y: e.clientY || r.top + r.height / 2 });
                }}
                aria-current={active ? 'page' : undefined}
                aria-label={`Play demo chat: ${p.name}, ${p.age}, ${p.topic}`}
                className={cx('group flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left', active ? 'bg-active' : 'hover:bg-hover')}
              >
                <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-semibold text-brand-ink">
                  {p.name[0]}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[15px]">
                    {p.name}, {p.age}
                  </span>
                  <span className="block truncate text-[13px] text-muted">{p.topic}</span>
                </span>
                <Play size={14} aria-hidden className="shrink-0 text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
