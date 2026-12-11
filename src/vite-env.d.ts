/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Optional demo shortcut: seed the live model at build time so nobody has to
   * type a key in front of a jury. Set in your shell or a local .env, never in
   * the repo:
   *
   *   VITE_AI_API_KEY=your-gemini-key npm run build
   *
   * Defaults to Gemini's OpenAI-compatible endpoint. Anything VITE_* is compiled
   * into the bundle and is therefore readable by anyone who loads the page. Use
   * a throwaway key, and do not publish a build made this way.
   */
  readonly VITE_AI_API_KEY?: string;
  readonly VITE_AI_BASE_URL?: string;
  readonly VITE_AI_MODEL?: string;
  /** ElevenLabs key for live voice. Same warning: it ends up in the bundle. */
  readonly VITE_ELEVENLABS_API_KEY?: string;
  readonly VITE_ELEVENLABS_VOICE_ID?: string;
  readonly VITE_ELEVENLABS_AGENT_ID?: string;
  /** Earlier Qwen-only names, still honoured by envAIConfig(). */
  readonly VITE_QWEN_API_KEY?: string;
  readonly VITE_QWEN_BASE_URL?: string;
  readonly VITE_QWEN_MODEL?: string;
  /** '1' = use the serverless /api/chat proxy (no browser key). See api/chat.ts. */
  readonly VITE_MENTIA_PROXY_CHAT?: string;
  /** '1' = use the serverless /api/voice proxy (no browser key). See api/voice.ts. */
  readonly VITE_MENTIA_PROXY_VOICE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
