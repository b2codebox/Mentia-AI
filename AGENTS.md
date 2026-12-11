# Project notes

Mentia AI prototype — React 18 + Vite + TS + Tailwind 3. Frontend only, no server.

## Conventions

- Package manager: npm (keep `package-lock.json`). Node 20+.
- Build is `tsc -b && vite build --base=./` so the output works on any subpath (GitHub Pages).
- Demo copy lives in `src/config.ts` (account, wordmark, models). The wordmark is neutral ("Chat") and the model menu is deliberately two rows (Standard, Mentia AI) — one per kind of room — on purpose: do not reintroduce vendor model names, do not grow the menu back into a catalogue (removed ids are filtered by `isKnownModel`), and never display a model name in live mode other than the one actually configured. Canned replies in `src/data/responses.ts`.
- All persistence goes through `src/lib/storage.ts` (try/catch wrapped localStorage, `mentia-demo:` prefix).

## Live model wiring (added later)

- `src/lib/qwen.ts` is the only place that talks HTTP: OpenAI-compatible `/chat/completions` with SSE, `AbortController`, 20 s stall guard (45 s when a reasoning parameter is sent).
- Think mode appends `THINK_SECTION` from the manifest; it never rewrites or replaces the base prompt. `buildRequestBody()` is pure so the wire format is tested. `reasoning_effort` is opt-in (`settings.ai.reasoning`) and stays off by default: `REASONING_HOSTS` records only what has been verified, and it is currently empty because that could not be checked from this workspace. Do not add a host without evidence — an unknown field is a 400 on strict gateways.
- `settings.ai` (`src/types.ts`) holds `{enabled, baseUrl, model, apiKey}`; it persists in localStorage like everything else. There is intentionally no proxy — this is a prototype, not a shipped product. Do not add a real key to the repo.
- `generate()` in `src/store.tsx` has two paths: canned (default, streamed with `setInterval`) and live. Any live failure falls back to the canned reply so demos never dead-end.
- Emotion chip, `widget` (breathing/check-in) and the safety note always come from the keyword classifier in `src/data/responses.ts`, never from the model.
- Verification without a browser: `npm run test:qwen` (mocked fetch, 15 checks, writes `test-results/junit.xml`).

## Live model demo shortcut

- Default live backend is **Google Gemini** (`https://generativelanguage.googleapis.com/v1beta/openai`, `gemini-3.5-flash-lite`) because it has a free tier. Model names are retired by Google periodically — when that happens, update `AI_PRESETS` in `src/lib/qwen.ts`, the datalist in `SettingsModal.tsx`, and this note together. Presets also cover Gemini Flash Lite, Qwen/DashScope, OpenRouter and local Ollama.
- `envAIConfig()` in `src/lib/qwen.ts` reads `VITE_AI_API_KEY` / `VITE_AI_BASE_URL` / `VITE_AI_MODEL` at build time and seeds `settings.ai`, so no key is typed on stage. `VITE_QWEN_*` still works as a fallback.
- Those values are baked into `dist/` and publicly readable. Never commit a key, and never publish a seeded build. The default build has no key.
- Gemini, DashScope and OpenRouter all send CORS headers, so a browser can call them directly.
- Gemini returns errors as a one-element array (`[{error:{message}}]`), not an object; `streamChat` handles both shapes.

## Live voice (ElevenLabs)

