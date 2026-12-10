import { Globe, ListChecks, NotebookPen, PenLine, Table2 } from 'lucide-react';
import { SUGGESTIONS, type Suggestion } from '../data/suggestions';
import { cx } from '../lib/utils';
import type { Mode } from '../types';

const GRADIENTS = ['bg-card-1', 'bg-card-2', 'bg-card-3'];
// Mobile heights follow the phone mock-up: the middle card is shorter.
const MOBILE_H = ['min-h-[86px]', 'min-h-[64px]', 'min-h-[86px]'];

const PLAIN_ICONS = {
  chat: [PenLine, Globe],
  work: [NotebookPen, ListChecks, Table2],
} as const;

/** Mentia AI: pastel gradient cards. Chat and Work: plain, colourless rows. */
export function SuggestionCards({ mode, onPick }: { mode: Mode; onPick: (s: Suggestion) => void }) {
  if (mode !== 'mentia') {
    const icons = PLAIN_ICONS[mode];
    return (
      <ul className="flex flex-col gap-1" aria-label="Suggestions">
        {SUGGESTIONS[mode].map((s, i) => {
          const Icon = icons[i];
          return (
            <li key={s.label}>
              <button
                type="button"
                onClick={() => onPick(s)}
                className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-[17px] text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <Icon size={20} aria-hidden /> {s.label}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-3" aria-label="Suggestions">
      {SUGGESTIONS[mode].map((s, i) => (
        <li key={s.label}>
          <button
            type="button"
            onClick={() => onPick(s)}
            className={cx(
              'flex h-full w-full items-center justify-center rounded-2xl px-5 py-3 text-center text-[17px] leading-snug text-onpastel shadow-card transition-transform hover:-translate-y-0.5 md:min-h-[112px] md:px-4 md:text-[18px]',
              GRADIENTS[i],
              MOBILE_H[i],
            )}
          >
            <span className="max-w-[22ch] text-balance">{s.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
