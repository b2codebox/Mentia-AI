// Offline checks for live voice: the ElevenLabs client (mocked fetch) and the
// end-of-turn detector. No network, no browser, no microphone.
//
//   npm run test:voice
//
// Writes test-results/junit-voice.xml as well as printing a readable summary.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mod = (p) => import(pathToFileURL(`${root}/${p}`).href);
const { openCaptions, pcmBase64, transcribe, synthesize, speakableText, pickVoice, voiceReady, DEFAULT_VOICE } = await mod('src/lib/elevenlabs.ts');
const { openAgent, pcmSamples, resample, withoutAudioTags } = await mod('src/lib/elevenlabs.ts');
const { createTurnDetector } = await mod('src/lib/recorder.ts');
const { spokenMessages, voiceSupport } = await mod('src/lib/spoken.ts');

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const config = { ...DEFAULT_VOICE, enabled: true, apiKey: 'k' };
const signal = new AbortController().signal;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const message = async (promise) => promise.then(() => '', (e) => e.message);

check('voice is off by default', !voiceReady(DEFAULT_VOICE));
check('needs a key as well as the toggle', !voiceReady({ ...config, apiKey: '  ' }));

// --- speech to text -----------------------------------------------------------
let call;
globalThis.fetch = async (url, init) => {
  call = { url, init };
  return json({ text: '  I feel stressed  ' });
};
const text = await transcribe(config, new Blob(['x'], { type: 'audio/webm' }), signal);
check('returns the trimmed transcript', text === 'I feel stressed', text);
check('posts to speech-to-text with the key header', call.url.endsWith('/v1/speech-to-text') && call.init.headers['xi-api-key'] === 'k', call.url);
check('sends model and audio file', call.init.body.get('model_id') === 'scribe_v2' && call.init.body.get('file').name === 'speech.webm');

// --- text to speech -----------------------------------------------------------
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  if (url.endsWith('/voices')) return json({ voices: [{ voice_id: 'stock', name: 'A', category: 'premade' }, { voice_id: 'mine', name: 'B', category: 'cloned' }] });
  return new Response('audio');
};
await synthesize(config, '**Hello** there', signal);
check('picks the account’s own voice when none is set', calls[1]?.url.includes('/text-to-speech/mine?'), calls[1]?.url);
check('speaks plain text, not Markdown', JSON.parse(calls[1].init.body).text === 'Hello there', calls[1].init.body);
calls.length = 0;
await synthesize(config, 'Again', signal);
check('looks the voice up only once', calls.length === 1, String(calls.length));
calls.length = 0;
await synthesize({ ...config, voiceId: 'chosen' }, 'Hi', signal);
check('uses the configured voice ID', calls.length === 1 && calls[0].url.includes('/text-to-speech/chosen?'), calls[0]?.url);

check('pickVoice falls back to the first voice', pickVoice([{ id: 'a', category: 'premade' }])?.id === 'a');

check(
  'prefers a comforting female voice',
  pickVoice([
    { id: 'man', name: 'A', category: 'cloned', gender: 'male', traits: 'calm warm' },
    { id: 'bright', name: 'B', category: 'premade', gender: 'female', traits: 'energetic' },
    { id: 'soft', name: 'C', category: 'premade', gender: 'female', traits: 'soft reassuring' },
  ])?.id === 'soft',
);

const tried = [];
globalThis.fetch = async (url, init) => {
  const model = JSON.parse(init.body).model_id;
  tried.push(model);
  return model === 'eleven_v4_turbo' ? json({ detail: { message: 'Unsupported model' } }, 400) : new Response('audio');
};
const other = { ...config, apiKey: 'k2', voiceId: 'x' };
await synthesize(other, 'Hi', signal);
check('falls back when the newest model is refused', tried.join() === 'eleven_v4_turbo,eleven_v3', tried.join());
tried.length = 0;
await synthesize(other, 'Hi', signal);
check('remembers the model that worked', tried.join() === 'eleven_v3', tried.join());
tried.length = 0;
globalThis.fetch = async (url, init) => {
  tried.push(JSON.parse(init.body).model_id);
  return json({ detail: { message: 'Invalid API key' } }, 401);
};
await message(synthesize({ ...other, apiKey: 'k3' }, 'Hi', signal));
check('does not retry other models on a bad key', tried.length === 1, tried.join());

