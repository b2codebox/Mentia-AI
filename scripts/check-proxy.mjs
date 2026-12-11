// Offline checks for the serverless proxy routes (api/chat.ts, api/voice.ts).
// No network, no Vercel: upstream fetch is mocked and the handlers are driven
// with minimal req/res doubles. Asserts the security contract: no key -> 503
// (client falls back to demo), key -> upstream carries the SERVER key, and no
// browser key ever appears in the upstream request.
//
//   npm run test:proxy

import { mkdirSync, writeFileSync } from 'node:fs';
import { register } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// The api/ files import each other as `.js`, which is what exists once Vercel
// has compiled them. Here only the `.ts` source exists, so map one to the other.
const hook = `export async function resolve(spec, ctx, next) {
  const local = ctx.parentURL?.includes('/api/') && spec.startsWith('./') && spec.endsWith('.js');
  return next(local ? spec.slice(0, -3) + '.ts' : spec, ctx);
}`;
register(`data:text/javascript,${encodeURIComponent(hook)}`);

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  const u = String(url);
  if (u.includes('/chat/completions')) {
    const enc = new TextEncoder();
    const chunks = [
      'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n',
      'data: [DONE]\n\n',
    ];
    let i = 0;
    const stream = new ReadableStream({
      pull(c) { if (i < chunks.length) c.enqueue(enc.encode(chunks[i++])); else c.close(); },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }
  if (u.includes('/voices')) {
    return Response.json({
      voices: [{ voice_id: 'v1', name: 'Warm Woman', category: 'cloned', labels: { gender: 'female' }, description: 'calm warm' }],
    });
  }
  if (u.includes('/speech-to-text')) return Response.json({ text: 'hello there' });
  if (u.includes('/text-to-speech/')) return new Response(new Uint8Array([1, 2, 3]).buffer, { status: 200 });
  if (u.includes('/single-use-token/')) return Response.json({ token: 'tok123' });
  if (u.includes('get-signed-url')) return Response.json({ signed_url: 'wss://example.test/agent' });
  return new Response('nope', { status: 404 });
};

function mockRes() {
  const r = { code: null, headers: {}, body: '', jsonBody: null };
  r.status = (c) => { r.code = c; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.json = (b) => { r.jsonBody = b; r.body += JSON.stringify(b); };
  // Like the real response: send() closes it, only write() can be repeated.
  const append = (b) => {
    if (r.ended) throw new Error('write after end');
    r.body += typeof b === 'string' ? b : new TextDecoder().decode(b);
  };
  r.write = (b) => { append(b); return true; };
  r.send = (b) => { append(b); r.ended = true; };
  r.end = () => { r.ended = true; };
  return r;
}

const chat = (await import(`${root}/api/chat.ts`)).default;
const voice = (await import(`${root}/api/voice.ts`)).default;
const { proxyConfigFromEnv } = await import(`${root}/api/_proxy-config.ts`);

// --- config parsing ---------------------------------------------------------
check('no env -> both proxies null (demo mode)', proxyConfigFromEnv({}).ai === null && proxyConfigFromEnv({}).voice === null);
const cfg = proxyConfigFromEnv({ AI_API_KEY: ' k ', ELEVENLABS_API_KEY: 'v', ELEVENLABS_AGENT_ID: ' agent-1 ' });
check('env trimmed, defaults applied', cfg.ai?.apiKey === 'k' && !!cfg.ai?.baseUrl && cfg.voice?.agentId === 'agent-1');

// --- chat -------------------------------------------------------------------
delete process.env.AI_API_KEY; delete process.env.ELEVENLABS_API_KEY;
let r = mockRes();
await chat({ method: 'POST', headers: {}, body: { messages: [{ role: 'user', content: 'hi' }] } }, r);
check('chat answers 503 without a server key', r.code === 503, `got ${r.code}`);

process.env.AI_API_KEY = 'server-secret-key';
r = mockRes();
await chat({ method: 'POST', headers: {}, body: { messages: [{ role: 'user', content: 'hi' }] } }, r);
check('chat streams provider SSE through at 200', r.code === 200 && r.body.includes('Hel') && r.body.includes('"content":"lo"'), `code=${r.code} body=${r.body.slice(0, 80)}`);
check('chat upstream uses the SERVER key', calls.some((c) => String(c.url).includes('/chat/completions') && c.init?.headers?.Authorization === 'Bearer server-secret-key'));
check('no sentinel/browser key in upstream body', calls.every((c) => !JSON.stringify(c.init?.body ?? '').includes('__mentia_proxy__')));

r = mockRes();
await chat({ method: 'POST', headers: {}, body: { messages: 'nope' } }, r);
check('chat rejects malformed messages (400)', r.code === 400);
r = mockRes();
await chat({ method: 'GET', headers: {}, body: {} }, r);
check('chat rejects non-POST (405)', r.code === 405);

// --- voice ------------------------------------------------------------------
delete process.env.ELEVENLABS_API_KEY;
r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'voices' } }, r);
check('voice answers 503 without a server key', r.code === 503);

process.env.ELEVENLABS_API_KEY = 'el-secret';
r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'voices' } }, r);
check('voice lists voices', r.code === 200 && r.jsonBody?.voices?.[0]?.id === 'v1');
check('voice upstream carries server xi-api-key', calls.some((c) => c.init?.headers?.['xi-api-key'] === 'el-secret'));

r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'transcribe', audioBase64: Buffer.from('audio').toString('base64'), ext: 'webm' } }, r);
check('voice transcribes', r.jsonBody?.text === 'hello there');

r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'synthesize', text: 'hello' } }, r);
check('voice synthesizes with auto-picked voice', r.code === 200 && typeof r.jsonBody?.audioBase64 === 'string' && r.jsonBody.audioBase64.length > 0);

r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'token', kind: 'realtime_scribe' } }, r);
check('voice mints realtime token', r.jsonBody?.token === 'tok123');

r = mockRes();
await voice({ method: 'POST', headers: {}, body: { action: 'bogus' } }, r);
check('voice rejects unknown action (400)', r.code === 400);

// --- reporting ---------------------------------------------------------------
const failed = results.filter((x) => !x.ok).length;
try {
  mkdirSync(`${root}/test-results`, { recursive: true });
  const cases = results.map((x) => `    <testcase classname="proxy" name="${x.name.replace(/</g, '&lt;')}"/>`).join('\n');
  writeFileSync(
    `${root}/test-results/junit.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites><testsuite name="proxy" tests="${results.length}" failures="${failed}">\n${cases}\n</testsuite></testsuites>\n`,
  );
} catch { /* reporting is best-effort */ }
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
