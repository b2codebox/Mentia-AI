import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import type { Chat } from '../types';
import { MentiaMark } from './Icons';
import { Message } from './Message';

export function MessageList({ chat }: { chat: Chat }) {
  const { streamingId, thinking } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  const isMentia = chat.mode === 'mentia';
  const firstAssistant = chat.messages.find((m) => m.role === 'assistant')?.id;
  const lastLen = chat.messages[chat.messages.length - 1]?.content.length ?? 0;

  // keep the view pinned to the bottom while streaming, unless the user scrolled up
  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [chat.messages.length, lastLen, thinking, streamingId]);

  useEffect(() => {
    pinned.current = true;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.id]);

  return (
    <div
      ref={scrollRef}
      className="scroll-thin h-full overflow-y-auto"
      onScroll={(e) => {
        const el = e.currentTarget;
        pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
    >
      <div className="mx-auto flex max-w-thread flex-col gap-7 px-4 pb-8 pt-4 md:px-6" aria-live="polite" aria-busy={!!streamingId}>
        {chat.messages.map((m) => (
          <Message
            key={m.id}
            message={m}
            streaming={m.id === streamingId}
            showEmotion={isMentia}
            showSafety={isMentia && m.id === firstAssistant}
          />
        ))}
        {thinking && (
          <div className="flex items-center gap-2.5 text-[16px] text-muted" role="status">
            {isMentia ? <MentiaMark size={22} className="animate-ring-spin" /> : <span className="h-3.5 w-3.5 animate-dot-pulse rounded-full bg-ink" aria-hidden />}
            <span>Thinking…</span>
            <span className="flex gap-1" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-dot-pulse rounded-full bg-subtle" style={{ animationDelay: `${i * 0.18}s` }} />
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
