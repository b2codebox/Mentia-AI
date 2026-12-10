// Follow-up suggestions shown in the message action row.
//
// The point: someone who has just been told "that sounds like a lot" rarely
// knows what to type next. Each emotion the lexicon detects gets one short
// question that continues the conversation in the same direction.
//
// Two rules:
// - The button text describes the feeling, never diagnoses it. "Low mood" stays
//   "Want to talk about it?", not "Do you have depression?".
// - Crisis gets no chat prompt. Sending "I need help" would just loop back into
//   the same card; instead the button moves focus to the support card, which is
//   static and cannot fail.

import type { Emotion } from '../types.ts';
import type { MoodCategory } from './responses.ts';
import type { Family } from '../lib/lexicon.ts';

export interface FollowUp {
  /** Button text. Phrased as a question about the feeling, not a label. */
  label: string;
  /** Sent as the person's next message. Omitted for the crisis action. */
  prompt?: string;
  /** Crisis: scroll to and focus the support card instead of sending. */
  action?: 'support';
  /** Which reply bank the prompt should land in, when sent to the canned path. */
  category?: MoodCategory;
}

export const FOLLOW_UPS: Record<string, FollowUp> = {
  Stress: {
    label: 'Feeling stressed?',
    prompt: "Yeah, I'm still really stressed about it. Can we work out what to tackle first?",
    category: 'stress',
  },
  Anxiety: {
    label: 'Still anxious?',
    prompt: "Yeah, I'm still anxious about it. Can you help me calm down and think it through?",
    category: 'anxious',
  },
  'Low mood': {
    label: 'Want to talk about it?',
    prompt: "Yeah. I've been feeling really low for a while, like nothing matters. Can you ask me some gentle questions?",
    category: 'depression',
  },
  Sadness: {
    label: 'Wanna talk about it?',
    prompt: "Yeah, I'm really sad about it. Can we talk it through?",
    category: 'sad',
  },
  Anger: {
    label: 'Want to let it out?',
    prompt: "Yeah, I'm still angry about it. Can I vent for a minute?",
    category: 'anger',
  },
  Grief: {
    label: 'Wanna talk about it?',
    prompt: "Yeah, I'd like to talk about them. I'm still grieving and it helps to remember.",
    category: 'grief',
  },
  Hurt: {
    label: 'Tell me what happened',
    prompt: "Yeah, someone's been bullying me and I want to tell you what happened.",
    category: 'bullying',
  },
  Fatigue: {
    label: "Can't switch off?",
    prompt: "Yeah, I'm exhausted and I can't sleep. Can you help me wind down?",
    category: 'sleep',
  },
  Frustration: {
    label: 'Want to vent?',
    prompt: "Yeah, I'm still really angry about it. Can I vent for a minute?",
    category: 'anger',
  },
  'Urgent distress': {
    label: 'Get support now',
    action: 'support',
  },
};

/**
 * Reflective is the "nothing matched" label, so it deliberately has no button:
 * a suggestion there would be noise attached to a keyword that wasn't found.
 */
export function followUpFor(emotion?: Emotion): FollowUp | undefined {
  return emotion ? FOLLOW_UPS[emotion.label] : undefined;
}

/**
 * The cross-mode version of the above, shown in Chat and Work: those modes have
 * no safety note, no mood tools and no support card, so when a feeling is
 * detected the honest move is to offer the Mentia AI tab rather than pretend
 * the planner can hold it.
 *
 * Crisis is excluded on purpose: that case renders the support card inline
 * instead of sending someone on a tour of the app.
 */
export interface Handoff {
  /** Pill text. "Let me help …", personalised to what was detected. */
  label: string;
  /** Editable first line placed in the Mentia composer. Never auto-sent. */
  opener: string;
}

/**
 * What the handoff passes to the store. The exchange is what the person just
 * saw, not the whole history: enough for the new chat to make sense, small
 * enough to stay readable.
 */
export interface HandoffPayload {
  /** Editable first line for the composer. Never auto-sent. */
  opener: string;
  /** Which tab the conversation came from, for the "carried over" label. */
  from: 'chat' | 'work';
  /** The user message and the reply that prompted the offer. */
  exchange: { role: 'user' | 'assistant'; content: string }[];
}

export const HANDOFFS: Record<'stress' | 'anger' | 'anxiety' | 'sadness' | 'depression' | 'grief' | 'bullying' | 'fatigue', Handoff> = {
  stress: {
    label: 'Let me help with the stress',
    opener: "I've got a lot on at the moment and I'd like help working out what to tackle first.",
  },
  anger: {
    label: 'Let me help with that anger',
    opener: "I'm still really angry about something and I'd like to talk it through.",
  },
  anxiety: {
    label: 'Let me help you feel calmer',
    opener: "I'm feeling anxious and I'd like some help calming down.",
  },
  sadness: {
    label: 'Let me help you through this',
    opener: "I'm feeling really sad and I'd like to talk it through.",
  },
  depression: {
    label: 'Let me help you feel less alone',
    opener: "I've been feeling really low and hopeless, and I'd like to talk about it.",
  },
  grief: {
    label: 'Let me help you talk it through',
    opener: "My grandad died recently and I'd like to talk about him.",
  },
  bullying: {
    label: 'Let me help you deal with this',
    opener: "Someone's been bullying me and I'd like help with what to do.",
  },
  fatigue: {
    label: 'Let me help you switch off',
    opener: "I'm exhausted and I can't switch off. I'd like help winding down.",
  },
};

/** Undefined for `reflective` (nothing detected) and `crisis` (card instead). */
export function handoffFor(family: Family): Handoff | undefined {
  return family === 'reflective' || family === 'crisis' ? undefined : HANDOFFS[family];
}

/**
 * The opener used when the handoff can see what the person actually wrote.
 *
 * The generic opener above exists so the pill works with no context, but it
 * throws away the one detail that made the message worth answering ("I got a
 * 3/10 on my exam"). This keeps their own words and adds the request, so the
 * first Mentia message still makes sense if the carried history scrolls away.
 * Never auto-sent: it lands in the composer for them to edit or delete.
 */
export function handoffOpener(userText: string | undefined, family: Family): string {
  const base = handoffFor(family)?.opener ?? '';
  const cleaned = (userText ?? '').trim().replace(/\s+/g, ' ').replace(/[.!?…]+$/, '');
  // Too short to carry anything, or too long to sit in a composer.
  if (cleaned.length < 4 || cleaned.length > 160) return base;
  return `${cleaned}. I'd like to talk this through properly.`;
}
