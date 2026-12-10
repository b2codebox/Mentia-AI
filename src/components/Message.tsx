import { useState } from 'react';
import { Camera, Check, Copy, FileText, Image as ImageIcon, Pencil, RefreshCw, ShieldCheck, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { SAFETY_NOTE } from '../config';
import { followUpFor, handoffFor, handoffOpener } from '../data/followUps';
import { analyse } from '../lib/lexicon';
import { revealSupport } from '../lib/revealSupport';
import { MentiaMark } from './Icons';
import { MentiaGlow } from './MentiaGlow';
import { useStore } from '../store';
import { Markdown } from '../lib/markdown';
import { copyText, cx } from '../lib/utils';
import type { Emotion, Message as Msg } from '../types';
import { BreathingCard } from './BreathingCard';
import { CrisisCard } from './CrisisCard';

const EMOTION_STYLE: Record<string, string> = {
  Stress: 'from-[#FCB5EB] to-[#FEEC8B]',
  Anxiety: 'from-[#E5CEFB] to-[#BBF1F8]',
  Sadness: 'from-[#BBF1F8] to-[#E5CEFB]',
  Fatigue: 'from-[#FEEC8B] to-[#B7F2CE]',
  Reflective: 'from-[#B7F2CE] to-[#BBF1F8]',
  'Low mood': 'from-[#D9D4F5] to-[#BBF1F8]',
  Anger: 'from-[#FCB5EB] to-[#F7A8C8]',
  Grief: 'from-[#E5CEFB] to-[#D9D4F5]',
  Hurt: 'from-[#F7A8C8] to-[#E5CEFB]',
  'Urgent distress': 'from-[#F7A8C8] to-[#E8B923]',
  Frustration: 'from-[#FEEC8B] to-[#FCB5EB]',
};

export function EmotionChip({ emotion }: { emotion: Emotion }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-[14px]">
      <span className="text-muted">Detected emotion</span>
      <span
        className={cx('inline-flex items-center rounded-full bg-gradient-to-r px-2.5 py-0.5 font-medium text-onpastel', EMOTION_STYLE[emotion.label] ?? EMOTION_STYLE.Reflective)}
        aria-label={`${emotion.label}, ${emotion.intensity} intensity`}
      >
        {emotion.label} · {emotion.intensity}
      </span>
    </div>
  );
}

function ActionButton({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cx('inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-hover hover:text-ink', pressed ? 'text-ink' : 'text-subtle')}
    >
      {children}
    </button>
  );
}

interface Props {
  message: Msg;
  streaming: boolean;
  showSafety: boolean;
  showEmotion: boolean;
  /** The user message this reply answers. Used by the Chat/Work handoff pill. */
  userPrompt?: string;
}

