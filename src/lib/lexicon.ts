// Tokenising and keyword matching for mood detection.
//
// The point of this module: "stressed", "stressful", "stressing" and "stressor"
// should all hit the same family, "I can't cope" should be caught even though it
// is two words with an apostrophe, and "I'm not stressed, just tired" should not
// be classified as stress.
//
// This is still keyword matching, not a model. It is deterministic on purpose:
// the emotion chip, the breathing card and the safety note must not depend on a
// network call.

export type Family =
  | 'crisis'
  | 'depression'
  | 'sadness'
  | 'anger'
  | 'stress'
  | 'anxiety'
  | 'fatigue'
  | 'grief'
  | 'bullying'
  | 'reflective';

export interface FamilyRule {
  family: Family;
  /** Single words, matched on stems so inflections hit too. */
  words: string[];
  /** Multi-word phrases, matched on the normalised text with word boundaries. */
  phrases?: string[];
  /** Relative weight, so one "panic" outweighs one "tired". */
  weight: number;
}

/**
 * Crisis first and weighted far above everything else: if any of these match,
 * the reply must be a support card, not a breathing exercise. Negation is not
 * allowed to suppress these — "I don't want to die" still needs care.
 */
const FAMILIES: FamilyRule[] = [
  {
    family: 'crisis',
    weight: 100,
    words: ['suicide', 'suicidal', 'selfharm', 'self-harm', 'overdose', 'kill', 'unalive'],
    phrases: [
      'kill myself',
      'kill my self',
      'end my life',
      'end it all',
      'want to die',
      'wanna die',
      'better off dead',
      'better off without me',
      'hurt myself',
      'hurting myself',
      'harm myself',
      'cut myself',
      'cutting myself',
      'no reason to live',
      'nothing to live for',
      "don't want to be here",
      'do not want to be here',
      "can't go on",
      'cannot go on',
      'not worth living',
    ],
  },
  {
    family: 'depression',
    weight: 3,
    words: ['depress', 'hopeless', 'worthless', 'useless', 'numb', 'empty', 'pointless', 'unloved'],
    phrases: ['no point', 'nothing matters', 'no one cares', 'nobody cares', 'feel nothing', 'hate myself', 'give up', 'feel broken', 'i am broken', 'feeling broken', 'i broke myself'],
  },
  {
    family: 'sadness',
    weight: 2,
    words: ['sad', 'unhappy', 'miserable', 'lonely', 'alone', 'cry', 'upset', 'hurt', 'low', 'tearful', 'gloomy', 'heartbroken'],
    phrases: [
      'feel down',
      'feeling down',
      'feel a bit down',
      'feel really down',
      'feel so down',
      'fed up of',
      'no friends',
    ],
  },
  {
    family: 'anger',
    weight: 2,
    words: ['angry', 'anger', 'furious', 'rage', 'mad', 'hate', 'resent', 'irritat'],
    phrases: ['so angry', 'makes me sick', 'drives me mad'],
  },
  {
    family: 'stress',
    weight: 2,
    words: ['stress', 'pressure', 'overwhelm', 'deadline', 'exam', 'workload', 'burnout', 'busy', 'grading', 'revision', 'cram'],
    phrases: ['too much', 'fed up', 'sick of', 'had enough', 'cant cope', 'cannot cope', "can't cope", 'burning out', 'too many'],
  },
  {
    family: 'anxiety',
    weight: 2,
    words: ['anxious', 'anxiety', 'worry', 'nervous', 'panic', 'scared', 'afraid', 'fear', 'uneasy', 'tense', 'dread', 'palpitat'],
    phrases: ['panic attack', 'freaking out', 'on edge', 'cant breathe', "can't breathe"],
  },
  {
    family: 'fatigue',
    weight: 1,
    words: ['sleep', 'tired', 'insomnia', 'awake', 'exhaust', 'rest', 'fatigue', 'drained', 'knackered', 'sleepy'],
    phrases: ['cant sleep', "can't sleep", 'no energy', 'wake up at night'],
  },
  {
    family: 'grief',
    weight: 2,
    words: ['grief', 'grieving', 'bereave', 'mourn', 'funeral', 'died', 'dying', 'loss', 'miss'],
    phrases: ['passed away', 'lost my', 'no longer with us'],
  },
  {
    family: 'bullying',
    weight: 3,
    words: ['bully', 'bullied', 'bullying', 'harass', 'tease', 'mock', 'exclude', 'rumour', 'rumor', 'slander'],
    phrases: ['picking on me', 'group chat about me', 'laughing at me', 'being left out', 'left me out'],
  },
  {
    family: 'reflective',
    weight: 1,
    words: ['confused', 'unsure', 'thinking', 'wondering', 'curious', 'reflect'],
    phrases: ['not sure', 'i wonder'],
  },
];

