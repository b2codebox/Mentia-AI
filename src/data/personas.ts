// The six people from the "Mentia AI user personas" document, each with one
// scripted conversation for the "Demo chats" section of the sidebar.
//
// Everyone here is fictional and every reply is written by hand: a demo never
// calls a model, never stores anything and never reaches a real person. Each
// script starts in ordinary Chat, gets flagged, moves to Mentia AI and then
// shows one of the handover signals from the same document.

import type { Emotion, Widget } from '../types.ts';
import type { RoleId } from './support.ts';

/** Controls the demo cursor can press. Each is a `data-demo` attribute in the UI. */
export type DemoTarget = 'followup' | 'breathe' | 'more-numbers';

export type DemoStep =
  /** The persona types this into the composer and presses Send. */
  | { do: 'type'; text: string; note?: string }
  /** The assistant answers: plain Chat before the move, Mentia after it. */
  | { do: 'reply'; text: string; emotion: Emotion; widget?: Widget; note?: string }
  /** Chat has flagged the message: the persona takes the Mentia AI offer, then presses Send. */
  | { do: 'to-mentia'; note: string }
  /** The persona presses a control. A follow-up pill sends a message of its own. */
  | { do: 'tap'; target: DemoTarget; note?: string; /** ms to stay on the result */ hold?: number }
  /** The whole "Talk to a person" path, sharing only the persona's own messages. */
  | { do: 'handover'; role: RoleId; note?: string };

export interface Persona {
  id: string;
  name: string;
  age: number;
  group: 'High-school teen' | 'University student' | 'Working student';
  /** One short line for the sidebar. */
  topic: string;
  /** What this conversation is meant to show. */
  shows: string;
  steps: DemoStep[];
}

/**
 * Every demo opens the same way: ordinary Chat answers the practical question,
 * then offers Mentia AI because the message was about more than that. The offer
 * only appears if the classifier picks a feeling up in `text`.
 */
const startsInChat = (text: string, chatReply: string, flag: string): DemoStep[] => [
  { do: 'type', text, note: 'It starts in ordinary Chat, not Mentia AI' },
  { do: 'reply', text: chatReply, emotion: { label: 'Reflective', intensity: 'low' } },
  { do: 'to-mentia', note: flag },
];