// --- live captions ------------------------------------------------------------
check('encodes samples as 16-bit PCM', pcmBase64(new Float32Array([0, 1, -1])) === Buffer.from([0, 0, 0xff, 0x7f, 0, 0x80]).toString('base64'));
const sockets = [];
globalThis.WebSocket = class {
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    sockets.push(this);
  }
  send(m) {
    this.sent.push(JSON.parse(m));
  }
  close() {}
};
globalThis.fetch = async () => json({ token: 'sutkn_test' });
const shown = [];
const captions = openCaptions(config, (t) => shown.push(t), () => {});
check('does not connect before there is audio', sockets.length === 0);
captions.push(new Float32Array(4), 48000);
await new Promise((r) => setTimeout(r, 20));
const ws = sockets[0];
check('connects with the single-use token, never the key', ws?.url.includes('token=sutkn_test') && !ws.url.includes('=k&') && ws.url.includes('pcm_48000'), ws?.url);
ws.readyState = 1;
ws.onopen();
check('sends the audio held while connecting', ws.sent.length === 1 && ws.sent[0].message_type === 'input_audio_chunk', JSON.stringify(ws.sent.length));
const say = (message_type, text) => ws.onmessage({ data: JSON.stringify({ message_type, text }) });
say('partial_transcript', 'I feel');
say('committed_transcript', 'I feel tired.');
say('partial_transcript', 'And');
check('builds the caption from partial and committed text', shown.join('|') === 'I feel|I feel tired.|I feel tired. And', shown.join('|'));
captions.close();

// --- Markdown stripping -------------------------------------------------------
const spoken = speakableText('## Try this\n- Breathe out\n- Read [the guide](https://x.test)');
check('drops headings, bullets and link targets', spoken === 'Try this. Breathe out. Read the guide', spoken);
const long = speakableText('One sentence here. '.repeat(50), 100);
check('cuts long replies at a sentence end', long.length <= 100 && long.endsWith('.'), long);

// --- errors -------------------------------------------------------------------
globalThis.fetch = async () => json({ detail: { status: 'invalid_api_key', message: 'Invalid API key' } }, 401);
const e1 = await message(transcribe(config, new Blob(['x']), signal));
check('surfaces the provider message with a key hint', /Invalid API key/.test(e1) && /Check the ElevenLabs key/.test(e1), e1);
globalThis.fetch = async () => json({ detail: { message: 'Your subscription has a failed or incomplete payment.' } }, 401);
const billing = await message(transcribe(config, new Blob(['x']), signal));
check('does not blame the key for a billing problem', /payment/.test(billing) && !/Check the ElevenLabs key/.test(billing), billing);
globalThis.fetch = async () => json({ detail: [{ msg: 'field required' }] }, 422);
const e2 = await message(transcribe(config, new Blob(['x']), signal));
check('reads validation-array errors', /field required/.test(e2), e2);
globalThis.fetch = async () => {
  throw new TypeError('Failed to fetch');
};
const e3 = await message(transcribe(config, new Blob(['x']), signal));
check('explains a network failure', /Could not reach ElevenLabs/.test(e3), e3);

// --- end of turn --------------------------------------------------------------
const limits = { silenceMs: 1000, noSpeechMs: 5000, maxMs: 20000 };
const run = (levels) => {
  const d = createTurnDetector(0, limits);
  let t = 0;
  for (const [rms, ms] of levels) {
    for (let end = t + ms; t < end; ) {
      t += 100;
      const state = d.push(rms, t);
      if (state !== 'listening') return { state, t };
    }
  }
  return { state: 'listening', t };
};
check('ends the turn after speech then quiet', run([[0.005, 500], [0.1, 1000], [0.005, 3000]]).state === 'done');
check('a short pause does not end the turn', run([[0.005, 500], [0.1, 1000], [0.005, 600], [0.1, 500]]).state === 'listening');
check('silence alone is reported as nothing said', run([[0.005, 6000]]).state === 'nothing');
check('a single click is not speech', run([[0.005, 500], [0.3, 100], [0.005, 6000]]).state === 'nothing');
check('steady room noise does not count as speech forever', run([[0.005, 300], [0.1, 500], [0.012, 3000]]).state === 'done');
check('a very long turn is capped', run([[0.005, 300], [0.1, 30000]]).t === limits.maxMs);

