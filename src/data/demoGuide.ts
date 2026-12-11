// The script shown in the "Demo guide" panel (Settings → Demo guide, or press "?").

export const DEMO_STEPS = [
  {
    click: 'Click the "Mentia AI" tab at the top',
    shows: 'Mentia AI is a first-class option next to Chat and Work, with its own greeting and suggestions.',
  },
  {
    click: 'Click the card "I\'m feeling stressed"',
    shows: 'A mood-aware reply streams in with a safety note and a 4-7-8 breathing exercise. The detected feeling stays internal: it decides which gentle follow-up is offered, never what is printed.',
  },
  {
    click: 'Press Start on the breathing card',
    shows: 'A guided inhale / hold / exhale cycle in the Mentia pastels. Reduced motion keeps the colour and the count, and offers an opt-in to the animation.',
  },
  {
    click: 'Click "Daily check-in & mood history" under the composer (Check-in tab on mobile), then tap a face',
    shows: 'A one-tap daily check-in that is saved locally and appears on the Weekly Mood History chart.',
  },
  {
    click: 'Open the Scheduled page in the sidebar',
    shows: 'The daily and weekly check-ins are real settings: pick a time, and the next occurrence is worked out from your clock. The weekly check-up keeps one note per week on this device.',
  },
  {
    click: 'Tap the blue voice button in the composer',
    shows: 'A simulated voice mode with a live waveform and "Listening…"; it then sends a sample sentence.',
  },
] as const;
