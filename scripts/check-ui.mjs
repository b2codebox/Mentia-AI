// Composer insert logic: the one-shot slot behind dictation and the Mentia
// handoff. These are the bugs the UI tests can catch without a browser.
//
//   npm run test:ui

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { createOneShot } = await import(`${root}/src/lib/oneShot.ts`);
const { HANDOFFS, handoffFor, handoffOpener } = await import(`${root}/src/data/followUps.ts`);
const { buildHandoffChat } = await import(`${root}/src/lib/handoff.ts`);
const { MODELS, DEFAULT_MODEL, isKnownModel, isMentiaModel } = await import(`${root}/src/config.ts`);
const { MENTIA_TITLES, chatTitle, mentiaTitle, titleFrom } = await import(`${root}/src/lib/utils.ts`);
const { FOLLOW_UPS, followUpFor } = await import(`${root}/src/data/followUps.ts`);
const { analyse } = await import(`${root}/src/lib/lexicon.ts`);
const { mentiaReply, detectCategory } = await import(`${root}/src/data/responses.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

// --- the slot itself ---------------------------------------------------------
const slot = createOneShot();
check('empty slot takes null', slot.take() === null);
slot.set('hello');
check('peek does not consume', slot.peek() === 'hello' && slot.peek() === 'hello');
check('take returns the value once', slot.take() === 'hello');
check('second take returns null', slot.take() === null);
slot.set('a');
slot.set('b');
check('set replaces the value', slot.take() === 'b', 'expected b');
slot.set('x');
slot.set(null);
check('set(null) clears the slot', slot.take() === null);

// --- the regression: two effect runs must paste once -------------------------
// Composer appends with: text = text ? text.trimEnd() + ' ' + d : d
const appendTo = (text, d) => (d === null ? text : text ? `${text.trimEnd()} ${d}` : d);

const simulateStrictMode = (opener) => {
  const s = createOneShot();
  s.set(opener);
  let text = '';
  // React StrictMode mounts, unmounts and mounts again: the effect body runs twice.
  for (let i = 0; i < 2; i++) text = appendTo(text, s.take());
  return text;
};

for (const [family, h] of Object.entries(HANDOFFS)) {
  const text = simulateStrictMode(h.opener);
  check(`${family} opener is pasted exactly once`, text === h.opener, JSON.stringify(text));
  check(`${family} opener is not duplicated`, !text.includes(`${h.opener} ${h.opener}`), JSON.stringify(text));
}

const dedupe = simulateStrictMode('I am still angry about it.');
check('double effect run yields one sentence', dedupe === 'I am still angry about it.', dedupe);

// A later, separate insert must still work (the slot is reusable, not one-shot forever).
const reuse = createOneShot();
reuse.set('first');
const firstOut = reuse.take();
reuse.set('second');
const secondOut = reuse.take();
check('slot can be used again after a take', firstOut === 'first' && secondOut === 'second', `${firstOut} / ${secondOut}`);

// Typed text must survive the insert rather than being replaced.
const typed = appendTo('I was going to say', 'and then this.');
check('insert appends to typed text with one space', typed === 'I was going to say and then this.', typed);
check('insert does not lose typed text', typed.startsWith('I was going to say'));

// --- the model menu stays minimal -------------------------------------------
check('model menu has one entry per kind of room', MODELS.length === 2, MODELS.map((m) => m.id).join(','));
check('there is exactly one everyday entry', MODELS.filter((m) => m.group === 'builtin').length === 1);
check('there is exactly one Mentia entry', MODELS.filter((m) => m.group === 'mentia').length === 1);
check('every entry has a label and description', MODELS.every((m) => m.label && m.description));
check('the default model exists', isKnownModel(DEFAULT_MODEL), DEFAULT_MODEL);
check('Mentia entry is recognised as the Mentia model', MODELS.filter((m) => m.group === 'mentia').every((m) => isMentiaModel(m.id)));
check('removed demo styles are rejected', ['fast', 'reasoning', 'legacy', 'mentia-fast'].every((id) => !isKnownModel(id)));
check('a stale stored model falls back', isKnownModel('fast') === false && DEFAULT_MODEL === 'standard');
check('no disabled placeholder rows remain', MODELS.every((m) => !('disabled' in m)));

// --- the handoff keeps the conversation ------------------------------------
{
  const said = 'I am sad I got a 3/10 on my exam';
  const answer = 'Sorry to hear that. Quick plan: take a break, review the mistakes.';
  const family = analyse(said).family;
  const opener = handoffOpener(said, family);
  const chat = buildHandoffChat({
    opener,
    from: 'chat',
    exchange: [
      { role: 'user', content: said },
      { role: 'assistant', content: answer },
    ],
  });

  check('the handoff opens a Mentia chat', chat.mode === 'mentia' && chat.model === 'mentia-1');
  check('the exam itself is carried over', chat.messages.some((m) => m.content === said), JSON.stringify(chat.messages.map((m) => m.content)));
  check('the reply they already got is carried over', chat.messages.some((m) => m.content === answer));
  check('carried messages are marked read-only history', chat.messages.every((m) => m.carriedFrom === 'chat'));
  check('nothing is auto-sent as a Mentia reply', !chat.messages.some((m) => m.role === 'assistant' && !m.carriedFrom));
  check('the carried reply names the feeling', chat.messages.find((m) => m.role === 'assistant')?.emotion?.label === 'Sadness');
  check('the handoff title does not repeat their words', !/3\/10|exam|sad/i.test(chat.title), chat.title);
  check('the handoff title comes from the discreet list', MENTIA_TITLES.includes(chat.title), chat.title);
  check('the opener keeps their own words', opener.includes('3/10'), opener);
  check('the opener is editable, not a canned line', opener !== HANDOFFS.sadness.opener);
  check('the opener does not accuse them', !/you('| a)re being sarcastic/i.test(opener));
  // The first Mentia reply must not start over with a greeting.
  const resume = chat.messages.some((m) => m.carriedFrom) && !chat.messages.some((m) => m.role === 'assistant' && !m.carriedFrom);
  check('a carried chat is treated as a resumed conversation', resume === true);
  const first = mentiaReply(opener, { resume, prior: [] });
  check('the resumed reply does not re-greet', !/^(i'm really glad you told me|thank you for sharing)/i.test(first.content), first.content.slice(0, 60));
  check('the resumed reply does not offer another plan', !/^\**\s*small steps|here is a quick plan/i.test(first.content), first.content.slice(0, 60));
  check('the resumed reply asks something specific', /\?/.test(first.content));
  // A short opener with nothing to say falls back instead of "ok. I'd like to…".
  check('a too-short message falls back to the generic opener', handoffOpener('ok', 'sadness') === HANDOFFS.sadness.opener);
}

// --- Mentia chat titles stay discreet ---------------------------------------
// The sidebar is on screen. A title built from the first message can put a
// crisis disclosure there, so a Mentia chat must never quote the person.
{
  const storeSrc = readFileSync(`${root}/src/store.tsx`, 'utf8');
  check(
    'a new Mentia chat uses the discreet title helper',
    /title: chatTitle\(mode, trimmed/.test(storeSrc),
    'send() still builds a title from the message',
  );
  check(
    'the ask-first chat is discreet too',
    /title: chatTitle\(mode, title,/.test(storeSrc),
    'askFirst() builds a title from its argument',
  );
  check(
    'every Mentia title is short and neutral',
    MENTIA_TITLES.every((t) => t.length <= 24 && !/suicid|kill|die|abuse|bully|harm|exam|school|mum|dad|hate/i.test(t)),
    MENTIA_TITLES.join(' | '),
  );
  check('the Mentia titles rotate', mentiaTitle(0) !== mentiaTitle(1) && mentiaTitle(MENTIA_TITLES.length) === mentiaTitle(0));
  check('a negative index still names a title', !!mentiaTitle(-7));
  check('Chat keeps the first words so its rows stay readable', chatTitle('chat', 'Write or edit') === 'Write or edit');
  check('Work keeps the first words', chatTitle('work', 'Plan a 45-minute lesson on fractions') === titleFrom('Plan a 45-minute lesson on fractions'));
  check('a long Chat title is trimmed, not dropped', chatTitle('chat', 'x'.repeat(80)).length === 37, String(chatTitle('chat', 'x'.repeat(80)).length));
  check('an empty Chat message still gets a title', chatTitle('chat', '   ') === 'New chat');
  check('a Mentia title never depends on the message', chatTitle('mentia', 'I want to kill myself') === chatTitle('mentia', 'hi'));
  check('a crisis sentence cannot reach the Mentia title', !chatTitle('mentia', 'I want to kill myself', 2).toLowerCase().includes('kill'));
}

// --- detection stays internal -----------------------------------------------
{
  const messageSrc = readFileSync(`${root}/src/components/Message.tsx`, 'utf8');
  check('no visible mood label component', !/EmotionChip/.test(messageSrc));
  check('the words "Detected emotion" are gone from the UI', !/Detected emotion/.test(messageSrc));
  check('the mood palette map is gone with the chip', !/EMOTION_STYLE/.test(messageSrc));
  // Detection must still drive the offer, even though it is not printed.
  check('detection still gates the follow-up offer', /followUpFor\(message\.emotion, \{ text: userPrompt, depth: turnIndex \}\)/.test(messageSrc));
  check('the offer is given the conversation, not just the feeling', /text: userPrompt/.test(messageSrc) && /depth: turnIndex/.test(messageSrc));
  check('MessageList passes the conversation depth', /turnIndex=\{chat\.messages\.slice\(0, i\)\.filter/.test(readFileSync(`${root}/src/components/MessageList.tsx`, 'utf8')));
  check('emotion data is still stored on the message', /emotion\?: Emotion/.test(readFileSync(`${root}/src/types.ts`, 'utf8')));
  check('the message still carries its feeling for rotation', /emotion\?: Emotion/.test(readFileSync(`${root}/src/types.ts`, 'utf8')));
}

// --- the safety note survives a handoff -------------------------------------
{
  const listSrc = readFileSync(`${root}/src/components/MessageList.tsx`, 'utf8');
  check(
    'carried history does not consume the safety-note slot',
    /firstAssistant = chat\.messages\.find\(\(m\) => m\.role === 'assistant' && !m\.carriedFrom\)\?\.id/.test(listSrc),
    'note would never show in a handed-off chat',
  );
  check(
    'the note is not gated on carriedFrom at render time',
    /showSafety=\{isMentia && m\.id === firstAssistant\}/.test(listSrc),
  );
  check('the carried divider only renders once', /!chat\.messages\[i - 1\]\?\.carriedFrom/.test(listSrc));
}

// --- Mentia glow: one component, used by the tab and the handoff pill -------
const read = (rel) => readFileSync(`${root}/${rel}`, 'utf8');
const glowSrc = read('src/components/MentiaGlow.tsx');
const tabsSrc = read('src/components/ModeTabs.tsx');
const messageSrc = read('src/components/Message.tsx');
const cssSrc = read('src/index.css');

check('the glow is one shared component', /export function MentiaGlow/.test(glowSrc));
check('the Mentia tab uses the shared glow', /<MentiaGlow/.test(tabsSrc) && /from '\.\/MentiaGlow'/.test(tabsSrc));
check('the handoff pill uses the shared glow', /<MentiaGlow/.test(messageSrc) && /from '\.\/MentiaGlow'/.test(messageSrc));
check('the tab no longer hand-rolls its own ring', !/bg-mentia-ring/.test(tabsSrc));
check('the pill no longer hand-rolls its own ring', !/bg-mentia-ring/.test(messageSrc));
const sidebarSrc = read('src/components/Sidebar.tsx');
const mentiaIconSrc = read('src/components/MentiaIcon.tsx');
const appSrc = read('src/App.tsx');

check('the Check-in row is painted in the Mentia gradient', /<MentiaIcon icon=\{Icon\}/.test(sidebarSrc));
check('the collapsed rail paints it too', /<MentiaIcon icon=\{Icon\} size=\{20\}/.test(sidebarSrc));
check('Scheduled uses the half-tinted calendar', /<ScheduledIcon/.test(sidebarSrc));
check(
  'the gradient is defined once and mounted',
  /export function MentiaIconDefs/.test(mentiaIconSrc) && /<MentiaIconDefs \/>/.test(appSrc),
);
check(
  'only the check is tinted on the calendar',
  /<path d="m9 16 2 2 4-4" stroke=\{MENTIA_STROKE\}/.test(mentiaIconSrc) &&
    /stroke="currentColor"/.test(mentiaIconSrc),
  'the calendar frame must stay in ink',
);
check(
  'both icon themes are defined in CSS',
  /\.mentia-stop-1\s*\{\s*stop-color/.test(cssSrc) && /\.dark \.mentia-stop-1/.test(cssSrc),
);
check(
  'the check-in marker is not a flat gradient dot',
  !/(^|[\s"'])bg-mentia-ring([\s"']|$)/m.test(sidebarSrc),
  'a conic gradient squeezed into 8px reads as one colour',
);
check('the check-in marker keeps its meaning for screen readers', /role="img" aria-label="Check-in due"/.test(sidebarSrc));
check('the chat list is labelled "Recent chats"', /Recent chats<\/h3>/.test(sidebarSrc));
check('no user-facing copy still says "Recents"', !/>Recents</.test(sidebarSrc) && !/in Recents/.test(read('src/components/ChatView.tsx')));
const glowLayers = glowSrc.split('\n').filter((line) => /className=/.test(line) && /mentia-glow/.test(line));
check('glow has a halo and a ring layer', glowLayers.length === 2, String(glowLayers.length));
check('glow decoration is hidden from screen readers', (glowSrc.match(/aria-hidden/g) || []).length >= 1);

// The animation itself: a registered angle property, animated, with a fallback.
check('glow angle is a registered custom property', /@property --glow-angle/.test(cssSrc));
check('glow angle is declared as an angle', /syntax:\s*'<angle>'/.test(cssSrc));
check('glow gradient animates', /@keyframes glow-turn/.test(cssSrc) && /animation:\s*glow-turn/.test(cssSrc));
check('glow has a static fallback angle', /var\(--glow-angle,\s*200deg\)/.test(cssSrc));
check('reduced motion stops the glow', /prefers-reduced-motion/.test(cssSrc));

// The pill stays a real, focusable button (the glow is decoration only).
check('handoff pill is still a button', /<button[\s\S]{0,1500}<MentiaGlow/.test(messageSrc));

// --- invitation cards: "Write or edit" asks before it answers --------------
const { SUGGESTIONS } = await import(`${root}/src/data/suggestions.ts`);
const chatViewSrc = read('src/components/ChatView.tsx');
const writeCard = SUGGESTIONS.chat.find((s) => s.label === 'Write or edit');

check('the Write or edit card still exists', !!writeCard);
check('it is an invitation, not a pseudo-user message', writeCard?.kind === 'ask', String(writeCard?.kind));
check(
  'it carries a real question for the assistant to ask',
  !!writeCard?.ask && /\?/.test(writeCard.ask) && writeCard.ask.length > 40,
  writeCard?.ask ?? 'missing',
);
check('it does not put a request in the person\u2019s mouth', !/write or edit/i.test(writeCard?.ask ?? ''), 'label leaked into the question');
check('it gets a discreet chat title', !!writeCard?.title && writeCard.title.length < 40);
check(
  'the chat view routes invitations to askFirst instead of send',
  /onPick=\{pick\}/.test(chatViewSrc) && /s\.kind === 'ask'[\s\S]{0,80}askFirst\(/.test(chatViewSrc),
);
check(
  'every other card still sends its label',
  SUGGESTIONS.mentia.every((s) => s.kind === 'send') && SUGGESTIONS.work.every((s) => s.kind === 'send'),
);
check('every invitation card has a question', SUGGESTIONS.chat.filter((s) => s.kind === 'ask').every((s) => !!s.ask));
check('card labels are unique per mode', Object.values(SUGGESTIONS).every((list) => new Set(list.map((s) => s.label)).size === list.length));
check(
  'the chat bank answers a writing request',
  /keywords: \['draft', 'rewrite'/.test(read('src/data/responses.ts')),
);
check(
  'the first reply in a chat is the first variant',
  /const variant = seenCount % entry\.variants\.length/.test(read('src/data/responses.ts')),
);
check(
  'no canned reply ships an unsupported blockquote',
  !/^\s*> /m.test(read('src/data/responses.ts')),
  'the markdown renderer has no blockquote rule, so ">" would print as text',
);
check(
  'the opening question does not count as a reply in rotation',
  /!m\.carriedFrom && !m\.invitation/.test(read('src/store.tsx')),
);
check(
  'the opening question is marked at creation',
  /invitation: true/.test(read('src/store.tsx')),
);
check(
  'the opening question offers copy only, not regenerate',
  /const quiet = carried \|\| !!message\.invitation/.test(read('src/components/Message.tsx')),
);
check('handoff pill has a visible focus ring', /focus-visible:outline/.test(messageSrc));
check('glow colour stops at the ring (no fill over the text)', /bg-surface/.test(glowSrc));

// --- crisis: one action, not a directory ------------------------------------
const crisisSrc = read('src/components/CrisisCard.tsx');
check(
  'one number is the primary action',
  /href=\{`tel:\$\{PRIMARY\.number\}`\}/.test(crisisSrc) && /Call \{PRIMARY\.number\}/.test(crisisSrc),
  'no single call button',
);
check('all four numbers are still offered', ['112', '911', '999', '000'].every((n) => crisisSrc.includes(`number: '${n}'`)));
check(
  'the extra numbers sit behind "More numbers"',
  /<details/.test(crisisSrc) && /More numbers/.test(crisisSrc),
  'extras are not in a disclosure',
);
check('dial links are labelled for screen readers', /aria-label=\{`Call \$\{n\.number\}/.test(crisisSrc));
check('the card still says nobody is alerted', /not monitored/i.test(crisisSrc));
check(
  'a crisis reply shows the card and no jump pill',
  followUpFor({ label: 'Urgent distress', intensity: 'high' }) === undefined,
  'a crisis pill would duplicate the card',
);

