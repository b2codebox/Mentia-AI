import type { Chat } from '../types';

const now = Date.now();
const h = 3_600_000;

// Shown in "Recents" on first load so the sidebar does not look empty.
export const SEED_CHATS: Chat[] = [
  {
    id: 'seed-1',
    title: 'Exam week stress',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 2 * h,
    messages: [
      { id: 's1u', role: 'user', content: "I'm really stressed about exam week" },
      {
        id: 's1a',
        role: 'assistant',
        content:
          "That sounds like a lot to carry right now. Let's take it one step at a time: pick the single subject that worries you most, and we'll make a small plan for it.\n\nWhich exam is first?",
        emotion: { label: 'Stress', intensity: 'high' },
        widget: 'breathing',
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-2',
    title: 'Lesson plan: fractions',
    mode: 'work',
    model: 'mentia-1',
    updatedAt: now - 26 * h,
    messages: [
      { id: 's2u', role: 'user', content: 'Plan a 45-minute lesson on fractions' },
      {
        id: 's2a',
        role: 'assistant',
        content:
          '## 45-minute lesson: Introducing fractions\n\n- **Warm-up (5 min):** share a pizza drawing\n- **Hands-on (15 min):** paper folding\n- **Exit ticket (5 min):** shade `3/4` of a shape\n\nShould I create the worksheet next?',
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-3',
    title: 'Better sleep routine',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 50 * h,
    messages: [
      { id: 's3u', role: 'user', content: "I can't sleep well lately" },
      {
        id: 's3a',
        role: 'assistant',
        content:
          'Not sleeping well makes everything harder. Try a screen-free wind-down for 30 minutes before bed, and keep a steady wake-up time.\n\nWhat usually keeps you awake?',
        emotion: { label: 'Fatigue', intensity: 'high' },
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-4',
    title: 'Edit 1980s photo',
    mode: 'chat',
    model: 'mentia-1',
    updatedAt: now - 80 * h,
    messages: [
      { id: 's4u', role: 'user', content: 'Can you make this photo look like it is from the 1980s?' },
      {
        id: 's4a',
        role: 'assistant',
        content:
          'For a 1980s look, try:\n\n- **Warm colour cast** with slightly faded blacks\n- **Soft film grain**\n- A subtle **light leak** in one corner\n\nWant step-by-step settings for a photo editor?',
        variant: 0,
      },
    ],
  },
];