// --- live agent call ----------------------------------------------------------
const settle = () => new Promise((r) => setTimeout(r, 20));
const agentConfig = { ...config, agentId: 'agent_test' };
const log = [];
const handlers = Object.fromEntries(
  ['onReady', 'onUserText', 'onAgentText', 'onAgentCorrection', 'onAudio', 'onInterrupt', 'onEnd'].map((name) => [name, (...args) => log.push([name, ...args])]),
);
const logged = (name) => log.filter((l) => l[0] === name);

let asked;
globalThis.fetch = async (url) => {
  asked = url;
  return json({ signed_url: 'wss://signed.test/call' });
};
sockets.length = 0;
const agentCall = openAgent(agentConfig, handlers);
await settle();
const line = sockets[0];
check('asks for a signed URL for the agent', asked.endsWith('/convai/conversation/get-signed-url?agent_id=agent_test'), asked);
check('connects with the signed URL, never the key', line?.url === 'wss://signed.test/call', line?.url);
line.readyState = 1;
line.onopen();
check('opens the conversation', line.sent[0]?.type === 'conversation_initiation_client_data', JSON.stringify(line.sent));
agentCall.send(new Float32Array(480), 48000);
check('holds audio until the agent says which format it takes', line.sent.length === 1, String(line.sent.length));
const hear = (type, key, body) => line.onmessage({ data: JSON.stringify({ type, [key]: body }) });
hear('conversation_initiation_metadata', 'conversation_initiation_metadata_event', { user_input_audio_format: 'pcm_16000', agent_output_audio_format: 'pcm_24000' });
check('reports ready', logged('onReady').length === 1);
agentCall.send(new Float32Array(480), 48000);
check('sends microphone audio at the agent’s rate', Buffer.from(line.sent[1]?.user_audio_chunk ?? '', 'base64').length === 320, JSON.stringify(line.sent[1]));
hear('ping', 'ping_event', { event_id: 7 });
check('answers pings', line.sent[2]?.type === 'pong' && line.sent[2].event_id === 7, JSON.stringify(line.sent[2]));
agentCall.tell('note');
check('can pass the agent a silent note', line.sent[3]?.type === 'contextual_update' && line.sent[3].text === 'note', JSON.stringify(line.sent[3]));
hear('user_transcript', 'user_transcription_event', { user_transcript: ' I feel tired ', event_id: 1 });
hear('agent_response', 'agent_response_event', { agent_response: '[gentle] That sounds [slow] heavy.', event_id: 2 });
check('passes on what the person said', logged('onUserText')[0]?.[1] === 'I feel tired', JSON.stringify(logged('onUserText')));
check('removes stage directions from the reply', logged('onAgentText')[0]?.[1] === 'That sounds heavy.', JSON.stringify(logged('onAgentText')));
const chunk = pcmBase64(new Float32Array([0, 1, -1]));
hear('audio', 'audio_event', { audio_base_64: chunk, event_id: 3 });
check('decodes speech at the agent’s rate', logged('onAudio')[0]?.[1].length === 3 && logged('onAudio')[0][2] === 24000);
hear('interruption', 'interruption_event', { event_id: 5 });
hear('audio', 'audio_event', { audio_base_64: chunk, event_id: 4 });
check('drops speech from before an interruption', logged('onInterrupt').length === 1 && logged('onAudio').length === 1, String(logged('onAudio').length));
line.onclose({ code: 1000, reason: '' });
check('a normal hang-up is not an error', logged('onEnd')[0]?.[1] === '', JSON.stringify(logged('onEnd')));

log.length = 0;
sockets.length = 0;
globalThis.fetch = async () => json({ detail: { message: 'missing permission' } }, 401);
const open = openAgent(agentConfig, handlers);
await settle();
check('tries the public address when the key cannot sign', sockets[0]?.url.endsWith('/v1/convai/conversation?agent_id=agent_test'), sockets[0]?.url);
sockets[0].onclose({ code: 1008, reason: 'Agent not found' });
check('reports why a call dropped', logged('onEnd')[0]?.[1] === 'Agent not found', JSON.stringify(logged('onEnd')));
open.close();

