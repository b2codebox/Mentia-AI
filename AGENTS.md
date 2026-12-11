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

- Follow-up buttons live in `src/data/followUps.ts`, keyed by emotion label, rendered in `Message.tsx`. `Reflective` gets no button. The lexicon suite asserts every other bank label is covered and each prompt routes back to the same bank.
- Crisis gets no follow-up pill at all: `CrisisCard.tsx` renders inline under the reply in every mode and is the action. It leads with exactly one call button (112) and hides the other numbers behind **More numbers**; do not add a "Get support now" jump button back, and do not list four numbers in a row. The reply text must not repeat the numbers — point at the button.

## Live model instructions

- `src/prompts/manifest.ts` is the **only** source of the Mentia AI system prompt. `src/lib/qwen.ts` imports it; do not inline prompt text elsewhere.
- Any behaviour change: edit a rule, bump `MANIFEST_VERSION`, add a `MANIFEST_CHANGELOG` entry, run `npm run manifest:doc`, then `npm run test:manifest`.
- Never hand-edit `docs/ai-instruction-manifest.md`; the test fails on drift.
- Anger is escalation level 0 by design: no emergency numbers, no breathing exercise, no "calm down". Crisis is level 2/3 and must never get a breathing exercise.
- Don't quote the phrasing you forbid inside a rule (e.g. a banned diagnostic sentence) — models imitate examples.

## Demo conversations

- `src/data/seedChats.ts` holds the example chats. Bump `SEED_VERSION` in `src/store.tsx` whenever you add one, or existing devices will never see it.
- The bullying conversation (seed-5) must keep its safeguarding arc: name the behaviour, keep evidence, tell a trusted adult, then a plan. `npm run test:seeds` asserts this, so don't weaken it to a breathing tip.
- Keep chat titles discreet; they are visible in the sidebar. A Mentia chat never quotes the person: `chatTitle()` in `src/lib/utils.ts` gives it a neutral title from `MENTIA_TITLES`. Chat and Work may use `titleFrom()`. Do not put a mood, a feeling label or the first message into a Mentia title — `npm run test:ui` asserts this.

## Age-appropriate tone

- Requirement is documented in `docs/age-appropriate-tone.md`; nothing is implemented yet.
- Google Sign-In does not return age or DOB, so do not build on that assumption. If this gets built, ask for an age band and store the band only.
- Tone must not change whether the emotion chip, breathing/check-in widget or safety note appears — wording only.

## Privacy

- Three modes must stay distinct in copy: temporary (memory only), on-device (localStorage, 50 chats / 30 days), hosted (not built).
- Temporary chat is toggled from the composer's plus menu (the old standalone button made a 390px composer unusable). While it is on, the composer shows "Temporary · this chat is not saved" on phones: the thread's small print is desktop-only, so silence there would hide a privacy mode.
- Retention is `pruneChats()` in `src/lib/utils.ts`, applied on load and before every save.
- The live-model key is tab-only by default (`sessionStorage`) and moves to `localStorage` only when `settings.ai.remember` is on. `save('settings', ...)` always strips it, so the settings blob never carries a credential. `clearAll()` wipes both stores.
- `deleteEverything()` in `src/store.tsx` calls `clearAll()` and resets state. `clearChats()` also clears moods — the check-ins are the sensitive part.
- Tests: `npm run test:privacy`, `npm run test:qwen`, `npm run test:ui`.
- Composer inserts (dictation, handoff opener) go through `createOneShot` in `src/lib/oneShot.ts`. Don't read them from React state inside an effect: StrictMode runs mount effects twice and the text gets pasted twice.

## Demo chats (personas)

- The sidebar's "Demo chats" section replaced the Projects placeholder. Six personas from the team's persona document live in `src/data/personas.ts`, each a scripted conversation. `npm run test:demos` checks the scripts, including the crisis rules.
- `src/components/DemoPlayer.tsx` plays a script against the real UI with a drawn cursor. It finds controls by `data-demo` attributes; keep them when restyling.
- A demo chat is `temporary` and `demo`: never saved, never classified, never sent to a model. While `demo.playing`, `send()` only appends the message.
- Every script starts in plain Chat (`startsInChat`), then the cursor takes the real Mentia offer under the reply (`to-mentia`). `handoffToMentia()` keeps the new chat a demo and moves `demo.chatId` to it. The offer comes from the classifier, so a reworded opening line must still trigger it; `test:demos` checks.
- Under Windows the `test:*` scripts fail to import absolute drive paths, and `test:manifest` reports drift if the generated doc is checked out with CRLF.

## Human handoff ("Talk to a person")

