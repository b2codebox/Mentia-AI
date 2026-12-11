// Scheduling and weekly check-up: pure logic, no browser.
//
//   npm run test:schedule
//
// Times are always injected, so the suite is not flaky around midnight or DST.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const {
  DEFAULT_SCHEDULE,
  dailyIsDue,
  describeDue,
  formatTime,
  lastDays,
  nextDaily,
  nextWeekly,
  parseTime,
  summariseWeek,
  upcoming,
  weekKey,
} = await import(`${root}/src/lib/schedule.ts`);

const results = [];
const check = (name, cond, detail = '') => results.push({ name, ok: !!cond, detail });

const at = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi, 0, 0);
const schedule = (daily, weekly) => ({
  daily: { on: true, time: '20:00', ...daily },
  weekly: { on: true, time: '18:00', day: 0, ...weekly },
});

// --- time parsing ------------------------------------------------------------
check('parses a normal time', parseTime('20:00').h === 20 && parseTime('20:00').m === 0);
check('parses single-digit hours', parseTime('7:05').h === 7 && parseTime('7:05').m === 5);
check('nonsense falls back to the default', parseTime('lunch').h === 20 && parseTime('lunch').m === 0);
check('out-of-range hours are clamped', parseTime('99:99').h === 23 && parseTime('99:99').m === 59);
check('format pads to HH:MM', formatTime('7:5') === '07:05', formatTime('7:5'));
check('a schedule has sensible defaults', DEFAULT_SCHEDULE.daily.on && DEFAULT_SCHEDULE.weekly.on);

// --- next daily --------------------------------------------------------------
{
  const s = schedule();
  const before = at(2026, 12, 10, 14, 30);
  const due = nextDaily(s, before);
  check('daily before the time is today', due.getDate() === 10 && due.getHours() === 20, due.toString());
  const after = at(2026, 12, 10, 21, 0);
  const tomorrow = nextDaily(s, after);
  check('daily after the time is tomorrow', tomorrow.getDate() === 11, tomorrow.toString());
  const exactly = nextDaily(s, at(2026, 12, 10, 20, 0));
  check('the exact minute already counts as passed', exactly.getDate() === 11, exactly.toString());
  check('daily keeps the chosen minutes', nextDaily(schedule({}, {}), at(2026, 12, 10, 1, 0)).getMinutes() === 0);
}

// --- next weekly -------------------------------------------------------------
{
  const s = schedule({}, { day: 0, time: '18:00' }); // Sunday
  const thu = at(2026, 12, 10, 14, 30); // Thursday 10 Dec 2026
  const next = nextWeekly(s, thu);
  check('weekly lands on the chosen weekday', next.getDay() === 0, String(next.getDay()));
  check('weekly is the coming Sunday', next.getDate() === 13, next.toString());
  check('weekly keeps the chosen time', next.getHours() === 18 && next.getMinutes() === 0);

  const sundayMorning = at(2026, 12, 13, 9, 0);
  check('weekly on the day, before the time, is today', nextWeekly(s, sundayMorning).getDate() === 13);
  const sundayEvening = at(2026, 12, 13, 19, 0);
  check('weekly after the time rolls a week', nextWeekly(s, sundayEvening).getDate() === 20);
  const monday = schedule({}, { day: 1 });
  check('weekly day 1 is Monday', nextWeekly(monday, thu).getDay() === 1);
}

// --- due wording -------------------------------------------------------------
check('due within the hour reads in minutes', describeDue(at(2026, 12, 10, 14, 45), at(2026, 12, 10, 14, 30)) === 'in 15 min');
check('later today reads as today', describeDue(at(2026, 12, 10, 20, 0), at(2026, 12, 10, 14, 30)) === 'today at 20:00');
check('tomorrow is named', describeDue(at(2026, 12, 11, 20, 0), at(2026, 12, 10, 14, 30)) === 'tomorrow at 20:00');
check('the rest of the week is named', describeDue(at(2026, 12, 13, 18, 0), at(2026, 12, 10, 14, 30)) === 'Sunday at 18:00');
check('a passed time reads as due', describeDue(at(2026, 12, 10, 9, 0), at(2026, 12, 10, 14, 30)) === 'due now');

// --- upcoming ----------------------------------------------------------------
{
  const s = schedule();
  const now = at(2026, 12, 10, 14, 30);
  const list = upcoming(s, now, 4);
  check('upcoming returns the requested count', list.length === 4, String(list.length));
  check('upcoming is sorted by time', list.every((o, i) => i === 0 || list[i - 1].at <= o.at));
  check('upcoming mixes both kinds', new Set(list.map((o) => o.kind)).size === 2, list.map((o) => o.kind).join(','));
  check('the weekly review is not buried by four evenings', list.some((o) => o.kind === 'weekly'));

  const dailyOff = upcoming(schedule({ on: false }, {}), now, 4);
  check('a disabled daily is left out entirely', dailyOff.every((o) => o.kind !== 'daily'));
  check('both off means nothing upcoming', upcoming(schedule({ on: false }, { on: false }), now, 4).length === 0);
}

