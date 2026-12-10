import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, HeartHandshake, Lock, Send, ShieldCheck, UserRound } from 'lucide-react';
import { useStore } from '../store';
import { Markdown } from '../lib/markdown';
import { shareAuthor, shareSummary, shareableMessages, type ShareItem } from '../lib/person';
import { cx, uid } from '../lib/utils';
import { Modal } from './Modal';

type Step = 'choose' | 'consent' | 'room';

interface Person {
  id: string;
  role: string;
  detail: string;
  wait: string;
}

/**
 * Who a person could reach. No names, no photos, no profiles on purpose: the
 * only thing a young person should have to trust is the role and the training.
 */
const PEOPLE: Person[] = [
  {
    id: 'counsellor',
    role: 'School counsellor',
    detail: 'Trained to work with 13–18 year olds.',
    wait: 'Usually about 5 minutes',
  },
  {
    id: 'volunteer',
    role: 'Trained volunteer',
    detail: 'A trained listener, not a clinician.',
    wait: 'Usually about 20 minutes',
  },
];

/**
 * "Talk to a person": the human half of the product.
 *
 * Three steps, none of them skippable: choose a role, tick exactly which
 * messages leave the chat, then a room that says out loud that no counsellor is
 * connected. The room is a prototype, so every surface repeats what is real:
 * nothing is sent, nothing is monitored, nobody is alerted.
 */
