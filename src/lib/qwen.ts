// Minimal OpenAI-compatible streaming client. Google's Gemini API exposes an
// OpenAI-compatible surface (and a usable free tier), so it is the default;
// Qwen/DashScope, OpenRouter and local Ollama/vLLM work through the same code.
// Prototype scope: no retries, no token accounting.

import type { AIConfig, Mode } from '../types';
import { MENTIA_MANIFEST, SHARED_GUARDRAIL } from '../prompts/manifest.ts';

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
};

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
  };
}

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

/** Keeps the last few turns so a prototype does not blow through a free tier. */
export function buildMessages(mode: Mode, history: HistoryMessage[], maxTurns = 8) {
  return [
    { role: 'system' as const, content: SYSTEM_PROMPTS[mode] },
    ...history
      .filter((m) => m.content.trim().length > 0)
      .slice(-maxTurns)
      .map((m) => ({ role: m.role, content: m.content })),
  ];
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
): Promise<string> {
  const url = config.baseUrl.replace(/\/+$/, '') + '/chat/completions';
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model.trim(),
        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 400,
      }),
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
