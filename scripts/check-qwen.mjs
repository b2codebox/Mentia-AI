// Offline checks for the Qwen/OpenAI-compatible client. No network, no browser:
// `fetch` is mocked, so this runs anywhere Node 22.18+ is available.
//
//   npm run test:qwen
//
// Writes test-results/junit.xml as well as printing a readable summary.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const { streamChat, parseSseLine, buildMessages, aiReady, DEFAULT_AI } = await import(`${root}/src/lib/qwen.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const sse = (chunks) =>
  new Response(
    new ReadableStream({
      start(ctrl) {
        const enc = new TextEncoder();
        const all = chunks.join('');
        for (let i = 0; i < all.length; i += 17) ctrl.enqueue(enc.encode(all.slice(i, i + 17)));
        ctrl.close();
      },
    }),
    { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
  );

// --- SSE line parsing -------------------------------------------------------
check('parses a content delta', parseSseLine('data: {"choices":[{"delta":{"content":"Hel"}}]}') === 'Hel');
check('ignores the [DONE] sentinel', parseSseLine('data: [DONE]') === null);
check('ignores SSE comments', parseSseLine(': ping') === null);
check('ignores an empty delta', parseSseLine('data: {"choices":[{"delta":{}}]}') === null);
check('survives malformed JSON', parseSseLine('data: {oops') === null);

// --- streaming --------------------------------------------------------------
globalThis.fetch = async () =>
  sse([
    'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" there"}}]}\n\ndata: {"choices":[{"delta":{"content":"!"}}]}\n\n',
    'data: [DONE]\n\n',
  ]);
let seen = '';
const full = await streamChat({ ...DEFAULT_AI, enabled: true, apiKey: 'k' }, [{ role: 'user', content: 'hi' }], (t) => {
  seen += t;
}, new AbortController().signal);
check('assembles tokens split across chunks', full === 'Hello there!', JSON.stringify(full));
check('reports tokens incrementally', seen === full, `${JSON.stringify(seen)} vs ${JSON.stringify(full)}`);

// --- failure modes ----------------------------------------------------------
globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401 });
let errMsg = '';
try {
  await streamChat({ ...DEFAULT_AI, apiKey: 'bad' }, [{ role: 'user', content: 'hi' }], () => {}, new AbortController().signal);
} catch (err) {
  errMsg = err.message;
}
check('surfaces the provider error message', /Invalid API key/.test(errMsg), errMsg);

// Gemini-style endpoints return the error as a one-element array.
globalThis.fetch = async () => new Response(JSON.stringify([{ error: { code: 400, message: 'Please pass a valid API key' } }]), { status: 400 });
let geminiMsg = '';
try {
  await streamChat({ ...DEFAULT_AI, apiKey: 'bad' }, [{ role: 'user', content: 'hi' }], () => {}, new AbortController().signal);
} catch (err) {
  geminiMsg = err.message;
}
check('parses array-shaped (Gemini) errors', /Please pass a valid API key/.test(geminiMsg), geminiMsg);
check('adds an actionable hint on 400', /Check the API key/.test(geminiMsg), geminiMsg);

// A retired model name should point the user at the Model field, not at their key.
globalThis.fetch = async () =>
  new Response(
    JSON.stringify([
      { error: { code: 404, message: 'This model models/gemini-2.5-flash is no longer available to new users.' } },
    ]),
    { status: 404 },
  );
let retiredMsg = '';
try {
  await streamChat({ ...DEFAULT_AI, apiKey: 'k' }, [{ role: 'user', content: 'hi' }], () => {}, new AbortController().signal);
} catch (err) {
  retiredMsg = err.message;
}
check('detects a retired model name', /model name looks retired/.test(retiredMsg), retiredMsg);
check('keeps long provider errors readable', retiredMsg.length < 320, String(retiredMsg.length));

globalThis.fetch = async () => {
  throw new TypeError('Failed to fetch');
};
let netMsg = '';
try {
  await streamChat({ ...DEFAULT_AI, apiKey: 'k' }, [{ role: 'user', content: 'hi' }], () => {}, new AbortController().signal);
} catch (err) {
  netMsg = err.message;
}
check('explains blocked/CORS requests', /CORS/.test(netMsg), netMsg);

