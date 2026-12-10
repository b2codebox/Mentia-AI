import { Compass, Globe, Image as ImageIcon, ListChecks, MessageCircle, NotebookPen, PenLine, Table2, Wind } from 'lucide-react';
import { SUGGESTIONS } from '../data/suggestions';
import { cx } from '../lib/utils';
import type { Mode } from '../types';

const GRADIENTS = ['bg-card-1', 'bg-card-2', 'bg-card-3'];

const ICONS = {
  mentia: [MessageCircle, Wind, Compass],
  chat: [ImageIcon, PenLine, Globe],
  work: [NotebookPen, ListChecks, Table2],
} as const;

/** Three tiles: a row each on phones, side by side on wider screens. Mentia AI's icons are pastel. */
export function SuggestionCards({ mode, onPick }: { mode: Mode; onPick: (text: string) => void }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-3" aria-label="Suggestions">
      {SUGGESTIONS[mode].map((s, i) => {
        const Icon = ICONS[mode][i];
        return (
          <li key={s}>
            <button
              type="button"
              onClick={() => onPick(s)}
              className="flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left text-[15px] leading-snug text-ink transition hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-card md:min-h-[124px] md:flex-col md:items-start md:justify-between md:p-4"
            >
              <span
                className={cx(
                  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                  mode === 'mentia' ? cx(GRADIENTS[i], 'text-onpastel') : 'bg-brand/10 text-brand-ink',
                )}
              >
                <Icon size={18} aria-hidden />
              </span>
              <span className="text-balance">{s}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