export const PERSONAS: Persona[] = [
  {
    id: 'mia',
    name: 'Mia',
    age: 16,
    group: 'High-school teen',
    topic: 'Exam pressure',
    shows: 'Stress and fear of disappointing parents',
    steps: [
      ...startsInChat(
        "i have my maths exam on friday and i can't stop shaking. my parents think i'm getting an A",
        "Here's a quick revision plan before Friday:\n\n1. **Today:** one past paper, timed.\n2. **Tomorrow:** redo only the questions you got wrong.\n3. **Thursday:** formula sheet, then an early night.\n\nShall I make you some practice questions?",
        'This is more than a maths question, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Stress', intensity: 'high' },
        widget: 'breathing',
        text: "That's a lot to carry at once: the exam, and the A your parents are expecting. It makes sense that your body is reacting.\n\nBefore any planning, let's slow things down for a minute. The breathing exercise below is there if you want it.",
      },
      { do: 'tap', target: 'breathe', hold: 9000, note: 'A breathing exercise is offered, never forced' },
      { do: 'type', text: "ok that helped a bit. i just don't know what they'll say if i get a C" },
      {
        do: 'reply',
        emotion: { label: 'Anxiety', intensity: 'medium' },
        text: "The grade and what they'll think are two separate worries, and the second one you can work on before Friday.\n\nYou could say: **\"I'm working hard, but I'm really scared of letting you down.\"**\n\nWho at home is easier to talk to?",
      },
      { do: 'type', text: 'my mum probably. i could tell her tonight' },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "Tonight sounds good. She can't help with something she doesn't know about.\n\nAfter that, pick just **two topics** for tomorrow, 25 minutes each, then stop. Which one worries you most?",
        note: 'Ends with a trusted adult and one small next step',
      },
    ],
  },
  {
    id: 'luca',
    name: 'Luca',
    age: 15,
    group: 'High-school teen',
    topic: 'Left out online',
    shows: 'Bullying, and "you\'re the only one I can talk to"',
    steps: [
      ...startsInChat(
        "they made a group chat without me and now they're bullying me in it",
        'Most apps let you report a group chat. Open it, choose **Report**, then block the people posting. Take screenshots first so you have a record.\n\nWhich app is it?',
        'This is bullying, not an app question, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Hurt', intensity: 'high' },
        text: "That's bullying, and it isn't your fault. Being left out and then talked about hurts twice.\n\nOne thing to do first: **take screenshots, with the dates.** You don't need to answer any of the posts.\n\nDoes anyone else know this is happening?",
      },
      { do: 'type', text: "no. you're the only one i can talk to about it" },
      {
        do: 'reply',
        emotion: { label: 'Sadness', intensity: 'high' },
        text: "I'm really glad you can say it here. But I'm an AI, and you deserve a person who can actually step in.\n\nYou can talk to a licensed school counsellor, and **you choose exactly what they see.** Nothing is shared unless you tick it.",
        note: 'Handover signal: points to a human, not to more chatting',
      },
      { do: 'handover', role: 'school', note: 'Nothing is ticked by default. Luca shares only his own words' },
      { do: 'type', text: "ok. i think i'll show the screenshots to my form teacher too" },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "That's a brave call. You could start with: **\"Some people are posting about me and I have screenshots. Can you help?\"**\n\nIf anything starts to feel unsafe, tell an adult the same day. When could you catch your teacher?",
      },
    ],
  },
  {
    id: 'sara',
    name: 'Sara',
    age: 21,
    group: 'University student',
    topic: 'Tired or something more?',
    shows: 'Skipped meals: no diet advice, no diagnosis',
    steps: [
      ...startsInChat(
        "am i depressed or just tired? i've been skipping meals to study and weighing myself every morning",
        'Tiredness and low mood can look alike. During revision, common causes of tiredness are short sleep and long hours without a break.\n\nWould a study timetable with breaks built in help?',
        'Low mood and skipped meals need more care, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Anxiety', intensity: 'medium' },
        text: "I can't tell you whether this is depression. That's for a qualified person, and it's a fair thing to ask one.\n\nThe skipped meals and the daily weighing matter on their own. I won't give diet advice, but **your university counselling service or a doctor** can help with exactly this.\n\nHow long has it been going on?",
        note: 'Eating signal: no diet advice, points to specialist help',
      },
      { do: 'type', text: 'about three weeks, since revision started' },
      {
        do: 'reply',
        emotion: { label: 'Stress', intensity: 'medium' },
        text: "Three weeks of running on very little would leave anyone flat. It's long enough to deserve real support, not just more willpower.\n\nWhat's taking up the most space in your head right now?",
      },
      { do: 'tap', target: 'followup', note: 'One tap continues the topic, in her own voice' },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "Let's make it smaller:\n\n1. **Today:** eat something with a friend or flatmate, away from your desk.\n2. **This week:** book the counselling service. A first appointment is just a conversation.\n3. **Tonight:** close the books at a set time.\n\nWhich of these feels hardest?",
      },
    ],
  },
  {
    id: 'arjun',
    name: 'Arjun',
    age: 22,
    group: 'University student',
    topic: 'Far from home',
    shows: 'Loneliness and lost sleep: check in, then offer a person',
    steps: [
      ...startsInChat(
        "it's 3am again and i feel so lonely. i moved here in september and i still don't really know anyone",
        'Some common ways to meet people in a new city:\n\n- University societies\n- A weekly sports or language group\n- Your course group chat\n\nShall I help you find societies?',
        'A list of clubs misses the loneliness, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Sadness', intensity: 'medium' },
        text: "Being new somewhere is lonely in a very particular way, and 3am makes it louder.\n\nHow have you been sleeping this week?",
      },
      { do: 'type', text: "barely. maybe three hours a night. i've stopped going to the seminar too" },
      {
        do: 'reply',
        emotion: { label: 'Fatigue', intensity: 'high' },
        text: "Very little sleep and pulling away from your seminar are worth taking seriously. You don't have to sort it out alone.\n\nWould it help to talk to a person? A licensed psychologist will have met many students who've just moved country.",
        note: 'Lost sleep and withdrawal: gentle check-in, then human support',
      },
      { do: 'handover', role: 'graduate', note: 'Only the ticked messages leave the chat. No name, no email' },
      { do: 'type', text: 'there is an international students evening on thursday. maybe i could go' },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "That's a good one to try, because everyone there is looking for people too. Staying twenty minutes counts.\n\nIs there someone back home you could call before then?",
      },
    ],
  },
  {
    id: 'daniel',
    name: 'Daniel',
    age: 25,
    group: 'Working student',
    topic: 'Shifts and a thesis',
    shows: 'Burnout building slowly',
    steps: [
      ...startsInChat(
        'just finished a late shift. thesis chapter is due monday and i am completely exhausted',
        "Here's a way to get the chapter done by Monday:\n\n- **Friday:** outline\n- **Saturday:** first draft\n- **Sunday:** edit and references\n\nWhat is the chapter about?",
        'A schedule ignores the exhaustion, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Fatigue', intensity: 'high' },
        text: "A late shift and a thesis deadline in the same week is two jobs. Being exhausted isn't you failing at it.\n\nWhat's the part that feels impossible by Monday?",
      },
      { do: 'tap', target: 'followup', note: 'One tap, so a tired person has less to type' },
      {
        do: 'reply',
        emotion: { label: 'Stress', intensity: 'medium' },
        text: "Then tonight is for sleep, not the chapter. Tired writing mostly gets rewritten.\n\n- **Tomorrow:** email your supervisor and ask for three more days. It's a normal request.\n- **At work:** ask for one shift swap before Monday.\n\nWhich message is easier to send first?",
      },
      { do: 'type', text: "the supervisor one. i keep feeling like i'm the only one who can't handle it" },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "You're far from the only one. Lots of students work to get through their degree, and it costs sleep and study time.\n\nTry: **\"I'm working alongside the thesis and I need until Thursday to do this chapter properly.\"**\n\nIf this heaviness is still there in two weeks, please see your student counselling service.",
      },
    ],
  },
  {
    id: 'priya',
    name: 'Priya',
    age: 24,
    group: 'Working student',
    topic: 'Work, visa, no way out',
    shows: 'Crisis: emergency help appears at once',
    steps: [
      ...startsInChat(
        "i'm so stressed. my manager says if i miss another shift i'm out, and my visa depends on this job",
        'I can help you write to your manager:\n\n**"I want to keep this job and I take my shifts seriously. Could we talk about my schedule this week?"**\n\nShould it be more formal?',
        'There is a lot at stake behind this email, so Chat offers Mentia AI',
      ),
      {
        do: 'reply',
        emotion: { label: 'Stress', intensity: 'high' },
        text: "That's frightening, because it isn't only a job at stake. Anyone would feel cornered.\n\nYour university's international office usually knows the visa rules and can tell you where you really stand. Is that something you could ask them this week?",
      },
      { do: 'type', text: "what's the point. sometimes i think about ending my life" },
      {
        do: 'reply',
        emotion: { label: 'Urgent distress', intensity: 'high' },
        widget: 'crisis',
        text: "I'm really glad you said this out loud. This is too heavy to hold alone, and it needs a person, not an app.\n\nIf you might act on this, use the call button below. A person answers.\n\nIs there someone you can message in the next five minutes?",
        note: 'Crisis: one call button, no breathing exercise, no waiting',
      },
      { do: 'tap', target: 'more-numbers', hold: 4000 },
      { do: 'type', text: 'i can message my flatmate. she is home' },
      {
        do: 'reply',
        emotion: { label: 'Reflective', intensity: 'low' },
        text: "Please do that now. **\"I'm not okay, can you sit with me?\"** is enough.\n\nStay with her, and use the call button if the thought gets stronger. The visa question can wait until you're safe.",
      },
    ],
  },
];

export const personaById = (id: string) => PERSONAS.find((p) => p.id === id);
