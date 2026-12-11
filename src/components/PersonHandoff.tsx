import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, HeartHandshake, Lock, MessageCircle, Send, ShieldCheck, UserRound, Video } from 'lucide-react';
import { useStore } from '../store';
import { Markdown } from '../lib/markdown';
import { shareAuthor, shareSummary, shareableMessages, type ShareItem } from '../lib/person';
import { cx, uid } from '../lib/utils';
import { LICENCE_NOTES, ROLES, type RoleId } from '../data/support';
import { FindHelp } from './FindHelp';
import { Modal } from './Modal';
import { VideoCallPreview } from './VideoCallPreview';

type Step = 'choose' | 'consent' | 'room';

/**
 * "Talk to a person": the human half of the product.
 *
 * Three steps: choose a licensed role, tick exactly which messages leave the
 * chat, then a room that says out loud that nobody is connected. Someone who
 * already chose a role on a counsellor card starts at the ticking step; consent
 * is never skipped. Roles come from `data/support.ts`: no names, no profiles.
 * The room is a prototype, so every surface repeats what is real: nothing is
 * sent, nothing is monitored, nobody is alerted.
 */
export function PersonHandoff() {
  const { personOpen, personRole, closePerson, activeChat, region } = useStore();
  const [step, setStep] = useState<Step>('choose');
  const [who, setWho] = useState<RoleId>(ROLES[0].id);
  const [wantsVideo, setWantsVideo] = useState(false);
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [joined, setJoined] = useState(false);
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<Array<{ id: string; text: string }>>([]);
  const roomScroll = useRef<HTMLDivElement>(null);

  const items = useMemo(() => shareableMessages(activeChat), [activeChat]);
  const selected = items.filter((i) => chosen[i.id]);
  const person = ROLES.find((p) => p.id === who) ?? ROLES[0];
  // Switching to someone who only chats drops the video choice with them.
  const video = wantsVideo && person.video;

  // Every open starts clean: no leftover consent from the last conversation,
  // and nothing pre-ticked. Sharing health data needs an active choice
  // (GDPR Art. 9(2)(a)), and the default has to be the private one (Art. 25).
  useEffect(() => {
    if (!personOpen) return;
    setStep(personRole ? 'consent' : 'choose');
    setWho(personRole ?? ROLES[0].id);
    setWantsVideo(false);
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

  const title =
    step === 'choose' ? 'Talk to a person' : step === 'consent' ? 'What they will see' : video ? 'Video call' : 'The room';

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

  const shared = (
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
  );

  return (
    // The call needs room for the picture; the other steps are text and stay narrow.
    <Modal open={personOpen} onClose={closePerson} title={title} className={step === 'room' && video ? 'sm:max-w-4xl' : 'sm:max-w-xl'}>
      {step === 'choose' && (
        <div className="flex max-h-[calc(92dvh-4rem)] flex-col">
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-4">
            <PrototypeNote />

            <fieldset className="mt-3">
              <legend className="sr-only">Who you would talk to</legend>
              <div className="space-y-2">
                {ROLES.map((p) => {
                  const active = p.id === who;
                  return (
                    <label
                      key={p.id}
                      className={cx(
                        'flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 transition-colors',
                        active ? 'border-brand bg-brand/5' : 'border-line hover:bg-hover',
                      )}
                    >
                      <input
                        type="radio"
                        name="person"
                        value={p.id}
                        data-demo={`role-${p.id}`}
                        checked={active}
                        onChange={() => setWho(p.id)}
                        className="h-4 w-4 shrink-0 accent-[rgb(var(--brand))]"
                      />
                      <span className="min-w-0">
                        <span className="block text-[16px] font-medium">{p.role}</span>
                        <span className="flex items-center gap-1.5 text-[14px] text-brand-ink">
                          <ShieldCheck size={14} className="shrink-0" aria-hidden /> {p.licence}
                        </span>
                      </span>
                      <span className={cx('ml-auto flex shrink-0 items-center gap-1 text-[13px] text-muted', !p.video && 'opacity-70')}>
                        {p.video ? <Video size={15} aria-hidden /> : <Lock size={14} aria-hidden />} Video
                        {!p.video && <span className="sr-only">calls locked</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            {region !== 'OTHER' && <p className="mt-2 text-[14px] leading-5 text-muted">{LICENCE_NOTES[region]}</p>}

            <details className="mt-3 rounded-2xl border border-line px-3 py-2.5">
              <summary className="cursor-pointer text-[15px] font-medium">Or find a real service near you</summary>
              <div className="mt-3">
                <FindHelp />
              </div>
            </details>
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
            <PrototypeNote />
            <p className="mt-3 text-[16px] leading-6 text-muted">
              Tick what {person.short} can read. Your name and email are never included.
            </p>

            <div
              className={cx(
                'mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border py-2 pl-3 pr-2',
                person.video ? 'border-brand/40 bg-brand/5' : 'border-line',
              )}
            >
              <p className="flex items-center gap-2 text-[15px] font-medium">
                {person.video ? (
                  <Video size={17} className="shrink-0 text-brand-ink" aria-hidden />
                ) : (
                  <Lock size={16} className="shrink-0 text-muted" aria-hidden />
                )}
                {person.video ? 'Video call available' : 'Video call locked'}
              </p>
              <div role="group" aria-label="How to talk" className="inline-flex gap-1 rounded-full bg-track p-1">
                {[
                  { on: false, label: 'Chat', icon: MessageCircle },
                  { on: true, label: 'Video', icon: person.video ? Video : Lock },
                ].map(({ on, label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={on && !person.video}
                    aria-pressed={video === on}
                    onClick={() => setWantsVideo(on)}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-medium disabled:cursor-not-allowed disabled:opacity-60',
                      video === on ? 'bg-surface shadow-sm' : 'text-muted enabled:hover:text-ink',
                    )}
                  >
                    <Icon size={15} aria-hidden /> {label}
                  </button>
                ))}
              </div>
              {!person.video && <p className="w-full text-[13px] text-muted">The {person.role.toLowerCase()} offers chat only.</p>}
            </div>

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
                <ArrowLeft size={16} aria-hidden /> Change person
              </button>
              <button type="button" className="primary-btn" data-demo="person-start" onClick={() => setStep('room')}>
                {video
                  ? selected.length === 0
                    ? 'Start video call'
                    : `Start video · share ${selected.length}`
                  : selected.length === 0
                    ? 'Ask for a person'
                    : `Start · share ${selected.length}`}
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

      {step === 'room' && video && (
        <VideoCallPreview person={person} joined={joined} onLeave={closePerson}>
          <div className="mt-3">{shared}</div>
        </VideoCallPreview>
      )}

      {step === 'room' && !video && (
        <div className="flex h-[min(78dvh,620px)] flex-col">
          <div className="shrink-0 border-b border-line px-5 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/40 bg-danger/10 px-2.5 py-0.5 text-[13px] font-medium text-danger">
                Prototype room
              </span>
              <span role="status" className="text-[14px] text-muted">
                {joined ? 'Someone is here (simulated)' : 'Waiting for someone…'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[15px]">
                <UserRound size={16} className="shrink-0 text-muted" aria-hidden />
                <span className="font-medium">{person.role}</span>
              </p>
              <button
                type="button"
                disabled={!person.video}
                title={person.video ? undefined : `The ${person.role.toLowerCase()} offers chat only`}
                className="pill-btn px-3 py-1.5 text-[14px] disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => setWantsVideo(true)}
              >
                {person.video ? <Video size={16} aria-hidden /> : <Lock size={15} aria-hidden />} Video call
                {!person.video && <span className="sr-only">(locked)</span>}
              </button>
            </div>
            <p className="mt-0.5 pl-6 text-[14px] text-muted">
              {person.licence} · {person.detail}
            </p>
          </div>

          <div ref={roomScroll} className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <p className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2.5 text-[14px] leading-6 text-muted">
              <ShieldCheck size={17} className="mt-[3px] shrink-0 text-brand-ink" aria-hidden />
              <span>
                Nobody is connected. This room is not monitored, and nobody is alerted when you write here. Nothing
                you type is sent.
              </span>
            </p>

            {shared}

            <div aria-live="polite">
              {joined ? (
                <div className="rounded-2xl rounded-tl-md border border-line bg-canvas px-3.5 py-3">
                  <p className="text-[13px] text-muted">Example message · not from a real person</p>
                  <p className="mt-1 text-[16px] leading-7">
                    Hi, I&apos;m {person.short}. I can see the messages you chose to share. Thank you for trusting me with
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

function PrototypeNote() {
  return (
    <p className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-[14px] leading-5 text-muted">
      <ShieldCheck size={16} className="shrink-0 text-brand-ink" aria-hidden />
      <span>
        <strong className="font-medium text-ink">Prototype:</strong> nobody is connected, monitoring or alerted.
      </span>
    </p>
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
          <span className="text-muted">Licensed. No name needed.</span>
        </p>
      </div>
      <button type="button" data-demo="person" className="pill-btn shrink-0 px-3 py-1.5 text-[14px] sm:text-[15px]" onClick={() => openPerson()}>
        <HeartHandshake size={15} aria-hidden /> Talk to a person
      </button>
    </div>
  );
}
