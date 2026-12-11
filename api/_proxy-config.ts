/**
 * Shared server-side proxy config (Vercel serverless).
 *
 * This file runs ONLY on the server (imported by api/*). Env vars here have
 * NO VITE_ prefix, so Vite never inlines them into the browser bundle:
 *
 *   AI_API_KEY        OpenAI-compatible provider key (Gemini/Qwen/OpenRouter…)
 *   AI_BASE_URL       provider base URL  (default: Gemini OpenAI-compatible)
 *   AI_MODEL          model name         (default: gemini-3.5-flash-lite)
 *   ELEVENLABS_API_KEY
 *   ELEVENLABS_VOICE_ID   optional; blank = first suitable voice on account
 *   ELEVENLABS_AGENT_ID   optional; enables the live agent call
 *
 * When a betreff key is absent the matching route answers 503 and the client
 * falls back to the simulated/canned demo — so deploying with NO env vars is
 * safe and fully functional.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ProxyConfig {
  ai: { apiKey: string; baseUrl: string; model: string } | null;
  voice: { apiKey: string; voiceId: string; agentId: string } | null;
}

const DEFAULT_AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
const DEFAULT_AI_MODEL = 'gemini-3.5-flash-lite';

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

export function proxyConfigFromEnv(env: Record<string, string | undefined> = process.env): ProxyConfig {
  const aiKey = clean(env.AI_API_KEY);
  const voiceKey = clean(env.ELEVENLABS_API_KEY);
  return {
    ai: aiKey
      ? {
          apiKey: aiKey,
          baseUrl: clean(env.AI_BASE_URL) || DEFAULT_AI_BASE_URL,
          model: clean(env.AI_MODEL) || DEFAULT_AI_MODEL,
        }
      : null,
    voice: voiceKey
      ? {
          apiKey: voiceKey,
          voiceId: clean(env.ELEVENLABS_VOICE_ID),
          agentId: clean(env.ELEVENLABS_AGENT_ID),
        }
      : null,
  };
}

/** Minimal req/res surface so the handlers stay testable without Vercel types. */
export interface ProxyReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  url?: string;
}

export interface ProxyRes {
  status: (code: number) => ProxyRes;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  send: (body: unknown) => void;
  write: (chunk: Uint8Array) => void;
  end: (body?: unknown) => void;
}

export function sendJson(res: ProxyRes, code: number, body: unknown): void {
  res.status(code);
  res.setHeader('Content-Type', 'application/json');
  res.json(body);
}

/** Upstream errors must never echo keys or provider internals beyond a short message. */
export function sendError(res: ProxyRes, code: number, message: string): void {
  sendJson(res, code, { error: { message } });
}

/** Guard against absurd payloads; chat prompts here are capped well below this. */
export const MAX_BODY_CHARS = 200_000;

export function readBodyObject(req: ProxyReq): Record<string, unknown> | null {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  try {
    if (JSON.stringify(body).length > MAX_BODY_CHARS) return null;
  } catch {
    return null;
  }
  return body as Record<string, unknown>;
}

export function stringField(obj: Record<string, unknown>, key: string): string {
  const v = obj[key];
  return typeof v === 'string' ? v : '';
}

/** Decode a base64 payload (audio in/out) to bytes. */
export function base64ToBytes(b64: string): Uint8Array {
  return Uint8Array.from(Buffer.from(b64, 'base64'));
}

export function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}
