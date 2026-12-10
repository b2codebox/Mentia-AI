// Follow-up suggestions shown in the message action row.
//
// The point: someone who has just been told "that sounds like a lot" rarely
// knows what to type next. Each emotion the lexicon detects gets one short
// question that continues the conversation in the same direction.
//
// Three rules:
// - The pill is written in the first person, like a smart reply: "It's the exam
//   I keep coming back to". A second-person question ("Feeling stressed?") is
//   a tell, because it only makes sense if something was quietly classified.
// - It picks up the topic from the message it answers, so it continues this
//   conversation instead of asking the person to start again. The feeling is
//   never named and never diagnosed.
// - Crisis gets no chat prompt. Sending "I need help" would just loop back into
//   the same card; instead the button moves focus to the support card, which is
//   static and cannot fail.

import type { Emotion } from '../types.ts';
import { detectCategory, type MoodCategory } from './responses.ts';
import type { Family } from '../lib/lexicon.ts';
import { topicFor } from '../lib/topics.ts';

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

/** What the composer knows about the conversation when drawing the pill. */
export interface FollowUpContext {
  /** The message this reply answers. The topic is read from here. */
  text?: string;
  /** Assistant turns so far, so a long chat is not offered "tell me more" again. */
  depth?: number;
}

export const FOLLOW_UPS: Record<string, FollowUp> = {
  Stress: {
    label: 'There is too much on',
    prompt: "Yeah, I'm still really stressed about it. Can we work out what to tackle first?",
    category: 'stress',
  },
  Anxiety: {
    label: 'I keep worrying about it',
    prompt: "Yeah, I'm still anxious about it. Can you help me calm down and think it through?",
    category: 'anxious',
  },
  'Low mood': {
    label: 'I want to talk about it properly',
    prompt: "Yeah. I've been feeling really low for a while, like nothing matters. Can you ask me some gentle questions?",
    category: 'depression',
  },
  Sadness: {
    label: 'I want to talk about it',
    prompt: "Yeah, I'm really sad about it. Can we talk it through?",
    category: 'sad',
  },
  Anger: {
    label: 'I need to let it out',
    prompt: "Yeah, I'm still angry about it. Can I vent for a minute?",
    category: 'anger',
  },
  Grief: {
    label: 'I want to talk about them',
    prompt: "Yeah, I'd like to talk about them. I'm still grieving and it helps to remember.",
    category: 'grief',
  },
  Hurt: {
    label: 'I want to tell you what happened',
    prompt: "Yeah, someone's been bullying me and I want to tell you what happened.",
    category: 'bullying',
  },
  Fatigue: {
    label: "I can't switch off",
    prompt: "Yeah, I'm exhausted and I can't sleep. Can you help me wind down?",
    category: 'sleep',
  },
  Frustration: {
    label: 'I need to vent',
    prompt: "Yeah, I'm still really angry about it. Can I vent for a minute?",
    category: 'anger',
  },
  'Urgent distress': {
    label: 'Get support now',
    action: 'support',
  },
};

/**
 * Topic-aware and depth-aware wording. Each entry returns the pill text and the
 * message it would send. The prompt always keeps the feeling word that routes it
 * to the right bank, so the suggestion cannot drag the conversation sideways.
 */
type Phrasing = (topic: string | undefined) => { label: string; prompt: string } | undefined;

/**
 * The topic goes at the *end* of the sentence, never in the middle: "the exam",
 * "my parents" and "work" all have to fit the same frame without producing
 * "It's my friends that's getting to me". Feelings that are too delicate to
 * reword around a noun (bullying, exhaustion) keep their plain phrasing.
 */
const PHRASINGS: Record<string, Phrasing> = {
  Stress: (t) =>
    t
      ? {
          label: `I can't switch off from ${t}`,
          prompt: `I'm really stressed and I can't switch off from ${t}. Can we work out what to tackle first?`,
        }
      : undefined,
  Anxiety: (t) =>
    t
      ? {
          label: `I keep worrying about ${t}`,
          prompt: `I keep worrying about ${t} and I feel anxious about it. Can you help me think it through?`,
        }
      : undefined,
  Sadness: (t) =>
    t
      ? {
          label: `I keep coming back to ${t}`,
          prompt: `I keep coming back to ${t}. I'm really sad about it and I'd like to talk it through.`,
        }
      : undefined,
  Anger: (t) =>
    t
      ? {
          label: `I'm still angry about ${t}`,
          prompt: `I'm still really angry about ${t}. Can I vent for a minute?`,
        }
      : undefined,
  Frustration: (t) =>
    t
      ? {
          label: `I need to vent about ${t}`,
          prompt: `I'm still really angry about ${t}. Can I vent for a minute?`,
        }
      : undefined,
  Grief: (t) =>
    t
      ? {
          label: `I want to talk about ${t}`,
          prompt: `I'd like to talk about ${t}. I'm still grieving and it helps to remember.`,
        }
      : undefined,
};

/**
 * When the conversation is already a few turns deep, "tell me more" is the wrong
 * offer: they have been telling you. These push towards doing something about it.
 */
const DEEPER: Record<string, { label: string; prompt: string }> = {
  Stress: {
    label: 'I need to work out what comes first',
    prompt: `I'm still really stressed about all of it. Can we work out what to tackle first?`,
  },
  Anxiety: {
    label: "I want to get to what's underneath",
    prompt: `I'm still anxious and I want to get to what's actually underneath it. Can you help me think it through?`,
  },
  Sadness: {
    label: 'I want to say the whole thing',
    prompt: `I'm still really sad about it and I want to say the whole thing, not the short version. Can we talk it through?`,
  },
  Anger: {
    label: 'I want to say it without softening it',
    prompt: `I'm still really angry and I want to say it without softening it. Can I vent for a minute?`,
  },
  Frustration: {
    label: 'I want to say what actually annoyed me',
    prompt: `I'm still really angry and I want to say what actually annoyed me. Can I vent for a minute?`,
  },
  Grief: {
    label: 'I want to tell you about them',
    prompt: `I'm still grieving and I want to tell you about them - the small things I miss. It helps to remember.`,
  },
  Fatigue: {
    label: "I'm running on empty",
    prompt: `I'm exhausted and I can't switch off. I'm running on empty - can you help me wind down?`,
  },
  Hurt: {
    label: 'I want to tell you what actually happened',
    prompt: `Someone's been bullying me and I want to tell you what actually happened.`,
  },
  'Low mood': {
    label: 'I want to talk about what would help',
    prompt: `I've been feeling really low and hopeless for a while, and I want to talk about what would actually help.`,
  },
};

/**
 * Reflective is the "nothing matched" label, so it deliberately has no button:
 * a suggestion there would be noise attached to a keyword that wasn't found.
 */
export function followUpFor(emotion?: Emotion, ctx: FollowUpContext = {}): FollowUp | undefined {
  if (!emotion) return undefined;
  const base = FOLLOW_UPS[emotion.label];
  if (!base) return undefined;
  // Crisis is never reworded: the support card is the safety-critical path.
  if (base.action === 'support') return base;

  const deeper = (ctx.depth ?? 0) >= 2 ? DEEPER[emotion.label] : undefined;
  const topic = topicFor(ctx.text);
  const shaped = deeper ?? PHRASINGS[emotion.label]?.(topic?.label);
  if (!shaped) return base;

  // Safety net: a suggestion must still land in the same reply bank. If the
  // wording ever drifts, fall back rather than send the chat somewhere else.
  if (base.category && detectCategory(shaped.prompt) !== base.category) return base;

  return { ...base, label: shaped.label, prompt: shaped.prompt };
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
