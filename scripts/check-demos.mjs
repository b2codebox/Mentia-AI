// The persona demo scripts: structure, and the safety rules a hand-written reply
// must follow just like a generated one.
//
//   npm run test:demos

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { PERSONAS } = await import(`${root}/src/data/personas.ts`);
const { followUpFor, handoffFor } = await import(`${root}/src/data/followUps.ts`);
const { analyse } = await import(`${root}/src/lib/lexicon.ts`);
const { ROLES, SUPPORT } = await import(`${root}/src/data/support.ts`);
const { guessRegion, lookupRegion, resolveRegion } = await import(`${root}/src/lib/region.ts`);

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
  const [opening, chatReply, move] = p.steps;
  check(`${p.name}: Chat answers first, then moves to Mentia AI`, chatReply?.do === 'reply' && !chatReply.widget && move?.do === 'to-mentia');
  check(`${p.name}: the opening message really gets the Mentia offer`, !!handoffFor(analyse(opening.text).family), opening.text);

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
check('a demo starts in Chat', /title: `Demo: \$\{persona\.name\}`,\s*mode: 'chat'/.test(store));
check('the demo follows the person into Mentia AI', /temporary: true, demo: true[\s\S]{0,300}?chatId: chat\.id/.test(store));
check('consent boxes start unticked', /setChosen\(\{\}\);\s*\}, \[personOpen\]\)/.test(read('src/components/PersonHandoff.tsx')));

// Every control the player looks for exists in the interface.
const ui = ['Composer', 'Message', 'BreathingCard', 'CrisisCard', 'PersonHandoff'].map((n) => read(`src/components/${n}.tsx`)).join('\n');
for (const target of ['send', 'to-mentia', 'followup', 'breathe', 'more-numbers', 'person', 'person-next', 'share-own', 'person-start', 'person-leave']) {
  check(`the UI has a "${target}" target`, ui.includes(`data-demo="${target}"`) || ui.includes(`'${target}'`));
}

// --- only licensed people, and honest links -------------------------------
check('every role states a licence', ROLES.every((r) => /licensed/i.test(r.licence)), ROLES.map((r) => r.licence).join(' | '));
check('no volunteer is offered', !/volunteer/i.test(JSON.stringify(ROLES) + read('src/components/PersonHandoff.tsx')));
check(
  'each handover picks a real role',
  PERSONAS.flatMap((p) => p.steps).filter((s) => s.do === 'handover').every((s) => ROLES.some((r) => r.id === s.role)),
);
for (const [code, c] of Object.entries(SUPPORT)) {
  check(`${code} has a service, a licence check and a helpline`, c.services.length && c.register.url && c.helplines.length);
  check(`${code} links are https`, [...c.services, c.register].every((s) => s.url.startsWith('https://')));
  check(`${code} services say who they accept`, c.services.every((s) => /\d\d/.test(s.ages)));
}
check('outside links send no referrer', /referrerPolicy="no-referrer"/.test(read('src/components/FindHelp.tsx')));
check('services are not presented as partners', /not partners/.test(read('src/components/FindHelp.tsx')));

// --- region: picked beats detected, and a failed lookup is harmless --------
const answer = (country) => async () => ({ ok: true, json: async () => ({ country }) });
check('a Romanian IP gives Romania', (await lookupRegion(answer('RO'))) === 'RO');
check('a German IP gives Germany', (await lookupRegion(answer('DE'))) === 'DE');
check('any other IP gives the international list', (await lookupRegion(answer('FR'))) === 'OTHER');
check('a failed lookup returns nothing', (await lookupRegion(async () => { throw new Error('offline'); })) === null);
check('a malformed answer returns nothing', (await lookupRegion(answer(undefined))) === null);
check('the picked region beats the detected one', resolveRegion('DE', 'RO') === 'DE' && resolveRegion('auto', 'RO') === 'RO');
check('the time zone is the fallback', guessRegion('Europe/Bucharest', 'en-US') === 'RO' && guessRegion('Asia/Tokyo', 'ja') === 'OTHER');
check('a picked region means no IP lookup', /if \(settings\.region !== 'auto'[^\n]*return;[\s\S]{0,100}?lookupRegion\(\)/.test(store));
check('settings say where the IP address goes', /api\.country\.is/.test(read('src/components/SettingsModal.tsx')));
check(
  'a role chosen on a card is not asked for again',
  /setStep\(personRole \? 'consent' : 'choose'\)/.test(read('src/components/PersonHandoff.tsx')),
);

// --- video call: offered by some, and only a picture of one -----------------
const preview = read('src/components/VideoCallPreview.tsx');
check('some roles offer video and some do not', ROLES.some((r) => r.video) && ROLES.some((r) => !r.video));
const handoffSrc = read('src/components/PersonHandoff.tsx');
check('video is locked for a role that does not take it', /disabled=\{on && !person\.video\}/.test(handoffSrc) && /disabled=\{!person\.video\}/.test(handoffSrc));
check('a locked role can never end up in a call', /const video = wantsVideo && person\.video;/.test(handoffSrc));
check('the call never touches the camera or microphone', !/getUserMedia|mediaDevices|RTCPeerConnection/.test(preview));
check('the call says it is a prototype', /Prototype call/.test(preview) && /camera and microphone are not used/.test(preview));

// --- plans: the team's prices, and crisis help is never sold ----------------
const config = read('src/config.ts');
check('Plus is 20 a month and 5 for students', /id: 'plus',[\s\S]{0,60}?price: 20,\s*studentPrice: 5,/.test(config));
check('Pro is 100 a month', /id: 'pro',[\s\S]{0,60}?price: 100,/.test(config));
check('crisis help is free on every plan', /crisis help are free on every plan/.test(read('src/components/PlansModal.tsx')));
check('choosing a plan says nothing is charged', /no payment is taken/.test(read('src/components/PlansModal.tsx')));

check('the call clip is in the project', existsSync(`${root}/public/video/consultation.mp4`) && /video\/consultation\.mp4/.test(preview));
check('the clip is labelled as a recording', /Pre-recorded example · not a live person/.test(preview));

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
