/**
 * Proxied chat completions (server-only API key).
 *
 * POST /api/chat  { messages: [{role, content}], think?: boolean }
 *   -> streams the provider's SSE straight through (same wire format the
 *      browser client already parses), so the client needs no new code path
 *      beyond pointing at this route.
 *   -> 503 {error} when AI_API_KEY is not configured on the server; the
 *      client then falls back to canned demo replies.
 *
 * The provider base URL / model are server configuration (AI_BASE_URL /
 * AI_MODEL), never taken from the request body — a visitor cannot redirect
 * this route at an arbitrary endpoint with this deployment's key.
 */
import {
  proxyConfigFromEnv,
  readBodyObject,
  sendError,
  type ProxyReq,
  type ProxyRes,
} from './_proxy-config.js'; // .js: Vercel compiles each file, so no .ts exists at runtime

export const config = { runtime: 'nodejs' };

interface ChatMessage {
  role: string;
  content: string;
}

function validMessages(body: Record<string, unknown>): ChatMessage[] | null {
  const raw = body.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 64) return null;
  const messages: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== 'system' && role !== 'user' && role !== 'assistant') return null;
    if (typeof content !== 'string' || content.length > 20_000) return null;
    messages.push({ role, content });
  }
  return messages;
}

export default async function handler(req: ProxyReq, res: ProxyRes): Promise<void> {
  if (req.method !== 'POST') {
    sendError(res, 405, 'Method not allowed. Use POST.');
    return;
  }

  const { ai } = proxyConfigFromEnv();
  if (!ai) {
    sendError(res, 503, 'Live chat is not configured on this deployment.');
    return;
  }

  const body = readBodyObject(req);
  if (!body) {
    sendError(res, 400, 'Expected a JSON body.');
    return;
  }
  const messages = validMessages(body);
  if (!messages) {
    sendError(res, 400, 'Invalid messages payload.');
    return;
  }

  // Reasoning is forwarded only when Think is on; the provider decides whether
  // it accepts the field (same opt-in spirit as the direct client).
  const think = body.think === true;

  let upstream: Response;
  try {
    upstream = await fetch(`${ai.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey}`,
      },
      body: JSON.stringify({
        model: ai.model,
        messages,
        stream: true,
        temperature: think ? 1 : 0.7,
        max_tokens: think ? 800 : 400,
        ...(think ? { reasoning_effort: 'low' } : {}),
      }),
    });
  } catch {
    sendError(res, 502, 'Could not reach the model provider.');
    return;
  }

  if (!upstream.ok || !upstream.body) {
    let detail = '';
    try {
      const errBody = (await upstream.json()) as { error?: { message?: string }; message?: string };
      detail = errBody?.error?.message ?? errBody?.message ?? '';
    } catch {
      /* non-JSON error body */
    }
    const safe = detail.length > 180 ? `${detail.slice(0, 177).trimEnd()}…` : detail;
    sendError(res, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, safe || `The provider returned HTTP ${upstream.status}.`);
    return;
  }

  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const reader = upstream.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value); // not send(): that closes the response after one chunk
    }
  } catch {
    /* client went away mid-stream; nothing useful left to send */
  } finally {
    res.end();
  }
}
