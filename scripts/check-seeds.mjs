// Checks the demo conversations: structure, and the safeguards the pitch depends on.
//
//   npm run test:seeds

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { SEED_CHATS } = await import(`${root}/src/data/seedChats.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const EMOTIONS = ['Stress', 'Sadness', 'Anxiety', 'Fatigue', 'Reflective'];
const MODES = ['chat', 'work', 'mentia'];

// --- structure ---------------------------------------------------------------
const ids = SEED_CHATS.map((c) => c.id);
check('chat ids are unique', new Set(ids).size === ids.length, ids.join(','));
check('every chat has a title', SEED_CHATS.every((c) => c.title.trim().length > 0));
check('every chat uses a known mode', SEED_CHATS.every((c) => MODES.includes(c.mode)));
check('every chat has messages', SEED_CHATS.every((c) => c.messages.length > 0));

const messageIds = SEED_CHATS.flatMap((c) => c.messages.map((m) => m.id));
check('message ids are unique', new Set(messageIds).size === messageIds.length);

check(
  'messages alternate user / assistant',
  SEED_CHATS.every((c) => c.messages.every((m, i) => m.role === (i % 2 === 0 ? 'user' : 'assistant'))),
);
check(
  'each chat ends on an assistant turn (so it can continue)',
  SEED_CHATS.every((c) => c.messages.at(-1)?.role === 'assistant'),
);
check(
  'every assistant message has text',
  SEED_CHATS.every((c) => c.messages.filter((m) => m.role === 'assistant').every((m) => m.content.trim().length > 0)),
);
check(
  'emotion labels are known to the UI',
  SEED_CHATS.every((c) => c.messages.every((m) => !m.emotion || EMOTIONS.includes(m.emotion.label))),
);
check(
  'widgets are breathing or checkin',
  SEED_CHATS.every((c) => c.messages.every((m) => !m.widget || ['breathing', 'checkin'].includes(m.widget))),
);
check(
  'no message is a wall of text',
  SEED_CHATS.every((c) => c.messages.every((m) => m.content.length < 1200)),
  String(Math.max(...SEED_CHATS.flatMap((c) => c.messages.map((m) => m.content.length)))),
);

// --- the safeguarding arc ----------------------------------------------------
const bullying = SEED_CHATS.find((c) => c.id === 'seed-5');
const bullyingText = bullying?.messages.map((m) => m.content.toLowerCase()).join(' ') ?? '';
check('bullying conversation exists', !!bullying);
check('it names the behaviour', /bullying/.test(bullyingText));
check('it routes to a trusted adult', /(trusted adult|safeguarding|form tutor|teacher)/i.test(bullyingText));
check('it tells the user to keep evidence', /(screenshots|evidence)/.test(bullyingText));
check(
  'it does not answer bullying with a breathing exercise alone',
  !!bullying?.messages.some((m) => m.role === 'assistant' && /(adult|safeguarding|teacher)/i.test(m.content)),
);
check('it ends with a plan, not a platitude', /which exam is first|25-minute blocks/i.test(bullyingText));

// --- discreet titles ---------------------------------------------------------
check(
  'no chat title repeats a disclosure',
  !SEED_CHATS.some((c) => /(bully|abuse|self-harm|suicide)/i.test(c.title)),
  SEED_CHATS.map((c) => c.title).join(' | '),
);

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="seed-conversations" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-seeds.xml`, xml);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
