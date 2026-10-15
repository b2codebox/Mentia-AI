import { ArrowRight, Plus } from 'lucide-react';
import { PAGES } from '../data/pages';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import type { View } from '../types';
import { MentiaMark } from './Icons';

/** Library, Explore, Codes, Scheduled, Plugins, Apps: believable mock pages. */
export function PlaceholderPage({ view }: { view: View }) {
  const { showToast, setMode, setView } = useStore();
  const page = PAGES[view];
  if (!page) return null;

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-4 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-1 max-w-2xl text-[16px] text-muted">{page.description}</p>
          </div>
          {page.cta && (
            <button type="button" className="primary-btn" onClick={() => showToast(`${page.cta} is a placeholder in this demo`)}>
              <Plus size={17} aria-hidden /> {page.cta}
            </button>
          )}
        </div>

        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {page.cards.map((c) => {
            const isMentia = view === 'explore' && c.title === 'Mentia AI';
            return (
              <li key={c.title}>
                <button
                  type="button"
                  onClick={() => {
                    if (isMentia) {
                      setView('chat');
                      setMode('mentia');
                    } else showToast(`${c.title}: preview only`);
                  }}
                  className="card group flex h-full w-full flex-col overflow-hidden text-left transition-shadow hover:shadow-card"
                >
                  <div className={cx('flex items-center justify-between px-4', c.mentia ? `h-20 bg-card-${c.gradient}` : 'h-12 border-b border-line bg-hover')}>
                    {isMentia ? <MentiaMark size={36} /> : <span />}
                    {c.tag && (
                      <span className={cx('rounded-full px-2.5 py-0.5 text-[13px] font-medium', c.mentia ? 'bg-white/80 text-onpastel' : 'bg-surface text-muted')}>
                        {c.tag}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-[17px] font-semibold">{c.title}</span>
                    <span className="mt-1 flex-1 text-[15px] leading-6 text-muted">{c.body}</span>
                    <span className="mt-3 flex items-center justify-between text-[14px] text-subtle">
                      {c.meta}
                      <ArrowRight size={16} className="opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
