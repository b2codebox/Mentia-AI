// Turns a finished agent call into chat messages. The words are the agent's, but
// mood, widget and crisis handling still come from the keyword classifier.

import { mentiaReply, type PriorReply } from '../data/responses.ts';
import type { Message } from '../types';
import { uid } from './utils.ts';

export interface SpokenTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** True when what the person said calls for the help card. */
export const isCrisis = (text: string) => mentiaReply(text).widget === 'crisis';

export function spokenMessages(turns: SpokenTurn[], earlier: Message[]): Message[] {
  const first = turns.findIndex((t) => t.role === 'user');
  // A call where the person never spoke is only the greeting: nothing to keep.
  if (first < 0) return [];

  const prior: PriorReply[] = earlier
    .filter((m) => m.role === 'assistant' && !m.carriedFrom && !m.invitation)
    .map((m) => ({ label: m.emotion?.label, variant: m.variant, escalated: m.escalated }));
  const messages: Message[] = [];
  let unanswered = '';

  for (const turn of turns.slice(first)) {
    if (turn.role === 'user') {
      unanswered = `${unanswered} ${turn.content}`.trim();
      messages.push({ id: uid(), role: 'user', content: turn.content });
    } else if (!unanswered) {
      messages.push({ id: uid(), role: 'assistant', content: turn.content });
    } else {
      const { emotion, variant, escalated, widget } = mentiaReply(unanswered, { prior });
      unanswered = '';
      prior.push({ label: emotion?.label, variant, escalated });
      messages.push({ id: uid(), role: 'assistant', content: turn.content, emotion, variant, escalated, widget });
    }
  }

  // Hanging up before the answer must not lose the help card.
  if (unanswered) {
    const reply = mentiaReply(unanswered, { prior });
    if (reply.widget === 'crisis') messages.push({ id: uid(), role: 'assistant', ...reply });
  }
  return messages;
}
