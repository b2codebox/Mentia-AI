// Minimal OpenAI-compatible streaming client. Google's Gemini API exposes an
// OpenAI-compatible surface (and a usable free tier), so it is the default;
// Qwen/DashScope, OpenRouter and local Ollama/vLLM work through the same code.
// Prototype scope: no retries, no token accounting.

import type { AIConfig, Mode } from '../types';
import { MENTIA_MANIFEST, MANIFEST_VERSION, SHARED_GUARDRAIL, renderManifest, renderThinkDirective } from '../prompts/manifest.ts';

export type { AIConfig };

export const AI_PRESETS = [
  {
    id: 'gemini',
    label: 'Google Gemini (free tier)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    // Model names matter: Google retires them. If this one is rejected, the
    // error text names the replacement — update it here and in README/AGENTS.
    model: 'gemini-3.5-flash-lite',
  },
  {
    id: 'gemini-flash',
    label: 'Gemini · Flash',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-3.5-flash',
  },
  {
    id: 'dashscope',
    label: 'Qwen · DashScope (international)',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-flash',
  },
  {
    id: 'dashscope-cn',
    label: 'Qwen · DashScope (China)',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-flash',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter (browser-friendly)',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'qwen/qwen3-30b-a3b-instruct',
  },
  {
    id: 'local',
    label: 'Local (Ollama / vLLM)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen3',
  },
] as const;

export const DEFAULT_AI: AIConfig = {
  enabled: false,
  baseUrl: AI_PRESETS[0].baseUrl,
  model: AI_PRESETS[0].model,
  apiKey: '',
  remember: false,
  /** Opt-in: send reasoning_effort when Think is on. Off until an endpoint is known to accept it. */
  reasoning: false,
};

/**
 * Hosts whose OpenAI-compatible surface is known to accept `reasoning_effort`.
 *
 * Deliberately empty: it could not be verified from this workspace, and a strict
 * gateway answers an unknown field with a 400. Sending it is therefore an
 * explicit opt-in in Settings, and this list stays a record of what has been
 * checked rather than a guess. Add a host here only with evidence, then the
 * field is sent automatically for it.
 */
export const REASONING_HOSTS: string[] = [];

/** True when the request should carry a reasoning parameter. */
export function usesReasoning(config: AIConfig, think: boolean): boolean {
  if (!think) return false;
  if (REASONING_HOSTS.some((h) => config.baseUrl.includes(h))) return true;
  return !!config.reasoning;
}

/**
 * Demo shortcut: if VITE_AI_API_KEY was set when the bundle was built, live mode
 * is already on at load, so a demo needs no typing. VITE_QWEN_API_KEY is still
 * read as a fallback from the earlier Qwen-only build.
 */
export function envAIConfig(): AIConfig {
  // `env` is injected by Vite; it is undefined under plain Node (tests).
  const env = (import.meta as ImportMeta & { env?: ImportMetaEnv }).env;
  const key = env?.VITE_AI_API_KEY?.trim() || env?.VITE_QWEN_API_KEY?.trim();
  if (!key) return DEFAULT_AI;
  return {
    enabled: true,
    baseUrl: env?.VITE_AI_BASE_URL?.trim() || env?.VITE_QWEN_BASE_URL?.trim() || DEFAULT_AI.baseUrl,
    model: env?.VITE_AI_MODEL?.trim() || env?.VITE_QWEN_MODEL?.trim() || DEFAULT_AI.model,
    apiKey: key,
    remember: false,
    reasoning: false,
  };
}

/**
 * Serverless-proxy mode (Vercel): when the deployment provides
 * `/api/chat` (see api/chat.ts), the browser sends NO key at all — the
 * server holds AI_API_KEY. The config detects this by a sentinel stored in
 * the `apiKey` field: PROXY_API_KEY. It is never a real credential and must
 * never be persisted to storage (the store strips it before saving).
 * Turns live mode on without any VITE_ build-time key.
 */
export const PROXY_API_KEY = '__mentia_proxy__';

export function proxyAIConfig(): AIConfig | null {
  const env = (import.meta as ImportMeta & { env?: ImportMetaEnv }).env;
  if (env?.VITE_MENTIA_PROXY_CHAT?.trim() !== '1') return null;
  return {
    enabled: true,
    baseUrl: '/api',
    model: 'proxy',
    apiKey: PROXY_API_KEY,
    remember: false,
    reasoning: false,
  };
}

export const isProxyConfig = (c: AIConfig) => c.apiKey === PROXY_API_KEY;

/** The key is only used when all three fields are present and the toggle is on. */
export const aiReady = (c: AIConfig) => c.enabled && !!c.apiKey.trim() && !!c.baseUrl.trim() && !!c.model.trim();

/**
 * Mentia AI's prompt is the versioned manifest in src/prompts/manifest.ts, so
 * the rules the model follows and the rules we document cannot drift apart.
 * Chat and Work keep short prompts plus the shared guardrail.
 */
const SYSTEM_PROMPTS: Record<Mode, string> = {
  mentia: MENTIA_MANIFEST,
  chat: `You are a concise, helpful assistant. Reply in at most 120 words and use Markdown when it helps. ${SHARED_GUARDRAIL}`,
  work: [
    'You are a practical assistant for a teacher.',
    'Give structured, ready-to-use answers: plans, rubrics, summaries, emails.',
    'Reply in at most 150 words and prefer lists over long paragraphs.',
    SHARED_GUARDRAIL,
  ].join(' '),
};

export interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface BuildOptions {
  /** Keeps the last few turns so a prototype does not blow through a free tier. */
  maxTurns?: number;
  /** Think mode: append the deliberation block. Never replaces the base prompt. */
  think?: boolean;
}

/**
 * The system prompt is always the base text first, in full. Think mode appends
 * to it, so the safety rules and the ladder are identical in both states.
 */
export function systemPromptFor(mode: Mode, think = false): string {
  if (mode === 'mentia') return think ? renderManifest(MANIFEST_VERSION, { think: true }) : MENTIA_MANIFEST;
  return think ? `${SYSTEM_PROMPTS[mode]}\n\n${renderThinkDirective()}` : SYSTEM_PROMPTS[mode];
}

export function buildMessages(mode: Mode, history: HistoryMessage[], options: BuildOptions | number = {}) {
  // Older callers passed maxTurns positionally; keep that working.
  const { maxTurns = 8, think = false } = typeof options === 'number' ? { maxTurns: options } : options;
  return [
    { role: 'system' as const, content: systemPromptFor(mode, think) },
    ...history
      .filter((m) => m.content.trim().length > 0)
      .slice(-maxTurns)
      .map((m) => ({ role: m.role, content: m.content })),
  ];
}

/**
 * Request body, kept pure so the wire format is testable without a network.
 *
 * Think raises the token budget only when a reasoning parameter is actually
 * sent, because reasoning tokens are billed against `max_tokens`: leaving it at
 * 400 would let a thinking model spend the whole budget and stream back nothing.
 */
export function buildRequestBody(
  config: AIConfig,
  messages: Array<{ role: string; content: string }>,
  options: { think?: boolean } = {},
) {
  const think = !!options.think;
  const reasoning = usesReasoning(config, think);
  return {
    model: config.model.trim(),
    messages,
    stream: true,
    temperature: reasoning ? 1 : 0.7,
    max_tokens: reasoning ? 800 : 400,
    ...(reasoning ? { reasoning_effort: 'low' as const } : {}),
  };
}

/** Extracts `delta.content` from one SSE `data:` line. Returns null for noise. */
export function parseSseLine(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return null;
  const payload = trimmed.slice(5).trim();
  if (!payload || payload === '[DONE]') return null;
  try {
    const json = JSON.parse(payload);
    const delta = json?.choices?.[0]?.delta;
    const content = delta?.content;
    return typeof content === 'string' && content.length > 0 ? content : null;
  } catch {
    return null;
  }
}

export class AIError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AIError';
    this.status = status;
  }
}

/**
 * Streams a completion, calling `onToken` with each fragment as it arrives.
 * Throws AIError with a human-readable message if the request fails, so the
 * caller can fall back to canned replies.
 */
export async function streamChat(
  config: AIConfig,
  messages: Array<{ role: string; content: string }>,
  onToken: (text: string) => void,
  signal: AbortSignal,
  options: { think?: boolean } = {},
): Promise<string> {
  const proxy = isProxyConfig(config);
  // Proxy mode posts to the serverless route directly; direct mode appends
  // /chat/completions to the provider base URL (OpenAI-compatible shape).
  const url = proxy ? '/api/chat' : config.baseUrl.replace(/\/+$/, '') + '/chat/completions';
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        // Proxy mode: the server route holds the real key; send none.
        ...(proxy ? {} : { Authorization: `Bearer ${config.apiKey.trim()}` }),
      },
      body: JSON.stringify(
        proxy
          ? { messages, think: !!options.think }
          : buildRequestBody(config, messages, options),
      ),
    });
  } catch (err) {
    if (signal.aborted) throw err;
    // A browser reports CORS failures and DNS failures identically: "Failed to fetch".
    throw new AIError(
      'Could not reach the endpoint. Check the base URL, your connection, or whether the provider allows browser (CORS) requests.',
    );
  }

  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      // OpenAI returns {error:{message}}; Gemini-style endpoints return [{error:{message}}].
      const pick = (v: unknown) => {
        if (!v || typeof v !== 'object') return '';
        const o = v as { error?: { message?: string }; message?: string };
        return o.error?.message ?? o.message ?? '';
      };
      detail = Array.isArray(body) ? body.map(pick).find(Boolean) ?? '' : pick(body);
    } catch {
      /* non-JSON error body */
    }
    const retired = /no longer available|not found|does not exist|deprecated|unsupported model/i.test(detail);
    const hint = retired
      ? ' That model name looks retired — try another one in the Model field.'
      : res.status === 400 || res.status === 401 || res.status === 403
        ? ' Check the API key and that the model name is available on your plan.'
        : '';
    // Keep the message readable in a toast; the full text is long and repeats itself.
    const trimmed = detail.length > 180 ? detail.slice(0, 177).trimEnd() + '…' : detail;
    throw new AIError((trimmed ? trimmed + '.' : `The endpoint returned HTTP ${res.status}.`) + hint, res.status);
  }

  if (!res.body) throw new AIError('The response had no body to stream.');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE frames are separated by blank lines; keep the tail for the next chunk.
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      for (const line of frame.split(/\r?\n/)) {
        const token = parseSseLine(line);
        if (token) {
          full += token;
          onToken(token);
        }
      }
    }
  }

  if (!full.trim()) throw new AIError('The model returned an empty reply.');
  return full;
}
