import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, Mic, MicOff, X } from 'lucide-react';
import { useStore } from '../store';
import { openCaptions, speakableText, synthesize, transcribe } from '../lib/elevenlabs';
import { recordTurn, type Recording } from '../lib/recorder';
import { cx, usePrefersReducedMotion } from '../lib/utils';
import type { Message } from '../types';
import { CrisisCard } from './CrisisCard';
import { MentiaMark } from './Icons';

type Phase = 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'paused';

const STATUS: Record<Phase, string> = {
  listening: 'Listening…',
  transcribing: 'Thinking…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
  paused: 'Microphone off',
};

/**
 * Turn-by-turn voice conversation: listen, transcribe, send through the normal
 * chat pipeline, read the reply aloud, listen again. Every turn lands in the
 * chat as text.
 */
export function LiveVoice({ notice, startWithCrisis = false }: { notice?: string; startWithCrisis?: boolean }) {
  const { setVoiceOpen, send, activeChat, streamingId, settings } = useStore();
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>('listening');
  const [heard, setHeard] = useState('');
  const [reply, setReply] = useState<Message | null>(null);
  const [error, setError] = useState('');
  const [captionNote, setCaptionNote] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const recording = useRef<Recording | null>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const core = useRef<HTMLSpanElement>(null);
  const request = useRef<AbortController | null>(null);
  /** Messages that existed before the current turn, so an old reply is never read out. */
  const known = useRef(new Set<string>());

  // The recorder calls back long after the render that started it.
  const latest = useRef({ send, activeChat, voice: settings.voice });
  latest.current = { send, activeChat, voice: settings.voice };

  // Once a crisis reply has appeared, the help card stays until voice mode is
  // closed, while the conversation carries on around it.
  const [crisis, setCrisis] = useState(startWithCrisis);

  const fail = (err: unknown) => {
    setError(err instanceof Error ? err.message : 'Something went wrong.');
    setPhase('paused');
  };

  // Styles are set directly: this runs many times a second, too often for state.
  const showLevel = (rms: number) => {
    const level = reduced ? 0 : Math.min(1, Math.max(0, rms - 0.01) * 8);
    if (halo.current) halo.current.style.transform = `scale(${1 + level * 0.7})`;
    if (core.current) core.current.style.transform = `scale(${1 + level * 0.25})`;
  };

  const handleAudio = async (audio: Blob | null) => {
    if (!audio) {
      setError('I didn’t hear anything. Tap the microphone to try again.');
      setPhase('paused');
      return;
    }
    setPhase('transcribing');
    const ctrl = new AbortController();
    request.current = ctrl;
    try {
      const text = await transcribe(latest.current.voice, audio, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (!text) {
        setError('I couldn’t make out any words. Tap the microphone to try again.');
        setPhase('paused');
        return;
      }
      setHeard(text);
      known.current = new Set(latest.current.activeChat?.messages.map((m) => m.id));
      latest.current.send(text);
      setPhase('thinking');
    } catch (err) {
      if (!ctrl.signal.aborted) fail(err);
    }
  };

  useEffect(() => {
    if (phase !== 'listening') return;
    setError('');
    setHeard('');
    setCaptionNote('');
    const captions = openCaptions(latest.current.voice, setHeard, setCaptionNote);
    const turn = recordTurn(handleAudio, (message) => fail(new Error(message)), showLevel, captions.push);
    recording.current = turn;
    return () => {
      turn.cancel();
      captions.close();
      showLevel(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Wait for the reply to finish streaming, then speak it.
  useEffect(() => {
    if (phase !== 'thinking' || streamingId !== null) return;
    const last = activeChat?.messages[activeChat.messages.length - 1];
    if (!last || last.role !== 'assistant' || known.current.has(last.id)) return;
    setReply(last);
    if (last.widget === 'crisis') setCrisis(true);
    setPhase('speaking');
  }, [phase, streamingId, activeChat]);

  useEffect(() => {
    if (phase !== 'speaking' || !reply) return;
    const ctrl = new AbortController();
    let audio: HTMLAudioElement | null = null;
    let url = '';
    const next = () => setPhase('listening');

    synthesize(latest.current.voice, reply.content, ctrl.signal)
      .then(async (blob) => {
        if (ctrl.signal.aborted) return;
        url = URL.createObjectURL(blob);
        audio = new Audio(url);
        audio.onended = next;
        await audio.play();
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) fail(err);
      });

    return () => {
      ctrl.abort();
      audio?.pause();
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reply]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVoiceOpen(null);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      request.current?.abort();
    };
  }, [setVoiceOpen]);

  const toggleMic = () => {
    setError('');
    setReply(null);
    if (phase === 'listening') setPhase('paused');
    else setPhase('listening');
  };

  const busy = phase === 'transcribing' || phase === 'thinking';
  const active = phase === 'listening' || phase === 'speaking';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice mode"
      className="scroll-thin fixed inset-0 z-[70] flex flex-col items-center justify-between gap-6 overflow-y-auto bg-canvas bg-backdrop px-6 pb-[max(32px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] animate-fade-in dark:bg-none"
    >
      <div className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[17px] font-medium">
          <MentiaMark size={22} /> Mentia AI voice
        </span>
        <span className="rounded-full bg-surface/80 px-3 py-1 text-[14px] text-muted">Live · audio is sent to ElevenLabs</span>
      </div>

      <div className="flex w-full flex-col items-center gap-6">
        {!crisis && (
          <div className="relative flex h-40 w-40 items-center justify-center">
            {/* Scaling sits on a wrapper so it does not fight the spin animation. */}
            <span ref={halo} className="absolute inset-0 transition-transform duration-100 ease-out" aria-hidden>
              <span className={cx('absolute inset-0 rounded-full bg-mentia-ring opacity-70 blur-xl', !reduced && active && 'animate-ring-spin')} />
            </span>
            <span ref={core} className="relative flex h-32 w-32 items-center justify-center rounded-full bg-surface shadow-pop transition-transform duration-100 ease-out">
              <MentiaMark size={64} />
            </span>
          </div>
        )}

        <div className="w-full max-w-xl text-center">
          {notice && <p className="mb-3 text-[14px] text-subtle">{notice}</p>}
          <p className="text-[24px] font-medium" role="status">
            {STATUS[phase]}
          </p>
          {heard && <p className="scroll-thin mt-3 max-h-32 overflow-y-auto text-[20px] leading-8 text-muted">“{heard}”</p>}
          {captionNote && phase === 'listening' && <p className="mt-3 text-[14px] text-subtle">{captionNote}</p>}
          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[15px] text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}
          {/* If the audio fails, the reply is still readable here. */}
          {/* A crisis reply shows only the card, so the numbers are not pushed down. */}
          {reply && reply.widget !== 'crisis' && (phase === 'speaking' || error) && (
            <p className="scroll-thin mt-3 max-h-40 overflow-y-auto text-[16px] leading-6">{speakableText(reply.content)}</p>
          )}
          {crisis && (
            <div className="text-left">
              <CrisisCard />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggleMic}
          disabled={busy}
          aria-label={phase === 'listening' ? 'Turn microphone off' : phase === 'speaking' ? 'Interrupt and talk' : 'Turn microphone on'}
          className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-card hover:bg-hover disabled:opacity-40"
        >
          {phase === 'paused' ? <MicOff size={22} aria-hidden /> : <Mic size={22} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={() => recording.current?.finish()}
          disabled={phase !== 'listening'}
          aria-label="Send"
          className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-card transition-opacity disabled:opacity-40"
        >
          <ArrowUp size={22} aria-hidden />
        </button>
        <button
          ref={closeRef}
          type="button"
          onClick={() => setVoiceOpen(null)}
          aria-label="Close voice mode"
          className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-ink text-canvas shadow-card"
        >
          <X size={22} aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
