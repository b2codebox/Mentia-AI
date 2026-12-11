// The only place that talks to ElevenLabs. Two ways to hold a voice conversation:
// openAgent() is a live call with an ElevenLabs agent, which writes the replies
// itself. Without an agent (or if it fails), transcribe() and synthesize() wrap
// the normal chat pipeline one turn at a time.
// Prototype scope: no proxy, no retries.

import type { VoiceConfig } from '../types';

export type { VoiceConfig };

const API = 'https://api.elevenlabs.io/v1';
export const STT_MODEL = 'scribe_v2';
/**
 * Newest and most natural first. Not every account or endpoint accepts each one,
 * so synthesize() works down the list and remembers the first that answers.
 */
export const TTS_MODELS = ['eleven_v4_turbo', 'eleven_v3', 'eleven_multilingual_v2'];
/** Long replies are cut for speech: the full text is in the chat, and credits are per character. */
export const MAX_SPOKEN_CHARS = 2000;

export const DEFAULT_VOICE: VoiceConfig = { enabled: false, apiKey: '', voiceId: '', agentId: '', remember: false };

/**
 * Serverless-proxy voice mode (Vercel): `/api/voice` holds the ElevenLabs key
 * server-side. Same sentinel trick as chat (see qwen.ts PROXY_API_KEY): the
 * sentinel lives in `apiKey`, means "no browser key — ask the server", and
 * must never be persisted to storage.
 */
export const PROXY_VOICE_KEY = '__mentia_proxy_voice__';

export function proxyVoiceConfig(): Partial<VoiceConfig> | null {
  const env = (import.meta as ImportMeta & { env?: ImportMetaEnv }).env;
  if (env?.VITE_MENTIA_PROXY_VOICE?.trim() !== '1') return null;
  const voiceId = env?.VITE_ELEVENLABS_VOICE_ID?.trim();
  const agentId = env?.VITE_ELEVENLABS_AGENT_ID?.trim();
  return {
    enabled: true,
    apiKey: PROXY_VOICE_KEY,
    ...(voiceId ? { voiceId } : {}),
    ...(agentId ? { agentId } : {}),
  };
}

export const isProxyVoice = (c: VoiceConfig) => c.apiKey === PROXY_VOICE_KEY;

export const voiceReady = (c: VoiceConfig) => c.enabled && !!c.apiKey.trim();

async function proxyFetch(
  action: string,
  payload: Record<string, unknown>,
  signal: AbortSignal,
): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch('/api/voice', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new VoiceError('Could not reach the voice service. Check your connection.');
  }
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const detail = (body?.error as { message?: string } | undefined)?.message ?? '';
    throw new VoiceError(detail || `The voice service returned HTTP ${res.status}.`, res.status);
  }
  return body ?? {};
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < buf.length; i += CHUNK) {
    binary += String.fromCharCode(...buf.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

function base64ToBlob(b64: string, type: string): Blob {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

/**
 * A key in .env.local turns live voice on at load, so nothing is typed in
 * Settings. Empty when no key is set, so saved settings are left alone.
 * The key is compiled into the bundle: never publish a build made this way.
 */
export function envVoiceConfig(): Partial<VoiceConfig> {
  // `env` is injected by Vite; it is undefined under plain Node (tests).
  const env = (import.meta as ImportMeta & { env?: ImportMetaEnv }).env;
  const apiKey = env?.VITE_ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return {};
  const voiceId = env?.VITE_ELEVENLABS_VOICE_ID?.trim();
  const agentId = env?.VITE_ELEVENLABS_AGENT_ID?.trim();
  return { enabled: true, apiKey, ...(voiceId ? { voiceId } : {}), ...(agentId ? { agentId } : {}) };
}

export class VoiceError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'VoiceError';
    this.status = status;
  }
}

/** ElevenLabs puts errors under `detail`: a string, an object, or a validation array. */
function errorDetail(body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => (d as { msg?: string })?.msg).filter(Boolean).join('; ');
  return (detail as { message?: string } | undefined)?.message ?? '';
}

/**
 * Proxy transport: translates the direct ElevenLabs calls this module makes
 * into `/api/voice` actions and re-wraps the JSON answers as Responses, so
 * listVoices/transcribe/synthesize/openCaptions/openAgent keep working
 * unchanged. Anything untranslatable is an honest error, not a silent key leak.
 */
