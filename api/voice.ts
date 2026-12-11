/**
 * Proxied ElevenLabs voice calls (server-only API key).
 *
 * The browser client (src/lib/elevenlabs.ts) keeps its direct mode for a
 * locally-typed key. When this deployment is configured, the client instead
 * calls this route with small JSON actions and NEVER sends a key:
 *
 *   POST /api/voice { action: 'voices' }
 *     -> { voices: [...] }            (same shape the client already maps)
 *   POST /api/voice { action: 'transcribe', audioBase64, ext }
 *     -> { text }
 *   POST /api/voice { action: 'synthesize', text, voiceId?, modelId }
 *     -> { audioBase64, contentType, modelId }
 *   POST /api/voice { action: 'token', kind: 'realtime_scribe' | 'agent' }
 *     -> { token } or { signedUrl }
 *
 * 503 when ELEVENLABS_API_KEY is not configured; the client then stays in
 * simulated voice mode. Upstream failures answer with a short message and
 * the upstream status — never the key, never raw provider bodies.
 *
 * Server note: Vercel functions parse JSON bodies for us; audio rides as
 * base64 inside JSON, which keeps this one handler simple. Recordings here
 * are a few seconds of speech, well inside function limits. Streaming the
 * realtime/agent WEBSOCKETS still connects browser -> ElevenLabs directly,
 * but with a single-use token minted here, so no key ever reaches the page.
 */
import {
  base64ToBytes,
  bytesToBase64,
  proxyConfigFromEnv,
  readBodyObject,
  sendError,
  stringField,
  type ProxyReq,
  type ProxyRes,
} from './_proxy-config.js';

export const config = { runtime: 'nodejs' };

const API = 'https://api.elevenlabs.io/v1';
const MAX_SPOKEN_CHARS = 2000;
// Same model ladder as the client, so proxy and direct modes sound identical.
const TTS_MODELS = ['eleven_v4_turbo', 'eleven_v3', 'eleven_multilingual_v2'];

interface VoiceConfig {
  apiKey: string;
  voiceId: string;
  agentId: string;
}

interface VoiceLite {
  id: string;
  name: string;
  category: string;
  gender?: string;
  traits: string;
  ownedByUser?: boolean;
}

async function eleven(
  voice: VoiceConfig,
  path: string,
  init: RequestInit,
): Promise<Response> {
  const res = await fetch(API + path, {
    ...init,
    headers: { 'xi-api-key': voice.apiKey, ...(init.headers as Record<string, string> | undefined) },
  });
  if (res.ok) return res;
  let detail = '';
  try {
    const body = (await res.json()) as { detail?: unknown };
    if (typeof body?.detail === 'string') detail = body.detail;
    else if (Array.isArray(body?.detail)) {
      detail = (body.detail as Array<{ msg?: string }>)
        .map((d) => d?.msg)
        .filter(Boolean)
        .join('; ');
    } else {
      detail = (body?.detail as { message?: string } | undefined)?.message ?? '';
    }
  } catch {
    /* non-JSON error body */
  }
  const trimmed = detail.length > 180 ? `${detail.slice(0, 177).trimEnd()}…` : detail;
  throw Object.assign(new Error(trimmed || `ElevenLabs returned HTTP ${res.status}.`), { status: res.status });
}

function mapVoices(body: {
  voices?: Array<{ voice_id: string; name: string; category?: string; description?: string; labels?: Record<string, string> }>;
}): VoiceLite[] {
  return (body.voices ?? []).map((v) => ({
    id: v.voice_id,
    name: v.name,
    category: v.category ?? '',
    gender: v.labels?.gender,
    traits: [v.name, v.description, ...Object.values(v.labels ?? {})].join(' '),
    ownedByUser: v.category === 'cloned' || v.category === 'generated',
  }));
}

const COMFORTING = /sooth|calm|warm|comfort|gentle|soft|reassur|tender/i;

/** Mirror of the client's pickVoice(): comforting female first, own voices next. */
function pickVoice(voices: VoiceLite[]): VoiceLite | undefined {
  const score = (v: VoiceLite) =>
    (v.gender?.toLowerCase() === 'female' ? 4 : 0) +
    (v.gender?.toLowerCase() === 'female' && COMFORTING.test(v.traits ?? '') ? 2 : 0) +
    (v.category === 'cloned' || v.category === 'generated' ? 1 : 0);
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}

async function resolveVoiceId(voice: VoiceConfig): Promise<string> {
  if (voice.voiceId) return voice.voiceId;
  const res = await eleven(voice, '/voices', { method: 'GET' });
  const picked = pickVoice(mapVoices((await res.json()) as never));
  if (!picked) throw Object.assign(new Error('This ElevenLabs account has no voices.'), { status: 422 });
  return picked.id;
}

