// Builds the Mentia chat that a Chat/Work handoff opens.
//
// Kept separate from the store so the behaviour can be tested without React:
// the important part is that the exchange which caused the offer travels with
// the person, instead of being replaced by a generic "I feel sad" opener.
import { emotionFor } from '../data/responses.ts';
import type { HandoffPayload } from '../data/followUps.ts';
import type { Chat, Message } from '../types.ts';
import { chatTitle, uid } from './utils.ts';

export function buildHandoffChat(
  payload: HandoffPayload,
  opts: { temporary?: boolean; titleIndex?: number } = {},
): Chat {
  const { opener, from, exchange } = payload;
  const userText = exchange.find((m) => m.role === 'user')?.content ?? '';
  // The same detector the surface that offered the handoff already used.
  const feeling = userText ? emotionFor(userText) : undefined;

  const messages: Message[] = exchange
    .filter((m) => m.content.trim())
    .map((m) => ({
      id: uid(),
      role: m.role,
      content: m.content,
      carriedFrom: from,
      // Name the feeling on the reply they already got, so the thread reads as
      // one conversation instead of two unrelated ones.
      emotion: m.role === 'assistant' ? feeling : undefined,
    }));

  return {
    id: uid(),
    // A Mentia chat never shows the person's words in the sidebar, so the
    // handoff gets the same discreet title as any other Mentia chat.
    title: chatTitle('mentia', userText || opener, opts.titleIndex),
    mode: 'mentia',
    model: 'mentia-1',
    messages,
    updatedAt: Date.now(),
    temporary: opts.temporary || undefined,
  };
}