- `src/lib/elevenlabs.ts` is the only place that talks to ElevenLabs (STT `scribe_v2`, TTS tries `eleven_v4_turbo`, then `eleven_v3`, then `eleven_multilingual_v2`). `src/lib/recorder.ts` captures one turn and detects when it ends; `src/components/LiveVoice.tsx` runs the loop.
- Live only when `settings.voice` is enabled with a key; otherwise voice mode stays simulated. Dictation is always simulated.
- Spoken turns go through the normal `send()`, so mood detection and crisis handling are unchanged. A crisis reply shows `CrisisCard` in the overlay; the card stays until voice mode closes and the conversation keeps listening.
- The key follows the model key's rules (`voiceKey`: tab-only unless "remember"; never in the settings blob). Privacy copy must say audio goes to ElevenLabs.
- No hardcoded voice ID: ElevenLabs retires default voices.
- `VITE_ELEVENLABS_API_KEY` / `VITE_ELEVENLABS_VOICE_ID` in `.env.local` (git-ignored) seed `settings.voice` via `envVoiceConfig()`. The key is baked into `dist/`; never publish such a build.
- Live captions (`openCaptions`, realtime WebSocket with a single-use token) are display only; the sent message still comes from `transcribe()`.
- Test: `npm run test:voice`.
- With `settings.voice.agentId` set (`VITE_ELEVENLABS_AGENT_ID`), voice mode is a live call with an ElevenLabs agent: `openAgent()` in `elevenlabs.ts` (raw WebSocket, no SDK), `src/lib/callAudio.ts` for mic and playback, `src/components/AgentVoice.tsx` for the screen. If the call fails, `VoiceOverlay` falls back to the turn-by-turn `LiveVoice`.
- The agent writes its own replies, so it bypasses `generate()` and `qwen.ts`. Its LLM, voice and system prompt live in the ElevenLabs dashboard. After any change to `src/prompts/manifest.ts`, paste the new prompt into the agent and publish, or voice drifts from chat.
- The classifier still runs on every user transcript (`src/lib/spoken.ts`): a crisis shows `CrisisCard` during the call, and `saveCall()` writes the call into the chat with mood and widget when it closes.
- ElevenLabs stores agent calls on its side; privacy copy must say so.
- Keep the agent's expressive mode off. Its tags made the voice sound sensual, which is wrong for a teen audience.

## Mood detection

- All detection lives in `src/lib/lexicon.ts` (tokenise → stem → family match + phrases + clause-aware negation). `src/data/responses.ts` only maps family → reply bank. Do not add `text.includes()` keyword checks back.
- Crisis family is weighted 100, ignores negation, attaches `widget: 'crisis'` (`CrisisCard`), and must never get a breathing exercise. `npm run test:lexicon` asserts this.
- Navigation is intentionally three views: `chat`, `checkin`, `scheduled`. There are no placeholder pages; do not add a mock page with a "placeholder in this demo" toast. `test:schedule` fails if the removed labels or `PlaceholderPage` come back.
- Check-in scheduling lives in `src/lib/schedule.ts` as pure functions (all take `now`), and the settings store only the wall-clock time the person chose. Never persist a "next run" timestamp; compute it.
- Email reminders are an opt-in recorded on the device: `settings.reminders` holds the address, the switches and `agreedAt`. There is no mail server, so the card must keep saying that delivery comes with hosted accounts — do not let it imply mail is being sent. Logic lives in `src/lib/notify.ts` (`npm run test:notify`). Withdrawing clears the address; never keep it behind an off switch.
- Weekly check-ups store one note per week in `reviews[weekKey()]` (localStorage). An empty note deletes the entry, so "reviewed this week" stays honest. It is not a conversation: it never goes to the model.
- The detected feeling is internal data, never a visible label. `Message.tsx` renders no chip, no confidence and no intensity; the emotion only decides which follow-up is offered and which reply pool rotates. Do not reintroduce a "Detected emotion" chip — `test:ui` fails if the string or the chip component comes back.
- Depression is labelled **Low mood** on purpose: the chip must not read as a diagnosis.
- Import `../lib/lexicon.ts` with the extension so plain-Node test scripts can load it.
- Mentia's pastel ring comes from `src/components/MentiaGlow.tsx` + `.mentia-glow` in `src/index.css` (animated `--glow-angle`). Use that component for anything that should read as Mentia AI; don't hand-roll another `bg-mentia-ring` ring.

- Follow-up pills are smart replies: first person, topic-aware (`topicFor` in `src/lib/topics.ts`), and depth-aware (`followUpFor(emotion, { text, depth })`). The topic goes at the end of the sentence so every noun phrase fits; the prompt keeps its feeling word and falls back to the plain phrasing if `detectCategory` disagrees. Never write a second-person pill like "Feeling stressed?" — that is the detection tell, and `test:lexicon` fails on it.
- Chat/Work get a handoff pill (`HANDOFFS` in the same file) that opens Mentia AI with an editable opener via `handoffToMentia()`. It never auto-sends. Crisis renders `CrisisCard` inline in every mode and gets no pill.