async function proxyRequest(
  config: VoiceConfig,
  path: string,
  init: RequestInit,
  signal: AbortSignal,
): Promise<Response> {
  const json = async (data: unknown) =>
    new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });

  if (path === '/voices' && (!init.method || init.method === 'GET')) {
    const data = await proxyFetch('voices', {}, signal);
    const voices = (data.voices as Voice[] | undefined) ?? [];
    // The direct API returns raw provider rows; the proxy already maps them
    // to this module's Voice shape, so hand that shape straight back.
    return json({ voices });
  }

  if (path === '/speech-to-text' && init.method === 'POST') {
    const form = init.body as FormData;
    const file = form.get('file') as Blob | null;
    if (!file) throw new VoiceError('Nothing to transcribe.');
    const ext = file.type.includes('mp4') ? 'mp4' : file.type.includes('ogg') ? 'ogg' : 'webm';
    const data = await proxyFetch('transcribe', { audioBase64: await blobToBase64(file), ext }, signal);
    return json({ text: typeof data.text === 'string' ? data.text : '' });
  }

  const tts = /^\/text-to-speech\/([^?]+)\?output_format=/.exec(path);
  if (tts && init.method === 'POST') {
    const voiceId = decodeURIComponent(tts[1]);
    const body = JSON.parse(String(init.body ?? '{}')) as { text?: string; model_id?: string };
    const data = await proxyFetch(
      'synthesize',
      { text: body.text ?? '', voiceId, modelId: body.model_id ?? '' },
      signal,
    );
    const audioBase64 = typeof data.audioBase64 === 'string' ? data.audioBase64 : '';
    const contentType = typeof data.contentType === 'string' ? data.contentType : 'audio/mpeg';
    return new Response(base64ToBlob(audioBase64, contentType), {
      status: 200,
      headers: { 'Content-Type': contentType },
    });
  }

  if (path === '/single-use-token/realtime_scribe' && init.method === 'POST') {
    const data = await proxyFetch('token', { kind: 'realtime_scribe' }, signal);
    return json({ token: typeof data.token === 'string' ? data.token : '' });
  }

  if (path.startsWith('/convai/conversation/get-signed-url')) {
    const agentId = new URLSearchParams(path.split('?')[1] ?? '').get('agent_id') ?? config.agentId;
    const data = await proxyFetch('token', { kind: 'agent', agentId }, signal);
    return json({ signed_url: typeof data.signedUrl === 'string' ? data.signedUrl : '' });
  }

  throw new VoiceError('That voice call is not available through the proxy.');
}

