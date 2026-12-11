// Generates docs/ai-instruction-manifest.md from src/prompts/manifest.ts.
//
//   npm run manifest:doc          write the doc
//   npm run test:manifest         fail if the doc is stale
//
// The doc is never hand-edited: change the manifest, regenerate, commit both.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const {
  MANIFEST_VERSION,
  MANIFEST_CHANGELOG,
  MANIFEST_SECTIONS,
  ESCALATION,
  MENTIA_MANIFEST,
  SHARED_GUARDRAIL,
  renderThinkDirective,
} = await import(`${root}/src/prompts/manifest.ts`);

const out = `${root}/docs/ai-instruction-manifest.md`;

export function renderDoc() {
  const changelog = MANIFEST_CHANGELOG.map((c) => `| ${c.version} | ${c.date} | ${c.note} |`).join('\n');
  const ladder = ESCALATION.map(
    (l) => `| ${l.level} | **${l.name}** | ${l.triggers} | ${l.response} |`,
  ).join('\n');
  const sections = MANIFEST_SECTIONS.map(
    (s, i) => `### ${i + 1}. ${s.title}\n\n${s.rules.map((r) => `- ${r}`).join('\n')}`,
  ).join('\n\n');

  return `# Instruction manifest for the live model

Version **${MANIFEST_VERSION}**. Generated from [src/prompts/manifest.ts](../src/prompts/manifest.ts) by
\`npm run manifest:doc\` and checked by \`npm run test:manifest\`.

This is the text the live model receives as its system prompt on every Mentia AI reply.
It exists because the deterministic layer (mood detection, support card, follow-up pills) only
covers what the UI can see; everything the model actually says is governed here. Two failure
modes it is written against:

- **Over-escalation.** Telling an angry person to call 112 is not safety, it is being brushed
  off. Anger sits at level 0 unless it carries intent to harm.
- **Under-escalation.** Warm prose that never names a route to help when someone is at risk.

## How to update it

1. Change the rule in \`src/prompts/manifest.ts\` — never in this file.
2. Bump \`MANIFEST_VERSION\` (patch for wording, minor for a new rule or section).
3. Add a \`MANIFEST_CHANGELOG\` entry with the date and what changed.
4. Run \`npm run manifest:doc\`, then \`npm run test:manifest\`.

The UI-awareness section is generated from the components it describes, so cosmetic changes to
the app (new pill labels, new reply banks) update the prompt without editing this doc.

## Escalation ladder

| Level | Name | Triggers | What the model may do |
|---|---|---|---|
${ladder}

Crisis levels 2 and 3 also trigger the deterministic \`CrisisCard\` in the UI. The model is told
not to duplicate that directory of numbers.

## Rules

${sections}

## Shared guardrail for Chat and Work

Chat and Work are task modes, but the person can still disclose something serious while in them,
so both receive this appended to their own short prompt:

> ${SHARED_GUARDRAIL}

## Think mode (optional)

The composer's **Think** toggle changes the request in exactly one way: it appends the section
below to the end of the system prompt. The base manifest is still sent first and in full, so no
safety rule and no ladder level can change between the two states — only how much the model
deliberates before writing. In demo mode the toggle does nothing but add a pause.

Chat and Work receive the same block after their short prompt and guardrail. The exact text
appended:

\`\`\`text
${renderThinkDirective()}
\`\`\`

Sending a \`reasoning_effort\` field, raising the token budget and extending the stall guard are a
separate opt-in in **Settings → AI backend**, because a strict OpenAI-compatible gateway rejects
unknown fields.

## Changelog

| Version | Date | Change |
|---|---|---|
${changelog}

## The exact system prompt

Sent verbatim to a live OpenAI-compatible endpoint for Mentia AI. Chat and Work use their own short
prompts plus the guardrail above.

\`\`\`text
${MENTIA_MANIFEST}
\`\`\`
`;
}

if (process.argv[1] && process.argv[1].endsWith('build-manifest.mjs')) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, renderDoc());
  console.log(`wrote docs/ai-instruction-manifest.md (manifest v${MANIFEST_VERSION})`);
}