- The Chat/Work → Mentia handoff carries the exchange, not just an opener: `buildHandoffChat()` in `src/lib/handoff.ts` (pure, so `test:ui` covers it) copies the user message and the reply that prompted the offer, marked `carriedFrom`. Carried messages are read-only history, are sent to the live model as context, and are excluded from `prior` rotation. `handoffOpener()` keeps the user's own words. The safety note attaches to the first *non-carried* assistant reply, or a handed-off chat would never show it.
- Tone is detected separately from mood: `detectTone()` in `src/lib/lexicon.ts` returns `{ sarcasm, marks }` and `analyse()` exposes it as `sarcasm` / `toneMarks`. Keep the two passes independent — sarcasm must never override `crisis`, and a new family word must not accidentally become a "negative" used by the tone pass without a test.
- Sarcastic messages with no other signal get `Frustration` and `SARCASM_REPLIES` in `src/data/responses.ts`, rotating on `prior` like every other pool.
- Canned replies must never repeat back-to-back. `mentiaReply(text, { prior })` rotates variants and switches to `ESCALATIONS[cat]` when a feeling repeats or the message is already severe. Pass `prior` (label/variant/escalated) from the store; `npm run test:lexicon` asserts both.

- Follow-up buttons live in `src/data/followUps.ts`, keyed by emotion label, rendered in `Message.tsx`. Crisis uses `action: 'support'` (focus the card), never a chat prompt. `Reflective` gets no button. The lexicon suite asserts every bank label is covered and each prompt routes back to the same bank.

## Live model instructions

- `src/prompts/manifest.ts` is the **only** source of the Mentia AI system prompt. `src/lib/qwen.ts` imports it; do not inline prompt text elsewhere.
- Any behaviour change: edit a rule, bump `MANIFEST_VERSION`, add a `MANIFEST_CHANGELOG` entry, run `npm run manifest:doc`, then `npm run test:manifest`.
- Never hand-edit `docs/ai-instruction-manifest.md`; the test fails on drift.
- Anger is escalation level 0 by design: no emergency numbers, no breathing exercise, no "calm down". Crisis is level 2/3 and must never get a breathing exercise.
- Don't quote the phrasing you forbid inside a rule (e.g. a banned diagnostic sentence) — models imitate examples.

## Demo conversations

- `src/data/seedChats.ts` holds the example chats. Bump `SEED_VERSION` in `src/store.tsx` whenever you add one, or existing devices will never see it.
- The bullying conversation (seed-5) must keep its safeguarding arc: name the behaviour, keep evidence, tell a trusted adult, then a plan. `npm run test:seeds` asserts this, so don't weaken it to a breathing tip.
- Keep chat titles discreet; they are visible in the sidebar.

## Age-appropriate tone

- Requirement is documented in `docs/age-appropriate-tone.md`; nothing is implemented yet.
- Google Sign-In does not return age or DOB, so do not build on that assumption. If this gets built, ask for an age band and store the band only.
- Tone must not change whether the emotion chip, breathing/check-in widget or safety note appears — wording only.

## Privacy

- Three modes must stay distinct in copy: temporary (memory only), on-device (localStorage, 50 chats / 30 days), hosted (not built).
- Retention is `pruneChats()` in `src/lib/utils.ts`, applied on load and before every save.
- The live-model key is tab-only by default (`sessionStorage`) and moves to `localStorage` only when `settings.ai.remember` is on. `save('settings', ...)` always strips it, so the settings blob never carries a credential. `clearAll()` wipes both stores.
- `deleteEverything()` in `src/store.tsx` calls `clearAll()` and resets state. `clearChats()` also clears moods — the check-ins are the sensitive part.
- Tests: `npm run test:privacy`, `npm run test:qwen`, `npm run test:ui`.
- Composer inserts (dictation, handoff opener) go through `createOneShot` in `src/lib/oneShot.ts`. Don't read them from React state inside an effect: StrictMode runs mount effects twice and the text gets pasted twice.

## Ethics

- `docs/ethics-and-regulation.md` holds the analysis (data protection, professional codes, institutional duties) and a risk register. Not legal advice.
- Known severe gap: crisis disclosures fall through the keyword classifier to the default "Reflective · low" branch with no escalation. Fix before any real user.
- Never target, sell or sponsor against mood data.

## Deploy

- GitHub Pages: `.github/workflows/deploy-pages.yml`; repo Settings → Pages → Source: **GitHub Actions**.
- Publish from the workspace builds `dist/` and uploads it.


## Inspirations / design direction

- `docs/inspirations-guideline.md` compares outside references (21st.dev, OriginKit, Spell UI, Scrolltide/MotionSites, Fontshare, Coolors, details.so/Supahero, Backgrounds Supply, Bencho) against this UI with a phased, approval-gated plan. Phases 2+ need explicit approval; colour changes (Phase 6) and sound (Phase 7, approved opt-in/default-off) each need their own go-ahead.
- Fonts are LIVE (owner shortlist, Dec 2026): Quilon = `Mentia Sans` (UI/body, 400/500/700), Rowan = `Mentia Display` (serif headings/greeting, 400/italic/700). woff2 in `public/fonts/` (Fontshare); `@font-face` in `src/index.css`, preloads in `index.html`, stacks in `tailwind.config.js`. Asserted in `test:ui` (live faces + wOF2 magic + preloads + type scale). Provenance in `public/fonts/README.md`; comparison vs Hugos/Inktera in `docs/font-shootout-2026-12.md` + `/font-specimen.html`. Do not swap faces unasked.


