import type { Mode } from '../types';

export const GREETINGS: Record<Mode, string> = {
  mentia: 'How are you feeling today?',
  chat: 'Ready when you are.',
  work: 'What are we working on today?',
};

export const SUGGESTIONS: Record<Mode, [string, string, string]> = {
  mentia: ['I want to talk through something on my mind', "I'm feeling stressed", 'Help me understand my emotions'],
  chat: ['Create an image or sticker', 'Write or edit', 'Search the web'],
  work: ['Plan a 45-minute lesson on fractions', 'Summarize meeting notes into actions', 'Create a grading rubric for essays'],
};
