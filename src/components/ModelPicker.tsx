import { useRef, useState } from 'react';
import { Check, ChevronDown, Settings2, Zap } from 'lucide-react';
import { MODELS } from '../config';
import { useStore } from '../store';
import { aiReady } from '../lib/qwen';
import { cx } from '../lib/utils';
import { Popover } from './Popover';

/**
 * Two choices, one per kind of room: the everyday assistant, and Mentia AI.
 * Picking one also switches mode, because the two are the same decision here.
 *
 * In live mode the reply comes from the configured endpoint, so the real model
 * name is shown instead of a demo label that would be a lie.
 */
export function ModelPicker() {
  const { model, setModel, setMode, mode, showToast, settings, openSettings } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const current = MODELS.find((m) => m.id === model) ?? MODELS[0];
  const live = aiReady(settings.ai);
  const liveHost = (() => {
    try {
      return new URL(settings.ai.baseUrl).host;
    } catch {
      return settings.ai.baseUrl;
    }
  })();

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={live ? `Model: ${settings.ai.model}, live backend. Change model` : `Model: ${current.label}. Change model`}
        className="inline-flex min-w-0 items-center gap-1 rounded-full px-3 py-1.5 text-[14px] font-medium text-muted hover:bg-hover hover:text-ink"
      >
        <span className="truncate">{live ? settings.ai.model : current.label}</span>
        {live && <Zap size={15} className="shrink-0 text-chart-green" aria-hidden />}
        <ChevronDown size={18} className="shrink-0 text-subtle" aria-hidden />
      </button>

      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement="bottom-start" label="Choose a model" className="w-[300px]">
        {live && (
          <>
            <div className="flex items-start gap-2 px-3 py-2" role="menuitemradio" aria-checked="true">
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-muted">Live backend</span>
                <span className="block truncate font-medium">{settings.ai.model}</span>
                <span className="block truncate text-[13px] text-muted">{liveHost}</span>
              </span>
              <Check size={18} className="mt-3 shrink-0 text-ink" aria-hidden />
            </div>
            <button
              role="menuitem"
              className="menu-item mb-1"
              onClick={() => {
                setOpen(false);
                openSettings('ai');
              }}
            >
              <Settings2 size={18} aria-hidden /> Change live model…
            </button>
            <div className="mb-1 border-t border-line" />
          </>
        )}

        {MODELS.map((m) => (
          <button
            key={m.id}
            role="menuitemradio"
            aria-checked={!live && m.id === model}
            className={cx('menu-item items-start')}
            onClick={() => {
              const toMentia = m.group === 'mentia';
              if (toMentia && mode !== 'mentia') setMode('mentia');
              else if (!toMentia && mode === 'mentia') setMode('chat');
              setModel(m.id);
              setOpen(false);
              showToast(live ? 'Demo wording selected (live model unchanged)' : `Switched to ${m.label}`);
            }}
          >
            <span className="flex-1">
              <span className="block font-medium">{m.label}</span>
              <span className="block text-[14px] text-muted">{m.description}</span>
            </span>
            {!live && m.id === model && <Check size={18} className="mt-1 text-ink" aria-hidden />}
          </button>
        ))}

        {!live && (
          <p className="mt-1 border-t border-line px-3 pt-2 text-[13px] leading-5 text-subtle">
            Canned reply styles, used until a live model is connected.
          </p>
        )}
      </Popover>
    </>
  );
}