## Unslop pass (Dec 2026)

- No filler badges: TopBar status is icon-only; voice privacy lines are plain text; Settings modes show only `Current` on the active one; fictional counsellors carry no `Verified` claim. `test:ui` asserts these plus contrast floors (subtle >= 4.5:1 both themes, dark brand/white >= 4.5:1).
- Icons/state use Mentia pine (`brand-ink`) and the `danger` token; no raw `red-*`/`text-chart-green` in components (crisis red is semantic, kept via token). Waveform bars use Mentia pastel stops.
- Mono only for key material, code, shortcuts, literal wire fields. No decorative italics in chrome.
- Feedback motion: `.icon-swap` (150ms), `.confirm-pulse`, `.pressable` in `src/index.css`; toast exits via pop-out at 2700ms before store clears at 2800ms.
- Follow-up plan: `docs/new-eyes-review-2026-12.md` (sidebar filler, chevron rotate, focus audit, feedback coverage, unused confirm-pulse, dark chart audit, fonts). Approval-gated.

- Phase 2 kinetic greeting shipped (`Greeting.tsx`, `.greeting-word`): Mentia mode only, 320ms rise+un-blur, 50ms stagger, aria-label sentence, plain under reduced motion; asserted in `test:ui`.
- Font shoot-out in `docs/font-shootout-2026-12.md`: Quilon + Rowan implemented and LIVE (see Fonts bullet above); Tanker rejected (shouting caps), Inktera/Hugos rejected (personal-use demo licences; Hugos cold-corporate, Inktera illegible at chat sizes). Uploaded hugos/inktera zips arrived corrupted in transit — never used.
- Phase 3 shipped (`src/lib/useTilt.ts`, `.tilt-card`): suggestion cards tilt ≤4° pointer-fine only (hover+fine+not-reduced, 200ms ease-move return, press via composed `scale`). Copy morph + mood selection verified from unslop pass; checkbox (EmailReminders), ModelPicker selected check, composer send ring and mood saved icon now animate via `.icon-swap`/`.confirm-pulse`. Asserted in `test:ui` (175 checks).
- Phase 4+5 shipped: `.greeting-mesh`/`.grain-overlay` (Mentia empty state only, `--mesh-*` tokens, alpha 0.34/0.16) in ChatView; `src/lib/Reveal.tsx` reveal-once (IntersectionObserver, row-in, reduced-motion visible) wraps Check-in sections + Images tiles; thread edge fade above composer. All asserted in `test:ui` (189 checks). Remaining plan phases: 6 colour audit (separate approval if hues change), 7 sound (approved opt-in).
- Phase 6+7 shipped: contrast audit locked in `docs/design-system.md` (all text tokens ≥4.5:1 light/dark/rail; chart series ≥3:1; fixes: light chart-cyan/green deepened, dark chart-pink lightened, rail subtle lightened — no hue family changed). Phase 7 sound: `src/lib/uiSound.ts`, `settings.uiSound` default OFF, Settings→General "Interface sounds" switch; send (store.send), receive (canned+live completion, gated off crisis/escalated), toggle (shared Switch). No error/crisis sound exists in the API. Asserted in `test:ui` (202 checks).
- Serverless proxy (Vercel, Dec 2026): `api/chat.ts` + `api/voice.ts` hold provider keys SERVER-side (`AI_API_KEY`, `ELEVENLABS_API_KEY`, no VITE_ prefix — see `.env.example`). Browser enables proxy mode with the non-secret build vars `VITE_MENTIA_PROXY_CHAT=1` / `VITE_MENTIA_PROXY_VOICE=1`; clients then send sentinel keys (`PROXY_API_KEY`/`PROXY_VOICE_KEY` in qwen.ts/elevenlabs.ts) which the store strips before ANY persistence and Settings hides. No server key -> route 503 -> client falls back to demo/canned exactly as before. Direct typed-key mode unchanged. Asserted by `npm run test:proxy` (15 checks, mocked upstream). Never put real keys in `VITE_*` vars for a public deploy.
