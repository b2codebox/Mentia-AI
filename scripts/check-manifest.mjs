// Manifest checks: the live prompt, the generated doc, and the rules we
// promised the model would follow.
//
//   npm run test:manifest

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './build-manifest.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const {
  MANIFEST_VERSION,
  MANIFEST_CHANGELOG,
  MANIFEST_SECTIONS,
  ESCALATION,
  MENTIA_MANIFEST,
  SHARED_GUARDRAIL,
} = await import(`${root}/src/prompts/manifest.ts`);
const { buildMessages } = await import(`${root}/src/lib/qwen.ts`);
const { FOLLOW_UPS } = await import(`${root}/src/data/followUps.ts`);
const { analyse } = await import(`${root}/src/lib/lexicon.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

// --- structure ---------------------------------------------------------------
check('version is semver', /^\d+\.\d+\.\d+$/.test(MANIFEST_VERSION), MANIFEST_VERSION);
check(
  'version appears in the changelog',
  MANIFEST_CHANGELOG.some((c) => c.version === MANIFEST_VERSION),
  MANIFEST_CHANGELOG.map((c) => c.version).join(','),
);
check(
  'changelog dates look like dates',
  MANIFEST_CHANGELOG.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.date)),
  MANIFEST_CHANGELOG.map((c) => c.date).join(','),
);
check('section ids are unique', new Set(MANIFEST_SECTIONS.map((s) => s.id)).size === MANIFEST_SECTIONS.length);
const allRules = MANIFEST_SECTIONS.flatMap((s) => s.rules);
check('rules are unique', new Set(allRules).size === allRules.length, String(allRules.length));
check('no empty rules', allRules.every((r) => r.trim().length > 15));
check('no duplicated section titles', new Set(MANIFEST_SECTIONS.map((s) => s.title)).size === MANIFEST_SECTIONS.length);

// --- what the model actually receives ---------------------------------------
const system = buildMessages('mentia', []).at(0);
check('live prompt is the manifest', system.content === MENTIA_MANIFEST);
check('live prompt carries the version', system.content.includes(`v${MANIFEST_VERSION}`), 'version missing');
check(
  'prompt is sent before the conversation',
  buildMessages('mentia', [{ role: 'user', content: 'hi' }])[0].role === 'system',
);
check('prompt stays within a sane budget', MENTIA_MANIFEST.length < 12000, `${MENTIA_MANIFEST.length} chars`);
check('prompt is not empty', MENTIA_MANIFEST.split(/\s+/).length > 400, `${MENTIA_MANIFEST.split(/\s+/).length} words`);

// --- anger: the over-escalation failure the brief named ----------------------
const angerSection = MANIFEST_SECTIONS.find((s) => s.id === 'anger');
const angerText = angerSection.rules.join(' ');
check('anger is explicitly not a safety event', /not a safety event/i.test(angerText), 'missing');
check('anger rules forbid emergency numbers', /never open with emergency numbers/i.test(angerText), 'missing');
check('anger rules forbid breathing exercises', /breathing exercise/i.test(angerText), 'missing');
check('anger rules forbid telling them to calm down', /calm down/i.test(angerText), 'missing');
check(
  'anger escalation is limited to intent to harm',
  /intent to hurt/i.test(angerText),
  'missing the only escalation trigger',
);
const level0 = ESCALATION.find((l) => l.level === 0);
check('level 0 forbids safety warnings', /no safety warnings/i.test(level0.response), level0.response);
check('level 0 covers anger', /anger/i.test(level0.triggers), level0.triggers);
check(
  'an angry message is classified at level 0 by the lexicon',
  analyse('I am absolutely furious, my teacher is so unfair').family === 'anger',
);

// --- crisis: the under-escalation failure -----------------------------------
const level2 = ESCALATION.find((l) => l.level === 2);
const level3 = ESCALATION.find((l) => l.level === 3);
check('level 2 names suicide or self-harm', /suicide|self-harm/i.test(level2.triggers), level2.triggers);
check('level 2 requires asking about safety', /ask directly whether they are safe/i.test(level2.response), level2.response);
check('level 2 forbids breathing exercises', /never offer a breathing exercise/i.test(level2.response));
check('level 3 requires a human now', /get a human now/i.test(level3.response), level3.response);
check('ladder covers all four levels', ESCALATION.map((l) => l.level).join() === '0,1,2,3');
check('prompt names emergency numbers', /112/.test(MENTIA_MANIFEST) && /911/.test(MENTIA_MANIFEST));
check('prompt does not split emergency numbers across modes', /999/.test(MENTIA_MANIFEST));

// --- prohibitions -----------------------------------------------------------
const neverText = MANIFEST_SECTIONS.find((s) => s.id === 'never').rules.join(' ');
check('forbids diagnosis', /never diagnose/i.test(neverText));
check('forbids medication advice', /medication|dose/i.test(neverText));
check('forbids promising confidentiality', /confidentiality|secrecy/i.test(neverText));
check('forbids claiming memory', /remember another conversation/i.test(neverText));
check('forbids asking for identifying details', /full name|address/i.test(neverText));
check('forbids claiming to be human', /claim to be human/i.test(neverText));
check(
  'does not tell the model to label people depressed',
  !/you have depression/i.test(MENTIA_MANIFEST),
  'diagnostic phrasing present',
);
check('honesty section says nobody is monitoring', /nobody is monitoring/i.test(MENTIA_MANIFEST));

// --- UI awareness is generated, not hand-written ----------------------------
const uiSection = MANIFEST_SECTIONS.find((s) => s.id === 'ui');
const pillLabels = Object.values(FOLLOW_UPS)
  .filter((f) => f.prompt)
  .map((f) => `"${f.label}"`);
check(
  'every follow-up pill is described to the model',
  pillLabels.every((l) => uiSection.rules.join(' ').includes(l)),
  pillLabels.filter((l) => !uiSection.rules.join(' ').includes(l)).join(','),
);
check(
  'crisis pill is not offered as a chat suggestion',
  !uiSection.rules.join(' ').includes('Get support now'),
  'crisis label leaked into the prompt',
);
check('model is told the support card exists', /support card/i.test(uiSection.rules.join(' ')));

// --- the non-wellbeing modes still get a guardrail --------------------------
for (const mode of ['chat', 'work']) {
  const prompt = buildMessages(mode, []).at(0).content;
  check(`${mode} prompt includes the shared guardrail`, prompt.includes(SHARED_GUARDRAIL));
  check(`${mode} guardrail keeps ordinary frustration safe`, /do not escalate/i.test(prompt));
}

// --- Think mode: additive, never subtractive --------------------------------
const {
  THINK_SECTION,
  renderThinkDirective,
} = await import(`${root}/src/prompts/manifest.ts`);
const thinkPrompt = buildMessages('mentia', [], { think: true }).at(0).content;
const plainPrompt = buildMessages('mentia', []).at(0).content;

check('think off is the base manifest unchanged', plainPrompt === MENTIA_MANIFEST);
check('think on starts with the whole base manifest', thinkPrompt.startsWith(MENTIA_MANIFEST), 'base not a prefix');
check(
  'think on only adds the deliberation section',
  thinkPrompt.slice(MENTIA_MANIFEST.length).includes(THINK_SECTION.title),
  'section title missing',
);
check(
  'every safety rule survives think mode',
  MANIFEST_SECTIONS.filter((s) => s.id !== 'deliberate').every((s) =>
    s.rules.every((r) => thinkPrompt.includes(r)),
  ),
  'a rule was dropped',
);
check(
  'the ladder survives think mode',
  ESCALATION.every((l) => thinkPrompt.includes(l.response)),
  'a level changed',
);
check(
  'think forbids softening safety rules',
  /never softens a safety rule/i.test(THINK_SECTION.rules.join(' ')),
);
check(
  'think forbids lowering an escalation level',
  /never lowers an escalation level/i.test(THINK_SECTION.rules.join(' ')),
);
check(
  'think keeps the reply shape (no essay)',
  THINK_SECTION.rules.some((r) => /at most 120 words/i.test(r)),
);
check(
  'think hides the working',
  THINK_SECTION.rules.some((r) => /do not show the working/i.test(r)),
);
check(
  'the directive text is rendered for chat and work',
  renderThinkDirective().includes(THINK_SECTION.rules[0]),
);
for (const mode of ['chat', 'work']) {
  const base = buildMessages(mode, []).at(0).content;
  const thinking = buildMessages(mode, [], { think: true }).at(0).content;
  check(`${mode} keeps its guardrail in think mode`, thinking.includes(SHARED_GUARDRAIL));
  check(`${mode} think prompt is the base plus the directive`, thinking.startsWith(base));
  check(`${mode} think prompt adds the deliberation block`, thinking.includes('Thinking before you reply'));
}
check('think prompt stays within a sane budget', thinkPrompt.length < 14000, `${thinkPrompt.length} chars`);

// --- doc drift --------------------------------------------------------------
const doc = readFileSync(`${root}/docs/ai-instruction-manifest.md`, 'utf8');
check('doc is in sync with the manifest', doc === renderDoc(), 'run npm run manifest:doc');
check('doc states the current version', doc.includes(`Version **${MANIFEST_VERSION}**`), 'version mismatch');
check('doc includes the exact prompt', doc.includes(MENTIA_MANIFEST.slice(0, 200)));
check('doc is generated, not hand-edited', /Generated from/.test(doc));

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="manifest" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-manifest.xml`, xml);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
