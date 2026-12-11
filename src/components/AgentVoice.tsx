import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mic, MicOff, X } from 'lucide-react';
import { useStore } from '../store';
import { openAgent, type AgentCall } from '../lib/elevenlabs';
import { openCallAudio, type CallAudio } from '../lib/callAudio';
import { voiceSupport, type SpokenTurn, type Support } from '../lib/spoken';
import { VOICE_COUNSELLOR_NOTE, VOICE_HELP_NOTE } from '../prompts/manifest';
import { cx, usePrefersReducedMotion } from '../lib/utils';
import { MentiaMark } from './Icons';
import { VoiceOrb, useOrbLevels } from './VoiceOrb';
import { VoiceSupport } from './VoiceSupport';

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
  // Worked out from the whole call, so a card stays once it has been earned.
  const [support, setSupport] = useState<Support>(() => voiceSupport([]));
  const closeRef = useRef<HTMLButtonElement>(null);
  const levels = useOrbLevels();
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
    let toldAgent = false;
    const turns: SpokenTurn[] = [];

    const addTurn = (turn: SpokenTurn) => {
      turns.push(turn);
      const next = voiceSupport(turns);
      sawCrisis = next.crisis;
      setSupport(next);
      if (next.offerNext && !toldAgent) {
        toldAgent = true;
        call?.tell(VOICE_COUNSELLOR_NOTE);
      }
    };

    // Read by the orb once a frame: this runs too often for state.
    const showLevel = (rms: number) => {
      levels.current.user = mutedRef.current ? 0 : rms;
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
        levels.current.voice = opened.voiceLevel;
        call = openAgent(latest.current.voice, {
          onReady: () => {
            call?.tell(VOICE_HELP_NOTE);
            setPhase('listening');
          },
          onUserText: (text) => {
            addTurn({ role: 'user', content: text });
            setHeard(text);
            setSaid('');
          },
          onAgentText: (text) => {
            addTurn({ role: 'assistant', content: text });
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
      levels.current.voice = null;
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
  // With cards on screen, everything above them shrinks so they fit a laptop.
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
        <span className="text-[14px] text-muted">Live · ElevenLabs hears and stores this call</span>
      </div>

      <div className="scroll-thin flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
      {/* my-auto centres short content without cutting off the top of tall content. */}
      <div className={cx('my-auto flex w-full flex-col items-center', helping ? 'gap-2' : 'gap-6 py-4')}>
        {/* The orb makes way for the cards, so they are not pushed off screen. */}
        {!helping && (
          <VoiceOrb levels={levels} spinning={active} reduced={reduced} />
        )}

        <div className={cx('w-full text-center', helping ? 'max-w-3xl' : 'max-w-xl')}>
          <p className={cx('font-medium', helping ? 'text-[17px]' : 'text-[24px]')} role="status">
            {muted && active ? 'Microphone off' : STATUS[phase]}
          </p>
          {heard && <p className={cx('scroll-thin overflow-y-auto text-muted', helping ? 'mt-1 max-h-12 text-[15px] leading-6' : 'mt-3 max-h-32 text-[20px] leading-8')}>“{heard}”</p>}
          {said && <p className={cx('scroll-thin overflow-y-auto leading-6', helping ? 'mt-1 max-h-12 text-[15px]' : 'mt-3 max-h-40 text-[16px]')}>{said}</p>}
        </div>

        <VoiceSupport support={support} />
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
