import { GREETINGS } from '../data/suggestions';
import type { Mode } from '../types';

export function Greeting({ mode }: { mode: Mode }) {
  return (
    <h1 className="mx-auto max-w-[16ch] text-balance text-center text-greeting font-normal text-ink md:max-w-none">
      {GREETINGS[mode]}
    </h1>
  );
}