export default async function handler(req: ProxyReq, res: ProxyRes): Promise<void> {
  if (req.method !== 'POST') {
    sendError(res, 405, 'Method not allowed. Use POST.');
    return;
  }

  const { voice } = proxyConfigFromEnv();
  if (!voice) {
    sendError(res, 503, 'Live voice is not configured on this deployment.');
    return;
  }

  const body = readBodyObject(req);
  if (!body) {
    sendError(res, 400, 'Expected a JSON body.');
    return;
  }
  const action = stringField(body, 'action');

  try {
    switch (action) {
      case 'voices': {
        const upstream = await eleven(voice, '/voices', { method: 'GET' });
        const payload = (await upstream.json()) as never;
        res.status(200);
        res.setHeader('Content-Type', 'application/json');
        res.json({ voices: mapVoices(payload) });
        return;
      }

      case 'transcribe': {
        const audioBase64 = stringField(body, 'audioBase64');
        const extRaw = stringField(body, 'ext').toLowerCase();
        const ext = extRaw === 'mp4' || extRaw === 'ogg' ? extRaw : 'webm';
        if (!audioBase64 || audioBase64.length > 12_000_000) {
          sendError(res, 400, 'Missing or oversized audio.');
          return;
        }
        const form = new FormData();
        form.append('model_id', 'scribe_v2');
        form.append('file', new Blob([base64ToBytes(audioBase64) as BlobPart], { type: `audio/${ext}` }), `speech.${ext}`);
        form.append('tag_audio_events', 'false');
        const upstream = await eleven(voice, '/speech-to-text', { method: 'POST', body: form });
        const payload = (await upstream.json()) as { text?: string };
        res.status(200);
        res.setHeader('Content-Type', 'application/json');
        res.json({ text: (payload.text ?? '').trim() });
        return;
      }

      case 'synthesize': {
        const text = stringField(body, 'text').slice(0, MAX_SPOKEN_CHARS);
        if (!text.trim()) {
          sendError(res, 400, 'Nothing to speak.');
          return;
        }
        const requestedVoice = stringField(body, 'voiceId') || voice.voiceId;
        const voiceId = requestedVoice || (await resolveVoiceId(voice));
        const requestedModel = stringField(body, 'modelId');
        const models = TTS_MODELS.includes(requestedModel)
          ? [requestedModel, ...TTS_MODELS.filter((m) => m !== requestedModel)]
          : TTS_MODELS;

        let lastErr: unknown = null;
        for (const model of models) {
          try {
            const upstream = await eleven(
              voice,
              `/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  text,
                  model_id: model,
                  voice_settings: { stability: 0.5, similarity_boost: 0.75 },
                }),
              },
            );
            const audio = new Uint8Array(await upstream.arrayBuffer());
            res.status(200);
            res.setHeader('Content-Type', 'application/json');
            res.json({ audioBase64: bytesToBase64(audio), contentType: 'audio/mpeg', modelId: model });
            return;
          } catch (err) {
            lastErr = err;
            const status = (err as { status?: number })?.status ?? 0;
            // Not every account accepts every model; billing/auth/network
            // failures would fail identically for all of them — stop early.
            if (![400, 403, 404, 422].includes(status)) throw err;
          }
        }
        throw lastErr;
      }

      case 'token': {
        const kind = stringField(body, 'kind');
        if (kind === 'realtime_scribe') {
          const upstream = await eleven(voice, '/single-use-token/realtime_scribe', { method: 'POST' });
          const payload = (await upstream.json()) as { token?: string };
          res.status(200);
          res.setHeader('Content-Type', 'application/json');
          res.json({ token: payload.token ?? '' });
          return;
        }
        if (kind === 'agent') {
          const agentId = stringField(body, 'agentId') || voice.agentId;
          if (!agentId) {
            sendError(res, 400, 'No agent is configured on this deployment.');
            return;
          }
          const upstream = await eleven(
            voice,
            `/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`,
            { method: 'GET' },
          );
          const payload = (await upstream.json()) as { signed_url?: string };
          res.status(200);
          res.setHeader('Content-Type', 'application/json');
          res.json({ signedUrl: payload.signed_url ?? '' });
          return;
        }
        sendError(res, 400, 'Unknown token kind.');
        return;
      }

      default:
        sendError(res, 400, 'Unknown action.');
    }
  } catch (err) {
    const status = (err as { status?: number })?.status;
    const message = err instanceof Error ? err.message : 'Voice request failed.';
    sendError(res, typeof status === 'number' && status >= 400 && status < 600 ? status : 502, message);
  }
}
