import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mic, MicOff, X } from 'lucide-react';
import { useStore } from '../store';
import { openAgent, type AgentCall } from '../lib/elevenlabs';
import { openCallAudio, type CallAudio } from '../lib/callAudio';
import { isCrisis, type SpokenTurn } from '../lib/spoken';
import { cx, usePrefersReducedMotion } from '../lib/utils';
import { CrisisCard } from './CrisisCard';
import { MentiaMark } from './Icons';

type Phase = 'connecting' | 'listening' | 'speaking' | 'ended';

const STATUS: Record<Phase, string> = {
  connecting: 'Connecting…',
  listening: 'Listening…',
  speaking: 'Speaking…',
  ended: 'Call ended',
};

/**
 * A live call with the ElevenLabs agent: both sides can talk at any time. The
 * words are saved to the chat when the call closes.
 */
export function AgentVoice({ onFail }: { onFail: (reason: string, crisis: boolean) => void }) {
  const { setVoiceOpen, saveCall, settings } = useStore();
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>('connecting');
  const [muted, setMuted] = useState(false);
  const [heard, setHeard] = useState('');
  const [said, setSaid] = useState('');
  // Once shown, the help card stays until voice mode is closed.
  const [crisis, setCrisis] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  const core = useRef<HTMLSpanElement>(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  // The call's callbacks outlive the render that started it.
  const latest = useRef({ saveCall, onFail, voice: settings.voice, reduced });
  latest.current = { saveCall, onFail, voice: settings.voice, reduced };

  useEffect(() => {
    let audio: CallAudio | null = null;
    let call: AgentCall | null = null;
    let closed = false;
    let sawCrisis = false;
    const turns: SpokenTurn[] = [];

    // Styles are set directly: this runs many times a second, too often for state.
    const showLevel = (rms: number) => {
      const level = latest.current.reduced || mutedRef.current ? 0 : Math.min(1, Math.max(0, rms - 0.01) * 8);
      if (halo.current) halo.current.style.transform = `scale(${1 + level * 0.7})`;
      if (core.current) core.current.style.transform = `scale(${1 + level * 0.25})`;
    };
    const fail = (reason: string) => {
      if (!closed) latest.current.onFail(reason, sawCrisis);
    };
    const show = (next: Phase) => setPhase((now) => (now === 'ended' || now === 'connecting' ? now : next));

    openCallAudio({
      // Muted sends silence rather than nothing, so the call stays open.
      onSamples: (samples, rate) => call?.send(mutedRef.current ? new Float32Array(samples.length) : samples, rate),
      onLevel: showLevel,
      onPlaying: (playing) => {
        if (!closed) show(playing ? 'speaking' : 'listening');
      },
    }).then(
      (opened) => {
        if (closed) return opened.close();
        audio = opened;
        call = openAgent(latest.current.voice, {
          onReady: () => setPhase('listening'),
          onUserText: (text) => {
            turns.push({ role: 'user', content: text });
            setHeard(text);
            setSaid('');
            if (isCrisis(text)) {
              sawCrisis = true;
              setCrisis(true);
            }
          },
          onAgentText: (text) => {
            turns.push({ role: 'assistant', content: text });
            setSaid(text);
          },
          onAgentCorrection: (text) => {
            const last = turns[turns.length - 1];
            if (last?.role === 'assistant') last.content = text;
            setSaid(text);
          },
          onAudio: (samples, rate) => audio?.play(samples, rate),
          onInterrupt: () => audio?.silence(),
          onEnd: (error) => {
            if (error) return fail(error);
            // The agent hung up: let its goodbye finish, but stop listening.
            audio?.stopMic();
            setPhase('ended');
          },
        });
      },
      (err: Error) => fail(err.message),
    );

    return () => {
      closed = true;
      call?.close();
      audio?.close();
      latest.current.saveCall(turns);
    };
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVoiceOpen(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setVoiceOpen]);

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
        <span className="rounded-full bg-surface/80 px-3 py-1 text-[14px] text-muted">Live · ElevenLabs hears and stores this call</span>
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
          <p className="text-[24px] font-medium" role="status">
            {muted && active ? 'Microphone off' : STATUS[phase]}
          </p>
          {heard && <p className="scroll-thin mt-3 max-h-32 overflow-y-auto text-[20px] leading-8 text-muted">“{heard}”</p>}
          {said && <p className="scroll-thin mt-3 max-h-40 overflow-y-auto text-[16px] leading-6">{said}</p>}
          {crisis && (
            <div className="mt-4 text-left">
              <CrisisCard />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          disabled={phase === 'ended'}
          aria-pressed={muted}
          aria-label={muted ? 'Turn microphone on' : 'Turn microphone off'}
          className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-card hover:bg-hover disabled:opacity-40"
        >
          {muted ? <MicOff size={22} aria-hidden /> : <Mic size={22} aria-hidden />}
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
