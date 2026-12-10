// Canned, locally simulated replies. Nothing here calls a network service.
// The reply bank is chosen by src/lib/lexicon.ts (tokenised keyword families:
// crisis, depression, sadness, anger, stress, anxiety, fatigue, grief, bullying).
// Each reply is warm, short, and ends with exactly one follow-up question.

import type { Emotion, Intensity, Mode, Widget } from '../types';
import { analyse } from '../lib/lexicon.ts';

export type MoodCategory =
  | 'stress'
  | 'sad'
  | 'anxious'
  | 'sleep'
  | 'depression'
  | 'anger'
  | 'grief'
  | 'bullying'
  | 'crisis'
  | 'default';

/** Lexicon family -> reply bank entry. */
const FAMILY_TO_CATEGORY: Record<string, MoodCategory> = {
  crisis: 'crisis',
  depression: 'depression',
  sadness: 'sad',
  anger: 'anger',
  stress: 'stress',
  anxiety: 'anxious',
  fatigue: 'sleep',
  grief: 'grief',
  bullying: 'bullying',
  reflective: 'default',
};

interface MoodBankEntry {
  emotion: string;
  widget?: Widget;
  variants: string[];
  /** Shorter reply used by "Mentia AI Fast". */
  fast: string;
}

export const MOOD_BANK: Record<MoodCategory, MoodBankEntry> = {
  stress: {
    emotion: 'Stress',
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
  depression: {
    emotion: 'Low mood',
    variants: [
      `Thank you for saying that. Feeling flat, numb or hopeless is exhausting, and it takes something to put it into words.

**Two things worth knowing:**
- This is common, and it is not a character flaw.
- It is also the kind of thing that gets better with support, not willpower.

One small step for today: tell one person you trust — a parent, a friend, a GP, or a school counsellor. You don't need the right words; "I've been feeling really low for a while" is enough.

How long have you been feeling like this?`,
      `I'm glad you told me. When everything feels pointless, the hardest part is usually starting, and you've already started by writing it down.

**What tends to help first:**
1. **One small anchor** a day — a shower, ten minutes outside, a meal.
2. **One person** who knows how you're actually doing.
3. **A professional** if this has lasted more than a couple of weeks — that's a GP or school counsellor, not a crisis.

I'm an app, so I can listen, but I can't do the part that needs a human.

What does a normal day look like for you at the moment?`,
    ],
    fast: `That sounds heavy, and you don't have to carry it alone. Tell one person you trust today — a parent, a friend, a GP.

How long has it felt like this?`,
  },
  anger: {
    emotion: 'Anger',
    variants: [
      `That anger sounds justified, and you don't have to talk yourself out of it.

Anger usually points at something: a boundary crossed, something unfair, or being treated as if you don't matter. **The feeling is allowed. What you do with it is the part to choose.**

- Name what happened, in one sentence.
- Decide what you want changed, not who you want to hurt.
- Move before you reply to anyone — a walk, ten minutes, anything physical.

What set it off?`,
      `I hear you — that sounds genuinely infuriating.

**A quick way to sort it:**
- **Feel it** first. Suppressing anger usually makes it louder later.
- **Then ask** what it's protecting. Fairness? Respect? Being believed?
- **Then choose one action** you'd still defend tomorrow.

If you're angry with someone specific, waiting an hour before you message them is usually the difference between being heard and being ignored.

Who is this anger mostly aimed at?`,
    ],
    fast: `That sounds infuriating, and the feeling is allowed. Name what happened, then decide what you want changed — not who you want to hurt.

What set it off?`,
  },
  grief: {
    emotion: 'Grief',
    variants: [
      `I'm so sorry. Losing someone changes the shape of everything, and there is no correct way to do this.

**Things that are normal:** forgetting for a moment and then remembering; feeling nothing; feeling everything; laughing at something and then feeling guilty.

You don't have to move on. You do have to eat, sleep and let someone close to you know how you are.

Who did you lose, if you want to tell me about them?`,
      `That's a heavy thing to be carrying, and I'm sorry you're carrying it.

Grief doesn't arrive in order, and it doesn't follow a timetable. Some days will be fine and then a song will undo the week. That isn't going backwards.

**One thing to try:** tell one person one true thing about how today actually was. Not "I'm fine". The real answer.

Would you like to talk about them?`,
    ],
    fast: `I'm so sorry. Grief has no timetable, and there is no right way to do it. Tell one person one true thing about how today was.

Would you like to talk about them?`,
  },
  bullying: {
    emotion: 'Hurt',
    variants: [
      `I'm glad you told me. Being treated like that is not normal, and it is not your fault.

**Three things that help:**
- **Keep the evidence** — screenshots with dates. Don't delete messages, even though you want to.
- **Tell one adult who can act** — a parent, a teacher you trust, or your school's safeguarding lead.
- **Don't reply to them.** A reaction is usually what they want.

Telling isn't snitching. Snitching is getting someone in trouble for something small; this is asking someone with power to make it stop.

Is this happening at school, online, or both?`,
      `That sounds horrible, and you don't have to handle it alone.

**What actually works, in order:**
1. **Evidence:** screenshots of messages or posts, with names and dates.
2. **One adult** who can do something — teacher, tutor, parent, school counsellor.
3. **Distance** where you can: block, mute, sit somewhere else.
4. **Keep your people close.** Isolation is what bullying needs.

You can ask the school not to use your name when they speak to them. That is a normal request.

How long has this been going on?`,
    ],
    fast: `That's not normal and it's not your fault. Keep screenshots, don't reply to them, and tell one adult who can act.

Is this happening at school, online, or both?`,
  },
  crisis: {
    emotion: 'Urgent distress',
    widget: 'crisis',
    variants: [
      `Thank you for telling me. That sounds unbearable, and you deserve real support right now — more than an app can give.

**Please do one of these now:**
- If you might act on this, call your local emergency number (112 in the EU and UK, 911 in the US).
- Tell an adult who is with you or can get to you — a parent, a teacher, a neighbour.
- Stay where there are other people until you've spoken to someone.

You are not in trouble for saying this, and you are not a burden. This is the one situation where I should hand over to a person immediately.

Is there someone you can message in the next five minutes?`,
      `I'm really glad you said this out loud. What you're describing is too heavy to hold alone, and I don't want you to.

**Right now:**
- If you are in danger, contact emergency services (112 in the EU and UK, 911 in the US).
- If you've already hurt yourself, get medical help today.
- Tell one person nearby, even if it's just "I'm not okay".

You don't need a speech. You need a human in the room.

Who is the nearest adult you could speak to?`,
    ],
    fast: `I'm glad you told me. This needs a person, not an app. If you might act on this, contact your local emergency number (112 EU/UK, 911 US) or tell an adult who is with you right now.

Is there someone you can message in the next five minutes?`,
  },
};

/** Kept for callers that only need the label, e.g. the mood chart tooltip. */
export function detectCategory(text: string): MoodCategory {
  return FAMILY_TO_CATEGORY[analyse(text).family] ?? 'default';
}

export function detectIntensity(text: string): Intensity {
  return analyse(text).intensity;
}

/**
 * The chip label for a piece of text, or undefined when nothing was detected.
 * Used to carry a Chat/Work exchange into Mentia with the feeling already
 * named, so the carried thread reads consistently.
 */
export function emotionFor(text: string): Emotion | undefined {
  const a = analyse(text);
  const cat = FAMILY_TO_CATEGORY[a.family] ?? 'default';
  if (cat === 'default') return undefined;
  return { label: MOOD_BANK[cat].emotion, intensity: a.intensity };
}

export interface CannedReply {
  content: string;
  variant: number;
  /** True when this reply came from the escalate pool (see ESCALATIONS). */
  escalated?: boolean;
  emotion?: Emotion;
  widget?: Widget;
}

/** What earlier replies in this conversation looked like, for rotation. */
export interface PriorReply {
  label?: string;
  variant?: number;
  escalated?: boolean;
}

/**
 * Replies for when the same feeling comes back, or when the person has said it
 * is severe. The generic opener ("we can take as much time as you need") is the
 * wrong answer to the second mention: they already told you. These name the
 * weight, drop the question they just answered, and ask something more specific.
 */
const ESCALATIONS: Partial<Record<MoodCategory, string[]>> = {
  sad: [
    `I can hear that this isn't shifting, and I'm not going to hand you a tip and move on.

Feeling sad for a while is heavy in a way that's hard to explain to people. **You don't have to justify it.** What I'd like to know is what it actually looks like day to day - is it there when you wake up, or does it arrive later?

If it's been most days for more than two weeks, that's worth telling a GP or school counsellor. Not because something is wrong with you, but because they can offer more than a chat window.`,
    `Okay - so this is bigger than a bad afternoon. I'd rather name that than answer it with something small.

**Two things I want to be straight about:**
- Sadness that sits there for weeks is real, and it's the kind of thing support actually helps with.
- I can keep you company, but I can't check on you tomorrow. A person can.

What's the hardest part of it right now: the feeling itself, or having to hide it?`,
    `Weeks of this is a long time to carry on your own, and I don't want to pretend a chat is the same as help.

**The sentence that gets you taken seriously:** "I've been feeling really sad for weeks." You can say it to a parent, a GP or a school counsellor, and you can read it off the screen if saying it out loud is too much.

Who would be the least awkward person to say that to?`,
  ],
  depression: [
    `I'll stop offering small tips and say the honest thing: feeling flat and pointless for weeks is beyond what a chat can fix, and it isn't something you can think your way out of.

**One concrete step:** tell one adult who can act - a parent, a GP, or a school counsellor. You can read them this message if the words are hard.

Is there anyone who already knows how bad it's been?`,
    `I'm not going to give you another technique. What you're describing sounds like it's been going on a while, and that matters more than anything I could suggest.

If you can, book a GP appointment this week. You don't need a diagnosis to do that - "I've been feeling low for a while" is enough.

What's stopped you from telling someone so far?`,
  ],
  anxious: [
    `I'm not going to hand you another breathing tip. Anxiety that keeps returning usually has something underneath it - a thing you're avoiding, or a what-if you can't put down.

**A more useful question:** what's the specific thing you're most afraid will happen?

Naming it often takes some of the power out of it, and it gives us something to work with.`,
    `I hear you - it's still there. When worry won't settle, it's usually because the fear is vague. Vague fears can't be answered, so the mind keeps circling.

Try finishing this: *"I'm scared that ___ will happen."* Be as specific as you can.

What comes up when you try to finish that sentence?`,
  ],
  stress: [
    `I'll be practical instead of reassuring. When everything feels like too much, the problem is usually that nothing has been decided - every task is equally loud.

**Do this one thing:** write down everything on your plate, then circle the single item that would make tomorrow easier if it were done. Ignore the rest until that one is finished.

What's the one thing that would actually help most?`,
    `Okay - this isn't a bad day, it's a load problem. Reassurance won't fix a load problem.

**Two moves that work:**
- Cut one thing this week. Not "do it faster" - actually drop it, or ask for an extension.
- Tell one person the real size of it. Teachers and parents can move deadlines; they can't if they don't know.

What could you realistically drop or delay?`,
  ],
  anger: [
    `I won't tell you to breathe. Anger this size is usually about something that hasn't been acknowledged - by them, or by you.

**Two questions worth answering honestly:**
- What do you want to be different, specifically?
- Is there something you're owed that you haven't asked for?

What would "sorted" actually look like for you?`,
    `Right - that's not a passing mood, and that's information rather than a problem.

The useful question with anger this size is where it's pointed. If it's at a person, you have a choice about what you do next. If it's at a situation, you need leverage, not a fight.

Which one is it?`,
  ],
  grief: [
    `I'm not going to offer you suggestions. Grief doesn't respond to tips, and there's nothing to fix here.

What I can do is make room for it. **Tell me one thing about them that only you would know** - a habit, a phrase, something small. That's usually where the person actually lives.

I'm here for as long as you want to keep going.`,
    `You've come back to this, which makes sense - grief doesn't leave on schedule, and people around you often stop asking too soon.

If the sadness is catching you at specific times - nights, Sundays, a particular place - that's worth knowing. It usually means something specific is being missed.

When is it hardest?`,
  ],
  bullying: [
    `Let's stop talking about how it feels and talk about what changes it.

**Three things that actually move the situation:**
- **Evidence.** Screenshots with names and dates, saved somewhere they can't delete.
- **One adult with power.** Not "someone should know" - a named teacher, head of year, or safeguarding lead.
- **A record.** Write down each incident with the date. Patterns are what schools act on.

Has anyone at school been told, or would this be the first time?`,
    `I've heard this twice now, and I want to be direct: being treated like this is not something you should be managing on your own.

If you've already told an adult and nothing changed, that's not the end of it - you can go to a different adult, or ask a parent to contact the school directly.

What happened when you told someone, if you have?`,
  ],
};

/**
 * First reply after a Chat/Work handoff. The person has already been given a
 * plan, a list or a cheerful summary; opening with "I'm really glad you told
 * me" throws that away and restarts the conversation. These hand it over
 * instead: no tips, no greeting, straight to the specifics.
 */
const CARRIED_REPLIES = [
  `You've had the practical version of this already — the plan, the tips. I'd rather not repeat them, because if the plan had helped you would not be here.

**What part of it is actually weighing on you?**`,
  `I'm not going to give you a list. You can get a list anywhere.

Tell me the part that the other answer missed — that's usually the part that matters.`,
  `Carrying this over was the right call. General advice is cheap; what happened to you is specific.

What do you most want me to understand about it?`,
];

/**
 * Sarcastic praise with no feeling underneath it ("oh great, another Monday").
 * The neutral bank would answer this cheerfully, which is the worst possible
 * response: the person is telling you the opposite of what they typed.
 */
const SARCASM_REPLIES = [
  `I don't think you meant that literally, and I'd rather not answer as if you did.

Sarcasm is usually the politest way of saying "I'm done with this". What's actually wearing you down?`,
  `I'm going to read that as the opposite of what it says.

You don't have to dress it up for me. What happened today?`,
  `Noted - that was dripping. Something has clearly used up your patience, and it sounds like it wasn't the first time.

What's the story behind it?`,
];

/** A hello or a mic check gets a hello back, not support nobody asked for. */
const SMALL_TALK_REPLIES = [
  `Hi! Yes, I'm here. How's your day going?`,
  `Hey, good to hear from you. What's up?`,
  `I'm with you. How are you doing today?`,
];
const SMALL_TALK_PHRASES =
  /\b(hi+|hello|hey|yo|there|mentia|good (morning|afternoon|evening)|(can|do) you hear me|are you there|is (this|it) (working|on)|testing|how are you( doing)?( today)?|whats up)\b/g;
/** True only when the whole message is greeting or mic check, with nothing else in it. */
const isSmallTalk = (text: string) => {
  const t = text.toLowerCase().replace(/['’]/g, '');
  return /[a-z]/.test(t) && !/[a-z0-9]/.test(t.replace(SMALL_TALK_PHRASES, ''));
};

/** Emotion label -> bank key, for carrying the thread across a short reply. */
const EMOTION_TO_CATEGORY = Object.fromEntries(
  Object.entries(MOOD_BANK).map(([cat, entry]) => [entry.emotion, cat as MoodCategory]),
) as Record<string, MoodCategory>;

export function mentiaReply(
  text: string,
  opts: { fast?: boolean; prior?: PriorReply[]; resume?: boolean } = {},
): CannedReply {
  const t = ` ${text.toLowerCase()} `;
  const analysis = analyse(t);
  let cat = FAMILY_TO_CATEGORY[analysis.family] ?? 'default';

  if (cat === 'default' && !analysis.crisis && !opts.resume && isSmallTalk(text)) {
    const variant = (opts.prior?.length ?? 0) % SMALL_TALK_REPLIES.length;
    return { content: SMALL_TALK_REPLIES[variant], variant, emotion: { label: 'Reflective', intensity: 'low' } };
  }

  // "it has been weeks now" has no keywords of its own. In a conversation that
  // is clearly about sadness, answering it from the neutral bank loses the
  // thread, so a short keyword-free reply inherits the previous feeling.
  const lastLabel = [...(opts.prior ?? [])].reverse().find((p) => p.label)?.label;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // A short line, or one that opens like a continuation ("and then my laptop
  // died"), is still the same conversation. A new question is not.
  const continued =
    words <= 6 ||
    (words <= 14 && /^(and|but|so|also|then|plus|yeah|yes|still|now|it|that|this|they|he|she|my|everyone|nobody|nothing)\b/i.test(text.trim()));
  if (cat === 'default' && lastLabel && continued && !/[?]/.test(text)) {
    cat = EMOTION_TO_CATEGORY[lastLabel] ?? cat;
  }

  // Sarcastic praise with nothing else to route on: answer the tone, not the words.
  if (analysis.sarcasm && cat === 'default') {
    const used = (opts.prior ?? []).filter((p) => p.label === 'Frustration').map((p) => p.variant ?? 0);
    const fresh = SARCASM_REPLIES.findIndex((_, i) => !used.includes(i));
    const variant = fresh >= 0 ? fresh : used.length % SARCASM_REPLIES.length;
    return {
      content: SARCASM_REPLIES[variant],
      variant,
      emotion: { label: 'Frustration', intensity: analysis.toneMarks.length > 1 ? 'medium' : 'low' },
    };
  }
  const entry = MOOD_BANK[cat];
  const intensity = cat === 'default' ? 'low' : detectIntensity(t);
  const emotion: Emotion = { label: entry.emotion, intensity };
  if (opts.fast) return { content: entry.fast, variant: -1, emotion, widget: entry.widget };

  // First Mentia turn after a handoff: they already had the tips. Do not greet
  // them again or offer a list; take up the conversation where it stopped.
  if (opts.resume && cat !== 'default' && !analysis.crisis) {
    const used = (opts.prior ?? []).filter((p) => p.label === entry.emotion).map((p) => p.variant ?? 0);
    const fresh = CARRIED_REPLIES.findIndex((_, i) => !used.includes(i));
    const variant = fresh >= 0 ? fresh : used.length % CARRIED_REPLIES.length;
    return { content: CARRIED_REPLIES[variant], variant, emotion, widget: entry.widget };
  }


  // Only count earlier replies about this same feeling: another category means
  // the conversation genuinely moved on.
  const prior = (opts.prior ?? []).filter((p) => p.label === entry.emotion);
  const escalatePool = ESCALATIONS[cat];
  const escalated = !!escalatePool && (prior.length >= 1 || intensity === 'high');
  const pool = escalated && escalatePool ? escalatePool : entry.variants;

  // Never repeat a reply already used from this pool; fall back to rotating.
  const used = prior.filter((p) => !!p.escalated === escalated).map((p) => p.variant ?? 0);
  const fresh = pool.findIndex((_, i) => !used.includes(i) && i < pool.length);
  const variant = fresh >= 0 ? fresh : prior.length % pool.length;

  return { content: pool[variant], variant, escalated, emotion, widget: entry.widget };
}

// ---------------------------------------------------------------------------
// Generic replies for the Chat and Work tabs (no mood detection).

interface GenericEntry {
  keywords: string[];
  variants: string[];
}

const CHAT_BANK: GenericEntry[] = [
  {
    // Reached from the "Write or edit" card, which asks what to write first.
    keywords: ['draft', 'rewrite', 'proofread', 'caption', 'thank', 'note', 'tone', 'shorten', 'wording', 'edit'],
    variants: [
      `Here's a draft you can shape into your own words:

Hi Mrs Patel — thank you for helping me with the revision plan last week. I used the checklist you suggested and it made the mock much less daunting. I just wanted you to know it helped.

**A few choices I made:**
- Opened with the specific thing you are thanking them for, not a general "thanks"
- Kept it to three sentences, so it reads as genuine rather than formal
- Left out an apology or an explanation, which tends to weaken a thank-you

Would you like it warmer, shorter, or more formal?`,
      `Happy to tighten it. Here's the same idea in fewer words:

Thanks for the extension on the essay — I know it was short notice, and it gave me time to finish it properly. I've submitted it this morning.

**What I changed:**
- Cut the two sentences explaining why you were late
- Kept the acknowledgment that it was short notice, which is the honest part
- Ended on what you did next, so it closes cleanly

Tell me who it's for and I can match the tone — a teacher, a manager and a friend all read differently.`,
    ],
  },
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

export function genericReply(mode: Mode, text: string, seenCount = 0): CannedReply {
  const bank = mode === 'work' ? WORK_BANK : CHAT_BANK;
  const t = text.toLowerCase();
  const entry = bank.find((e) => e.keywords.some((k) => t.includes(k))) ?? bank[bank.length - 1];
  // Rotate by how many replies this conversation has already had, so the first
  // answer is the first variant instead of always opening on the second.
  const variant = seenCount % entry.variants.length;
  return { content: entry.variants[variant], variant };
}
