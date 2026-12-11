import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, Mic, MicOff, X } from 'lucide-react';
import { useStore } from '../store';
import { voiceReady } from '../lib/elevenlabs';
import { cx, usePrefersReducedMotion } from '../lib/utils';
import { MentiaMark } from './Icons';
import { LiveVoice } from './LiveVoice';
import { AgentVoice } from './AgentVoice';

// Voice mode is live when an ElevenLabs key is set: a call with the agent if an
// agent ID is set (AgentVoice), else one turn at a time (LiveVoice), which is
// also the fallback when the agent fails. Otherwise, and
// always for dictation, it is simulated: no microphone access, no audio. A
// canned transcript is "heard".
const TRANSCRIPT = "I've been feeling really stressed about exams this week";
const BARS = 28;

export function VoiceOverlay() {
  const { voiceOpen, settings } = useStore();
  const [failed, setFailed] = useState<{ reason: string; crisis: boolean } | null>(null);

  // Closing voice mode gives the agent another chance next time.
  useEffect(() => {
    if (!voiceOpen) setFailed(null);
  }, [voiceOpen]);

  if (voiceOpen === 'voice' && voiceReady(settings.voice)) {
    if (settings.voice.agentId.trim() && !failed) return <AgentVoice onFail={(reason, crisis) => setFailed({ reason, crisis })} />;
    return (
      <LiveVoice
        notice={failed ? `Live call unavailable, using standard voice. ${failed.reason}` : undefined}
        startWithCrisis={failed?.crisis}
      />
    );
  }
  return <SimulatedVoice />;
}

function SimulatedVoice() {
  const { voiceOpen, setVoiceOpen, send, setDictation } = useStore();
  const reduced = usePrefersReducedMotion();
  const [heard, setHeard] = useState('');
  const [muted, setMuted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = voiceOpen !== null;
  const words = TRANSCRIPT.split(' ');
  const ready = heard.length === TRANSCRIPT.length;

  useEffect(() => {
    if (!open) return;
    setHeard('');
    setMuted(false);
    closeRef.current?.focus();
    let i = 0;
    let iv: number | undefined;
    const startTimer = window.setTimeout(() => {
      iv = window.setInterval(() => {
        i++;
        setHeard(words.slice(0, i).join(' '));
        if (i >= words.length) window.clearInterval(iv);
      }, 220);
    }, 1400);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVoiceOpen(null);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(iv);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const finish = () => {
    if (voiceOpen === 'dictate') setDictation(TRANSCRIPT);
    else send(TRANSCRIPT);
    setVoiceOpen(null);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={voiceOpen === 'dictate' ? 'Dictation' : 'Voice mode'}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-between bg-canvas bg-backdrop px-6 dark:bg-none pb-[max(32px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] animate-modal-in"
    >
      <div className="flex w-full max-w-3xl items-center justify-between">
        <span className="inline-flex items-center gap-2 text-[17px] font-medium">
          <MentiaMark size={22} /> {voiceOpen === 'dictate' ? 'Dictation' : 'Mentia AI voice'}
        </span>
        <span className="text-[14px] text-muted">Simulated · no audio is recorded</span>
      </div>

      <div className="flex flex-col items-center gap-8">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <span className={cx('absolute inset-0 rounded-full bg-mentia-ring opacity-70 blur-xl', !reduced && 'animate-ring-spin')} aria-hidden />
          <span className="relative flex h-32 w-32 items-center justify-center rounded-full bg-surface shadow-pop">
            <MentiaMark size={64} />
          </span>
        </div>

        <div className="flex h-16 items-center gap-[5px]" aria-hidden>
          {Array.from({ length: BARS }, (_, i) => {
            const h = 18 + Math.round(46 * Math.abs(Math.sin(i * 0.7)));
            return (
              <span
                key={i}
                className={cx('w-[5px] origin-center rounded-full', !reduced && !muted && 'animate-wave-bar')}
                style={{
                  height: h,
                  background: ['#74CFE2', '#E79FD4', '#8FD9AE', '#E9C46A'][i % 4], // Mentia pastel stops (index.css .mentia-stop-*), deepened for thin bars
                  animationDelay: `${(i % 7) * 0.12}s`,
                  opacity: muted ? 0.3 : 0.9,
                  transform: reduced || muted ? 'scaleY(0.5)' : undefined,
                }}
              />
            );
          })}
        </div>

        <div className="min-h-[96px] max-w-xl text-center">
          <p className="text-[24px] font-medium" role="status">
            {muted ? 'Microphone muted' : ready ? 'Got it' : 'Listening…'}
          </p>
          <p className="mt-3 text-[20px] leading-8 text-muted">{heard ? `“${heard}${ready ? '”' : '…'}` : ' '}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-card hover:bg-hover"
        >
          {muted ? <MicOff size={22} aria-hidden /> : <Mic size={22} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={finish}
          disabled={!ready}
          className="inline-flex h-14 items-center gap-2 rounded-full bg-brand px-6 text-[17px] font-medium text-white shadow-card transition-opacity disabled:opacity-40"
        >
          <ArrowUp size={20} aria-hidden /> {voiceOpen === 'dictate' ? 'Insert text' : 'Send'}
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