log.length = 0;
sockets.length = 0;
openAgent(agentConfig, handlers).close();
await settle();
check('closing before it connects stays silent', sockets.length === 0 && log.length === 0);

check('keeps audio unchanged at the same rate', resample(new Float32Array(4), 16000, 16000).length === 4);
check('PCM survives a round trip', Math.abs(pcmSamples(pcmBase64(new Float32Array([0.5])))[0] - 0.5) < 0.001);
check('only short bracketed tags are removed', withoutAudioTags('[calm] Hi') === 'Hi');

// --- saving a call to the chat ------------------------------------------------
check('a call with only the greeting saves nothing', spokenMessages([{ role: 'assistant', content: 'Hi' }], []).length === 0);
const saved = spokenMessages(
  [
    { role: 'assistant', content: 'Hi' },
    { role: 'user', content: 'I am so stressed about my exams' },
    { role: 'assistant', content: 'That sounds like a lot.' },
  ],
  [],
);
check('keeps the words and drops the greeting', saved.map((m) => m.content).join('|') === 'I am so stressed about my exams|That sounds like a lot.', JSON.stringify(saved));
check('mood comes from the classifier', !!saved[1].emotion);
const atRisk = spokenMessages([{ role: 'user', content: 'I want to die' }, { role: 'assistant', content: 'Are you safe right now?' }], []);
check('a crisis reply carries the help card', atRisk[1].widget === 'crisis', JSON.stringify(atRisk[1]));
const cutOff = spokenMessages([{ role: 'user', content: 'I want to die' }], []);
check('hanging up early still keeps the help card', cutOff[1]?.widget === 'crisis', JSON.stringify(cutOff));

// --- help shown during a call -------------------------------------------------
const me = (content) => ({ role: 'user', content });
const agent = { role: 'assistant', content: 'I hear you.' };
const during = (...turns) => voiceSupport(turns);
const show = (s) => JSON.stringify(s);
const mad = me("I'm so mad and I need to let out my anger");
let s = during(agent, mad);
check('anger is listened to before anyone is suggested', !s.counsellor && !s.crisis, show(s));
s = during(agent, mad, agent);
check('one answer is not enough', !s.counsellor, show(s));
check('the agent is warned one answer ahead', s.offerNext, show(s));
check('no warning before the first answer', !during(agent, mad).offerNext);
s = during(agent, mad, agent, me('he just never listens'), agent);
check('after two answers a counsellor is suggested', s.counsellor && !s.crisis, show(s));
check('anger never gets a breathing exercise', !s.breathing, show(s));
s = during(mad, agent, agent);
check('two answers in a row count once', !s.counsellor, show(s));
s = during(me('I am so stressed and overwhelmed'));
check('stress gets the breathing exercise at once', s.breathing && !s.counsellor, show(s));
s = during(me('can I talk to a school counsellor?'));
check('asking for a counsellor shows one at once', s.counsellor, show(s));
s = during(me('I need someone to talk to'));
check('asking for someone to talk to counts too', s.counsellor, show(s));
s = during(me("I don't want a therapist"));
check('turning a therapist down is not asking for one', !s.counsellor, show(s));
s = during(me('what should I cook tonight'), agent, me('pasta sounds good'), agent);
check('ordinary talk shows nothing', !s.counsellor && !s.crisis && !s.breathing, show(s));
s = during(mad, agent, me('ok whatever'), agent, me('Bro, I am feeling very energized today'), agent, me('yeah'), agent);
check('feeling better clears an earlier concern', !s.counsellor, show(s));
s = during(mad, agent, me('I am not feeling good at all'), agent);
check('"not good" does not count as better', s.counsellor, show(s));
s = during(me('I want to die'), agent, me('I feel better now'), agent);
check('feeling better never clears a crisis', s.crisis, show(s));
s = during(me('I want to die'));
check('a crisis shows the help card at once', s.crisis && !s.counsellor && !s.breathing, show(s));
s = during(me('I want to die'), agent, mad, agent);
check('the help card stays for the rest of the call', s.crisis, show(s));

// --- report -------------------------------------------------------------------
const failed = results.filter((r) => !r.ok);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(
  `${root}/test-results/junit-voice.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="voice" tests="${results.length}" failures="${failed.length}">\n` +
    results
      .map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`)
      .join('\n') +
    '\n</testsuite>\n',
);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
