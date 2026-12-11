// Edit this file to change the demo account, branding and model list.

export const ACCOUNT = {
  name: 'Alex Rivera',
  email: 'alex.rivera@example.com',
  initials: 'AR',
};

export type PlanId = 'free' | 'plus' | 'pro';

export interface Plan {
  id: PlanId;
  name: string;
  /** US dollars a month. */
  price: number;
  studentPrice?: number;
  features: string[];
}

/** Prices are the team's; the feature lists are a first proposal. No payment exists. */
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    features: [
      'Chat and Mentia AI',
      'Voice conversations',
      'Daily check-ins',
      'Chat with a licensed professional',
      'Video calls with psychologists, max 30 min',
      'Crisis help',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    price: 20,
    studentPrice: 5,
    features: [
      'Everything in Free',
      'Advanced thinking model',
      'Weekly mood summary',
      'Longer video calls',
      'Longer voice conversations',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 100,
    features: ['Everything in Plus', 'Advanced coding models', 'No time limit on video calls', 'Shorter waiting times'],
  },
];

export const planName = (id: PlanId) => PLANS.find((p) => p.id === id)?.name ?? 'Free';

/** Text wordmark shown at the top of the sidebar. Neutral on purpose: this is a
 *  prototype, not a reskin of someone else's product, and the live backend can
 *  be any OpenAI-compatible model. */
export const BRAND_WORDMARK = 'Chat';

/**
 * Built-in "models" are reply styles, not real models: each one selects a
 * different canned reply bank in src/data/responses.ts. They are named
 * neutrally so nothing here claims to be a named vendor's model. A live
 * backend (Settings → AI backend) replaces them entirely.
 */
export const MODELS = [
  { id: 'standard', label: 'Standard', description: 'Everyday replies', group: 'builtin' },
  { id: 'mentia-1', label: 'Mentia AI', description: 'Warm, mood-aware companion', group: 'mentia' },
] as const;

/** True for a stored model id that no longer exists (e.g. a removed demo style). */
export const isKnownModel = (id: string) => MODELS.some((m) => m.id === id);

export const isMentiaModel = (id: string) => id.startsWith('mentia');

export type ModelId = (typeof MODELS)[number]['id'];

export const DEFAULT_MODEL: ModelId = 'standard';

/** Milliseconds between streamed words, and the "Think" delay. */
export const STREAM_WORD_MS = 38;
export const THINK_MS = 1500;

export const SAFETY_NOTE =
  "Mentia AI is not a substitute for professional care. If you're in crisis, contact your local emergency number.";
