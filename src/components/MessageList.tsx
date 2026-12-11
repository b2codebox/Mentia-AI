import { Fragment, useEffect, useRef } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { useStore } from '../store';
import type { Chat } from '../types';
import { MentiaMark } from './Icons';
import { Message } from './Message';
import { MessageSkeleton } from './Skeleton';

export function MessageList({ chat }: { chat: Chat }) {
  const { streamingId, thinking } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  const isMentia = chat.mode === 'mentia';
  // The safety note belongs on the first reply Mentia itself wrote. A carried
  // message is history from another mode and must not consume that slot, or the
  // note would never appear in a handed-off chat.
  const firstAssistant = chat.messages.find((m) => m.role === 'assistant' && !m.carriedFrom)?.id;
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
        {chat.messages.map((m, i) => (
          <Fragment key={m.id}>
            {/* The first message of a handed-off chat: say where it came from,
                so a thread that starts mid-conversation does not look broken. */}
            {m.carriedFrom && !chat.messages[i - 1]?.carriedFrom && (
              <div className="flex items-center gap-3 text-[14px] text-subtle" role="note">
                <span className="h-px flex-1 bg-line" aria-hidden />
                <span className="inline-flex items-center gap-1.5">
                  <ArrowRightLeft size={14} aria-hidden />
                  Carried over from {m.carriedFrom === 'work' ? 'Work' : 'Chat'}
                </span>
                <span className="h-px flex-1 bg-line" aria-hidden />
              </div>
            )}
            {/* A live reply exists, empty, before its first word arrives.
                "Thinking…" below stands for it until then. */}
            {!(thinking && m.id === streamingId && !m.content) && (
              <Message
                message={m}
                streaming={m.id === streamingId}
                showEmotion={isMentia}
                showSafety={isMentia && m.id === firstAssistant}
                // Chat/Work have no emotion chip, so a reply is matched to the
                // message that prompted it: that is what the offer pill reads.
                userPrompt={[...chat.messages.slice(0, i)].reverse().find((p) => p.role === 'user')?.content}
                turnIndex={chat.messages.slice(0, i).filter((p) => p.role === 'assistant' && !p.carriedFrom).length}
              />
            )}
          </Fragment>
        ))}
        {thinking && <MessageSkeleton />}
        {thinking && (
          <div className="sr-only flex items-center gap-2.5 text-[16px] text-muted" role="status">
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