// --- the pill is not offered twice for the same thing ----------------------
check(
  'a pill hides once the person has taken that offer',
  /followUpUsed/.test(messageSrc) && /userPrompt\?\.trim\(\) === rawFollowUp\.prompt/.test(messageSrc),
  'no used-pill guard in Message.tsx',
);
check(
  'the guard only applies to pills that send text',
  /!!rawFollowUp\?\.prompt/.test(messageSrc),
  'crisis action would be hidden',
);
{
  // Simulate the conversation: pill clicked, so the next assistant reply must not
  // offer the same label again.
  const sadPill = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'i am sad', depth: 0 });
  const shownAgain = (userPrompt) => {
    const raw = sadPill;
    const used = !!raw?.prompt && userPrompt?.trim() === raw.prompt;
    return used ? undefined : raw;
  };
  check('pill was offered on the first reply', !!shownAgain('i feel sad'));
  check('pill is withdrawn after it is used', shownAgain(sadPill.prompt) === undefined);
}

// --- the pill continues this conversation -----------------------------------
{
  const pill = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'I am sad I got a 3/10 on my exam', depth: 0 });
  check('the pill names the exam the person mentioned', /exam/.test(pill.label), pill.label);
  check('the pill is not a generic "talk about it"', pill.label !== 'I want to talk about it', pill.label);
  check('the pill sends a message in the same bank', detectCategory(pill.prompt) === 'sad', detectCategory(pill.prompt));
  const generic = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'i am sad', depth: 0 });
  check('with no topic the pill falls back to the plain one', generic.label === 'I want to talk about it', generic.label);
}

