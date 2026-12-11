import { Check, LifeBuoy } from 'lucide-react';
import { PLANS } from '../config';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { Modal } from './Modal';

/**
 * The pricing screen. Choosing a plan only changes the label on this device:
 * there is no payment, and nothing in the app is locked behind it. Help in a
 * crisis is never part of a paid plan.
 */
export function PlansModal() {
  const { plansOpen, setPlansOpen, settings, updateSettings, showToast } = useStore();

  return (
    <Modal open={plansOpen} onClose={() => setPlansOpen(false)} title="Choose your plan" className="sm:max-w-[860px]">
      <div className="scroll-thin max-h-[calc(92dvh-4rem)] overflow-y-auto px-5 pb-5">
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {PLANS.map((p) => {
            const current = settings.plan === p.id;
            return (
              <li
                key={p.id}
                className={cx('flex flex-col rounded-2xl border p-4', current ? 'border-brand bg-brand/5' : 'border-line bg-canvas')}
              >
                <h3 className="text-[17px] font-semibold">{p.name}</h3>
                <p className="mt-2">
                  <span className="text-[30px] font-semibold leading-none">${p.price}</span>
                  <span className="text-[14px] text-muted"> / month</span>
                </p>
                {/* Same height on every card, so the lists line up. */}
                <p className="mt-2 min-h-[28px]">
                  {p.studentPrice !== undefined && (
                    <span className="inline-block rounded-full bg-brand px-2.5 py-0.5 text-[13px] font-semibold text-white">
                      Students: ${p.studentPrice} / month
                    </span>
                  )}
                </p>
                <ul className="mb-4 mt-3 space-y-2 text-[14px] leading-5">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check size={16} aria-hidden className="mt-[2px] shrink-0 text-brand-ink" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={current}
                  className={cx('mt-auto justify-center', current ? 'pill-btn opacity-60' : 'primary-btn')}
                  onClick={() => {
                    updateSettings({ plan: p.id });
                    showToast(`${p.name} selected. Prototype: nothing was charged`);
                  }}
                >
                  {current ? 'Current plan' : `Choose ${p.name}`}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-3 flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[14px] font-medium">
          <LifeBuoy size={17} aria-hidden className="shrink-0 text-red-600 dark:text-red-400" />
          Emergency numbers and crisis help are free on every plan.
        </p>
        <p className="mt-2 text-[13px] text-muted">
          Prototype: no payment is taken. The student price would need proof that you are a student.
        </p>
      </div>
    </Modal>
  );
}