async function request(config: VoiceConfig, path: string, init: RequestInit, signal: AbortSignal): Promise<Response> {
  if (isProxyVoice(config)) return proxyRequest(config, path, init, signal);
  let res: Response;
  try {
    res = await fetch(API + path, {
      ...init,
      signal,
      headers: { 'xi-api-key': config.apiKey.trim(), ...(init.headers as Record<string, string> | undefined) },
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new VoiceError('Could not reach ElevenLabs. Check your connection.');
  }
  if (res.ok) return res;
  let detail = '';
  try {
    detail = errorDetail(await res.json());
  } catch {
    /* non-JSON error body */
  }
  // ElevenLabs also answers 401 for unpaid invoices and empty quotas, where the key is fine.
  const billing = /payment|invoice|subscription|quota|credits/i.test(detail);
  const hint = !billing && (res.status === 401 || res.status === 403) ? ' Check the ElevenLabs key and its permissions.' : '';
  const trimmed = detail.length > 180 ? detail.slice(0, 177).trimEnd() + '…' : detail;
  throw new VoiceError((trimmed || `ElevenLabs returned HTTP ${res.status}.`) + hint, res.status);
}

export interface Voice {
  id: string;
  name: string;
  category: string;
  gender?: string;
  /** Name, description and labels joined, for matching on tone. */
  traits?: string;
}

export async function listVoices(config: VoiceConfig, signal: AbortSignal): Promise<Voice[]> {
  const res = await request(config, '/voices', { method: 'GET' }, signal);
  const body = (await res.json()) as {
    voices?: Array<{ voice_id: string; name: string; category?: string; description?: string; labels?: Record<string, string> }>;
  };
  return (body.voices ?? []).map((v) => ({
    id: v.voice_id,
    name: v.name,
    category: v.category ?? '',
    gender: v.labels?.gender,
    traits: [v.name, v.description, ...Object.values(v.labels ?? {})].join(' '),
  }));
}

const COMFORTING = /sooth|calm|warm|comfort|gentle|soft|reassur|tender/i;

/**
 * No voice ID is hardcoded: ElevenLabs retires its default voices, and free
 * accounts cannot use library voices over the API. Mentia should sound like a
 * comforting woman, so prefer a female voice described that way. Without one,
 * prefer a voice the account made itself, then whatever else it lists.
 */
export function pickVoice(voices: Voice[]): Voice | undefined {
  const score = (v: Voice) =>
    (v.gender?.toLowerCase() === 'female' ? 4 : 0) +
    (v.gender?.toLowerCase() === 'female' && COMFORTING.test(v.traits ?? '') ? 2 : 0) +
    (v.category === 'cloned' || v.category === 'generated' ? 1 : 0);
  // Sort is stable, so ties keep the account's own order.
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

let autoVoice: { key: string; id: string } | null = null;

async function resolveVoiceId(config: VoiceConfig, signal: AbortSignal): Promise<string> {
  if (config.voiceId.trim()) return config.voiceId.trim();
  const key = config.apiKey.trim();
  if (autoVoice?.key === key) return autoVoice.id;
  const voice = pickVoice(await listVoices(config, signal));
  if (!voice) throw new VoiceError('This ElevenLabs account has no voices. Add one, or paste a voice ID in Settings.');
  autoVoice = { key, id: voice.id };
  return voice.id;
}

/** Turns recorded audio into text. */
export async function transcribe(config: VoiceConfig, audio: Blob, signal: AbortSignal): Promise<string> {
  const ext = audio.type.includes('mp4') ? 'mp4' : audio.type.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('model_id', STT_MODEL);
  form.append('file', audio, `speech.${ext}`);
  // Otherwise "(sighs)" or "(background noise)" ends up in the chat as typed words.
  form.append('tag_audio_events', 'false');
  const res = await request(config, '/speech-to-text', { method: 'POST', body: form }, signal);
  const body = (await res.json()) as { text?: string };
  return (body.text ?? '').trim();
}

const REALTIME = 'wss://api.elevenlabs.io/v1/speech-to-text/realtime';
const PCM_RATES = [8000, 16000, 22050, 24000, 44100, 48000];

/** Microphone samples as base64 16-bit little-endian PCM, which the realtime API takes. */
export function pcmBase64(samples: Float32Array): string {
  const view = new DataView(new ArrayBuffer(samples.length * 2));
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 32768 : s * 32767, true);
  }
  let binary = '';
  for (let i = 0; i < view.byteLength; i++) binary += String.fromCharCode(view.getUint8(i));
  return btoa(binary);
}

export interface Captions {
  push: (samples: Float32Array, sampleRate: number) => void;
  close: () => void;
}

/**
 * Live words while the person is still talking. Display only: the message that
 * gets sent still comes from transcribe(), so a failure here only costs the
 * captions. Nothing connects until the first audio arrives.
 */
export function openCaptions(config: VoiceConfig, onText: (text: string) => void, onError: (message: string) => void): Captions {
  const ctrl = new AbortController();
  let socket: WebSocket | null = null;
  let started = false;
  let waiting: string[] = [];
  let settled = '';
  const join = (text: string) => `${settled} ${text}`.trim();
  const report = (message: string) => {
    if (!ctrl.signal.aborted) onError(`Live captions unavailable. ${message}`);
  };

  const connect = async (rate: number) => {
    // A browser WebSocket cannot send the key header, so trade the key for a single-use token.
    const res = await request(config, '/single-use-token/realtime_scribe', { method: 'POST' }, ctrl.signal);
    const { token } = (await res.json()) as { token: string };
    if (ctrl.signal.aborted) return;
    const query = new URLSearchParams({ model_id: 'scribe_v2_realtime', audio_format: `pcm_${rate}`, commit_strategy: 'vad', token });
    const ws = new WebSocket(`${REALTIME}?${query}`);
    socket = ws;
    ws.onopen = () => {
      waiting.forEach((m) => ws.send(m));
      waiting = [];
    };
    ws.onerror = () => report('The connection failed.');
    ws.onmessage = (event) => {
      const msg = JSON.parse(String(event.data)) as { message_type?: string; text?: string; error?: string };
      if (msg.message_type === 'partial_transcript') {
        const text = join(msg.text ?? '');
        if (text) onText(text);
      } else if (msg.message_type === 'committed_transcript') {
        settled = join(msg.text ?? '');
        if (settled) onText(settled);
      } else if (msg.error) {
        report(msg.error);
      }
    };
  };

  return {
    push(samples, rate) {
      if (ctrl.signal.aborted || !PCM_RATES.includes(rate)) return;
      const message = JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: pcmBase64(samples), commit: false, sample_rate: rate });
      if (socket?.readyState === 1) socket.send(message);
      // Hold audio while connecting, so the first words are not lost.
      else if (!socket || socket.readyState === 0) waiting.push(message);
      if (!started) {
        started = true;
        connect(rate).catch((err: unknown) => report(err instanceof Error ? err.message : ''));
      }
    },
    close() {
      ctrl.abort();
      socket?.close();
      waiting = [];
    },
  };
}

