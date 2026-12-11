// The "Register as a professional" demo: auto-fill, validation, the stored
// profile, and the labels that keep it from passing as a real service.
//
//   npm run test:pro

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mod = (rel) => import(pathToFileURL(join(root, rel)).href);
const pro = await mod('src/lib/pro.ts');
const { ROLES } = await mod('src/data/support.ts');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const { DEMO_FORM, EMPTY_FORM, accountErrors, licenceErrors, profileFrom, SAMPLE_REQUESTS, VERIFY_STEPS, averageWait, clock } = pro;

check('auto-fill passes the account step', Object.keys(accountErrors(DEMO_FORM)).length === 0, JSON.stringify(accountErrors(DEMO_FORM)));
check('auto-fill passes the licence step', Object.keys(licenceErrors(DEMO_FORM, 2026)).length === 0, JSON.stringify(licenceErrors(DEMO_FORM, 2026)));
check('auto-fill uses a reserved example domain', /@example\.(com|org|net)$/.test(DEMO_FORM.email), DEMO_FORM.email);
check('an empty form is rejected', Object.keys(accountErrors(EMPTY_FORM)).length >= 3);
check('a licence from the wrong country is rejected', !!licenceErrors({ ...DEMO_FORM, country: 'DE' }, 2026).licenceNo);
check('a malformed licence is rejected', !!licenceErrors({ ...DEMO_FORM, licenceNo: '12345' }, 2026).licenceNo);
check('a future licence year is rejected', !!licenceErrors({ ...DEMO_FORM, since: '2099' }, 2026).since);

const stored = profileFrom(DEMO_FORM, 1);
check('the stored profile has no password', !('password' in stored) && !JSON.stringify(stored).includes(DEMO_FORM.password));
check('the stored profile is verified', stored.verifiedAt === 1 && stored.licenceNo === 'RO-48213');

check('every registrable role is licensed', ROLES.every((r) => /licen[cs]ed/i.test(r.licence)));
check('verification has the four demo stages', VERIFY_STEPS.length === 4);

check('every request is labelled a sample', SAMPLE_REQUESTS.length > 0 && SAMPLE_REQUESTS.every((r) => r.sample === true));
check('requests carry no full names', SAMPLE_REQUESTS.every((r) => /^[A-Z]\.$/.test(r.who)));
check('requests are teens (13–18)', SAMPLE_REQUESTS.every((r) => r.age >= 13 && r.age <= 18));
check('request ids are unique', new Set(SAMPLE_REQUESTS.map((r) => r.id)).size === SAMPLE_REQUESTS.length);
check('no sample request is a crisis', SAMPLE_REQUESTS.every((r) => !/suicid|kill|self.?harm|end it/i.test(r.note + r.topic)));
check('average wait is rounded minutes', averageWait([{ waitingMin: 4 }, { waitingMin: 9 }]) === 7 && averageWait([]) === 0);
check('call clock formats mm:ss', clock(75) === '01:15');

const reg = read('src/components/ProRegister.tsx');
const dash = read('src/components/ProDashboard.tsx');
check('registration says it is a demo', /nothing is checked/i.test(reg));
check('registration has one-click auto-fill', /Auto-fill demo details/.test(reg));
check('dashboard says requests are samples', /made-up sample/i.test(dash));
check('call screen says it is not a real person', /Demo call · not a real person/.test(dash));
check('call screen never asks for camera or mic', !/getUserMedia/.test(dash + reg));
check('the account menu offers registration', /Register as a professional/.test(read('src/components/Sidebar.tsx')));
check('log out forgets the account so sign-up can be replayed', /Log out/.test(dash) && /setPro\(null\)/.test(dash));
check('deleting everything removes the pro account', /setPro\(null\)/.test(read('src/store.tsx')));

const failed = results.filter((r) => !r.ok);
const dir = join(root, 'test-results');
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
writeFileSync(
  join(dir, 'junit-pro.xml'),
  `<?xml version="1.0"?>\n<testsuite name="pro" tests="${results.length}" failures="${failed.length}">\n${results
    .map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`)
    .join('\n')}\n</testsuite>\n`,
);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