globalThis.fetch = async () =>
  new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('data: [DONE]\n\n')); c.close(); } }), { status: 200 });
let emptyMsg = '';
try {
  await streamChat({ ...DEFAULT_AI, apiKey: 'k' }, [{ role: 'user', content: 'hi' }], () => {}, new AbortController().signal);
} catch (err) {
  emptyMsg = err.message;
}
check('treats an empty stream as an error', /empty reply/.test(emptyMsg), emptyMsg);

// --- config gating ----------------------------------------------------------
check('requires a key before going live', aiReady({ ...DEFAULT_AI, enabled: true }) === false);
check('ready once enabled with key, url and model', aiReady({ ...DEFAULT_AI, enabled: true, apiKey: 'k' }) === true);

// --- prompt assembly --------------------------------------------------------
const history = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }));
const messages = buildMessages('mentia', history);
check('system prompt comes first', messages[0].role === 'system');
check('trims history to the last 8 turns', messages.length === 9, String(messages.length));
check('keeps the most recent turn', messages.at(-1).content === 'm19');

// --- request body: what actually goes on the wire ---------------------------
const {
  buildRequestBody,
  usesReasoning,
  REASONING_HOSTS,
  systemPromptFor,
} = await import(`${root}/src/lib/qwen.ts`);
const { MENTIA_MANIFEST, SHARED_GUARDRAIL } = await import(`${root}/src/prompts/manifest.ts`);

const live = { ...DEFAULT_AI, enabled: true, apiKey: 'k' };
const body = (think, cfg = live) => buildRequestBody(cfg, [{ role: 'user', content: 'hi' }], { think });

check('default request is unchanged', body(false).max_tokens === 400 && body(false).temperature === 0.7);
check('default request sends no reasoning field', !('reasoning_effort' in body(false)));
check(
  'think alone does not send reasoning_effort',
  !('reasoning_effort' in body(true)),
  'a bare toggle must not add an unknown field',
);
check('think alone keeps the token budget', body(true).max_tokens === 400);
check('no host is claimed to support reasoning without evidence', REASONING_HOSTS.length === 0);

const opted = { ...live, reasoning: true };
check('reasoning opt-in is honoured when think is on', body(true, opted).reasoning_effort === 'low');
check('reasoning opt-in raises the token budget', body(true, opted).max_tokens === 800);
check(
  'reasoning uses temperature 1, as reasoning models expect',
  body(true, opted).temperature === 1,
);
check('reasoning is not sent when think is off', !('reasoning_effort' in body(false, opted)));
check('usesReasoning needs think on', usesReasoning(opted, false) === false && usesReasoning(opted, true) === true);
check('usesReasoning is off by default', usesReasoning(live, true) === false);
check('the body still streams', body(false).stream === true);
check('the body names the configured model', body(false).model === live.model.trim());

// --- think mode on the prompt ----------------------------------------------
check('think off sends the base manifest', systemPromptFor('mentia', false) === MENTIA_MANIFEST);
check('think on sends a superset of the manifest', systemPromptFor('mentia', true).startsWith(MENTIA_MANIFEST));
check(
  'think on adds deliberation, not replacement',
  systemPromptFor('mentia', true).length > MENTIA_MANIFEST.length,
);
check('chat keeps its guardrail in think mode', systemPromptFor('chat', true).includes(SHARED_GUARDRAIL));
check('work keeps its guardrail in think mode', systemPromptFor('work', true).includes(SHARED_GUARDRAIL));

// --- the store wires the toggle through ------------------------------------
const store = (await import('node:fs')).readFileSync(`${root}/src/store.tsx`, 'utf8');
check('store passes think to the prompt', /buildMessages\(chat\.mode, history, \{ think \}\)/.test(store));
check('store passes think to the request', /\{ think \},/.test(store));
check('store extends the stall guard for reasoning', /usesReasoning\(settings\.ai, think\) \? 45000 : 20000/.test(store));

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="qwen-client" tests="${results.length}" failures="${failed}">
${results
  .map(
    (r) =>
      `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`,
  )
  .join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit.xml`, xml);

console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
