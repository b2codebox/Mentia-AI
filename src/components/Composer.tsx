import { useEffect, useRef, useState } from 'react';
import { ArrowUp, AudioLines, Camera, CircleDashed, Contrast, FileText, Image as ImageIcon, Mic, Plug, Plus, Square, X } from 'lucide-react';
import { useStore } from '../store';
import { cx, uid } from '../lib/utils';
import type { Attachment } from '../types';
import { Popover } from './Popover';

const SAMPLE_FILES: Array<Omit<Attachment, 'id'>> = [
  { name: 'lesson-notes.pdf', kind: 'file' },
  { name: 'class-photo.png', kind: 'image' },
  { name: 'reflection-journal.docx', kind: 'file' },
];

export function Composer({ autoFocus = false, showTemporaryNote = false }: { autoFocus?: boolean; showTemporaryNote?: boolean }) {
  const {
    mode,
    send,
    stop,
    streamingId,
    think,
    setThink,
    temporary,
    setTemporary,
    setVoiceOpen,
    showToast,
    dictation,
    consumeDictation,
  } = useStore();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [plusOpen, setPlusOpen] = useState(false);
  const plusRef = useRef<HTMLButtonElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileCount = useRef(0);

  const busy = streamingId !== null;
  const hasContent = text.trim().length > 0 || attachments.length > 0;

  // grow the textarea with its content
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }, [text]);

  // simulated dictation result from the voice overlay
  useEffect(() => {
    if (dictation === null) return;
    const d = consumeDictation();
    if (d) {
      setText((t) => (t ? t.trimEnd() + ' ' : '') + d);
      taRef.current?.focus();
    }
  }, [dictation, consumeDictation]);

  const submit = () => {
    if (busy || !hasContent) return;
    send(text, attachments);
    setText('');
    setAttachments([]);
  };

  const addAttachment = (a: Omit<Attachment, 'id'>) => setAttachments((as) => [...as, { ...a, id: uid() }]);

  return (
    <div className="w-full">
      {/* Moving the toggle into the menu removed its on-screen state. On a phone
          the thread's small print is hidden, so say it here instead. The empty
          state already has a banner, so this is only for an open thread. */}
      {temporary && showTemporaryNote && (
        <p className="mb-1.5 flex items-center justify-center gap-1.5 text-[13px] text-muted md:hidden">
          <CircleDashed size={14} aria-hidden /> Temporary · this chat is not saved
        </p>
      )}
      <div
        className={cx(
          'border border-line bg-surface shadow-composer transition-[border-radius]',
          attachments.length ? 'rounded-[28px] pt-2' : 'rounded-[32px]',
        )}
      >
        {attachments.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-3 pb-1" aria-label="Attachments">
            {attachments.map((a) => (
              <li key={a.id} className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas py-1.5 pl-2.5 pr-1 text-[14px]">
                {a.kind === 'image' ? <ImageIcon size={16} aria-hidden /> : a.kind === 'screenshot' ? <Camera size={16} aria-hidden /> : <FileText size={16} aria-hidden />}
                <span className="max-w-[160px] truncate">{a.name}</span>
                <button
                  type="button"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-hover hover:text-ink"
                  onClick={() => setAttachments((as) => as.filter((x) => x.id !== a.id))}
                  aria-label={`Remove ${a.name}`}
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-end gap-1 py-[9px] pl-2 pr-[9px] md:gap-1.5">
          <button
            ref={plusRef}
            type="button"
            className="icon-btn text-ink"
            onClick={() => setPlusOpen((v) => !v)}
            aria-label="Add photos, files and more"
            aria-haspopup="menu"
            aria-expanded={plusOpen}
          >
            <Plus size={22} aria-hidden />
          </button>
          <Popover open={plusOpen} onClose={() => setPlusOpen(false)} anchorRef={plusRef} placement="top-start" label="Add to message">
            <button
              role="menuitem"
              className="menu-item"
              onClick={() => {
                setPlusOpen(false);
                addAttachment(SAMPLE_FILES[fileCount.current++ % SAMPLE_FILES.length]);
              }}
            >
              <FileText size={18} aria-hidden /> Add photos &amp; files
            </button>
            <button
              role="menuitem"
              className="menu-item"
              onClick={() => {
                setPlusOpen(false);
                addAttachment({ name: 'screenshot.png', kind: 'screenshot' });
              }}
            >
              <Camera size={18} aria-hidden /> Take a screenshot
            </button>
            <button
              role="menuitem"
              className="menu-item"
              onClick={() => {
                setPlusOpen(false);
                showToast('Connecting apps is a placeholder in this demo');
              }}
            >
              <Plug size={18} aria-hidden /> Connect apps
            </button>
            {/* Temporary chat changes how this conversation is stored, so it
                stays one tap from where you type. It lives in this menu rather
                than in the row: on a 390px phone its old 40px button left the
                text field about 128px wide. */}
            <div className="my-1 border-t border-line" />
            <button
              role="menuitem"
              className="menu-item"
              aria-pressed={temporary}
              title={temporary ? 'Temporary chat on — this chat is not saved' : 'Temporary chat — don’t save this chat'}
              onClick={() => {
                setPlusOpen(false);
                setTemporary(!temporary);
              }}
            >
              <CircleDashed size={18} aria-hidden />
              <span className="flex-1">Temporary chat</span>
              <span className="text-[13px] text-muted">{temporary ? 'On · not saved' : 'Off'}</span>
            </button>
          </Popover>

          <label htmlFor="composer-input" className="sr-only">
            {mode === 'mentia' ? 'Message Mentia AI' : 'Message the assistant'}
          </label>
          <textarea
            id="composer-input"
            ref={taRef}
            rows={1}
            autoFocus={autoFocus}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={mode === 'mentia' ? 'Ask Mentia AI' : 'Ask the assistant'}
            className="scroll-thin max-h-[200px] min-w-0 flex-1 resize-none self-center bg-transparent py-2 text-[17px] leading-6 text-ink outline-none placeholder:text-subtle"
          />

          <button
            type="button"
            onClick={() => setThink(!think)}
            aria-pressed={think}
            aria-label={think ? 'Think mode on' : 'Think mode off'}
            title={
              think
                ? 'On: replies take a moment. With a live model this adds planning instructions to the prompt.'
                : 'Off: reply immediately. Turn on to add a moment of deliberation.'
            }
            className={cx(
              'hidden h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[16px] transition-colors sm:inline-flex md:px-3',
              think ? 'bg-brand/10 text-brand-ink' : 'text-muted hover:bg-hover hover:text-ink',
            )}
          >
            <Contrast size={19} aria-hidden />
            <span className="hidden sm:inline">Think</span>
          </button>

          {/* Dictation has no separate button on a phone: the round button on
              the right already opens voice mode, and two audio controls in a
              390px row left no room to read what you typed. */}
          <button type="button" className="icon-btn hidden text-ink sm:inline-flex" onClick={() => setVoiceOpen('dictate')} aria-label="Dictate">
            <Mic size={20} aria-hidden />
          </button>

          {busy ? (
            <button
              type="button"
              onClick={stop}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-canvas"
              aria-label="Stop generating"
            >
              <Square size={14} fill="currentColor" aria-hidden />
            </button>
          ) : hasContent ? (
            <button
              type="button"
              onClick={submit}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform hover:scale-105"
              aria-label="Send message"
            >
              <ArrowUp size={20} strokeWidth={2.5} aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVoiceOpen('voice')}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform hover:scale-105"
              aria-label="Start voice mode"
            >
              <AudioLines size={19} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
