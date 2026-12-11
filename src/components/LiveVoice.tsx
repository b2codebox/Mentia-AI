import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, Mic, MicOff, X } from 'lucide-react';
import { useStore } from '../store';
import { openCaptions, speakableText, synthesize, transcribe } from '../lib/elevenlabs';
import { recordTurn, type Recording } from '../lib/recorder';
import { SPOKEN_RECOMMENDATION, voiceSupport, type SpokenTurn } from '../lib/spoken';
import { cx, usePrefersReducedMotion } from '../lib/utils';
import type { Message } from '../types';
import { VoiceOrb, useOrbLevels } from './VoiceOrb';
import { levelOf } from '../lib/voiceGlow';
import { MentiaMark } from './Icons';
import { VoiceSupport } from './VoiceSupport';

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
  const levels = useOrbLevels();
  /** Made on the first spoken reply, so the glow can follow Mentia's voice. */
  const speaker = useRef<AudioContext | null>(null);
  const request = useRef<AbortController | null>(null);
  /** Messages that existed before the current turn, so an old reply is never read out. */
  const known = useRef(new Set<string>());

  // The recorder calls back long after the render that started it.
  const latest = useRef({ send, activeChat, voice: settings.voice });
  latest.current = { send, activeChat, voice: settings.voice };

  // Every turn so far, so a card stays until voice mode is closed, while the
  // conversation carries on around it.
  const [turns, setTurns] = useState<SpokenTurn[]>([]);
  // A crisis heard in an agent call that then failed carries over to this screen.
  const support = startWithCrisis ? { crisis: true, breathing: false, counsellor: false, offerNext: false } : voiceSupport(turns);
  const recommended = useRef(false);

  const fail = (err: unknown) => {
    setError(err instanceof Error ? err.message : 'Something went wrong.');
    setPhase('paused');
  };

  // Read by the orb once a frame: this runs too often for state.
  const showLevel = (rms: number) => {
    levels.current.user = rms;
  };

  /**
   * Sends the reply through an analyser so the glow follows it. If the audio
   * context cannot run, the reply plays directly and the glow just breathes:
   * once an element is routed into a context, a suspended one would mute it.
   */
  const measure = async (audio: HTMLAudioElement) => {
    try {
      const ctx = (speaker.current ??= new AudioContext());
      await ctx.resume();
      if (ctx.state !== 'running') return;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaElementSource(audio).connect(analyser);
      analyser.connect(ctx.destination);
      levels.current.voice = levelOf(analyser);
    } catch {
      levels.current.voice = null;
    }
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
      setTurns((t) => [...t, { role: 'user', content: text }]);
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
    setTurns((t) => [...t, { role: 'assistant', content: last.content }]);    setPhase('speaking');
  }, [phase, streamingId, activeChat]);

  useEffect(() => {
    if (phase !== 'speaking' || !reply) return;
    const ctrl = new AbortController();
    let audio: HTMLAudioElement | null = null;
    let url = '';
    const next = () => setPhase('listening');

    // The first reply that comes with help cards also says to use them.
    let words = reply.content;
    if ((support.crisis || support.counsellor) && !recommended.current) {
      recommended.current = true;
      words = `${words}\n\n${SPOKEN_RECOMMENDATION}`;
    }

    synthesize(latest.current.voice, words, ctrl.signal)
      .then(async (blob) => {
        if (ctrl.signal.aborted) return;
        url = URL.createObjectURL(blob);
        audio = new Audio(url);
        audio.onended = next;
        await measure(audio);
        if (ctrl.signal.aborted) return;
        await audio.play();
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) fail(err);
      });

    return () => {
      ctrl.abort();
      audio?.pause();
      levels.current.voice = null;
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
      void speaker.current?.close();
      speaker.current = null;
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
  const helping = support.crisis || support.counsellor || support.breathing;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice mode"
      className="fixed inset-0 z-[70] flex flex-col items-center gap-3 overflow-hidden bg-canvas bg-backdrop px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))] animate-modal-in sm:px-6 dark:bg-none"
    >
      <div className="flex w-full max-w-3xl flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[17px] font-medium">
          <MentiaMark size={22} /> Mentia AI voice
        </span>
        <span className="text-[14px] text-muted">Live · audio is sent to ElevenLabs</span>
      </div>

      <div className="scroll-thin flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
      {/* my-auto centres short content without cutting off the top of tall content. */}
      <div className={cx('my-auto flex w-full flex-col items-center', helping ? 'gap-2' : 'gap-6 py-4')}>
        {!helping && (
          <VoiceOrb levels={levels} spinning={active} reduced={reduced} />
        )}

        <div className={cx('w-full text-center', helping ? 'max-w-3xl' : 'max-w-xl')}>
          {notice && <p className="mb-3 text-[14px] text-subtle">{notice}</p>}
          <p className={cx('font-medium', helping ? 'text-[17px]' : 'text-[24px]')} role="status">
            {STATUS[phase]}
          </p>
          {heard && <p className={cx('scroll-thin overflow-y-auto text-muted', helping ? 'mt-1 max-h-12 text-[15px] leading-6' : 'mt-3 max-h-32 text-[20px] leading-8')}>“{heard}”</p>}
          {captionNote && phase === 'listening' && <p className="mt-3 text-[14px] text-subtle">{captionNote}</p>}
          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[15px] text-danger">
              {error}
            </p>
          )}
          {/* If the audio fails, the reply is still readable here. */}
          {/* A crisis reply shows only the card, so the numbers are not pushed down. */}
          {reply && reply.widget !== 'crisis' && (phase === 'speaking' || error) && (
            <p className={cx('scroll-thin overflow-y-auto leading-6', helping ? 'mt-1 max-h-12 text-[15px]' : 'mt-3 max-h-40 text-[16px]')}>{speakableText(reply.content)}</p>
          )}
        </div>

        <VoiceSupport support={support} />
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