// --- breathing card ---------------------------------------------------------
const breathSrc = read('src/components/BreathingCard.tsx');
check('the breathing disc is always drawn (colour is not motion)', /radial-gradient/.test(breathSrc) && !/!reduced && \(/.test(breathSrc));
check('scaling only happens when animation is allowed', /scale\(\$\{animate \? scale : 0\.92\}\)/.test(breathSrc));
check('reduced motion defaults to still', /motionOverride \?\? !prefersReduced/.test(breathSrc));
check('reduced-motion visitors can opt in', /Animate the circle/.test(breathSrc) && /setMotionOverride\(true\)/.test(breathSrc));
check('the old text-only fallback is gone', !/text-only guide/.test(breathSrc));
check('the count has its own fixed disc so it stays legible', /h-\[74px\]/.test(breathSrc) && /bg-surface\/70/.test(breathSrc));
check('the disc never shrinks below the count', /MIN_SCALE = 0\.62/.test(breathSrc) && /Math\.max\(current\.scale, MIN_SCALE\)/.test(breathSrc));
check('breathing has a pause control', /Pause size/.test(breathSrc) && /running \? 'Pause'/.test(breathSrc));
check('breathing is labelled for assistive tech', /aria-label="4-7-8 breathing exercise"/.test(breathSrc));

// The override must beat the global reduced-motion clamp, or it does nothing.
check('breath transition is driven by a CSS variable', /--breath-ms/.test(breathSrc) && /\.breath-move/.test(cssSrc));
check(
  'the opt-in transition overrides the reduced-motion clamp',
  /@media \(prefers-reduced-motion: reduce\) \{\s*\.breath-move \{\s*transition-duration: var\(--breath-ms, 4s\) !important;/.test(cssSrc),
  'no !important override for .breath-move',
);

// --- light-mode text contrast -----------------------------------------------
// --subtle carries real labels (chart ticks, timestamps, placeholders), so it
// must clear AA on every surface it sits on, not only on white.
{
  const light = cssSrc.slice(cssSrc.indexOf(':root'), cssSrc.indexOf('.dark'));
  const readVar = (name) => {
    const m = light.match(new RegExp(`--${name}:\\s*(\\d+) (\\d+) (\\d+);`));
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  };
  const channel = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const lum = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const subtle = readVar('subtle');
  const measured = ['canvas', 'surface', 'sidebar'].map((name) => [name, ratio(subtle, readVar(name))]);
  check(
    'light --subtle meets AA on every surface it sits on',
    measured.every(([, r]) => r >= 4.5),
    measured.map(([n, r]) => `${n} ${r.toFixed(2)}:1`).join(', '),
  );
  check(
    'light --subtle stays quieter than the body text',
    ratio(subtle, readVar('surface')) < ratio(readVar('ink'), readVar('surface')),
    'subtle must not read as a second ink',
  );
}

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="ui" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-ui.xml`, xml);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
