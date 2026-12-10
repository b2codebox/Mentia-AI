// Email reminder opt-in checks: address validation, the three opt-in states,
// and that a withdrawal leaves nothing to send to.
//
//   npm run test:notify

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { isValidEmail, emailProblem, normaliseEmail, reminderState, describeActive, DEFAULT_REMINDERS } =
  await import(`${root}/src/lib/notify.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const schedule = (daily, weekly) => ({
  daily: { on: daily, time: '20:00' },
  weekly: { on: weekly, time: '18:00', day: 0 },
});
const optedIn = (over = {}) => ({ ...DEFAULT_REMINDERS, on: true, email: 'alex@school.org', ...over });

// --- address validation -----------------------------------------------------
check('accepts an ordinary address', isValidEmail('alex@school.org'));
check('accepts a subdomain', isValidEmail('a.b+c@mail.school.org.uk'));
check('accepts a local domain with a dot', isValidEmail('teacher@school.internal'));
check('rejects an empty address', !isValidEmail(''));
check('rejects whitespace inside', !isValidEmail('alex @school.org'));
check('rejects a missing domain dot', !isValidEmail('alex@school'));
check('rejects two @ signs', !isValidEmail('a@b@school.org'));
check('rejects a trailing dot', !isValidEmail('alex@school.org.'));
check('rejects a leading @', !isValidEmail('@school.org'));
check('absurdly long addresses are refused', !isValidEmail(`${'a'.repeat(250)}@school.org`));

check('empty field shows no error before touching it', emailProblem('') === null);
check('a missing @ gets a specific hint', /after the @/.test(emailProblem('alex') ?? ''));
check('spaces get their own message', /spaces/.test(emailProblem('alex @school.org') ?? ''));
check('a complete address has no problem', emailProblem('alex@school.org') === null);
check('a broken tail still warns', emailProblem('alex@school.') !== null);

check('domain is lower-cased', normaliseEmail('Alex@School.ORG') === 'Alex@school.org');
check('local part keeps its case', normaliseEmail('Alex@School.ORG').startsWith('Alex@'));
check('surrounding spaces are trimmed', normaliseEmail('  alex@school.org  ') === 'alex@school.org');
check('a string without @ is left alone', normaliseEmail('alex') === 'alex');

// --- states -----------------------------------------------------------------
check('default is off and remembers nothing', reminderState(DEFAULT_REMINDERS, schedule(true, true)).status === 'off');
check('off means no address is expected', DEFAULT_REMINDERS.email === '');

check('opted in with a valid address is ready', reminderState(optedIn(), schedule(true, true)).status === 'ready');
check(
  'opted in with a half-typed address needs one',
  reminderState(optedIn({ email: 'alex@' }), schedule(true, true)).status === 'needs-email',
);
check(
  'a valid address with the switch off is still off',
  reminderState(optedIn({ on: false }), schedule(true, true)).status === 'off',
);

// --- which reminders --------------------------------------------------------
check('both reminders count when both are on', reminderState(optedIn(), schedule(true, true)).active.length === 2);
check('a disabled schedule is not emailed', !reminderState(optedIn(), schedule(false, true)).active.includes('daily'));
check(
  'an unticked reminder is not emailed',
  !reminderState(optedIn({ weekly: false }), schedule(true, true)).active.includes('weekly'),
);
check('everything off leaves no reminders', reminderState(optedIn(), schedule(false, false)).active.length === 0);
check('a schedule with nothing on is flagged', reminderState(optedIn(), schedule(false, false)).hasSchedule === false);

check('two reminders read as a pair', describeActive(['daily', 'weekly']) === 'the daily check-in and the weekly check-up');
check('one reminder is named alone', describeActive(['weekly']) === 'the weekly check-up');
check('none is said plainly', describeActive([]) === 'no reminders');

// --- the copy in the UI stays honest ---------------------------------------
const view = (await import('node:fs')).readFileSync(`${root}/src/components/EmailReminders.tsx`, 'utf8');
const scheduled = (await import('node:fs')).readFileSync(`${root}/src/components/ScheduledView.tsx`, 'utf8');

check('the old "nothing is sent by email" line is gone', !/nothing is sent by email/.test(scheduled));
check('the card says delivery needs a server', /no mail server/i.test(view));
check('the card says where the address is stored', /on this device only/i.test(view));
check('withdrawing is offered', /Withdraw/.test(view));
check('a broken switch is never presented as live delivery', !/we will email you|you will receive/i.test(view));

const failed = results.filter((r) => !r.ok).length;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(
  `${root}/test-results/junit-notify.xml`,
  `<?xml version="1.0"?>\n<testsuite name="notify" tests="${results.length}" failures="${failed}">\n${results
    .map((r) => `  <testcase name="${r.name.replace(/"/g, '&quot;')}">${r.ok ? '' : `<failure>${r.detail}</failure>`}</testcase>`)
    .join('\n')}\n</testsuite>\n`,
);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
