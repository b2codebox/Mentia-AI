// What the app does with spoken words: which help to show while a call is on, and
// turning a finished call into chat messages. The words are the agent's, but
// mood, widget and crisis handling still come from the keyword classifier.

import { mentiaReply, type PriorReply } from '../data/responses.ts';
import type { Message } from '../types';
import { analyse, asksForPerson, soundsBetter, type Family } from './lexicon.ts';
import { uid } from './utils.ts';

export interface SpokenTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface Support {
  /** The emergency card, which also lists the counsellors. */
  crisis: boolean;
  /** The breathing exercise, offered for stress and worry, never for anger. */
  breathing: boolean;
  /** The offer to talk to a licensed person. */
  counsellor: boolean;
  /** The offer arrives with the next answer, so the agent can be told now. */
  offerNext: boolean;
}

/** Added to what is read out, the first time help is shown in turn-by-turn voice. */
export const SPOKEN_RECOMMENDATION =
  'I recommend you reach out for help. Here on your screen are some licensed professionals you could reach out to.';

/** Answers they get after saying something hard, before a person is suggested. */
export const ANSWERS_BEFORE_OFFER = 2;

/** Tiredness and thinking aloud are not reasons to suggest a counsellor. */
const DISTRESS: Family[] = ['depression', 'sadness', 'anger', 'stress', 'anxiety', 'grief', 'bullying'];

/**
 * Which help the call so far calls for. A crisis shows at once, and so does
 * asking for a person. Otherwise they are listened to first. Saying they feel
 * better (with nothing hard in the same breath) clears an earlier concern, so
 * the counsellor cards do not appear long after the mood has lifted. A crisis
 * is never cleared.
 */
export function voiceSupport(turns: SpokenTurn[]): Support {
  let crisis = false;
  let breathing = false;
  let angry = false;
  let asked = false;
  let distressed = false;
  let unanswered = false;
  let answers = 0;

  for (const turn of turns) {
    if (turn.role === 'assistant') {
      if (distressed && unanswered) answers++;
      unanswered = false;
      continue;
    }
    unanswered = true;
    const { family, sarcasm } = analyse(turn.content);
    const { widget } = mentiaReply(turn.content);
    crisis ||= widget === 'crisis';
    breathing ||= widget === 'breathing';
    angry ||= family === 'anger' || (family === 'reflective' && sarcasm);
    asked ||= asksForPerson(turn.content);
    const hard = DISTRESS.includes(family) || family === 'anger' || (family === 'reflective' && sarcasm);
    if (!hard && soundsBetter(turn.content)) {
      distressed = false;
      angry = false;
      breathing = false;
      answers = 0;
    }
    distressed ||= hard;
  }

  const counsellor = !crisis && (asked || answers >= ANSWERS_BEFORE_OFFER);
  return {
    crisis,
    breathing: breathing && !angry && !crisis,
    counsellor,
    offerNext: !crisis && !counsellor && answers === ANSWERS_BEFORE_OFFER - 1 && !unanswered,
  };
}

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
