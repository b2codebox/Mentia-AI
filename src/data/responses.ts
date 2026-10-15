// Canned, locally simulated replies. Nothing here calls a network service.
// Mentia AI replies are chosen by keyword (stress, sad, anxious, sleep, default).
// Each reply is warm, short, and ends with exactly one follow-up question.

import type { Emotion, Intensity, Mode, Widget } from '../types';

export type MoodCategory = 'stress' | 'sad' | 'anxious' | 'sleep' | 'default';

interface MoodBankEntry {
  emotion: string;
  keywords: string[];
  widget?: Widget;
  variants: string[];
  /** Shorter reply used by "Mentia AI Fast". */
  fast: string;
}

export const MOOD_BANK: Record<MoodCategory, MoodBankEntry> = {
  stress: {
    emotion: 'Stress',
    keywords: ['stress', 'stressed', 'pressure', 'overwhelm', 'deadline', 'exam', 'workload', 'too much', 'burnout', 'busy', 'grading'],
    widget: 'breathing',
    variants: [
      `That sounds like a lot to carry right now, and it makes sense that you feel stretched.

**A few things that can help in the next ten minutes:**
- Write down the *one* task that matters most today
- Take three slow breaths before you start it
- Let the rest wait until that first thing is done

If you'd like, try the 4-7-8 breathing exercise below. It takes about a minute.

What feels like the heaviest part of your day right now?`,
      `I hear you. Stress often shows up when everything feels urgent at once.

### Let's make it smaller
1. **Name it.** What exactly is due, and when?
2. **Shrink it.** What is the smallest next step?
3. **Pause.** A short breathing break can lower the pressure.

The breathing card below is here whenever you want it.

Which deadline is taking up the most space in your head?`,
    ],
    fast: `That sounds like a lot. Try one slow breath, then pick the single most important task. The breathing exercise below can help.

What's weighing on you most?`,
  },
  sad: {
    emotion: 'Sadness',
    keywords: ['sad', 'down', 'lonely', 'alone', 'cry', 'crying', 'unhappy', 'upset', 'hurt', 'miss', 'empty', 'low'],
    variants: [
      `I'm really glad you told me. Feeling low can be heavy, and you don't have to explain it perfectly.

**Some gentle ideas:**
- Be as kind to yourself as you'd be to a friend
- Do one small comforting thing: a warm drink, music, a short walk
- Reach out to someone you trust, even with a short message

Would you like to tell me what's been bringing you down?`,
      `Thank you for sharing that. Sadness is a normal response to things that matter to us.

### Small steps that help
- Notice where you feel it in your body
- Give the feeling a name, for example *disappointed*, *lonely* or *tired*
- Choose one thing that usually makes the day a little lighter

When did you first notice feeling this way?`,
    ],
    fast: `I'm glad you told me. Be gentle with yourself today, and consider reaching out to someone you trust.

What's been on your heart?`,
  },
  anxious: {
    emotion: 'Anxiety',
    keywords: ['anxious', 'anxiety', 'worry', 'worried', 'nervous', 'panic', 'scared', 'afraid', 'fear', 'uneasy', 'tense'],
    widget: 'breathing',
    variants: [
      `Anxiety can make everything feel louder. You're not alone in this, and it does pass.

**Try the 5-4-3-2-1 grounding exercise:**
- **5** things you can see
- **4** things you can touch
- **3** things you can hear
- **2** things you can smell
- **1** thing you can taste

Slow breathing helps too. The card below guides you through it.

What's the worry that keeps coming back?`,
      `That uneasy feeling is your mind trying to protect you, even when there's no real danger.

### A quick reset
1. Breathe out a little longer than you breathe in
2. Ask yourself: *what is actually in my control right now?*
3. Pick one small action from that list

Is this worry about something happening soon, or something further away?`,
    ],
    fast: `Let's slow things down. Breathe out a little longer than you breathe in, and try the breathing card below.

What's worrying you most?`,
  },
  sleep: {
    emotion: 'Fatigue',
    keywords: ['sleep', 'tired', 'insomnia', 'awake', 'exhausted', 'rest', 'night', 'bed', 'fatigue', 'drained'],
    variants: [
      `Not sleeping well makes everything harder, so it makes sense that you feel worn out.

**For tonight, try:**
- Screens off about 30 minutes before bed
- A short wind-down routine: dim lights, a warm shower, a few pages of a book
- If you can't sleep after 20 minutes, get up and do something calm, then try again

A regular wake-up time, even on weekends, is one of the strongest habits for better sleep.

What usually keeps you awake: racing thoughts, or something else?`,
      `Being tired affects mood, focus and patience, so be gentle with yourself today.

### A simple evening plan
1. Write tomorrow's to-do list so your mind can let go of it
2. Keep the room cool, dark and quiet
3. Use \`4-7-8\` breathing once you're in bed

How many hours of sleep have you been getting lately?`,
    ],
    fast: `Rest matters. Try a screen-free wind-down tonight and a steady wake-up time.

What's making sleep hard right now?`,
  },
  default: {
    emotion: 'Reflective',
    keywords: [],
    variants: [
      `I'm here and I'm listening. There's no right or wrong way to start.

**It can help to think about:**
- **What happened**: the situation, in a sentence or two
- **What you felt**: frustrated, hopeful, confused, or something else
- **What you need**: to vent, to get advice, or just to be heard

Emotions are signals. They point to what matters to you, and naming them often makes them easier to handle.

What's been on your mind most today?`,
      `Thanks for checking in. Understanding our feelings starts with noticing them without judging them.

### A simple way to explore a feeling
1. **Notice** where it shows up in your body
2. **Name** it as precisely as you can
3. **Get curious** about what it's telling you

You can also try the daily mood check-in to spot patterns over the week.

If you had to describe today in one word, what would it be?`,
    ],
    fast: `I'm listening. Tell me what happened, how it felt, and what you need right now.

What's on your mind?`,
  },
};

