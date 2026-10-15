// The 5-step script shown in the "Demo guide" panel (Settings → Demo guide, or press "?").

export const DEMO_STEPS = [
  {
    click: 'Click the "Mentia AI" tab at the top',
    shows: 'Mentia AI is a first-class option next to Chat and Work, with its own greeting and suggestions.',
  },
  {
    click: 'Click the card "I\'m feeling stressed"',
    shows: 'A mood-aware reply streams in with a "Detected emotion" chip, a safety note, and a 4-7-8 breathing exercise.',
  },
  {
    click: 'Press Start on the breathing card',
    shows: 'A guided inhale / hold / exhale cycle. It switches to a text-only countdown when reduced motion is on.',
  },
  {
    click: 'Click "Daily check-in & mood history" under the composer (Check-in tab on mobile), then tap a face',
    shows: 'A one-tap daily check-in that is saved locally and appears on the Weekly Mood History chart.',
  },
  {
    click: 'Tap the blue voice button in the composer',
    shows: 'A simulated voice mode with a live waveform and "Listening…"; it then sends a sample sentence.',
  },
] as const;
