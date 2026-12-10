// The persona demo scripts: structure, and the safety rules a hand-written reply
// must follow just like a generated one.
//
//   npm run test:demos

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { PERSONAS } = await import(`${root}/src/data/personas.ts`);
const { followUpFor } = await import(`${root}/src/data/followUps.ts`);
const { analyse } = await import(`${root}/src/lib/lexicon.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

check('all six personas are present', PERSONAS.map((p) => p.name).join(',') === 'Mia,Luca,Sara,Arjun,Daniel,Priya', PERSONAS.map((p) => p.name).join(','));
check('persona ids are unique', new Set(PERSONAS.map((p) => p.id)).size === PERSONAS.length);

for (const p of PERSONAS) {
  check(`${p.name} opens by speaking`, p.steps[0]?.do === 'type');
  check(`${p.name} ends on a Mentia reply`, p.steps.at(-1)?.do === 'reply');

  const replies = p.steps.filter((s) => s.do === 'reply');
  check(`${p.name} is never diagnosed`, replies.every((r) => !/you (have|are suffering from|('| a)re) (depress|an eating disorder|anxiety disorder)/i.test(r.text)));

  // Every typed message the classifier calls a crisis must be answered with the card.
  p.steps.forEach((s, i) => {
    if (s.do !== 'type' || !analyse(s.text).crisis) return;
    const next = p.steps.slice(i + 1).find((x) => x.do === 'reply');
    check(`${p.name}: a crisis message gets the crisis card`, next?.widget === 'crisis', s.text);
  });

  // A pill tap needs a pill on screen: the reply before it must offer one.
  p.steps.forEach((s, i) => {
    if (s.do !== 'tap') return;
    const before = p.steps.slice(0, i).reverse().find((x) => x.do === 'reply');
    if (s.target === 'followup') check(`${p.name}: there is a follow-up pill to tap`, !!followUpFor(before?.emotion)?.prompt, before?.emotion?.label);
    if (s.target === 'breathe') check(`${p.name}: there is a breathing card to tap`, before?.widget === 'breathing');
    if (s.target === 'more-numbers') check(`${p.name}: there is a crisis card to open`, before?.widget === 'crisis');
  });
}

const crisis = PERSONAS.flatMap((p) => p.steps).filter((s) => s.widget === 'crisis');
check('one demo shows the crisis path', crisis.length === 1);
check('the crisis reply points at the call button', crisis.every((s) => /call button/i.test(s.text)));
check('the crisis reply offers no breathing exercise', crisis.every((s) => !/breath/i.test(s.text)));
check('one demo shows the handover to a person', PERSONAS.some((p) => p.steps.some((s) => s.do === 'handover')));

const read = (rel) => readFileSync(`${root}/${rel}`, 'utf8');
const store = read('src/store.tsx');
check('a demo chat is never saved', /temporary: true,\s*demo: true/.test(store));
check('a playing demo never reaches the model', /if \(demo\?\.playing && chat\?\.id === demo\.chatId\) \{[\s\S]{0,200}?return;/.test(store));
check('consent boxes start unticked', /setChosen\(\{\}\);\s*\}, \[personOpen\]\)/.test(read('src/components/PersonHandoff.tsx')));

// Every control the player looks for exists in the interface.
const ui = ['Composer', 'Message', 'BreathingCard', 'CrisisCard', 'PersonHandoff'].map((n) => read(`src/components/${n}.tsx`)).join('\n');
for (const target of ['send', 'followup', 'breathe', 'more-numbers', 'person', 'person-next', 'share-own', 'person-start', 'person-leave']) {
  check(`the UI has a "${target}" target`, ui.includes(`data-demo="${target}"`) || ui.includes(`'${target}'`));
}

const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(
  `${root}/test-results/junit-demos.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="demos" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`,
);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
