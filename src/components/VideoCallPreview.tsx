import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, ShieldCheck, UserRound, Video, VideoOff, Volume2, VolumeX } from 'lucide-react';
import { ACCOUNT } from '../config';
import type { Role } from '../data/support';
import { cx } from '../lib/utils';

interface Props {
  /** Who the call would be with. A role, never a name. */
  person: Role;
  joined: boolean;
  onLeave: () => void;
  children?: React.ReactNode;
}

/** A recording that stands in for the other side of the call. */
const CLIP = `${import.meta.env.BASE_URL}video/consultation.mp4`;

const round = 'inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors';

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * A picture of a video call, to show where one would go. It never asks for the
 * camera or microphone and connects to nothing: the other side is a recording,
 * and the buttons only change how this screen looks and sounds.
 */
export function VideoCallPreview({ person, joined, onLeave, children }: Props) {
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [sound, setSound] = useState(true);
  const clip = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = clip.current;
    if (!joined || !video) return;
    // A browser may refuse to start with sound: play silently rather than not at all.
    video.play().catch(() => {
      video.muted = true;
      setSound(false);
      video.play().catch(() => {});
    });
  }, [joined]);

  useEffect(() => {
    if (!joined) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [joined]);

  return (
    <div className="flex max-h-[calc(92dvh-4rem)] flex-col">
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-3">
        <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-[14px] leading-5 text-muted">
          <ShieldCheck size={16} className="mt-[2px] shrink-0 text-chart-green" aria-hidden />
          <span>
            <strong className="font-medium text-ink">Prototype call:</strong> nobody is connected, monitoring or
            alerted. Your camera and microphone are not used.
          </span>
        </p>

        <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-900 text-white sm:aspect-video">
          <video
            ref={clip}
            src={CLIP}
            loop
            playsInline
            preload="auto"
            muted={!sound}
            aria-label="Pre-recorded example of a psychologist speaking"
            className="absolute inset-0 h-full w-full object-cover"
          />
          {joined ? (
            <>
              <p className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[13px] font-medium">
                {person.role} · {clock(seconds)}
              </p>
              <p className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[13px]">
                Pre-recorded example · not a live person
              </p>
              <p role="status" className="sr-only">
                Connected (simulated)
              </p>
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-900">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 motion-safe:animate-pulse">
                <UserRound size={40} aria-hidden />
              </span>
              <p className="mt-3 text-[16px] font-medium">{person.role}</p>
              <p role="status" className="text-[14px] text-white/70">
                Calling…
              </p>
            </div>
          )}

          <div className="absolute right-3 top-3 flex h-16 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-white/30 bg-neutral-800 text-[12px] text-white/80">
            {camera ? (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-[12px] font-semibold" aria-hidden>
                {ACCOUNT.initials}
              </span>
            ) : (
              <VideoOff size={22} aria-hidden />
            )}
            <span className="flex items-center gap-1">
              {!mic && <MicOff size={12} aria-hidden />}
              {camera ? 'You' : 'Camera off'}
            </span>
          </div>
        </div>

        {children}
      </div>

      <div className="flex shrink-0 justify-center gap-3 border-t border-line py-3">
        <button
          type="button"
          onClick={() => setMic((v) => !v)}
          aria-pressed={!mic}
          aria-label="Mute microphone (prototype)"
          className={cx(round, mic ? 'border-line hover:bg-hover' : 'border-transparent bg-ink text-surface')}
        >
          {mic ? <Mic size={20} aria-hidden /> : <MicOff size={20} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={() => setCamera((v) => !v)}
          aria-pressed={!camera}
          aria-label="Turn camera off (prototype)"
          className={cx(round, camera ? 'border-line hover:bg-hover' : 'border-transparent bg-ink text-surface')}
        >
          {camera ? <Video size={20} aria-hidden /> : <VideoOff size={20} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={() => setSound((v) => !v)}
          aria-pressed={!sound}
          aria-label="Turn sound off"
          className={cx(round, sound ? 'border-line hover:bg-hover' : 'border-transparent bg-ink text-surface')}
        >
          {sound ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
        </button>
        <button
          type="button"
          data-demo="person-leave"
          onClick={onLeave}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-red-600 px-5 text-[15px] font-medium text-white hover:bg-red-700"
        >
          <PhoneOff size={18} aria-hidden /> End call
        </button>
      </div>
    </div>
  );
}