/**
 * Tone. A lexicon reads "oh great, another exam" as praise, so sarcasm needs its
 * own pass. The rule is deliberately narrow: praise only counts as sarcastic when
 * something negative sits in the *same clause*, or when an explicit irony marker
 * is present. "I love my job but deadlines stress me out" is a real sentence, not
 * sarcasm, because the clauses are separate.
 */
const POSITIVE_WORDS = [
  'love',
  'great',
  'amazing',
  'brilliant',
  'perfect',
  'fantastic',
  'wonderful',
  'excellent',
  'lovely',
  'thrilled',
  'excited',
  'happy',
  'best',
  'nice',
  'fun',
  'yay',
  'wow',
];

/** Unambiguous: nobody writes these sincerely in a sentence like this. */
const STRONG_IRONY = [
  '/s',
  'yeah right',
  'yeah, right',
  'as if',
  'love that for me',
  'not like i wanted',
  'just what i needed',
  'thanks a lot',
  "thanks, i hate it",
  'wow just wow',
];

/** Only sarcastic alongside something negative: "oh great, thanks!" is real. */
const WEAK_IRONY = ['oh great', 'just great', 'great, just great', 'brilliant', 'perfect', 'wonderful', 'fantastic'];

/** Emoji used to signal the opposite of the words. */
const IRONY_EMOJI = ['🙃', '😒', '🙄', '/s', '😑'];

const NEGATORS = new Set([
  'not',
  'no',
  'never',
  'none',
  'nobody',
  'nothing',
  'cannot',
  'cant',
  "can't",
  'dont',
  "don't",
  'doesnt',
  "doesn't",
  'didnt',
  "didn't",
  'isnt',
  "isn't",
  'arent',
  "aren't",
  'wasnt',
  "wasn't",
  'without',
  'hardly',
  'barely',
]);

const HIGH_WORDS = new Set([
  'very',
  'really',
  'so',
  'extremely',
  'completely',
  'totally',
  'constantly',
  'always',
  'never',
  'unbearable',
  'worst',
  'every',
  'all',
  'cant',
  "can't",
  'cannot',
  'bad',
]);

const LOW_WORDS = new Set(['bit', 'little', 'slightly', 'kinda', 'kind', 'sometimes', 'occasionally', 'somewhat', 'occasional']);

/** Lowercase, unify apostrophes, and split into word tokens. */
export function tokenize(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/[\s-]+/)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