- Three steps: choose a role, tick exactly which messages leave the chat, then the room. A role picked on a counsellor card counts as step one, so the dialog opens on the ticking step; consent and the room are never skipped. Keep the role step short: one row per role, no explanatory paragraphs. Logic is `src/lib/person.ts` (pure: `shareableMessages`, `SHARE_LIMIT`); UI is `src/components/PersonHandoff.tsx`.
- Nothing is ticked by default: explicit consent (GDPR Art. 9(2)(a)) needs an active choice. `test:demos` asserts it.
- The consent list must show the real text of every offered message, rendered with `Markdown` for assistant replies. Never truncate it, never summarise it, and never default a tick that the person cannot see.
- Only a role, the licence and the wait are shown. No counsellor name, photo or profile.
- **Every role is licensed** (`ROLES` in `src/data/support.ts`: school counsellor, supervised psychology graduate, professional psychologist). No volunteers: Romanian Law 213/2004 makes practising psychology without an attestation an offence. `test:demos` asserts this.
- External services and helplines live in `SUPPORT` in the same file, shown by `FindHelp.tsx`. They are not partners and must not be presented as such; state each service's age limit; keep links `no-referrer`. Re-verify and update `SUPPORT_CHECKED` before any real use.
- The room is always labelled a prototype: no counsellor is connected, it is not monitored, and nobody is alerted. Keep that copy in all three steps; the crisis card already says the same thing and the two must not disagree.
- A message sent in the room stays local and is marked "Not delivered — prototype". Do not add a fake human reply; the example first message stays labelled "not from a real person".
- Video is a picture of a call (`VideoCallPreview.tsx`), shown for every role but locked (lock icon, disabled) unless the role has `video: true`; chat stays the default. It must not request the camera or microphone, and must keep saying "Demo call" (one short line, no banner, no role or timer chip on the video). The other side is the recording `public/video/consultation.mp4` (supplied by the user), labelled "Pre-recorded example · not a live person"; keep that label, give it no name, and keep the drawn avatars everywhere else.
- The entry (`PersonEntry`) is Mentia-only and sits under the composer. It must not auto-send or auto-open the room.

## Professional sign-up (demo)

- "Register as a professional" in the account menu opens `ProRegister.tsx` (account → licence + Digital ID on one step → done); once registered the row reads "Professional dashboard" and opens `ProDashboard.tsx`, a full-screen view over the app. Logic is pure in `src/lib/pro.ts`; `npm run test:pro` covers it.
- It is a standalone demo, not connected to the user side: requests are `SAMPLE_REQUESTS` (labelled **Sample**, initial + age only, no crisis content), never real handoffs. "Take call" opens a drawn call screen labelled "Demo call · not a real person" that never requests the camera or microphone.
- The ID check is a generic, made-up "Digital ID" (timed animation, `VERIFY_STEPS`). Do not name or brand a real government eID scheme. Keep "Demo · nothing is checked" on the ID and done steps.
- Roles come from `ROLES`, so only licensed roles can register. "Auto-fill demo details" uses a made-up person on `example.com`.
- Only the profile is stored (`mentia-demo:pro`); `profileFrom()` drops the password and `deleteEverything()` clears it. **Log out** on the dashboard also clears it, so the menu goes back to "Register as a professional" and the sign-up can be shown again in every demo.

## Region

- `src/lib/region.ts` decides which numbers, services and licensing note are shown: `settings.region` if picked, else the IP lookup (`api.country.is`, once per tab, only the region kept), else time zone and language.
- Never look up when a region is picked, and never from the crisis card: it must render with no network call. The privacy copy in Settings must keep naming the service while the lookup exists.
- A country's licensing rule is shown only to that region (`LICENCE_NOTES`). The crisis card always leads with 112; **More numbers** holds the region's helplines.

## Plans

- Free, Plus ($20, students $5) and Pro ($100) live in `PLANS` in `src/config.ts`; the screen is `PlansModal.tsx`, opened from the account menu. Choosing one only sets `settings.plan`: no payment, nothing gated. Free lists the core features, with video calls capped at 30 minutes; Plus adds the advanced thinking model and weekly mood summary, Pro adds advanced coding models, and both lift limits. All of it is copy only: nothing is enforced.
- Crisis help and emergency numbers are never part of a paid plan, and the screen says so.

## Ethics

- `docs/ethics-and-regulation.md` holds the analysis (data protection, professional codes, institutional duties) and a risk register. Not legal advice.
- Known severe gap: crisis disclosures fall through the keyword classifier to the default "Reflective · low" branch with no escalation. Fix before any real user.
- Never target, sell or sponsor against mood data.

## Deploy

- GitHub Pages: `.github/workflows/deploy-pages.yml`; repo Settings → Pages → Source: **GitHub Actions**.
- Publish from the workspace builds `dist/` and uploads it.
