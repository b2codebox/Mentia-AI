import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Check, CheckCircle2, Fingerprint, Loader2, ShieldCheck, Wand2 } from 'lucide-react';
import { ROLES, type Country } from '../data/support';
import {
  DEMO_FORM,
  EMPTY_FORM,
  ISSUERS,
  VERIFY_STEPS,
  accountErrors,
  licenceErrors,
  profileFrom,
  roleOf,
  type FormErrors,
  type ProForm,
} from '../lib/pro';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { Modal } from './Modal';

const STEPS = ['Account', 'Licence & ID', 'Done'] as const;

const DEMO_NOTE = 'Demo · nothing is checked and no data leaves this device.';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[14px] font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

const input = 'w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[15px] outline-none focus:border-brand';

/**
 * Sign-up for a licensed professional, as a demo. Three steps: account, licence
 * with a simulated Digital ID check, done. "Auto-fill demo details" fills every
 * field in one click. Only the profile is kept; the password never is.
 */
export function ProRegister() {
  const { proScreen, setProScreen, setPro, showToast } = useStore();
  const open = proScreen === 'register';
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [checked, setChecked] = useState(0); // how many verify steps have passed
  const [verifying, setVerifying] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  // Start fresh each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    clearTimers();
    setStep(0);
    setForm(EMPTY_FORM);
    setErrors({});
    setChecked(0);
    setVerifying(false);
  }, [open]);

  /** An edited form is no longer the one that was checked. */
  const resetCheck = () => {
    clearTimers();
    setChecked(0);
    setVerifying(false);
  };

  const set = <K extends keyof ProForm>(k: K, v: ProForm[K]) => {
    resetCheck();
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const close = () => {
    clearTimers();
    setProScreen(null);
  };

  const verified = checked === VERIFY_STEPS.length;

  const verify = () => {
    const e = licenceErrors(form);
    setErrors(e);
    if (Object.keys(e).length) return;
    resetCheck();
    setVerifying(true);
    let at = 0;
    VERIFY_STEPS.forEach((s, i) => {
      at += s.ms;
      timers.current.push(
        window.setTimeout(() => {
          setChecked(i + 1);
          if (i === VERIFY_STEPS.length - 1) setVerifying(false);
        }, at),
      );
    });
  };

  const next = () => {
    if (step === 0) {
      const e = accountErrors(form);
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    if (step === 1 && !verified) return;
    setStep((s) => s + 1);
  };

  const finish = () => {
    setPro(profileFrom(form, Date.now()));
    setProScreen('dashboard');
    showToast('Demo professional account created');
  };

  const role = roleOf(form.roleId);

  return (
    <Modal open={open} onClose={close} title="Register as a professional" className="sm:max-w-[560px]">
      <div className="scroll-thin max-h-[calc(92dvh-4rem)] overflow-y-auto px-5 pb-5">
        {/* progress */}
        <ol className="mt-3 flex items-center gap-2" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 flex-col gap-1.5">
              <span className={cx('h-1.5 rounded-full transition-colors', i <= step ? 'bg-brand' : 'bg-track')} />
              <span className={cx('text-[12px]', i === step ? 'font-semibold text-ink' : 'text-subtle')} aria-current={i === step ? 'step' : undefined}>
                {label}
              </span>
            </li>
          ))}
        </ol>

        {step < 2 && (
          <button
            type="button"
            data-demo="pro-autofill"
            onClick={() => {
              resetCheck();
              setForm(DEMO_FORM);
              setErrors({});
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/60 bg-brand/5 px-3 py-2.5 text-[15px] font-medium text-brand-ink hover:bg-brand/10"
          >
            <Wand2 size={18} aria-hidden /> Auto-fill demo details
          </button>
        )}

        {step === 0 && (
          <div className="mt-4 space-y-3">
            <Field label="Full name" error={errors.name}>
              <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" />
            </Field>
            <Field label="Work email" error={errors.email}>
              <input className={input} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="off" />
            </Field>
            <Field label="Password" error={errors.password}>
              <input className={input} type="password" value={form.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" />
            </Field>
            <fieldset>
              <legend className="mb-1 text-[14px] font-medium">Your role</legend>
              <div className="space-y-2">
                {ROLES.map((r) => (
                  <label
                    key={r.id}
                    className={cx(
                      'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5',
                      form.roleId === r.id ? 'border-brand bg-brand/5' : 'border-line hover:bg-hover',
                    )}
                  >
                    <input type="radio" name="pro-role" className="accent-[rgb(var(--brand))]" checked={form.roleId === r.id} onChange={() => set('roleId', r.id)} />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium">{r.role}</span>
                      <span className="block text-[13px] text-muted">{r.licence}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {step === 1 && (
          <div className="mt-4 space-y-3">
            <Field label="Country of licence">
              <select className={input} value={form.country} onChange={(e) => set('country', e.target.value as Country)}>
                <option value="RO">Romania</option>
                <option value="DE">Germany</option>
              </select>
            </Field>
            <Field label="Licence number" error={errors.licenceNo}>
              <input
                className={cx(input, 'font-mono uppercase')}
                value={form.licenceNo}
                placeholder={`${form.country}-00000`}
                onChange={(e) => set('licenceNo', e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field label="Licensed since (year)" error={errors.since}>
              <input className={input} inputMode="numeric" value={form.since} onChange={(e) => set('since', e.target.value.replace(/\D/g, '').slice(0, 4))} />
            </Field>
            <p className="rounded-xl bg-track/60 px-3 py-2 text-[13px] text-muted">
              Issued by: <span className="font-medium text-ink">{ISSUERS[form.country]}</span>. Only licensed professionals can register; there are no volunteer accounts.
            </p>

            <div className="rounded-2xl border border-line bg-canvas p-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
                  <Fingerprint size={24} aria-hidden />
                </span>
                <div>
                  <p className="text-[16px] font-semibold">Digital ID check</p>
                  <p className="text-[13px] text-muted">Confirms you are {form.name || 'the account holder'} and that licence {form.licenceNo.toUpperCase() || '—'} is active.</p>
                </div>
              </div>

              <ul className="mt-4 space-y-2" aria-live="polite">
                {VERIFY_STEPS.map((s, i) => {
                  const done = checked > i;
                  const running = verifying && checked === i;
                  return (
                    <li key={s.id} className={cx('flex items-center gap-2.5 text-[15px]', !done && !running && 'text-subtle')}>
                      {done ? (
                        <CheckCircle2 size={19} aria-hidden className="text-emerald-600 dark:text-emerald-400" />
                      ) : running ? (
                        <Loader2 size={19} aria-hidden className="animate-spin text-brand-ink" />
                      ) : (
                        <span aria-hidden className="inline-block h-[19px] w-[19px] rounded-full border-2 border-line" />
                      )}
                      {s.label}
                      {done && <span className="sr-only">: done</span>}
                    </li>
                  );
                })}
              </ul>

              {verified ? (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[15px] font-medium text-emerald-700 dark:text-emerald-300">
                  <BadgeCheck size={19} aria-hidden /> Verified professional
                </p>
              ) : (
                <button type="button" data-demo="pro-verify" disabled={verifying} onClick={verify} className="primary-btn mt-4 w-full">
                  {verifying ? <Loader2 size={18} aria-hidden className="animate-spin" /> : <ShieldCheck size={18} aria-hidden />}
                  {verifying ? 'Checking…' : 'Verify with Digital ID'}
                </button>
              )}
            </div>
            <p className="text-[13px] text-muted">{DEMO_NOTE}</p>
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 text-center">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <BadgeCheck size={30} aria-hidden />
            </span>
            <h3 className="mt-3 text-[19px] font-semibold">You're registered</h3>
            <dl className="mx-auto mt-4 max-w-sm space-y-1.5 rounded-2xl border border-line bg-canvas p-4 text-left text-[14px]">
              {[
                ['Name', form.name],
                ['Role', role.role],
                ['Licence', `${form.licenceNo.toUpperCase()} · ${form.country}`],
                ['Issued by', ISSUERS[form.country]],
                ['Since', form.since],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[13px] text-muted">{DEMO_NOTE}</p>
          </div>
        )}

        {/* footer */}
        <div className="mt-5 flex items-center justify-between gap-2">
          {step > 0 && step < 2 ? (
            <button type="button" className="pill-btn" onClick={() => setStep((s) => s - 1)} disabled={verifying}>
              Back
            </button>
          ) : (
            <span />
          )}
          {step < 2 ? (
            <button type="button" data-demo="pro-next" className="primary-btn" onClick={next} disabled={step === 1 && !verified}>
              Continue
            </button>
          ) : (
            <button type="button" data-demo="pro-finish" className="primary-btn" onClick={finish}>
              <Check size={18} aria-hidden /> Open dashboard
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
