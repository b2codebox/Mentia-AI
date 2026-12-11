import { Compass, Globe, ListChecks, MessageCircle, NotebookPen, PenLine, Table2, Wind, type LucideIcon } from 'lucide-react';
import { SUGGESTIONS, type Suggestion } from '../data/suggestions';
import { cx } from '../lib/utils';
import { useTilt } from '../lib/useTilt';
import { staggerDelay } from '../lib/useExit';
import type { Mode } from '../types';

const GRADIENTS = ['bg-card-1', 'bg-card-2', 'bg-card-3'];

const ICONS = {
  mentia: [MessageCircle, Wind, Compass],
  chat: [PenLine, Globe],
  work: [NotebookPen, ListChecks, Table2],
} as const;

/**
 * One suggestion tile. Owns its Phase 3 tilt hook (pointer-fine only, ≤4° —
 * see `src/lib/useTilt.ts`). Hover keeps the quiet lift + shadow from the
 * unslop pass; press feedback comes from the `.tilt-card:active` scale so it
 * composes with the inline rotate instead of fighting it.
 */
function SuggestionButton({
  icon: Icon,
  label,
  mentia,
  index,
  onPick,
}: {
  icon: LucideIcon;
  label: string;
  mentia: boolean;
  index: number;
  onPick: () => void;
}) {
  const tilt = useTilt();
  return (
    <button
      type="button"
      onClick={onPick}
      {...tilt}
      className="tilt-card flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left text-[15px] leading-snug text-ink hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-card md:min-h-[124px] md:flex-col md:items-start md:justify-between md:p-4"
    >
      <span
        className={cx(
          'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          mentia ? cx(GRADIENTS[index], 'text-onpastel') : 'bg-brand/10 text-brand-ink',
        )}
      >
        <Icon size={18} aria-hidden />
      </span>
      <span className="text-balance">{label}</span>
    </button>
  );
}

/** Three tiles: a row each on phones, side by side on wider screens. Mentia AI's icons are pastel. */
export function SuggestionCards({ mode, onPick }: { mode: Mode; onPick: (s: Suggestion) => void }) {
  return (
    <ul className="grid grid-cols-1 gap-2 md:grid-cols-3" aria-label="Suggestions">
      {SUGGESTIONS[mode].map((s, i) => (
        <li key={s.label} className="stagger-row" style={{ animationDelay: staggerDelay(i) }}>
          <SuggestionButton icon={ICONS[mode][i]} label={s.label} mentia={mode === 'mentia'} index={i} onPick={() => onPick(s)} />
        </li>
      ))}
    </ul>
  );
}