export function Message({ message, streaming, showSafety, showEmotion, userPrompt }: Props) {
  const { regenerate, editMessage, setFeedback, send, showToast, streamingId, handoffToMentia, mode } = useStore();
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const rawFollowUp = showEmotion && !streaming && message.role === 'assistant' ? followUpFor(message.emotion) : undefined;
  // They already took this offer: repeating it is the same question twice.
  const followUpUsed = !!rawFollowUp?.prompt && userPrompt?.trim() === rawFollowUp.prompt;
  const followUp = followUpUsed ? undefined : rawFollowUp;

  // Outside Mentia AI there is no emotion chip, so the feeling is read from the
  // prompt that produced this reply. That only decides an offer, never content.
  const offMode = !showEmotion && !streaming && message.role === 'assistant' && userPrompt ? analyse(userPrompt) : null;
  const handoff = offMode ? handoffFor(offMode.family) : undefined;
  const crisisHere = !!offMode?.crisis;
  // Messages copied in from Chat/Work are history, not something to react to:
  // no regenerate, no feedback, no second offer.
  const carried = !!message.carriedFrom;

  const copy = async () => {
    if (await copyText(message.content)) {
      setCopied(true);
      showToast('Copied to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1.5">
        {message.attachments && (
          <ul className="flex flex-wrap justify-end gap-2" aria-label="Attachments">
            {message.attachments.map((a) => (
              <li key={a.id} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[14px]">
                {a.kind === 'image' ? <ImageIcon size={16} aria-hidden /> : a.kind === 'screenshot' ? <Camera size={16} aria-hidden /> : <FileText size={16} aria-hidden />}
                {a.name}
              </li>
            ))}
          </ul>
        )}
        {editing ? (
          <form
            className="w-full max-w-[560px] rounded-3xl bg-active p-3"
            onSubmit={(e) => {
              e.preventDefault();
              setEditing(false);
              editMessage(message.id, draft);
            }}
          >
            <label className="sr-only" htmlFor={`edit-${message.id}`}>
              Edit message
            </label>
            <textarea
              id={`edit-${message.id}`}
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false);
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  setEditing(false);
                  editMessage(message.id, draft);
                }
              }}
              rows={3}
              className="w-full resize-none bg-transparent px-2 text-[16px] leading-6 outline-none"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" className="pill-btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" disabled={!draft.trim()}>
                Send
              </button>
            </div>
          </form>
        ) : (
          message.content && (
            <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-active px-5 py-2.5 text-[16px] leading-7 md:max-w-[70%]">
              {message.content}
            </div>
          )
        )}
        {!editing && (
          <div className="flex gap-0.5">
            <ActionButton label="Copy message" onClick={copy}>
              {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
            </ActionButton>
            {!carried && (
              <ActionButton
                label="Edit message"
                onClick={() => {
                  if (streamingId) return;
                  setDraft(message.content);
                  setEditing(true);
                }}
              >
                <Pencil size={17} aria-hidden />
              </ActionButton>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {showEmotion && message.emotion && <EmotionChip emotion={message.emotion} />}
      <Markdown source={message.content} />
      {streaming && <span className="ml-0.5 inline-block h-4 w-2 animate-dot-pulse rounded-sm bg-ink align-[-2px]" aria-hidden />}
      {message.stopped && <p className="mt-2 text-[14px] italic text-muted">Response stopped</p>}

      {!streaming && (message.widget === 'crisis' || crisisHere) && (
        <div id={`support-${message.id}`} tabIndex={-1} className="scroll-mt-4 rounded-2xl outline-none">
          <CrisisCard />
        </div>
      )}

      {!streaming && message.widget === 'breathing' && (
        <div className="mt-4">
          <BreathingCard />
        </div>
      )}

      {showSafety && !streaming && message.widget !== 'crisis' && (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-[15px] leading-6 text-muted">
          <ShieldCheck size={18} className="mt-[3px] shrink-0 text-chart-green" aria-hidden />
          {SAFETY_NOTE}
        </p>
      )}

      {carried && (
        <div className="mt-2 flex items-center gap-0.5" aria-label="Message actions">
          <ActionButton label="Copy reply" onClick={copy}>
            {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
          </ActionButton>
        </div>
      )}

      {!streaming && !carried && (
        <div className="mt-2 flex flex-wrap items-center gap-0.5" aria-label="Message actions">
          {followUp && (
            <button
              type="button"
              onClick={() => {
                if (followUp.action === 'support') {
                  // Never fail silently: if the card is gone, say what to do instead.
                  if (!revealSupport(message.id)) {
                    showToast('Support card unavailable. If you are in danger, call 112 (EU/UK) or 911 (US).');
                  }
                  return;
                }
                if (!followUp.prompt || streamingId) return;
                send(followUp.prompt);
              }}
              disabled={followUp.action !== 'support' && !!streamingId}
              title={followUp.action === 'support' ? 'Jump to support options' : `Send: ${followUp.prompt}`}
              className="mr-1.5 inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[14px] font-medium text-ink transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles size={14} aria-hidden className="shrink-0 text-chart-green" />
              {followUp.label}
            </button>
          )}
          <ActionButton label="Copy reply" onClick={copy}>
            {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
          </ActionButton>
          <ActionButton label="Good response" pressed={message.feedback === 'up'} onClick={() => setFeedback(message.id, 'up')}>
            <ThumbsUp size={17} fill={message.feedback === 'up' ? 'currentColor' : 'none'} aria-hidden />
          </ActionButton>
          <ActionButton label="Bad response" pressed={message.feedback === 'down'} onClick={() => setFeedback(message.id, 'down')}>
            <ThumbsDown size={17} fill={message.feedback === 'down' ? 'currentColor' : 'none'} aria-hidden />
          </ActionButton>
          <ActionButton label="Regenerate reply" onClick={() => regenerate(message.id)}>
            <RefreshCw size={17} aria-hidden />
          </ActionButton>
          {handoff && (
            <button
              type="button"
              onClick={() => {
                const opener = handoffOpener(userPrompt, offMode?.family ?? 'reflective');
                handoffToMentia({
                  opener,
                  from: mode === 'work' ? 'work' : 'chat',
                  // Bring the actual exchange, so the exam (or whatever it was)
                  // travels with them instead of being replaced by a generic line.
                  exchange: [
                    { role: 'user', content: userPrompt ?? '' },
                    { role: 'assistant', content: message.content },
                  ],
                });
              }}
              title={`Open Mentia AI with "${handoffOpener(userPrompt, offMode?.family ?? 'reflective')}" ready to send`}
              className="ml-1.5 rounded-full text-ink transition-transform hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {/* same animated ring as the Mentia tab, so the pill reads as that tab */}
              <MentiaGlow pad="p-[2px]" halo="blur-[6px]">
                <span className="inline-flex h-8 items-center gap-1.5 px-3 text-[14px] font-medium">
                  <MentiaMark size={15} />
                  {handoff.label}
                </span>
              </MentiaGlow>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
