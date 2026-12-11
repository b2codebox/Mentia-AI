import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { SAMPLE_REQUESTS, averageWait, clock, roleOf, type RequestStatus, type SampleRequest } from '../lib/pro';
import { useStore } from '../store';
import { cx } from '../lib/utils';

const round = 'inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors';

/** Initials-free drawn avatar for the person on the other side: no photo, no name. */
function DrawnAvatar({ size = 96 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center rounded-full bg-white/15 text-white/90"
      style={{ width: size, height: size }}
    >
      <Users size={size * 0.42} />
    </span>
  );
}

/**
 * A picture of a call with a sample request. It connects to nothing and never
 * asks for the camera or microphone; the buttons only change this screen.
 */
function DemoCall({ req, onEnd }: { req: SampleRequest; onEnd: () => void }) {
  const [secs, setSecs] = useState(0);
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(req.channel === 'video');
  const endRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    endRef.current?.focus();
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onEnd();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onEnd]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Demo call with ${req.who}, ${req.age}`} className="fixed inset-0 z-[80] flex flex-col bg-[#14161a] text-white animate-fade-in">
      <p className="pt-4 text-center text-[13px] text-white/70">Demo call · not a real person</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <DrawnAvatar size={112} />
        <div>
          <p className="text-[20px] font-semibold">
            {req.who} · {req.age}
          </p>
          <p className="text-[14px] text-white/70">{req.topic}</p>
        </div>
        <p className="font-mono text-[18px] tabular-nums" aria-live="off">
          {clock(secs)}
        </p>
        <p className="max-w-sm rounded-2xl bg-white/10 px-4 py-2 text-[14px] text-white/85">“{req.note}”</p>
      </div>

      {/* own camera tile: a placeholder, never a real feed */}
      <div className="absolute right-4 top-12 flex h-28 w-20 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[12px] text-white/60 sm:h-36 sm:w-28">
        {camera ? 'You' : <VideoOff size={20} aria-label="Camera off" />}
      </div>

      <div className="flex items-center justify-center gap-4 pb-8">
        <button type="button" onClick={() => setMic((v) => !v)} aria-pressed={!mic} aria-label={mic ? 'Mute' : 'Unmute'} className={cx(round, mic ? 'border-white/20 bg-white/10' : 'border-white bg-white text-black')}>
          {mic ? <Mic size={20} aria-hidden /> : <MicOff size={20} aria-hidden />}
        </button>
        <button type="button" onClick={() => setCamera((v) => !v)} aria-pressed={!camera} aria-label={camera ? 'Turn camera off' : 'Turn camera on'} className={cx(round, camera ? 'border-white/20 bg-white/10' : 'border-white bg-white text-black')}>
          {camera ? <Video size={20} aria-hidden /> : <VideoOff size={20} aria-hidden />}
        </button>
        <button ref={endRef} type="button" onClick={onEnd} aria-label="End call" className={cx(round, 'h-14 w-14 border-red-500 bg-red-600 hover:bg-red-500')}>
          <PhoneOff size={22} aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Clock }) {
  return (
    <div className="card flex items-center gap-3 px-4 py-3">
      <Icon size={20} aria-hidden className="text-muted" />
      <div>
        <p className="text-[20px] font-semibold leading-6">{value}</p>
        <p className="text-[13px] text-muted">{label}</p>
      </div>
    </div>
  );
}

/**
 * The professional's side, as a demo. It replaces the chat while open and is
 * not connected to it: every request is a labelled sample, and taking a call
 * opens a picture of a call with nobody on the other end.
 */
export function ProDashboard() {
  const { pro, proScreen, setProScreen, setPro, showToast } = useStore();
  const [status, setStatus] = useState<Record<string, RequestStatus>>({});
  const [online, setOnline] = useState(true);
  const [inCall, setInCall] = useState<SampleRequest | null>(null);

  if (proScreen !== 'dashboard' || !pro) return null;

  const role = roleOf(pro.roleId);
  const statusOf = (id: string): RequestStatus => status[id] ?? 'waiting';
  const waiting = SAMPLE_REQUESTS.filter((r) => statusOf(r.id) === 'waiting');
  const done = SAMPLE_REQUESTS.filter((r) => statusOf(r.id) === 'completed');

  const take = (r: SampleRequest) => {
    setStatus((s) => ({ ...s, [r.id]: 'in-call' }));
    setInCall(r);
  };
  const end = () => {
    if (inCall) setStatus((s) => ({ ...s, [inCall.id]: 'completed' }));
    setInCall(null);
  };

  return createPortal(
    <div role="region" aria-label="Professional dashboard" className="fixed inset-0 z-50 flex flex-col bg-canvas text-ink animate-fade-in">
      {/* header */}
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <button type="button" onClick={() => setProScreen(null)} className="pill-btn" aria-label="Back to chat">
          <ArrowLeft size={18} aria-hidden /> <span className="hidden sm:inline">Back to chat</span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[16px] font-semibold">
            {pro.name}
            <BadgeCheck size={18} aria-label="Verified professional" className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          </p>
          <p className="truncate text-[13px] text-muted">
            {role.role} · {pro.licenceNo}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={online}
          onClick={() => setOnline((v) => !v)}
          className={cx('inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[14px] font-medium', online ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-line text-muted')}
        >
          <span aria-hidden className={cx('h-2 w-2 rounded-full', online ? 'bg-emerald-500' : 'bg-subtle')} />
          {online ? 'Available' : 'Away'}
        </button>
        <button
          type="button"
          data-demo="pro-logout"
          onClick={() => {
            // Logging out forgets the demo account, so the next demo starts at sign-up again.
            setPro(null);
            setProScreen(null);
            showToast('Logged out. Register again to replay the demo');
          }}
          className="pill-btn"
        >
          <LogOut size={18} aria-hidden /> <span className="hidden sm:inline">Log out</span>
          <span className="sr-only sm:hidden">Log out</span>
        </button>
      </header>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
          <p className="rounded-xl border border-line bg-surface px-3 py-2 text-[13px] text-muted">
            Prototype: every request below is a made-up sample. Nobody is waiting and no call connects.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="Waiting" value={String(waiting.length)} icon={Users} />
            <Stat label="Taken today" value={String(done.length)} icon={CheckCircle2} />
            <Stat label="Avg. wait" value={`${averageWait(waiting.length ? waiting : SAMPLE_REQUESTS)} min`} icon={Clock} />
          </div>

          <h2 className="mt-6 text-[17px] font-semibold">Requests for support</h2>
          <ul className="mt-3 space-y-3">
            {SAMPLE_REQUESTS.map((r) => {
              const st = statusOf(r.id);
              return (
                <li key={r.id} className={cx('card flex flex-col gap-3 p-4 sm:flex-row sm:items-center', st === 'completed' && 'opacity-60')}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-semibold">
                        {r.who} · {r.age}
                      </span>
                      <span className="rounded-full bg-track px-2 py-0.5 text-[12px] font-medium text-muted">Sample</span>
                      {r.priority === 'soon' && st === 'waiting' && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[12px] font-medium text-amber-700 dark:text-amber-300">Asked for soon</span>
                      )}
                    </div>
                    <p className="mt-1 text-[15px]">
                      <span className="font-medium">{r.topic}</span>
                      <span className="text-muted"> · “{r.note}”</span>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        {r.channel === 'video' ? <Video size={14} aria-hidden /> : <MessageSquare size={14} aria-hidden />}
                        {r.channel === 'video' ? 'Video' : 'Chat'}
                      </span>
                      <span>Asked for: {roleOf(r.roleId).role}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={14} aria-hidden /> Waiting {r.waitingMin} min
                      </span>
                    </p>
                  </div>
                  {st === 'completed' ? (
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 size={17} aria-hidden /> Completed
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-demo="pro-take-call"
                      disabled={!online}
                      onClick={() => take(r)}
                      className="primary-btn shrink-0"
                      title={online ? undefined : 'Set yourself to Available first'}
                    >
                      <Phone size={17} aria-hidden /> Take call
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

        </div>
      </div>

      {inCall && <DemoCall req={inCall} onEnd={end} />}
    </div>,
    document.body,
  );
}
