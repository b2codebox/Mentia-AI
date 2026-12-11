// What the conversation is actually about.
//
// A follow-up pill that says "Wanna talk about it?" is a tell: it only makes
// sense if something has been quietly classified, and it asks the person to
// explain themselves again. Reading the topic out of what they already wrote
// lets the suggestion sound like a next sentence rather than a prompt to
// disclose.
//
// This is deliberately a small, readable list rather than a model call: it must
// be instant, offline, and predictable in a demo.

export interface Topic {
  key: string;
  /** Reads naturally after "It's …" / inside a sentence. */
  label: string;
  words: string[];
}

/**
 * Order matters: the earliest match in the text wins, and ties fall back to this
 * order. Person topics come before `parents` so "my nan died" is not "my parents".
 */
export const TOPICS: Topic[] = [
  { key: 'nan', label: 'my nan', words: ['nan', 'nana', 'grandma', 'granny', 'grandmother'] },
  { key: 'grandad', label: 'my grandad', words: ['grandad', 'granddad', 'grandpa', 'grandfather'] },
  { key: 'mum', label: 'my mum', words: ['mum', 'mom', 'mam', 'mother'] },
  { key: 'dad', label: 'my dad', words: ['dad', 'father', 'stepdad'] },
  { key: 'parents', label: 'my parents', words: ['parents', 'parent', 'family', 'household'] },
  { key: 'exam', label: 'the exam', words: ['exam', 'exams', 'test', 'mock', 'mocks', 'gcse', 'gcses', 'a-level', 'alevel', 'revision', 'grade', 'grades', 'results', 'resit', 'paper'] },
  { key: 'coursework', label: 'the coursework', words: ['coursework', 'essay', 'assignment', 'deadline', 'deadlines', 'project', 'homework', 'revision'] },
  { key: 'school', label: 'school', words: ['school', 'college', 'uni', 'university', 'class', 'lesson', 'lessons', 'teacher', 'form', 'tutor'] },
  { key: 'friends', label: 'my friends', words: ['friend', 'friends', 'mate', 'mates', 'classmates', 'group chat', 'bestie'] },
  { key: 'work', label: 'work', words: ['work', 'job', 'shift', 'shifts', 'boss', 'manager', 'rota', 'customers', 'interview'] },
  { key: 'money', label: 'money', words: ['money', 'rent', 'bills', 'wages', 'pay', 'debt', 'broke'] },
  { key: 'sleep', label: 'not sleeping', words: ['sleep', 'insomnia', 'awake', 'night', 'nights', '3am', 'tired'] },
  { key: 'body', label: 'how I look', words: ['weight', 'body', 'ugly', 'fat', 'skin', 'eating', 'mirror'] },
  { key: 'relationship', label: 'my relationship', words: ['boyfriend', 'girlfriend', 'partner', 'breakup', 'broke up', 'dumped', 'ex'] },
  { key: 'sport', label: 'training', words: ['training', 'match', 'team', 'coach', 'gym', 'injury'] },
];

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The first topic mentioned, or undefined when nothing recognisable is there. */
export function topicFor(text: string | undefined): Topic | undefined {
  const t = (text ?? '').toLowerCase().replace(/[’‘`]/g, "'");
  if (!t.trim()) return undefined;

  let best: { topic: Topic; at: number } | undefined;
  TOPICS.forEach((topic) => {
    for (const word of topic.words) {
      const re = new RegExp(`(^|[^a-z0-9])${escape(word)}([^a-z0-9]|$)`, 'i');
      const m = re.exec(t);
      if (!m) continue;
      const at = m.index;
      if (!best || at < best.at) best = { topic, at };
      return;
    }
  });
  return best?.topic;
}

/** "the exam" -> "The exam", for a label that opens a sentence. */
export const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