const HIGH_WORDS = ['very', 'really', 'so ', 'extremely', 'too much', "can't", 'cannot', 'overwhelm', 'panic', 'always', 'never'];
const LOW_WORDS = ['a bit', 'a little', 'slightly', 'kind of', 'kinda', 'sometimes', 'somewhat'];

function detectIntensity(text: string): Intensity {
  if (HIGH_WORDS.some((w) => text.includes(w))) return 'high';
  if (LOW_WORDS.some((w) => text.includes(w))) return 'low';
  return 'medium';
}

export function detectCategory(text: string): MoodCategory {
  const t = text.toLowerCase();
  let best: MoodCategory = 'default';
  let bestScore = 0;
  (Object.keys(MOOD_BANK) as MoodCategory[]).forEach((cat) => {
    const score = MOOD_BANK[cat].keywords.filter((k) => t.includes(k)).length;
    if (score > bestScore) {
      best = cat;
      bestScore = score;
    }
  });
  return best;
}

export interface CannedReply {
  content: string;
  variant: number;
  emotion?: Emotion;
  widget?: Widget;
}

export function mentiaReply(text: string, opts: { fast?: boolean; avoidVariant?: number } = {}): CannedReply {
  const t = ` ${text.toLowerCase()} `;
  const cat = detectCategory(t);
  const entry = MOOD_BANK[cat];
  const intensity = cat === 'default' ? 'low' : detectIntensity(t);
  const emotion: Emotion = { label: entry.emotion, intensity };
  if (opts.fast) return { content: entry.fast, variant: -1, emotion, widget: entry.widget };
  let variant = 0;
  if (opts.avoidVariant !== undefined) variant = (opts.avoidVariant + 1) % entry.variants.length;
  return { content: entry.variants[variant], variant, emotion, widget: entry.widget };
}

// ---------------------------------------------------------------------------
// Generic replies for the Chat and Work tabs (no mood detection).

interface GenericEntry {
  keywords: string[];
  variants: string[];
}

