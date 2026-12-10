import { useMemo } from 'react';
import { Check, Mail, MailCheck, ShieldCheck } from 'lucide-react';
import { useStore } from '../store';
import { cx } from '../lib/utils';
import { describeActive, emailProblem, isValidEmail, normaliseEmail, reminderState } from '../lib/notify';

/**
 * Email reminder opt-in.
 *
 * The consent is real and stored: address, which reminders, and when it was
 * given. What is not real is delivery — this build is a static site with no
 * server — so the card says that in plain words instead of leaving a switch
 * that looks wired up. Withdrawing clears the address rather than leaving it
 * behind switched off.
 */
export function EmailReminders() {
  const { settings, setReminders, showToast } = useStore();
  const { reminders, schedule } = settings;

  const state = useMemo(() => reminderState(reminders, schedule), [reminders, schedule]);
  const problem = reminders.on ? emailProblem(reminders.email) : null;
  const ready = state.status === 'ready';

  const agreed = reminders.agreedAt
    ? new Date(reminders.agreedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  const commit = (raw: string) => {
    const email = normaliseEmail(raw);
    if (!email) return;
    setReminders({ email });
    if (isValidEmail(email)) showToast('Email address saved for reminders');
  };

  return (
    <section className="card mt-4 p-4 sm:p-5" aria-labelledby="sched-email">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="sched-email" className="flex items-center gap-2 text-[18px] font-semibold">
            <Mail size={18} aria-hidden /> Email reminders
          </h2>
          <p className="mt-1 max-w-lg text-[15px] leading-6 text-muted">
            Get the same two reminders by email as well as in the app.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={reminders.on}
          aria-label="Email me my reminders"
          onClick={() => setReminders({ on: !reminders.on })}
          className={cx(
            'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
            reminders.on ? 'border-transparent bg-ink' : 'border-line bg-hover',
          )}
        >
          <span
            aria-hidden
            className={cx('inline-block rounded-full bg-surface shadow-sm transition-transform', reminders.on ? 'translate-x-[22px]' : 'translate-x-[3px]')}
            style={{ height: 18, width: 18 }}
          />
        </button>
      </div>

      {reminders.on && (
        <div className="mt-4">
          <label htmlFor="reminder-email" className="text-[15px] text-muted">
            Send to
          </label>
          <input
            id="reminder-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com"
            value={reminders.email}
            onChange={(e) => setReminders({ email: e.target.value })}
            onBlur={(e) => commit(e.target.value)}
            aria-invalid={!!problem}
            aria-describedby={problem ? 'reminder-email-error' : undefined}
            className={cx(
              'mt-1.5 w-full rounded-xl border bg-surface px-3 py-2 text-[16px] outline-none focus:border-brand sm:max-w-sm',
              problem ? 'border-danger' : 'border-line',
            )}
          />
          {problem && (
            <p id="reminder-email-error" className="mt-1.5 text-[14px] text-danger">
              {problem}
            </p>
          )}

          <fieldset className="mt-4" disabled={!ready}>
            <legend className={cx('text-[15px]', ready ? 'text-muted' : 'text-subtle')}>Email me about</legend>
            <div className="mt-2 flex flex-col gap-2">
              <EmailChoice
                checked={reminders.daily}
                disabled={!ready || !schedule.daily.on}
                hint={!schedule.daily.on ? 'Daily check-in is off above' : undefined}
                onChange={(v) => setReminders({ daily: v })}
                label="Daily check-in"
              />
              <EmailChoice
                checked={reminders.weekly}
                disabled={!ready || !schedule.weekly.on}
                hint={!schedule.weekly.on ? 'Weekly check-up is off above' : undefined}
                onChange={(v) => setReminders({ weekly: v })}
                label="Weekly check-up"
              />
            </div>
          </fieldset>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3 text-[14px]">
        {state.status === 'off' && (
          <p className="flex min-w-0 items-center gap-2 text-muted">
            <Mail size={15} className="shrink-0" aria-hidden />
            Off. Reminders still appear in the app while it is open.
          </p>
        )}

        {state.status === 'needs-email' && (
          <p className="min-w-0 text-muted">Add an address to finish opting in.</p>
        )}

        {ready &&
          (state.active.length > 0 ? (
            <>
              <p className="flex min-w-0 items-center gap-2 text-muted">
                <MailCheck size={15} className="shrink-0 text-chart-green" aria-hidden />
                <span className="min-w-0">
                  Opted in {agreed ? `on ${agreed}` : 'on this device'} for {describeActive(state.active)} at{' '}
                  <span className="text-ink">{reminders.email}</span>.
                </span>
              </p>
              <button
                type="button"
                className="text-[14px] font-medium text-muted underline decoration-line underline-offset-2 hover:text-ink"
                onClick={() => setReminders({ on: false })}
              >
                Withdraw
              </button>
            </>
          ) : (
            <>
              <p className="min-w-0 text-muted">
                Opted in at <span className="text-ink">{reminders.email}</span>, but no reminder is switched on above.
              </p>
              <button
                type="button"
                className="text-[14px] font-medium text-muted underline decoration-line underline-offset-2 hover:text-ink"
                onClick={() => setReminders({ on: false })}
              >
                Withdraw
              </button>
            </>
          ))}
      </div>

      <p className="mt-2 flex items-start gap-2 text-[13px] leading-5 text-subtle">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          Your consent and address are stored on this device only, and deleting everything removes them.
          This prototype has no mail server, so email delivery starts when hosted accounts do — until then
          the reminders stay in the app.
        </span>
      </p>
    </section>
  );
}

function EmailChoice({
  checked,
  disabled,
  hint,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  hint?: string;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={cx('flex items-center gap-2.5 text-[15px]', disabled ? 'text-subtle' : 'text-ink')}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cx(
          'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors',
          checked && !disabled ? 'border-transparent bg-ink text-surface' : 'border-line bg-surface',
        )}
      >
        {checked && <Check size={12} strokeWidth={3} />}
      </span>
      <span className="peer-focus-visible:underline peer-focus-visible:decoration-brand peer-focus-visible:underline-offset-2">
        {label}
      </span>
      {hint && <span className="text-[13px] text-subtle">· {hint}</span>}
    </label>
  );
}
