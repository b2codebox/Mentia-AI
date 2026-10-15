// Edit this file to change the demo account, branding and model list.

export const ACCOUNT = {
  name: 'Alex Rivera',
  email: 'alex.rivera@example.com',
  plan: 'Free',
  initials: 'AR',
};

/** Text wordmark shown at the top of the sidebar (no third-party logos). */
export const BRAND_WORDMARK = 'ChatGPT';

export const MODELS = [
  { id: 'gpt-5', label: 'GPT-5', description: 'Flagship model for everyday tasks', disabled: false, group: 'chatgpt' },
  { id: 'gpt-4o', label: 'GPT-4o', description: 'Fast, versatile and multimodal', disabled: false, group: 'chatgpt' },
  { id: 'o3', label: 'o3', description: 'Deeper reasoning for hard problems', disabled: false, group: 'chatgpt' },
  { id: 'legacy', label: 'Legacy model', description: 'Retired for this demo', disabled: true, group: 'chatgpt' },
  { id: 'mentia-1', label: 'Mentia AI 1.0', description: 'Warm, mood-aware companion', disabled: false, group: 'mentia' },
  { id: 'mentia-fast', label: 'Mentia AI Fast', description: 'Quicker, shorter replies', disabled: false, group: 'mentia' },
] as const;

export const isMentiaModel = (id: string) => id.startsWith('mentia');

export type ModelId = (typeof MODELS)[number]['id'];

export const DEFAULT_MODEL: ModelId = 'gpt-5';

/** Milliseconds between streamed words, and the "Think" delay. */
export const STREAM_WORD_MS = 38;
export const THINK_MS = 1500;

export const SAFETY_NOTE =
  "Mentia AI is not a substitute for professional care. If you're in crisis, contact your local emergency number.";
