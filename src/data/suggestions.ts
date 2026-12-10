import type { Mode } from '../types';

export const GREETINGS: Record<Mode, string> = {
  mentia: 'How are you feeling today?',
  chat: 'Ready when you are.',
  work: 'What are we working on today?',
};

/**
 * A card is either a ready-made first message or an invitation.
 *
 * `send` types the label as the person's own message, which is right for
 * "I'm feeling stressed" — that is a sentence they would plausibly write.
 * `ask` is different: "Write or edit" is not something a person says, it is a
 * thing they want done. Sending it as their words puts a request in their mouth
 * and gets an answer to a question they never asked, so those cards open a chat
 * with the assistant's question instead.
 */
export interface Suggestion {
  label: string;
  kind: 'send' | 'ask';
  /** The assistant's opening question. Required when kind is 'ask'. */
  ask?: string;
  /** Discreet chat title for an `ask` card; falls back to the label. */
  title?: string;
}

export const SUGGESTIONS: Record<Mode, Suggestion[]> = {
  mentia: [
    { label: 'I want to talk through something on my mind', kind: 'send' },
    { label: "I'm feeling stressed", kind: 'send' },
    { label: 'Help me understand my emotions', kind: 'send' },
  ],
  chat: [
    {
      label: 'Write or edit',
      kind: 'ask',
      title: 'Write or edit',
      ask: 'What would you like me to write? A message, an email, a caption — or paste a draft you want edited and tell me the tone you are after.',
    },
    { label: 'Search the web', kind: 'send' },
  ],
  work: [
    { label: 'Plan a 45-minute lesson on fractions', kind: 'send' },
    { label: 'Summarize meeting notes into actions', kind: 'send' },
    { label: 'Create a grading rubric for essays', kind: 'send' },
  ],
};