export function PersonHandoff() {
  const { personOpen, closePerson, activeChat } = useStore();
  const [step, setStep] = useState<Step>('choose');
  const [who, setWho] = useState<string>(PEOPLE[0].id);
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [joined, setJoined] = useState(false);
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<Array<{ id: string; text: string }>>([]);
  const roomScroll = useRef<HTMLDivElement>(null);

  const items = useMemo(() => shareableMessages(activeChat), [activeChat]);
  const selected = items.filter((i) => chosen[i.id]);
  const person = PEOPLE.find((p) => p.id === who) ?? PEOPLE[0];

  // Every open starts clean: no leftover consent from the last conversation,
  // and nothing pre-ticked. Sharing health data needs an active choice
  // (GDPR Art. 9(2)(a)), and the default has to be the private one (Art. 25).
  useEffect(() => {
    if (!personOpen) return;
    setStep('choose');
    setJoined(false);
    setDraft('');
    setSent([]);
    setChosen({});
  }, [personOpen]);

  // A short wait before the room "fills", so the join does not look instant.
  useEffect(() => {
    if (!personOpen || step !== 'room') return;
    const t = window.setTimeout(() => setJoined(true), 1400);
    return () => window.clearTimeout(t);
  }, [personOpen, step]);

  const title = step === 'choose' ? 'Talk to a person' : step === 'consent' ? 'What they will see' : 'The room';

  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setSent((s) => [...s, { id: uid(), text: t }]);
    setDraft('');
  };

  // Keep the newest thing in view: the join, then each message they try.
  useEffect(() => {
    const el = roomScroll.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sent.length, joined]);

  return (
    <Modal open={personOpen} onClose={closePerson} title={title} className="sm:max-w-xl">
      {step === 'choose' && (
        <div className="flex max-h-[calc(92dvh-4rem)] flex-col">
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-4">
            <p className="text-[16px] leading-7 text-muted">
              A short conversation with a trained person. You decide what they can see before you go in.
            </p>

            <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[15px] leading-6 text-muted">
              <ShieldCheck size={18} className="mt-[3px] shrink-0 text-chart-green" aria-hidden />
              <span>
                <strong className="font-medium text-ink">Prototype.</strong> No real counsellor is connected. This is not
                monitored, and nobody is alerted when you write here.
              </span>
            </p>

            <fieldset className="mt-5">
              <legend className="text-[16px] font-medium">Who you would talk to</legend>
              <div className="mt-2 space-y-2">
                {PEOPLE.map((p) => {
                  const active = p.id === who;
                  return (
                    <label
                      key={p.id}
                      className={cx(
                        'flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors',
                        active ? 'border-brand bg-brand/5' : 'border-line hover:bg-hover',
                      )}
                    >
                      <input
                        type="radio"
                        name="person"
                        value={p.id}
                        checked={active}
                        onChange={() => setWho(p.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--brand))]"
                      />
                      <span className="min-w-0">
                        <span className="block text-[16px] font-medium">{p.role}</span>
                        <span className="block text-[15px] leading-6 text-muted">{p.detail}</span>
                        <span className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-muted">
                          <Clock size={14} aria-hidden /> {p.wait}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-5 rounded-2xl border border-line p-3.5">
              <h3 className="text-[15px] font-medium">How it works</h3>
              <ol className="mt-2 space-y-2 text-[15px] leading-6 text-muted">
                <li className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas text-[13px] font-semibold text-ink">1</span>
                  You tick the messages they can see. Nothing else is shared.
                </li>
                <li className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas text-[13px] font-semibold text-ink">2</span>
                  They join the room and read only what you ticked.
                </li>
                <li className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas text-[13px] font-semibold text-ink">3</span>
                  When the room closes, the share is gone. No name, no email, no history.
                </li>
              </ol>
            </div>

          </div>
          <div className="shrink-0 border-t border-line px-5 py-3">
            <div className="flex justify-end">
              <button type="button" className="primary-btn" data-demo="person-next" onClick={() => setStep('consent')}>
                Choose what to share
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'consent' && (
        <div className="flex max-h-[calc(92dvh-4rem)] flex-col">
          <div className="shrink-0 px-5">
            <p className="text-[16px] leading-7 text-muted">
              These are the messages {person.role === 'School counsellor' ? 'the counsellor' : 'the volunteer'} would read.
              Your name and email are never included.
            </p>

            {items.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="whitespace-nowrap text-[15px] text-muted">{shareSummary(selected.length)}</p>
                <div className="flex gap-2 text-[14px]">
                  <button
                    type="button"
                    className="whitespace-nowrap rounded-md px-1.5 py-0.5 text-muted underline-offset-2 hover:text-ink hover:underline"
                    onClick={() => setChosen(Object.fromEntries(items.map((i) => [i.id, true])))}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="whitespace-nowrap rounded-md px-1.5 py-0.5 text-muted underline-offset-2 hover:text-ink hover:underline"
                    onClick={() => setChosen({})}
                  >
                    Select none
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-3">
            {items.length === 0 ? (
              <p className="mt-3 rounded-xl border border-line bg-canvas px-3 py-3 text-[15px] leading-6 text-muted">
                There is nothing in this chat to share yet, and that is fine. You can still ask for a person and talk about
                it in the room.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-start gap-3 px-3 py-3 hover:bg-hover">
                      <input
                        id={`share-${i.id}`}
                        type="checkbox"
                        data-demo={i.role === 'user' ? 'share-own' : undefined}
                        checked={!!chosen[i.id]}
                        onChange={(e) => setChosen((c) => ({ ...c, [i.id]: e.target.checked }))}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[rgb(var(--brand))]"
                      />
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`share-${i.id}`} className="block cursor-pointer text-[14px] text-muted">
                          {shareAuthor(i.role)}
                        </label>
                        <div className="mt-0.5 break-words text-[15px] leading-6">
                          {i.role === 'assistant' ? <Markdown source={i.content} /> : i.content}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="mt-2 text-[14px] text-muted">
                  Nothing is shared unless you tick it. Mentia wrote the replies marked Mentia AI.
                </p>
              </>
            )}
          </div>

          <div className="shrink-0 border-t border-line px-5 pb-4 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink"
                onClick={() => setStep('choose')}
              >
                <ArrowLeft size={16} aria-hidden /> Back
              </button>
              <button type="button" className="primary-btn" data-demo="person-start" onClick={() => setStep('room')}>
                {selected.length === 0 ? 'Ask for a person' : `Start · share ${selected.length}`}
              </button>
            </div>
            <p className="mt-2 flex items-start gap-2 text-[14px] leading-5 text-muted">
              <Lock size={15} className="mt-[2px] shrink-0" aria-hidden />
              {items.length === 0
                ? 'Nothing from your chat goes with you. This prototype keeps the room on this device.'
                : 'Only the ticked messages go to the room. This prototype keeps them on this device, and closing the room deletes the share.'}
            </p>
          </div>
        </div>
      )}

      {step === 'room' && (
        <div className="flex h-[min(78dvh,620px)] flex-col">
          <div className="shrink-0 border-b border-line px-5 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-[13px] font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                Prototype room
              </span>
              <span role="status" className="text-[14px] text-muted">
                {joined ? 'Someone is here (simulated)' : 'Waiting for someone…'}
              </span>
            </div>
            <p className="mt-2 flex items-center gap-2 text-[15px]">
              <UserRound size={16} className="shrink-0 text-muted" aria-hidden />
              <span className="font-medium">{person.role}</span>
            </p>
            <p className="mt-0.5 pl-6 text-[14px] text-muted">{person.detail}</p>
          </div>

          <div ref={roomScroll} className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <p className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[14px] leading-6 text-muted">
              <ShieldCheck size={17} className="mt-[3px] shrink-0 text-chart-green" aria-hidden />
              <span>
                No counsellor is connected. This room is not monitored, and nobody is alerted when you write here. Nothing
                you type is sent.
              </span>
            </p>

            <details className="rounded-xl border border-line px-3 py-2">
              <summary className="cursor-pointer text-[14px] font-medium">
                Shared with them ({selected.length})
                {selected.length === 0 && <span className="ml-1 font-normal text-muted">— nothing</span>}
              </summary>
              {selected.length === 0 ? (
                <p className="mt-2 text-[14px] text-muted">You chose to share no messages. They know nothing about the chat.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {selected.map((i: ShareItem) => (
                    <li key={i.id} className="rounded-lg bg-canvas px-2.5 py-2 text-[14px] leading-6">
                      <span className="block text-[13px] text-muted">{shareAuthor(i.role)}</span>
                      <div className="break-words">
                        {i.role === 'assistant' ? <Markdown source={i.content} /> : i.content}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </details>

            <div aria-live="polite">
              {joined ? (
                <div className="rounded-2xl rounded-tl-md border border-line bg-canvas px-3.5 py-3">
                  <p className="text-[13px] text-muted">Example message · not from a real person</p>
                  <p className="mt-1 text-[16px] leading-7">
                    Hi, I&apos;m the counsellor. I can see the messages you chose to share. Thank you for trusting me with
                    them. What would be most useful to talk about first?
                  </p>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-[15px] text-muted">
                  <Clock size={16} aria-hidden /> Joining the room…
                </p>
              )}
            </div>

            {sent.map((m) => (
              <div key={m.id} className="flex flex-col items-end gap-1">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-active px-3.5 py-2 text-[15px] leading-6">
                  {m.text}
                </p>
                <p className="text-[13px] text-muted">Not delivered — prototype</p>
              </div>
            ))}
          </div>

          <div className="shrink-0 border-t border-line px-3 pb-3 pt-2">
            <form
              className="flex items-end gap-1.5 rounded-[26px] border border-line bg-surface py-1.5 pl-3 pr-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <label htmlFor="room-input" className="sr-only">
                Message in the room
              </label>
              <input
                id="room-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type here — nothing is sent"
                className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-muted"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send in the room (prototype)"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40"
              >
                <Send size={17} aria-hidden />
              </button>
            </form>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[14px] text-muted">Nothing here reaches a person.</p>
              <button type="button" data-demo="person-leave" className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink" onClick={closePerson}>
                <Check size={15} aria-hidden /> Leave the room
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/**
 * The standing entry point on the Mentia screen. Quiet, but always visible:
 * one line with what the person gets and who they would be talking to.
 */
export function PersonEntry() {
  const { openPerson } = useStore();
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 rounded-2xl border border-line bg-surface px-3 py-2 shadow-card">
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas" aria-hidden>
          <HeartHandshake size={16} className="text-chart-pink" />
        </span>
        <p className="min-w-0 text-[14px] leading-tight sm:text-[15px]">
          <span className="font-medium">Would you rather talk to a person?</span>{' '}
          <span className="text-muted">Trained. No name needed.</span>
        </p>
      </div>
      <button type="button" data-demo="person" className="pill-btn shrink-0 px-3 py-1.5 text-[14px] sm:text-[15px]" onClick={openPerson}>
        <HeartHandshake size={15} aria-hidden /> Talk to a person
      </button>
    </div>
  );
}
