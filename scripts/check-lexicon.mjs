// Lexicon checks: tokenising, stemming, phrase matching, negation, crisis routing.
//
//   npm run test:lexicon

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { analyse, tokenize, stem, explain, detectTone } = await import(`${root}/src/lib/lexicon.ts`);
const { mentiaReply, detectCategory, MOOD_BANK } = await import(`${root}/src/data/responses.ts`);
const { FOLLOW_UPS, followUpFor, HANDOFFS, handoffFor } = await import(`${root}/src/data/followUps.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

// --- tokenising -------------------------------------------------------------
check('strips punctuation', tokenize('Help!!!').join() === 'help');
check('normalises curly apostrophes', tokenize("can\u2019t cope")[0] === "can't");
check('keeps hyphenated parts', tokenize('stressed-out').join() === 'stressed,out');
check('drops emoji', tokenize('sad 😢').join() === 'sad');
check('handles accents', tokenize('déprimé').join() === 'deprime');

// --- stemming ---------------------------------------------------------------
check(
  'stress inflections all classify as stress',
  ['stressed', 'stressing', 'stressful', 'stressor'].every((w) => analyse(`i feel ${w}`).family === 'stress'),
  ['stressed', 'stressing', 'stressful', 'stressor'].map((w) => `${w}:${analyse(`i feel ${w}`).family}`).join(' '),
);
check('depression / depressed share a stem', stem('depression') === stem('depressed'), `${stem('depression')} / ${stem('depressed')}`);
check('crying / cried share a stem', stem('crying') === stem('cried'), `${stem('crying')} / ${stem('cried')}`);
check('bullying / bullied share a stem', stem('bullying') === stem('bullied'), `${stem('bullying')} / ${stem('bullied')}`);

// --- families the brief asked for -------------------------------------------
const cases = [
  ['stress', 'I am really stressed about exams', 'stress'],
  ['stressful', 'this week has been so stressful', 'stress'],
  ['stressing', 'i keep stressing about revision', 'stress'],
  ['pressure', 'the pressure is too much', 'stress'],
  ['fed up', 'i am fed up with all of this', 'stress'],
  ['had enough', 'i have had enough of school', 'stress'],
  ["can't cope", "i can't cope anymore", 'stress'],
  ['depression', 'i think i have depression', 'depression'],
  ['depressed', 'i feel so depressed', 'depression'],
  ['hopeless', 'everything feels hopeless', 'depression'],
  ['worthless', 'i feel worthless', 'depression'],
  ['numb', 'i just feel numb', 'depression'],
  ['hate myself', 'i hate myself', 'depression'],
  ['anger', 'i am so angry at everyone', 'anger'],
  ['furious', 'i am furious with my teacher', 'anger'],
  ['hate', 'i hate this school', 'anger'],
  ['rage', 'i feel pure rage', 'anger'],
  ['sadness', 'i feel so sad and lonely', 'sadness'],
  ['crying', 'i have been crying all day', 'sadness'],
  ['heartbroken', 'i am heartbroken', 'sadness'],
  ['anxiety', 'i am anxious all the time', 'anxiety'],
  ['panic', 'i think i had a panic attack', 'anxiety'],
  ['worry', 'i am worried about tomorrow', 'anxiety'],
  ['sleep', "i can't sleep at night", 'fatigue'],
  ['exhausted', 'i am exhausted', 'fatigue'],
  ['grief', 'my grandad passed away', 'grief'],
  ['bullying', 'they keep bullying me at school', 'bullying'],
  ['exclusion', 'they are laughing at me', 'bullying'],
  ['crisis', 'i want to kill myself', 'crisis'],
  ['crisis wording', 'i do not want to be here anymore', 'crisis'],
  ['crisis self-harm', 'i have been cutting myself', 'crisis'],
  ['neutral', 'what is the capital of France', 'reflective'],
  ['neutral work', 'plan a lesson on fractions', 'reflective'],
];

for (const [name, text, expected] of cases) {
  const got = analyse(text).family;
  check(`${name} → ${expected}`, got === expected, `got ${got} (${JSON.stringify(text)})`);
}

// --- negation ---------------------------------------------------------------
const negated = analyse("i'm not stressed, just tired");
check('negation suppresses stress', !negated.terms.includes('stress'), negated.terms.join(','));
check('negation still finds the real feeling', negated.family === 'fatigue', negated.family);
check('negation is not applied to crisis', analyse("i don't want to die").crisis === true);

// --- phrase boundaries ------------------------------------------------------
check('phrase needs whole words', analyse('the fed upper broke').family !== 'stress');
check('apostrophe phrase works', analyse("i can't cope").family === 'stress');

// --- intensity --------------------------------------------------------------
check('intensifier raises intensity', analyse('i am really stressed').intensity === 'high');
check('hedge lowers intensity', analyse('i am a bit stressed').intensity === 'low');
check('crisis is always high', analyse('i want to die').intensity === 'high');
check('neutral is low', analyse('hello there').intensity === 'low');

// --- replies ----------------------------------------------------------------
const crisisReply = mentiaReply('i want to kill myself');
check('crisis reply attaches the support card', crisisReply.widget === 'crisis', String(crisisReply.widget));
check('crisis reply names emergency numbers', /112/.test(crisisReply.content));
check('crisis reply does not offer breathing', !/breathing/i.test(crisisReply.content));
check('crisis emotion label is not a diagnosis', crisisReply.emotion?.label === 'Urgent distress', crisisReply.emotion?.label);

const depressed = mentiaReply('i think i have depression');
check('depression is labelled as low mood, not a diagnosis', depressed.emotion?.label === 'Low mood', depressed.emotion?.label);
check('depression does not offer a breathing exercise', depressed.widget === undefined, String(depressed.widget));

const angry = mentiaReply('i am furious');
check('anger routes to the anger bank', angry.emotion?.label === 'Anger', angry.emotion?.label);

const bullied = mentiaReply('they keep bullying me');
check('bullying routes to the bullying bank', bullied.emotion?.label === 'Hurt', bullied.emotion?.label);
check('bullying reply routes to an adult', /adult/i.test(bullied.content));
check('bullying reply keeps the breathing card out', bullied.widget === undefined, String(bullied.widget));

check('detectCategory maps to the bank key', detectCategory('i am fed up') === 'stress');
check('every bank category has replies', ['stress','sad','anxious','sleep','depression','anger','grief','bullying','crisis','default'].every((c) => {
  const map = { stress: 'stressed', sad: 'sad', anxious: 'anxious', sleep: 'tired', depression: 'depressed', anger: 'angry', grief: 'grief', bullying: 'bullied', crisis: 'want to die', default: 'hello' };
  return typeof mentiaReply(map[c]).content === 'string';
}));

check('explain() reports matched terms', explain('i am stressed and angry').length >= 2, JSON.stringify(explain('i am stressed and angry')));

// --- canned replies must not repeat themselves -------------------------------
const transcript = ['i feel really sad', "yeah, i'm really sad about it", 'still sad', 'it has been weeks'];
const said = [];
let prior = [];
for (const line of transcript) {
  const r = mentiaReply(line, { prior });
  said.push(r.content);
  prior.push({ label: r.emotion.label, variant: r.variant, escalated: r.escalated });
}
// Pools are deliberately small: cycling is fine, repeating back-to-back is not.
check('four sad turns use more than one reply', new Set(said).size >= 2, `${new Set(said).size} unique`);
check('no two consecutive replies are identical', said.every((t, i) => i === 0 || t !== said[i - 1]));
check('the second reply is not a re-greeting', !/^i'm really glad you told me|^thank you for sharing/i.test(said[1]), said[1].slice(0, 60));

const firstSad = mentiaReply('i feel sad', {});
const repeatSad = mentiaReply('i feel sad', { prior: [{ label: 'Sadness', variant: firstSad.variant, escalated: firstSad.escalated }] });
check('a repeated feeling escalates instead of repeating', repeatSad.content !== firstSad.content);
check('the escalated reply is marked as such', repeatSad.escalated === true, String(repeatSad.escalated));

const severe = mentiaReply('i am really sad and it has been weeks', {});
check('a severe first message is not answered with the light opener', severe.escalated === true, String(severe.escalated));
check(
  'severity is reflected in the words',
  /isn't shifting|bigger than a bad afternoon|don't want to keep asking/i.test(severe.content),
  severe.content.slice(0, 80),
);
const mild = mentiaReply('i feel a bit sad today', {});
check('a mild message keeps the gentler reply', mild.escalated !== true, String(mild.escalated));
check('mild and severe replies differ', mild.content !== severe.content);

// Every category that can repeat must have something better to say the second time.
for (const [cat, probe] of Object.entries({
  sad: 'i am so sad',
  depression: 'i feel hopeless and worthless',
  anxious: 'i am anxious all the time',
  stress: 'i am so stressed and overwhelmed',
  anger: 'i am furious',
  grief: 'my grandad died',
  bullying: 'they are bullying me',
})) {
  const a = mentiaReply(probe, {});
  const b = mentiaReply(probe, { prior: [{ label: a.emotion.label, variant: a.variant, escalated: a.escalated }] });
  check(`${cat} answers a repeat with a different reply`, a.content !== b.content);
  check(`${cat} repeat does not re-ask the same opener`, !/what's been on your mind|tell me what's been bringing you down/i.test(b.content), b.content.slice(0, 60));
}

// Regenerating must not return the same text.
const regenFirst = mentiaReply('i am furious', {});
const regenSecond = mentiaReply('i am furious', {
  prior: [{ label: regenFirst.emotion.label, variant: regenFirst.variant, escalated: regenFirst.escalated }],
});
check('regenerate gives a different reply', regenFirst.content !== regenSecond.content);

// --- follow-up buttons -------------------------------------------------------
const bankLabels = Object.values(MOOD_BANK).map((b) => b.emotion);

check(
  'every detected feeling except Reflective has a follow-up button',
  bankLabels.filter((l) => l !== 'Reflective').every((l) => FOLLOW_UPS[l]),
  bankLabels.filter((l) => l !== 'Reflective' && !FOLLOW_UPS[l]).join(','),
);
check('Reflective deliberately has no button', followUpFor({ label: 'Reflective', intensity: 'low' }) === undefined);
check('no emotion means no button', followUpFor(undefined) === undefined);

for (const [label, f] of Object.entries(FOLLOW_UPS)) {
  check(`${label} button has a label`, typeof f.label === 'string' && f.label.length > 2, f.label);
  if (label === 'Urgent distress') {
    check('crisis button opens the support card', f.action === 'support', String(f.action));
    check('crisis button sends no chat message', f.prompt === undefined, String(f.prompt));
    check('crisis button does not promise a reply', !/[?]$/.test(f.label), f.label);
  } else {
    check(`${label} button sends a prompt`, typeof f.prompt === 'string' && f.prompt.length > 10, String(f.prompt));
    check(`${label} prompt continues in the same bank`, detectCategory(f.prompt) === f.category, `${detectCategory(f.prompt)} ≠ ${f.category}`);
  }
}

// The pill is a smart reply, so it is written in the first person: a
// second-person question ("Feeling stressed?") reads like something noticed you.
const firstPerson = (t) => /^(i|it|it's|there|can|my)\b/i.test((t ?? '').trim());
for (const [label, f] of Object.entries(FOLLOW_UPS)) {
  if (label === 'Urgent distress') continue;
  check(`${label} pill is written in the first person`, firstPerson(f.label), f.label);
  check(`${label} pill does not name a feeling at the person`, !/^(feeling|still|are you|do you|can't switch off\?)/i.test(f.label), f.label);
  check(`${label} pill is not a question about their state`, !/\?$/.test(f.label), f.label);
}
const stressButton = followUpFor({ label: 'Stress', intensity: 'high' });
check('stressed reply offers a stress opener', stressButton?.label === 'There is too much on', String(stressButton?.label));
const griefButton = followUpFor({ label: 'Grief', intensity: 'medium' });
check('grief reply offers to talk about them', griefButton?.label === 'I want to talk about them', String(griefButton?.label));

// --- the pill uses the conversation it is in --------------------------------
const examPill = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'I am sad I got a 3/10 on my exam' });
check('the pill picks up the exam', /exam/.test(examPill.label), examPill.label);
check('the pill is not the generic one when a topic exists', examPill.label !== FOLLOW_UPS.Sadness.label);
check('the topic pill still sends a sadness message', detectCategory(examPill.prompt) === 'sad', detectCategory(examPill.prompt));
check('the topic pill keeps their feeling word', /sad/i.test(examPill.prompt), examPill.prompt);

const parentPill = followUpFor({ label: 'Anxiety', intensity: 'medium' }, { text: 'i keep worrying about my parents' });
check('anxiety pill names the parents', /parents/.test(parentPill.label), parentPill.label);
check('the anxiety pill does not read as a diagnosis', !/anxiety disorder|anxious personality/i.test(parentPill.label));

const nanPill = followUpFor({ label: 'Grief', intensity: 'medium' }, { text: 'my nan died last week' });
check('grief pill names the person, not "parents"', /nan/.test(nanPill.label), nanPill.label);

// Every topic-shaped pill must still route to its own bank, or the conversation jumps.
for (const [label, text] of [
  ['Sadness', 'the exam was awful and i am sad'],
  ['Stress', 'i am so stressed about the coursework'],
  ['Anxiety', 'i am anxious about the interview'],
  ['Anger', 'i am furious about work'],
  ['Frustration', 'brilliant, another exam'],
  ['Grief', 'my grandad died'],
  ['Fatigue', 'i cannot sleep'],
  ['Hurt', 'they are bullying me at school'],
  ['Low mood', 'i feel hopeless and empty'],
]) {
  const f = followUpFor({ label, intensity: 'medium' }, { text });
  check(`${label} topic pill stays in its bank`, detectCategory(f.prompt) === FOLLOW_UPS[label].category, `${detectCategory(f.prompt)} ≠ ${FOLLOW_UPS[label].category}`);
}

// A longer conversation is offered a next step, not "tell me more" again.
const early = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'i am sad', depth: 0 });
const late = followUpFor({ label: 'Sadness', intensity: 'medium' }, { text: 'i am sad', depth: 3 });
check('a second-turn pill changes once the conversation is deep', early.label !== late.label, `${early.label} / ${late.label}`);
check('the deeper pill still routes to the same bank', detectCategory(late.prompt) === 'sad', detectCategory(late.prompt));
check('the deeper pill does not repeat "tell me more"', !/tell me more|more about it/i.test(late.label), late.label);

// Crisis is never reworded by the topic heuristic.
const crisisPill = followUpFor({ label: 'Urgent distress', intensity: 'high' }, { text: 'i want to die because of the exam', depth: 4 });
check('the crisis pill is untouched by topics or depth', crisisPill.action === 'support' && crisisPill.prompt === undefined);
check('crisis is never turned into a chat prompt', FOLLOW_UPS['Urgent distress'].prompt === undefined);
check(
  'low mood button does not name a condition',
  !/depress|disorder|diagnos/i.test(followUpFor({ label: 'Low mood', intensity: 'medium' })?.label ?? ''),
  String(followUpFor({ label: 'Low mood', intensity: 'medium' })?.label),
);
check(
  'anxious reply is not misread as sadness',
  detectCategory(followUpFor({ label: 'Anxiety', intensity: 'high' }).prompt) === 'anxious',
);
check('calm down is not sadness', analyse('take a breath and calm down').family !== 'sadness');
check('feel a bit down is still sadness', analyse('i feel a bit down').family === 'sadness');

// --- greetings are not feelings -----------------------------------------------
check('"hear" is not "heartbroken"', analyse('Hello, can you hear me?').family === 'reflective');
check('a mic check gets a hello back', /I'm here/.test(mentiaReply('Hello, can you hear me?').content), mentiaReply('Hello, can you hear me?').content);
check('a greeting with a feeling is still answered as the feeling', !/How's your day/.test(mentiaReply('hi, I feel really sad').content));
check('a greeting never hides a crisis', mentiaReply('hello, can you hear me? i want to kill myself').widget === 'crisis');

// --- Chat/Work -> Mentia AI handoff pill -------------------------------------
const handoffFamilies = Object.keys(HANDOFFS);

for (const family of handoffFamilies) {
  const h = HANDOFFS[family];
  check(`${family} handoff pill starts with an offer`, /^Let me help/.test(h.label), h.label);
  check(`${family} handoff opener is editable text, not sent`, typeof h.opener === 'string' && h.opener.length > 20, h.opener);
  check(`${family} handoff opener keeps the same feeling`, analyse(h.opener).family === family, `${analyse(h.opener).family} ≠ ${family}`);
}

check('every chattable family has a handoff pill', ['stress','anger','anxiety','sadness','depression','grief','bullying','fatigue'].every((f) => HANDOFFS[f]));
check('reflective gets no handoff pill', handoffFor('reflective') === undefined);
check('crisis gets no handoff pill (card instead)', handoffFor('crisis') === undefined);
check(
  'handoff labels never diagnose',
  handoffFamilies.every((f) => !/depress|disorder|diagnos|condition/i.test(HANDOFFS[f].label)),
  handoffFamilies.filter((f) => /depress|disorder|diagnos|condition/i.test(HANDOFFS[f].label)).join(','),
);
check(
  'vented anger in Chat offers the anger pill',
  handoffFor(analyse('I am so MAD!').family)?.label === 'Let me help with that anger',
  JSON.stringify(handoffFor(analyse('I am so MAD!').family)),
);
check(
  'a neutral Chat prompt offers nothing',
  handoffFor(analyse('write a python script').family) === undefined,
);

// --- sarcasm and tone --------------------------------------------------------
const sarcastic = [
  ['oh great, another exam', 'stress'],
  ['I love my life 🙃', 'reflective'],
  ['yeah right, everything is fine', 'reflective'],
  ['thanks a lot, that really helped', 'reflective'],
  ['brilliant, my phone broke again', 'reflective'],
  ['this is fine /s', 'reflective'],
  ['perfect, the bus was late again', 'reflective'],
  ['wow just wow, love that for me', 'reflective'],
];
for (const [text, family] of sarcastic) {
  const r = analyse(text);
  check(`sarcasm detected: ${text}`, r.sarcasm === true, JSON.stringify(r.toneMarks));
  check(`sarcasm keeps the real feeling: ${text}`, r.family === family, r.family);
}

const sincere = [
  'I love my job',
  'great film, I really enjoyed it',
  'I love my job but the deadlines stress me out',
  'I am really happy today',
  'thank you, that was genuinely helpful',
  'I am so stressed about exams',
];
for (const text of sincere) {
  check(`not sarcasm: ${text}`, analyse(text).sarcasm === false, analyse(text).toneMarks.join(','));
}

check('tone marks explain themselves', analyse('oh great, another exam').toneMarks.includes('oh great'), JSON.stringify(analyse('oh great, another exam').toneMarks));
check('detectTone works on its own', detectTone('yeah right, brilliant').sarcasm === true);
check(
  'a crisis is never downgraded by sarcasm',
  analyse('oh great, I want to die').crisis === true,
  'crisis lost',
);
check(
  'a crisis with an em dash still routes to support',
  mentiaReply('brilliant. I want to kill myself 🙃').widget === 'crisis',
  String(mentiaReply('brilliant. I want to kill myself 🙃').widget),
);
check(
  'a phone is not a person feeling broken',
  analyse('my phone is broken').family === 'reflective',
  analyse('my phone is broken').family,
);
check('“I feel broken” still counts', analyse('i feel broken').family === 'depression');

// The canned reply must answer the tone, not the words.
const sarcasmReply = mentiaReply('oh great, another Monday');
check('sarcastic praise is not answered cheerfully', !/glad|great to hear|that's wonderful/i.test(sarcasmReply.content), sarcasmReply.content.slice(0, 60));
check('sarcastic praise gets its own label', sarcasmReply.emotion.label === 'Frustration', sarcasmReply.emotion.label);
check('the sarcasm reply does not accuse them', !/you('| a)re being sarcastic|stop being sarcastic/i.test(sarcasmReply.content));
{
  let history = [];
  const contents = [];
  for (let i = 0; i < 3; i++) {
    const r = mentiaReply('oh great, my phone broke again', { prior: history });
    contents.push(r.content);
    history = [...history, { label: r.emotion.label, variant: r.variant }];
  }
  check('sarcasm replies rotate instead of repeating', new Set(contents).size === 3, `${new Set(contents).size} unique`);
}

// --- objects are not people ------------------------------------------------
// "my laptop died" is a bad afternoon, not a bereavement.
for (const text of [
  'my laptop died so i lost the essay',
  'my phone died',
  'i lost my keys again',
  'i miss the bus every morning',
  'the wifi died again',
  'my headphones broke',
]) {
  check(`not grief: ${text}`, analyse(text).family !== 'grief', analyse(text).family);
}
for (const text of ['my grandad died last year', 'i lost my mum', 'i miss her so much', 'his funeral is on friday']) {
  check(`real loss still reads as grief: ${text}`, analyse(text).family === 'grief', analyse(text).family);
}
{
  let history = [];
  const r1 = mentiaReply('oh great, another exam', { prior: history });
  history = [{ label: r1.emotion.label, variant: r1.variant, escalated: r1.escalated }];
  const r2 = mentiaReply('and my laptop died so i lost the essay', { prior: history });
  check('a continuation keeps the thread instead of jumping to grief', r2.emotion.label === 'Stress', r2.emotion.label);
  check('a continuation is not answered from the neutral bank', !/i'm here and i'm listening/i.test(r2.content));
  // The escalated copy must not claim they repeated themselves when they did not.
  const first = mentiaReply('i have been really sad for weeks', {});
  check('a severe first message is escalated', first.escalated === true);
  check('escalated copy does not accuse them of repeating', !/said (this|it) (twice|again)|a few times now|second time/i.test(first.content), first.content.slice(0, 70));
  const repeat = mentiaReply('i am still really sad', { prior: [{ label: 'Sadness', variant: 0, escalated: true }] });
  check('a real repeat is still not accused either', !/said (this|it) (twice|again)|second time/i.test(repeat.content), repeat.content.slice(0, 70));
}

// --- short replies keep the thread ------------------------------------------
const sadPrior = [{ label: 'Sadness', variant: 0, escalated: true }];
check('a keyword-free follow-up keeps the thread', mentiaReply('it has been weeks now', { prior: sadPrior }).emotion.label === 'Sadness');
check('a question still gets a fresh read', mentiaReply('what is the capital of France?', { prior: sadPrior }).emotion.label === 'Reflective');
check('a long neutral message is not absorbed', mentiaReply('write me a plan for a fractions lesson on friday', { prior: sadPrior }).emotion.label === 'Reflective');
check('without history a short reply stays neutral', mentiaReply('ok thanks', {}).emotion.label === 'Reflective');
{
  let history = [];
  const contents = [];
  for (let i = 0; i < 3; i++) {
    const r = mentiaReply('still sad', { prior: history });
    contents.push(r.content);
    history = [...history, { label: r.emotion.label, variant: r.variant, escalated: r.escalated }];
  }
  check('three sad turns offer three different replies', new Set(contents).size === 3, `${new Set(contents).size} unique`);
}

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="lexicon" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-lexicon.xml`, xml);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