// --- due today ---------------------------------------------------------------
{
  const s = schedule();
  check('not due before the chosen time', dailyIsDue(s, [], at(2026, 12, 10, 14, 30)) === false);
  check('due after the chosen time', dailyIsDue(s, [], at(2026, 12, 10, 21, 0)) === true);
  check('not due once logged', dailyIsDue(s, [{ date: '2026-12-10', level: 3 }], at(2026, 12, 10, 21, 0)) === false);
  check('a disabled reminder is never due', dailyIsDue(schedule({ on: false }), [], at(2026, 12, 10, 23, 0)) === false);
}

// --- week key, last days, summary -------------------------------------------
{
  const thu = at(2026, 12, 10, 14, 30);
  check('week key is the Sunday', weekKey(thu) === '2026-12-06', weekKey(thu));
  check('week key on a Sunday is that day', weekKey(at(2026, 12, 6, 9, 0)) === '2026-12-06');
  const days = lastDays(7, thu);
  check('seven days ending today', days.length === 7 && days[6] === '2026-12-10', days.join(','));
  check('days are ISO and ordered', days[0] === '2026-12-04' && days.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));

  const empty = summariseWeek([], thu);
  check('no check-ins means no average', empty.days === 0 && empty.average === undefined);
  check('no check-ins means seven missed', empty.missed === 7 && empty.streak === 0);

  const moods = [
    { date: '2026-12-08', level: 2 },
    { date: '2026-12-09', level: 5 },
    { date: '2026-12-10', level: 3 },
  ];
  const sum = summariseWeek(moods, thu);
  check('counts only the last seven days', sum.days === 3, String(sum.days));
  check('averages the entries', sum.average === 10 / 3, String(sum.average));
  check('names the best day', sum.best.level === 5 && sum.best.date === '2026-12-09');
  check('names the hardest day', sum.worst.level === 2 && sum.worst.date === '2026-12-08');
  check('streak counts consecutive days to today', sum.streak === 3, String(sum.streak));
  check('missed counts the rest', sum.missed === 4, String(sum.missed));

  const old = [{ date: '2026-11-01', level: 1 }];
  check('old entries are ignored', summariseWeek(old, thu).days === 0);
  const gap = summariseWeek([{ date: '2026-12-08', level: 3 }, { date: '2026-12-10', level: 4 }], thu);
  check('a gap breaks the streak', gap.streak === 1, String(gap.streak));
}

// --- the nav really lost the mock pages -------------------------------------
{
  const sidebar = readFileSync(`${root}/src/components/Sidebar.tsx`, 'utf8');
  const types = readFileSync(`${root}/src/types.ts`, 'utf8');
  const app = readFileSync(`${root}/src/App.tsx`, 'utf8');
  for (const gone of ['Images', 'Library', 'Plugins', 'Codes', 'Explore', 'Apps']) {
    check(`the sidebar no longer offers ${gone}`, !new RegExp(`label: '${gone}'`).test(sidebar), gone);
    check(`${gone} is not a routable view`, !new RegExp(`'${gone.toLowerCase()}'`).test(types), gone);
  }
  check('Scheduled is still offered', /label: 'Scheduled'/.test(sidebar));
  check('Check-in is still offered', /label: 'Check-in'/.test(sidebar));
  check('Scheduled renders a real page, not a placeholder', /<ScheduledView \/>/.test(app) && !/PlaceholderPage/.test(app));
  check('the mock page data is gone', !/data\/pages/.test(app));
  check('the fake offer button is gone', !/Claim offer/.test(sidebar));

  const sched = readFileSync(`${root}/src/components/ScheduledView.tsx`, 'utf8');
  check('the schedule page has toggles for both check-ins', /Daily check-in reminder/.test(sched) && /Weekly check-up reminder/.test(sched));
  check('times are editable', /type="time"/.test(sched));
  check('the weekly day is editable', /Weekly check-up day/.test(sched));
  check('upcoming occurrences are computed, not hard-coded', /upcoming\(schedule/.test(sched));
  check('the page does not just fire a placeholder toast', !/is a placeholder in this demo/.test(sched) && !/showToast\(/.test(sched));
  check('the page is not built from mock cards', !/MockCard|PAGES\[/.test(sched));

  const weekly = readFileSync(`${root}/src/components/WeeklyReview.tsx`, 'utf8');
  check('the weekly check-up summarises the week', /summariseWeek/.test(weekly));
  check('the weekly note is saved per week', /weekKey\(\)/.test(weekly) && /saveReview/.test(weekly));
  check('an empty note is not stored as a review', /if \(trimmed\) next\[key\] = trimmed/.test(readFileSync(`${root}/src/store.tsx`, 'utf8')));
}

// --- report ------------------------------------------------------------------
const failed = results.filter((r) => !r.ok);
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-schedule.xml`, `<?xml version="1.0"?><testsuite name="schedule" tests="${results.length}" failures="${failed.length}"></testsuite>`);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : `  →  ${r.detail}`}`);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
