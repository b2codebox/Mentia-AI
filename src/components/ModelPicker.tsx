import { useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { MODELS } from '../config';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { Popover } from './Popover';

export function ModelPicker() {
  const { model, setModel, setMode, mode, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const current = MODELS.find((m) => m.id === model) ?? MODELS[0];

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Model: ${current.label}. Change model`}
        className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[17px] font-medium text-ink hover:bg-hover"
      >
        {current.label}
        <ChevronDown size={18} className="text-subtle" aria-hidden />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-start" label="Choose a model" className="w-[300px]">
        {MODELS.map((m, i) => (
          <div key={m.id}>
            {(i === 0 || MODELS[i - 1].group !== m.group) && (
              <p className={cx('px-3 pb-1 pt-1.5 text-[14px] text-muted', i > 0 && 'mt-1 border-t border-line pt-2.5')}>
                {m.group === 'mentia' ? 'Mentia AI' : 'ChatGPT'}
              </p>
            )}
          <button
            role="menuitemradio"
            aria-checked={m.id === model}
            aria-disabled={m.disabled || undefined}
            disabled={m.disabled}
            className={cx('menu-item items-start')}
            onClick={() => {
              const toMentia = m.group === 'mentia';
              if (toMentia && mode !== 'mentia') setMode('mentia');
              else if (!toMentia && mode === 'mentia') setMode('chat');
              setModel(m.id);
              setOpen(false);
              showToast(`Switched to ${m.label}`);
            }}
          >
            <span className="flex-1">
              <span className="block font-medium">{m.label}</span>
              <span className="block text-[14px] text-muted">{m.description}</span>
            </span>
            {m.id === model && <Check size={18} className="mt-1 text-ink" aria-hidden />}
          </button>
          </div>
        ))}
      </Popover>
    </>
  );
}