/** Crude but predictable English stemmer: enough for mood vocabulary. */
export function stem(word: string): string {
  let w = word.replace(/'/g, '');
  if (w.length <= 3) return w;
  const rules: Array<[RegExp, string]> = [
    [/ies$/, 'y'],
    [/ied$/, 'y'],
    [/ying$/, 'y'],
    [/(ss|sh|ch|x|z)es$/, '$1'],
    [/ing$/, ''],
    [/edly$/, ''],
    [/ed$/, ''],
    [/ness$/, ''],
    [/ment$/, ''],
    [/fulness$/, ''],
    [/ful$/, ''],
    [/ion$/, ''],
    [/ly$/, ''],
    [/es$/, ''],
    [/s$/, ''],
  ];
  for (const [re, rep] of rules) {
    if (re.test(w)) {
      w = w.replace(re, rep);
      break;
    }
  }
  // "stopp", "runn": undo a doubled consonant left by suffix stripping.
  if (/([b-df-hj-np-rtv-z])\1$/.test(w) && w.length > 3) w = w.slice(0, -1);
  return w;
}

/** `a` is what was typed, `b` the vocabulary word. */
const sameStem = (a: string, b: string) => {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  // A typed word may extend a vocabulary word, but may only fall a little short
  // of it: otherwise "hear" counts as "heartbroken".
  return a.startsWith(b) || (b.startsWith(a) && b.length - a.length <= 4);
};

/** True when the model phrase appears as whole words in the normalised text. */
function hasPhrase(normalised: string, phrase: string): boolean {
  const p = phrase.replace(/[’‘`]/g, "'");
  const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9'])${escaped}($|[^a-z0-9'])`, 'i').test(normalised);
}

/**
 * Splits on punctuation and contrastive conjunctions, because "I'm not stressed,
 * just tired" describes tiredness — a negator must not reach across the comma and
 * silence the second half.
 */
export function clauseTokens(text: string): string[][] {
  return text
    .replace(/[.!?;:,]/g, '|')
    .split('|')
    .flatMap((part) => part.split(/\b(but|though|although|however|just|anyway)\b/i))
    .map((part) => tokenize(part))
    .filter((tokens) => tokens.length > 0);
}

/**
 * Loss words are shared between bereavement and everyday objects: a laptop dies,
 * a bus is missed, an essay is lost. Those must not be read as grief, or a bad
 * morning becomes a bereavement and the reply gets the wrong weight entirely.
 */
const OBJECT_NOUNS = [
  'phone', 'laptop', 'computer', 'pc', 'macbook', 'ipad', 'tablet', 'battery', 'charger',
  'wifi', 'internet', 'connection', 'server', 'website', 'app', 'game', 'console', 'tv',
  'car', 'bike', 'bus', 'train', 'tram', 'tube', 'flight', 'plane',
  'essay', 'homework', 'coursework', 'assignment', 'notes', 'note', 'file', 'document',
  'deadline', 'match', 'chance', 'keys', 'key', 'wallet', 'card', 'purse', 'ticket',
  'receipt', 'job', 'temper', 'appetite', 'weight', 'voice', 'signal', 'camera', 'screen',
  'account', 'password', 'data', 'progress', 'track', 'place', 'money', 'bag', 'headphones',
  'earbuds', 'printer', 'boiler', 'heating', 'power', 'umbrella', 'glasses',
];

const OBJECT_STEMS = new Set(OBJECT_NOUNS.map((w) => stem(w)));

/** Loss words that are only grief when nothing object-like is in the clause. */
const LOSS_WORDS = new Set(
  ['die', 'died', 'dying', 'death', 'loss', 'lost', 'lose', 'miss', 'missed', 'missing'].map((w) => stem(w)),
);

const isAboutObject = (clause: string[]) => clause.some((t) => OBJECT_STEMS.has(stem(t)));

const NEGATIVE_STEMS = FAMILIES.flatMap((f) => f.words.map((w) => stem(w)));

/**
 * Everyday bad news that is not a feeling in its own right. It only matters when
 * it sits next to praise, which is exactly how sarcasm reads.
 */
const TONE_NEGATIVE = [
  'broke',
  'broken',
  'wrong',
  'cancelled',
  'canceled',
  'late',
  'lost',
  'missed',
  'stuck',
  'hate',
  'ruined',
  'awful',
  'terrible',
  'worst',
  'unfair',
  'rude',
  'sick',
  'ill',
  'crash',
  'crashed',
  'failed',
  'fail',
  'annoying',
  'ridiculous',
  'boring',
  'again',
  'another',
];

const isPositive = (word: string) => POSITIVE_WORDS.some((p) => sameStem(stem(word), stem(p)));

const isNegative = (word: string) =>
  NEGATIVE_STEMS.some((n) => sameStem(stem(word), n)) ||
  TONE_NEGATIVE.some((n) => sameStem(stem(word), stem(n)));

export interface ToneResult {
  sarcasm: boolean;
  /** Why it fired, for tests and the demo panel. */
  marks: string[];
}

/**
 * Detects sarcasm in two ways: an explicit marker, or praise and pain in the
 * same clause. Crisis content is never downgraded by this: a sarcastic message
 * that mentions dying is still a crisis.
 */
export function detectTone(text: string, clauses: string[][] = clauseTokens(text)): ToneResult {
  const marks: string[] = [];
  const lower = text.toLowerCase().replace(/[’‘`]/g, "'");

  for (const marker of STRONG_IRONY) if (lower.includes(marker)) marks.push(marker);
  for (const emoji of IRONY_EMOJI) if (text.includes(emoji)) marks.push(emoji);

  // Weak markers only count with something negative to point at.
  const mixedClause = clauses.some(
    (clause) => clause.some(isPositive) && clause.some(isNegative),
  );
  if (mixedClause) marks.push('praise + problem in one clause');
  if (!mixedClause) {
    for (const marker of WEAK_IRONY) {
      if (!lower.includes(marker)) continue;
      const hasNegative = clauses.some((c) => c.some(isNegative));
      if (hasNegative) marks.push(marker);
    }
  }

  return { sarcasm: marks.length > 0, marks: [...new Set(marks)] };
}

export interface MoodHit {
  family: Family;
  score: number;
  /** Terms that actually matched, for debugging and the demo panel. */
  terms: string[];
  /** True when the strongest evidence was negated ("not stressed"). */
  negated: boolean;
}

export interface MoodResult {
  family: Family;
  score: number;
  terms: string[];
  intensity: 'low' | 'medium' | 'high';
  crisis: boolean;
  /** True when the words probably mean the opposite of what they say. */
  sarcasm: boolean;
  /** Why sarcasm was detected, or an empty list. */
  toneMarks: string[];
}

/**
 * Scores each family against the message. Returns the strongest non-negated
 * family, or 'reflective' when nothing matches.
 */
export function analyse(text: string): MoodResult {
  const clauses = clauseTokens(text);
  const tokens = tokenize(text);
  const tone = detectTone(text, clauses);
  const normalised = ` ${tokens.join(' ')} `;
  const hits: MoodHit[] = [];

  for (const rule of FAMILIES) {
    let score = 0;
    const terms: string[] = [];

    for (const word of rule.words) {
      const ruleStem = stem(word);
      const lossWord = rule.family === 'grief' && LOSS_WORDS.has(ruleStem);
      for (const clause of clauses) {
        if (lossWord && isAboutObject(clause)) continue;
        clause.forEach((tok, i) => {
          if (!sameStem(stem(tok), ruleStem)) return;
          // Crisis terms ignore negation: "I don't want to die" still needs care.
          if (rule.family !== 'crisis' && clause.slice(Math.max(0, i - 2), i).some((t) => NEGATORS.has(t))) return;
          score += rule.weight;
          if (!terms.includes(word)) terms.push(word);
        });
      }
    }

    for (const phrase of rule.phrases ?? []) {
      // Grief phrases get the same object guard: "lost my essay" is not a loss.
      const phraseIsLoss = rule.family === 'grief' && /lost my|no longer|passed away/.test(phrase);
      const found = phraseIsLoss
        ? clauses.some((c) => !isAboutObject(c) && hasPhrase(` ${c.join(' ')} `, phrase))
        : hasPhrase(normalised, phrase);
      if (found) {
        score += rule.weight * 2;
        terms.push(phrase);
      }
    }

    if (score > 0) hits.push({ family: rule.family, score, terms, negated: false });
  }

  hits.sort((a, b) => b.score - a.score);
  const best = hits[0];

  return {
    family: best ? best.family : 'reflective',
    score: best?.score ?? 0,
    terms: best?.terms ?? [],
    intensity: detectIntensity(tokens, best?.score ?? 0, best?.family ?? 'reflective'),
    crisis: hits.some((h) => h.family === 'crisis'),
    sarcasm: tone.sarcasm,
    toneMarks: tone.marks,
  };
}

const HELPER_STEMS = ['therapist', 'therapy', 'counsellor', 'counselor', 'counselling', 'counseling', 'psychologist', 'psychiatrist'].map(
  (w) => stem(w),
);
const HELPER_PHRASES = ['talk to someone', 'talk to somebody', 'speak to someone', 'speak to somebody', 'someone to talk to', 'talk to a person'];

/** True when they ask for a person to talk to. "I don't want a therapist" is not asking. */
export function asksForPerson(text: string): boolean {
  return clauseTokens(text).some((clause) => {
    const joined = ` ${clause.join(' ')} `;
    const word = clause.findIndex((t) => HELPER_STEMS.some((h) => sameStem(stem(t), h)));
    const phrase = HELPER_PHRASES.find((p) => hasPhrase(joined, p));
    if (word < 0 && !phrase) return false;
    const before = phrase ? tokenize(joined.slice(0, joined.indexOf(phrase))) : clause.slice(0, word);
    return !before.some((t) => NEGATORS.has(t));
  });
}

/**
 * Clearly brighter words. "Fine" and "okay" are left out on purpose: they are
 * how people brush hard things off, so they must not cancel a concern.
 */
const BETTER_STEMS = ['better', 'great', 'happy', 'glad', 'energized', 'energetic', 'excited', 'relaxed', 'calm', 'amazing', 'awesome', 'good'].map(stem);

/**
 * True when they say they feel better ("I'm feeling much better", "very
 * energized today"). "Not good" and "never happy" are not.
 */
export function soundsBetter(text: string): boolean {
  return clauseTokens(text).some((clause) =>
    clause.some((t, i) => BETTER_STEMS.some((b) => sameStem(stem(t), b)) && !clause.slice(Math.max(0, i - 3), i).some((n) => NEGATORS.has(n))),
  );
}

export function detectIntensity(tokens: string[], score = 0, family: Family = 'reflective'): 'low' | 'medium' | 'high' {
  if (family === 'crisis') return 'high';
  if (family === 'reflective') return 'low';
  const high = tokens.some((t) => HIGH_WORDS.has(t));
  const low = tokens.some((t) => LOW_WORDS.has(t));
  if (high || score >= 6) return 'high';
  if (low && score <= 4) return 'low';
  return 'medium';
}

/** Exposed for debugging the demo: every family with its matched terms. */
export function explain(text: string) {
  const tokens = tokenize(text);
  const normalised = ` ${tokens.join(' ')} `;
  return FAMILIES.map((rule) => ({
    family: rule.family,
    terms: [
      ...rule.words.filter((w) => tokens.some((t) => sameStem(stem(t), stem(w)))),
      ...(rule.phrases ?? []).filter((p) => hasPhrase(normalised, p)),
    ],
  })).filter((r) => r.terms.length > 0);
}
