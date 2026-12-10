import { GREETINGS } from '../data/suggestions';
import type { Mode } from '../types';
import { MentiaMark } from './Icons';

export function Greeting({ mode }: { mode: Mode }) {
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div>
      <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-ink">
        {mode === 'mentia' && <MentiaMark size={18} />}
        {today}
      </p>
      <h1 className="mt-2 max-w-[18ch] text-balance text-[2.25rem] leading-[1.12] text-ink md:text-[3rem]">{GREETINGS[mode]}</h1>
    </div>
  );
}