const CHAT_BANK: GenericEntry[] = [
  {
    keywords: ['code', 'python', 'function', 'javascript', 'program', 'script', 'average'],
    variants: [
      `Here's a small, readable Python function that averages a list of grades:

\`\`\`python
def average(grades: list[float]) -> float:
    """Return the mean grade, or 0.0 for an empty list."""
    if not grades:
        return 0.0
    return round(sum(grades) / len(grades), 2)


print(average([8.5, 9, 7.25, 10]))  # 8.69
\`\`\`

**How it works:**
- \`sum(grades)\` adds every value
- \`len(grades)\` counts them
- \`round(..., 2)\` keeps two decimals

Want me to extend it to drop the lowest grade?`,
      `Sure! Here is the same idea in JavaScript:

\`\`\`js
const average = (grades) =>
  grades.length ? +(grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(2) : 0;

console.log(average([8.5, 9, 7.25, 10])); // 8.69
\`\`\`

Should I add input validation as well?`,
    ],
  },
  {
    keywords: ['email', 'parents', 'letter', 'message', 'write'],
    variants: [
      `### Draft email

**Subject:** A quick update from our class

Dear families,

I hope you're all well! This week we started our new unit on **ecosystems**, and the students have been full of great questions.

- **Homework:** a short reading, due Thursday
- **Coming up:** a class trip to the botanical garden on the 24th
- **How to help:** ask your child to name one living thing they saw today

Thank you for your support,
Ms. Rivera

Would you like a more formal or a more casual tone?`,
    ],
  },
  {
    keywords: [],
    variants: [
      `### Photosynthesis, simply explained

Plants make their own food using **sunlight**, **water** and **carbon dioxide**.

- Leaves capture light with a green pigment called *chlorophyll*
- Roots bring water up from the soil
- The plant turns these into **glucose** (sugar) and releases **oxygen**

In short: \`light + water + CO₂ → sugar + oxygen\`

Would you like a short quiz to check understanding?`,
      `Happy to help! Here's a quick overview:

1. **Start with the goal**: what should the result look like?
2. **Break it down** into two or three smaller steps
3. **Check in** after each step and adjust

Tell me a bit more and I'll tailor it. What are you working on?`,
    ],
  },
];

const WORK_BANK: GenericEntry[] = [
  {
    keywords: ['lesson', 'plan', 'fractions', 'class'],
    variants: [
      `## 45-minute lesson: Introducing fractions

### Objectives
- Understand a fraction as *part of a whole*
- Read and write simple fractions like \`1/2\`, \`1/4\` and \`3/4\`

### Timeline
1. **Warm-up (5 min):** share a pizza drawing; how do we split it fairly?
2. **Direct teaching (10 min):** numerator vs. denominator
3. **Hands-on (15 min):** paper-folding in pairs
4. **Practice (10 min):** worksheet with visual models
5. **Exit ticket (5 min):** shade 3/4 of a shape

**Materials:** paper squares, coloured pencils, worksheet

Should I create the worksheet next?`,
    ],
  },
  {
    keywords: ['summarize', 'summary', 'meeting', 'notes', 'actions'],
    variants: [
      `### Meeting summary

**Decisions**
- Parent evening moves to **Thursday, 6 pm**
- New reading programme starts next month

**Action items**
- **Alex**: send the invitation to families by Monday
- **Sam**: prepare the reading list
- **Everyone**: share feedback in the staff folder

Want me to turn the action items into a checklist?`,
    ],
  },
  {
    keywords: [],
    variants: [
      `### Essay rubric (out of 20)

- **Argument (5):** a clear thesis, supported throughout
- **Evidence (5):** relevant examples, correctly cited
- **Structure (5):** logical paragraphs and transitions
- **Language (5):** accurate grammar and varied vocabulary

Should I add level descriptors for each score?`,
    ],
  },
];

export function genericReply(mode: Mode, text: string, avoidVariant?: number): CannedReply {
  const bank = mode === 'work' ? WORK_BANK : CHAT_BANK;
  const t = text.toLowerCase();
  const entry = bank.find((e) => e.keywords.some((k) => t.includes(k))) ?? bank[bank.length - 1];
  const variant = avoidVariant === undefined ? 0 : (avoidVariant + 1) % entry.variants.length;
  return { content: entry.variants[variant], variant };
}
