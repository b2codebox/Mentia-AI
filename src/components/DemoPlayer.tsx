import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { personaById, type DemoStep } from '../data/personas';
import { useStore } from '../store';
import { cx } from '../lib/utils';

/** Thrown inside the script when the demo is stopped or replaced. */
const CANCELLED = Symbol('cancelled');

const TICK_MS = 40;
const FAST = 2.5;

interface Cursor {
  x: number;
  y: number;
  down: boolean;
}

/** React tracks the textarea value itself, so set it the way a keystroke would. */
function typeInto(el: HTMLTextAreaElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

const visible = (selector: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => el.getClientRects().length > 0);

/**
 * Plays a persona's script against the real interface: a drawn cursor moves to
 * the composer, types, and presses the same buttons a person would. Renders the
 * strip above the chat that names the persona and controls playback.
 */
export function DemoPlayer() {
  const store = useStore();
  // The script runs for a minute or more, so it must always read the latest store.
  const live = useRef(store);
  live.current = store;
  const { demo, activeChatId, view } = store;

  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [note, setNote] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [paused, setPaused] = useState(false);
  const [fast, setFast] = useState(false);
  const pace = useRef({ paused, fast });
  pace.current = { paused, fast };

  // Leaving the demo conversation ends the demo.
  useEffect(() => {
    if (demo && (activeChatId !== demo.chatId || view !== 'chat')) live.current.stopDemo();
  }, [demo, activeChatId, view]);

  const run = demo?.run;
  useEffect(() => {
    const current = live.current.demo;
    const persona = current && personaById(current.personaId);
    if (!current || !persona) return;

    let cancelled = false;
    let typing = false;
    setNote('');
    setFlagged(false);
    setPaused(false);
    pace.current = { ...pace.current, paused: false };
    setCursor({ ...current.from, down: false });

    const sleep = async (ms: number) => {
      let left = ms;
      do {
        await new Promise((r) => window.setTimeout(r, TICK_MS));
        if (cancelled) throw CANCELLED;
        if (!pace.current.paused) left -= TICK_MS * (pace.current.fast ? FAST : 1);
      } while (left > 0 || pace.current.paused);
    };

    /** Waits for something to appear on screen; gives up rather than hang. */
    const waitFor = async <T,>(get: () => T | undefined | false): Promise<T> => {
      for (let i = 0; i < 400; i++) {
        const found = get();
        if (found) return found;
        await sleep(TICK_MS);
      }
      throw new Error('Demo target never appeared');
    };

    const click = async (el: HTMLElement) => {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      await sleep(350);
      const r = el.getBoundingClientRect();
      setCursor({ x: r.left + r.width / 2, y: r.top + r.height / 2, down: false });
      await sleep(850);
      setCursor((c) => c && { ...c, down: true });
      await sleep(220);
      setCursor((c) => c && { ...c, down: false });
      el.click();
      await sleep(250);
    };

    const tap = async (target: string) => click(await waitFor(() => visible(`[data-demo="${target}"]`).pop()));

    const play = async (step: DemoStep) => {
      if (step.note) setNote(step.note);
      switch (step.do) {
        case 'type': {
          const box = await waitFor(() => visible('#composer-input').pop() as HTMLTextAreaElement | undefined);
          await click(box);
          typing = true;
          for (let i = 1; i <= step.text.length; i++) {
            typeInto(box, step.text.slice(0, i));
            // Uneven on purpose, with a beat after punctuation, like real typing.
            await sleep(/[.,?!]/.test(step.text[i - 1]) ? 240 : 30 + Math.random() * 50);
          }
          await sleep(350);
          await tap('send');
          typing = false;
          break;
        }
        case 'reply': {
          await sleep(300);
          const { text: content, emotion, widget } = step;
          live.current.playDemoReply({ content, emotion, widget, variant: 0 }, pace.current.fast ? 600 : 1400);
          await sleep(300);
          await waitFor(() => live.current.streamingId === null);
          // Time to read it before the next thing happens.
          await sleep(Math.min(1200 + content.length * 18, 6000));
          break;
        }
        case 'tap':
          await tap(step.target);
          await sleep(step.hold ?? 600);
          break;
        case 'to-mentia': {
          setFlagged(true);
          // Long enough to read why, and to spot the offer under the reply.
          await sleep(3500);
          await tap('to-mentia');
          setFlagged(false);
          setNote('Now in Mentia AI. The conversation came along, and nothing is sent until Send is pressed');
          await sleep(3000);
          await tap('send');
          break;
        }
        case 'handover': {
          await tap('person');
          await sleep(1500);
          await tap(`role-${step.role}`);
          await sleep(1500);
          await tap('person-next');
          await sleep(1800);
          const own = visible('[data-demo="share-own"]');
          for (const box of own) await click(box);
          await sleep(1200);
          await tap('person-start');
          await sleep(5000);
          await tap('person-leave');
          await sleep(900);
          break;
        }
      }
    };

    (async () => {
      try {
        await sleep(400);
        for (const step of persona.steps) await play(step);
      } catch (err) {
        if (err === CANCELLED) return;
        console.warn(err);
      }
      setCursor(null);
      live.current.finishDemo();
    })();

    return () => {
      cancelled = true;
      setCursor(null);
      const box = document.querySelector<HTMLTextAreaElement>('#composer-input');
      if (typing && box) typeInto(box, '');
    };
  }, [run]);

  const persona = demo && personaById(demo.personaId);
  if (!demo || !persona) return null;

  return (
    <>
      <section
        aria-label="Demo playback"
        className={cx(
          'mx-3 mb-1 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border px-3 py-2 transition-colors md:mx-4 md:mt-1',
          flagged ? 'border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950' : 'border-line bg-surface',
        )}
      >
        <span
          className={cx(
            'rounded-full px-2.5 py-0.5 text-[12px] font-semibold uppercase tracking-wide text-white',
            flagged ? 'bg-amber-700' : 'bg-brand',
          )}
        >
          {flagged ? 'Flagged' : 'Demo'}
        </span>
        <p className="min-w-0 flex-1 basis-[200px] text-[14px] leading-5">
          <span className="font-medium">
            {persona.name}, {persona.age} · {persona.group}
          </span>
          <span className="block text-muted" role="status">
            {demo.playing ? note || persona.shows : 'Finished. This conversation is fictional and is not saved.'}
          </span>
        </p>
        <div className="ml-auto flex items-center gap-1">
          {demo.playing ? (
            <>
              <button type="button" className="icon-btn h-9 w-9" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume demo' : 'Pause demo'}>
                {paused ? <Play size={17} aria-hidden /> : <Pause size={17} aria-hidden />}
              </button>
              <button
                type="button"
                className="pill-btn px-3 py-1 text-[14px]"
                onClick={() => setFast((f) => !f)}
                aria-pressed={fast}
                aria-label="Faster playback"
              >
                {fast ? 'Fast' : 'Normal'}
              </button>
            </>
          ) : (
            <button type="button" className="pill-btn px-3 py-1 text-[14px]" onClick={() => store.startDemo(persona.id, demo.from)}>
              <RotateCcw size={15} aria-hidden /> Replay
            </button>
          )}
          <button type="button" className="icon-btn h-9 w-9" onClick={store.stopDemo} aria-label="Close demo">
            <X size={18} aria-hidden />
          </button>
        </div>
      </section>

      {cursor &&
        createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-[100]"
            style={{
              transform: `translate(${cursor.x}px, ${cursor.y}px)`,
              transition: `transform ${fast ? 300 : 750}ms cubic-bezier(0.45, 0.05, 0.25, 1)`,
            }}
          >
            {cursor.down && <span className="absolute -left-4 -top-4 h-8 w-8 animate-ping rounded-full border-2 border-brand bg-brand/25" />}
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              className="absolute -left-[6px] -top-[4px] drop-shadow-md transition-transform duration-150"
              style={{ transform: cursor.down ? 'scale(0.82)' : 'scale(1)' }}
            >
              <path d="M5 3l14.5 8.2-6.3 1.4-3.4 6.2z" fill="#fff" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </div>,
          document.body,
        )}
    </>
  );
}
