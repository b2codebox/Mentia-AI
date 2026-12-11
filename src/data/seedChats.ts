import type { Chat } from '../types';

const now = Date.now();
const h = 3_600_000;
const m = 60_000;

/**
 * Example conversations shown in "Recents" so the product can be demonstrated
 * without typing a script live. All content is fictional demo data.
 *
 * Two deliberate choices:
 *  - The bullying conversation escalates to a trusted adult and evidence-keeping
 *    rather than offering a breathing exercise. Exam stress gets a plan; being
 *    bullied needs a person with power to act, and the demo should model that.
 *  - Chat titles stay discreet ("School is really hard right now"), because a
 *    disclosure should not be readable by whoever glances at the sidebar.
 *
 * Bump SEED_VERSION in src/store.tsx when adding chats, so existing devices
 * pick them up without losing their own conversations.
 */
export const SEED_CHATS: Chat[] = [
  {
    id: 'seed-5',
    title: 'School is really hard right now',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 30 * m,
    messages: [
      {
        id: 's5u1',
        role: 'user',
        content:
          "hi. i have exams in 2 weeks and i can't focus at all. i feel sick every morning before school",
      },
      {
        id: 's5a1',
        role: 'assistant',
        content:
          "That sounds exhausting — exams on their own are heavy, and feeling sick before school usually means something else is going on too.\n\nBefore we make a study plan, can I ask: is the sick feeling mostly about the exams, or is something happening at school?",
        emotion: { label: 'Anxiety', intensity: 'high' },
        widget: 'breathing',
        variant: 0,
      },
      {
        id: 's5u2',
        role: 'user',
        content:
          'something at school. there is a group of girls who keep saying stuff about me and now they made a group chat about me',
      },
      {
        id: 's5a2',
        role: 'assistant',
        content:
          "I'm really glad you told me. What you're describing has a name: **bullying**. A group chat made to talk about you isn't teasing or banter — it's targeted, and it isn't your fault.\n\nTwo things help more than anything else right now:\n\n- **Keep the evidence.** Screenshots of the chat and messages, with dates. Don't delete the chat, even though you want to.\n- **Tell one adult who can act** — a parent, a teacher you trust, or your school's designated safeguarding person.\n\nIs there an adult you could tell this week?",
        emotion: { label: 'Sadness', intensity: 'high' },
        variant: 0,
      },
      {
        id: 's5u3',
        role: 'user',
        content:
          "my mum would just ring the school and make it worse. and i don't want to be a snitch",
      },
      {
        id: 's5a3',
        role: 'assistant',
        content:
          "That fear is real, and it's the main reason people stay quiet. Let's separate two things.\n\n**Telling an adult isn't snitching.** Snitching is getting someone in trouble for something small. This is asking someone with power to stop a group of people hurting you.\n\n**You can ask for a specific thing** instead of handing over the whole problem. For example: *\"Something is happening and I need help, but I don't want my name used when the school speaks to them.\"* Schools can act without announcing who reported it.\n\nIf your mum feels like too big a step today, a teacher or school counsellor can be the first person you tell.",
        emotion: { label: 'Anxiety', intensity: 'medium' },
        variant: 0,
      },
      {
        id: 's5u4',
        role: 'user',
        content: "ok. maybe my form tutor. she's nice. but what do i even say",
      },
      {
        id: 's5a4',
        role: 'assistant',
        content:
          "Three sentences is enough. You don't have to explain it perfectly:\n\n1. **\"Something's been happening at school and I don't want to deal with it alone.\"**\n2. **\"A group chat was made about me. Here are the screenshots.\"**\n3. **\"I want it to stop, and I don't want my name used.\"**\n\nYou can read it from your phone if saying it out loud feels impossible. Would it help to practise what she might ask you back?",
        emotion: { label: 'Reflective', intensity: 'low' },
        variant: 0,
      },
      {
        id: 's5u5',
        role: 'user',
        content: "thank you. that actually helps. but i still have exams and i've done nothing",
      },
      {
        id: 's5a5',
        role: 'assistant',
        content:
          "That part is fixable, and two weeks is more time than it feels like.\n\n- **Pick one subject**, not all of them. The one whose exam comes first.\n- **Three 25-minute blocks today**, phone in another room. Then stop.\n- **Done beats perfect.** Aim to cover the topics you'd lose the most marks on, not all of them.\n\nBeing bullied drains exactly the energy revision needs — so the plan has to be small enough to survive a bad day.\n\nWhich exam is first?",
        emotion: { label: 'Stress', intensity: 'medium' },
        widget: 'breathing',
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-6',
    title: 'Revision plan for science',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 5 * h,
    messages: [
      {
        id: 's6u1',
        role: 'user',
        content: "I've got a Year 9 biology exam in 10 days and no idea where to start",
      },
      {
        id: 's6a1',
        role: 'assistant',
        content:
          "Ten days is workable. Start with a quick check of what you actually know, so you don't revise the easy bits twice.\n\n- **Day 1:** list the topics, mark each red / amber / green\n- **Days 2–8:** two red topics a day, 25 minutes each, then a 5-minute self-test\n- **Days 9–10:** past paper questions only\n\nWhat topics are on the exam?",
        emotion: { label: 'Stress', intensity: 'medium' },
        variant: 0,
      },
      {
        id: 's6u2',
        role: 'user',
        content: 'cells, digestion, photosynthesis and food chains. cells is the one i hate',
      },
      {
        id: 's6a2',
        role: 'assistant',
        content:
          "Then cells goes first, while you still have energy.\n\n**Cells, 25 minutes:** draw one animal cell and one plant cell from memory, label them, then check what you missed. The differences are the marking points: cell wall, chloroplasts, permanent vacuole.\n\n**Tomorrow:** digestion. **Then** photosynthesis, which is easier once you know plant cell parts.\n\nWant five quick questions to test yourself on cells?",
        emotion: { label: 'Reflective', intensity: 'low' },
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-7',
    title: 'Fell out with my best friend',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 22 * h,
    messages: [
      {
        id: 's7u1',
        role: 'user',
        content: "me and my best friend haven't spoken in a week and i don't know if she's even my friend anymore",
      },
      {
        id: 's7a1',
        role: 'assistant',
        content:
          "A week of silence from someone you're close to feels enormous, and it's hard not to fill the gap with worst-case answers.\n\nOne question that changes what to do next: **do you know what the argument was actually about**, or did it start somewhere and drift?",
        emotion: { label: 'Sadness', intensity: 'medium' },
        variant: 0,
      },
      {
        id: 's7u2',
        role: 'user',
        content: 'she said i was showing off in front of other people and i got defensive',
      },
      {
        id: 's7a2',
        role: 'assistant',
        content:
          "That's a repair-able thing, which is good news. She felt sidelined; you felt accused. Both can be true.\n\nWhen you're ready, one message is enough — no essay:\n\n*\"I've been thinking about what you said. I didn't mean to make you feel like that. Can we talk properly?\"*\n\nNo apology for something you didn't intend, and no relitigating the argument by text. If she doesn't reply in a few days, you'll know more than you know now.\n\nDo you want to work out what to say if she brings it up in person?",
        emotion: { label: 'Reflective', intensity: 'low' },
        variant: 0,
      },
    ],
  },
  {
    id: 'seed-1',
    title: 'Exam week stress',
    mode: 'mentia',
    model: 'mentia-1',
    updatedAt: now - 26 * h,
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
    updatedAt: now - 30 * h,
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