/** Strips Markdown so the voice does not read asterisks and link targets aloud. */
export function speakableText(markdown: string, max = MAX_SPOKEN_CHARS): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~|]/g, '')
    // A line break is a pause: give lines without punctuation a full stop.
    .replace(/([^.!?:;,\s])[ \t]*\n+/g, '$1. ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 0 ? cut.slice(0, end + 1) : cut;
}

let workingModel: { key: string; model: string } | null = null;
/** The model behind the last successful speech, for the settings test. */
export const lastModel = () => workingModel?.model ?? '';

/** Turns reply text into MP3 audio. */
export async function synthesize(config: VoiceConfig, text: string, signal: AbortSignal): Promise<Blob> {
  const voiceId = await resolveVoiceId(config, signal);
  const key = config.apiKey.trim();
  const from = workingModel?.key === key ? TTS_MODELS.indexOf(workingModel.model) : 0;
  const models = TTS_MODELS.slice(from);
  const spoken = speakableText(text);
  for (let i = 0; ; i++) {
    try {
      const res = await request(
        config,
        `/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // Only the two settings every model here accepts; v4 has no speed or style.
          // Stability 0.7 keeps delivery even and calm (lower reads breathy and dramatic).
          body: JSON.stringify({ text: spoken, model_id: models[i], voice_settings: { stability: 0.7, similarity_boost: 0.75 } }),
        },
        signal,
      );
      const audio = await res.blob();
      workingModel = { key, model: models[i] };
      return audio;
    } catch (err) {
      // These statuses can mean "not this model". A bad key, billing or network
      // problem would fail the same way for every model, so it is thrown at once.
      const maybeModel = err instanceof VoiceError && [400, 403, 404, 422].includes(err.status ?? 0);
      if (!maybeModel || i === models.length - 1) throw err;
    }
  }
}

const AGENT_SOCKET = 'wss://api.elevenlabs.io/v1/convai/conversation';
const AGENT_TIMEOUT_MS = 10000;

export interface AgentHandlers {
  onReady: () => void;
  onUserText: (text: string) => void;
  onAgentText: (text: string) => void;
  /** The person talked over the agent, so only part of its last line was said. */
  onAgentCorrection: (text: string) => void;
  onAudio: (samples: Float32Array, sampleRate: number) => void;
  onInterrupt: () => void;
  /** The call is over. `error` is empty when it ended normally. */
  onEnd: (error: string) => void;
}

export interface AgentCall {
  send: (samples: Float32Array, sampleRate: number) => void;
  /** Background information for the agent. It is not spoken and does not interrupt. */
  tell: (note: string) => void;
  close: () => void;
}

/** Expressive voices put stage directions such as "[gentle]" in the text. */
export const withoutAudioTags = (text: string) => text.replace(/\[[^\][\n]{1,40}\]\s*/g, '').trim();

/** Converts microphone audio to the rate the agent expects. */
export function resample(samples: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return samples;
  const out = new Float32Array(Math.floor((samples.length * to) / from));
  const step = from / to;
  for (let i = 0; i < out.length; i++) {
    // Average the input this output sample covers, so downsampling does not alias.
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.min(samples.length, Math.floor((i + 1) * step)));
    let sum = 0;
    for (let j = start; j < end; j++) sum += samples[j];
    out[i] = sum / (end - start);
  }
  return out;
}

/** The reverse of pcmBase64. */
export function pcmSamples(base64: string): Float32Array {
  const binary = atob(base64);
  const out = new Float32Array(binary.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const v = binary.charCodeAt(i * 2) | (binary.charCodeAt(i * 2 + 1) << 8);
    out[i] = (v >= 32768 ? v - 65536 : v) / 32768;
  }
  return out;
}

const pcmRate = (format: string) => Number(/^pcm_(\d+)$/.exec(format)?.[1] ?? 0);

interface AgentEvent {
  type?: string;
  conversation_initiation_metadata_event?: { user_input_audio_format: string; agent_output_audio_format: string };
  audio_event?: { audio_base_64: string; event_id: number };
  interruption_event?: { event_id: number };
  user_transcription_event?: { user_transcript: string };
  agent_response_event?: { agent_response: string };
  agent_response_correction_event?: { corrected_agent_response: string };
  ping_event?: { event_id: number };
  error_event?: { message?: string; error_name?: string };
}

/** Starts a live, two-way call with an ElevenLabs agent. */
export function openAgent(config: VoiceConfig, on: AgentHandlers): AgentCall {
  const ctrl = new AbortController();
  let socket: WebSocket | null = null;
  let inputRate = 0;
  let outputRate = 0;
  let interrupted = 0;
  let over = false;

  const end = (error: string) => {
    if (over || ctrl.signal.aborted) return;
    over = true;
    clearTimeout(timeout);
    socket?.close();
    on.onEnd(error);
  };
  const timeout = setTimeout(() => end('The agent did not answer.'), AGENT_TIMEOUT_MS);

  const receive = (ws: WebSocket, msg: AgentEvent) => {
    switch (msg.type) {
      case 'conversation_initiation_metadata': {
        const meta = msg.conversation_initiation_metadata_event;
        inputRate = pcmRate(meta?.user_input_audio_format ?? '');
        outputRate = pcmRate(meta?.agent_output_audio_format ?? '');
        if (!inputRate || !outputRate) return end('Set the agent’s audio formats to PCM.');
        clearTimeout(timeout);
        on.onReady();
        break;
      }
      case 'audio':
        // Audio from before an interruption can still be in flight.
        if (msg.audio_event && msg.audio_event.event_id >= interrupted) on.onAudio(pcmSamples(msg.audio_event.audio_base_64), outputRate);
        break;
      case 'interruption':
        interrupted = msg.interruption_event?.event_id ?? interrupted;
        on.onInterrupt();
        break;
      case 'user_transcript': {
        const text = msg.user_transcription_event?.user_transcript.trim();
        if (text) on.onUserText(text);
        break;
      }
      case 'agent_response': {
        const text = withoutAudioTags(msg.agent_response_event?.agent_response ?? '');
        if (text) on.onAgentText(text);
        break;
      }
      case 'agent_response_correction': {
        const text = withoutAudioTags(msg.agent_response_correction_event?.corrected_agent_response ?? '');
        if (text) on.onAgentCorrection(text);
        break;
      }
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', event_id: msg.ping_event?.event_id }));
        break;
      case 'client_error':
        end(msg.error_event?.message || msg.error_event?.error_name || 'The agent reported an error.');
        break;
    }
  };

  /**
   * With a voice ID set, the call first asks the agent to speak in that voice.
   * The agent only accepts it when "Voice ID" overrides are allowed in its
   * Security settings; if it refuses (or the voice is gone), the call quietly
   * reconnects in the agent's own dashboard voice instead of failing.
   */
  const voiceOverride = config.voiceId.trim();
  const connect = async (useVoice: boolean) => {
    const agent = encodeURIComponent(config.agentId.trim());
    let url = `${AGENT_SOCKET}?agent_id=${agent}`;
    try {
      const res = await request(config, `/convai/conversation/get-signed-url?agent_id=${agent}`, { method: 'GET' }, ctrl.signal);
      url = ((await res.json()) as { signed_url: string }).signed_url;
    } catch {
      // A public agent needs no signature, so a key without ElevenAgents access can still connect.
    }
    if (ctrl.signal.aborted || over) return;
    const ws = new WebSocket(url);
    socket = ws;
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          type: 'conversation_initiation_client_data',
          ...(useVoice ? { conversation_config_override: { tts: { voice_id: voiceOverride } } } : {}),
        }),
      );
    ws.onmessage = (event) => {
      const msg = JSON.parse(String(event.data)) as AgentEvent;
      if (useVoice && !inputRate && msg.type === 'client_error') return retryWithoutVoice(ws);
      receive(ws, msg);
    };
    ws.onclose = (event) => {
      if (socket !== ws) return;
      // Refused before the call started: try again in the agent's own voice.
      if (useVoice && !inputRate && !over && !ctrl.signal.aborted) return retryWithoutVoice(ws);
      end(event.code === 1000 ? '' : event.reason || 'The connection to the agent was lost.');
    };
  };
  const retryWithoutVoice = (ws: WebSocket) => {
    socket = null;
    ws.close();
    connect(false).catch(() => end('Could not connect to the agent.'));
  };

  connect(Boolean(voiceOverride)).catch(() => end('Could not connect to the agent.'));

  return {
    send(samples, rate) {
      if (over || !inputRate || socket?.readyState !== 1) return;
      socket.send(JSON.stringify({ user_audio_chunk: pcmBase64(resample(samples, rate, inputRate)) }));
    },
    tell(note) {
      if (over || socket?.readyState !== 1) return;
      socket.send(JSON.stringify({ type: 'contextual_update', text: note }));
    },
    close() {
      ctrl.abort();
      clearTimeout(timeout);
      socket?.close();
    },
  };
}
