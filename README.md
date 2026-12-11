# Mentia AI: clickable prototype

A frontend-only presentation prototype of a chat platform with a new model, **Mentia AI**, added as a first-class option. Mentia AI is a mood-aware companion: it detects the emotion in a message, offers a 4-7-8 breathing exercise, and adds a daily mood check-in and a weekly mood chart.

> This is a prototype, not a product. There is no backend, no login, and no AI service. Every reply is canned and simulated locally in the browser.

## Stack

Vite · React 18 · TypeScript · Tailwind CSS 3 · lucide-react (icons) · Recharts (chart)

## Run it

Requires Node.js 18 or newer.

```bash
npm install       # install dependencies
npm run dev       # start the dev server at http://localhost:5173
npm run build     # type-check and build the static site into dist/
npm run preview   # serve the built dist/ locally
```

## Fastest live demo (no typing in front of a jury)

Build once with your key in the environment and the app starts in live mode, so a judge can type
anything and get a real answer without anyone touching Settings:

```bash
VITE_AI_API_KEY=your-gemini-key npm run build   # optionally VITE_AI_BASE_URL / VITE_AI_MODEL
npm run preview                                  # or serve dist/ however you like
```

Defaults are Google's OpenAI-compatible surface,
`https://generativelanguage.googleapis.com/v1beta/openai` with `gemini-3.5-flash-lite`, because
Gemini has a **free tier** — get a key at
[aistudio.google.com/apikey](https://aistudio.google.com/apikey).

**Google retires model names.** If a request fails with "no longer available", change the **Model**
field (or `VITE_AI_MODEL`) to a current name — the list has `gemini-3.5-flash-lite`,
`gemini-3.5-flash`, `gemini-2.5-flash`, `gemini-2.5-flash-lite` and `gemini-2.0-flash`. The app
detects this case and says so in the toast instead of blaming the key.

Verified from this workspace: the Gemini endpoint answers CORS preflights for browser origins and
answers a real POST (rejecting only the key), so a direct browser call works with no proxy. Qwen /
DashScope and OpenRouter also send CORS headers; local Ollama does by default.

`VITE_QWEN_API_KEY`, `VITE_QWEN_BASE_URL` and `VITE_QWEN_MODEL` are still read as fallbacks from
the earlier Qwen-only build.

Rules for that trick:

- `VITE_*` values are **compiled into the bundle**, so the key is readable by anyone who loads
  the page. Use a disposable key with a low spend limit.
- **Do not publish a build made this way.** Serve it locally, or from a link you control.
- A key typed in Settings still overrides the seeded one for the current tab, so you can switch
  models mid-demo without rebuilding.

## Live model (optional)

By default every reply is canned and comes from the neutral **Standard** style — a reply style, not a vendor model, and the app never labels a reply with a model name it did not use. To prove the architecture against a real model, open **Settings → AI backend** and pick a preset: **Google Gemini** (free tier, the default), Gemini Flash Lite, Qwen via DashScope, OpenRouter, or a local Ollama/vLLM — or paste any OpenAI-compatible base URL, add your key and press **Test connection**. The key is sent only to the endpoint you entered, and the panel has a **This session only / Remember on device** switch plus a **Clear key** button. The default is session-only (`sessionStorage`): ideal for a demo on a shared computer, forgotten when the tab closes. Either way the key is never written into the settings blob, and *Delete everything* wipes it.

Once enabled, the model writes the prose and streams it into the same message bubble. What stays deterministic:

- the **internal feeling label** (keyword detection on your message, never shown),
- the **breathing / check-in widget**,
- the **safety note** on Mentia replies.

That split is deliberate: safety-critical UI does not depend on what a model decides.

If the request fails, times out (20 s, or 45 s when a reasoning parameter is being sent), or returns nothing, the app drops back to the canned reply with a toast, so the demo never dead-ends. The top bar shows **Live** or **Demo** so it is always clear which mode is running. Replies are trimmed to the last 8 turns, and 400 tokens max, to stay inside a free tier.

### Think mode

The **Think** button in the composer means something in both paths:

- **Demo:** it adds a 1.5 s pause before the canned reply, nothing else.
- **Live:** it appends a deliberation section to the system prompt — decide what is asked, which ladder level applies and the single next step, then answer in the normal shape. The section is *additive*: the base manifest is still sent first and in full, and the rules say explicitly that thinking never softens a safety rule or lowers an escalation level. Tests assert every safety rule and every ladder level survives the toggle.
- **Optional `reasoning_effort`:** a separate switch in **Settings → AI backend**, off by default. When it is on *and* Think is on, the request also sends `reasoning_effort: low`, raises `max_tokens` to 800 and extends the stall guard to 45 s, because reasoning tokens are billed against the token budget. It stays opt-in because a strict OpenAI-compatible gateway rejects unknown fields with a 400; no host is listed in `REASONING_HOSTS` until it has been verified against the live API.

`src/lib/qwen.ts` holds the client (SSE parsing, abort support, error messages). `npm run test:qwen` checks it offline with a mocked `fetch` and writes `test-results/junit.xml`.

## Instruction manifest (the live model's rules)

The live model does not get an ad-hoc prompt. It gets one versioned manifest:
[src/prompts/manifest.ts](src/prompts/manifest.ts), rendered on every Mentia AI request by
`buildMessages()`. The human-readable copy is [docs/ai-instruction-manifest.md](docs/ai-instruction-manifest.md),
generated from the same file, so the rules we document and the rules the model follows cannot drift.

It covers identity and audience, reply shape, anger and de-escalation, sadness/grief, anxiety,
bullying, prohibitions, honesty about the prototype, language and emergency numbers,
and what the app's UI is doing around the reply.

**The escalation ladder** is the part that fixes the most common failure. Anger is level 0: validate
it, never open with emergency numbers, never offer a breathing exercise, never tell someone to calm
down. Emergency services only appear at level 2 (crisis) and level 3 (imminent risk or harm already
done), and the model is told not to duplicate the support card's list of numbers.

Update procedure (also in the generated doc): edit the manifest, bump `MANIFEST_VERSION`, add a
changelog entry, run `npm run manifest:doc`, then `npm run test:manifest`. That suite checks the
ladder, the prohibitions, that every follow-up pill is described to the model, that the doc is in
sync, and that Chat/Work still carry the shared guardrail.

## Ethics and regulation

The mood inference, the school framing and the optional live model each carry obligations. Analysis, risk register and a pre-pilot fix list: [docs/ethics-and-regulation.md](docs/ethics-and-regulation.md). Not legal advice; citations need verification.

## Age-appropriate language (design note, not built)

Replies should be worded for the user's age band, with the mood widget and safety note unchanged at every age. Google Sign-In does **not** return an age or birthday, and a birthday is not public information, so the note plans a self-declared band instead. Details: [docs/age-appropriate-tone.md](docs/age-appropriate-tone.md).

## Deploy to GitHub Pages

The site is fully static, so GitHub Pages runs it without a server. `npm run build` already passes `--base=./`, so the same build works at `https://<user>.github.io/<repo>/` and at a custom domain.

**One-time setup in the repository**

1. Push this folder to a repository on GitHub (branch `main`).
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab and run **Deploy to GitHub Pages** (it also runs on every push to `main`).
5. When the run finishes, the deployment URL appears in the run summary and under **Settings → Pages**.

The workflow lives in `.github/workflows/deploy-pages.yml`. It installs with `npm ci`, builds into `dist/`, copies `index.html` to `404.html`, and publishes the artifact. No secrets or tokens are needed; it uses the default `GITHUB_TOKEN` with the `pages` and `id-token` permissions already declared in the file.

**Push the code from this workspace**

```bash
git init -b main
git add .
git commit -m "Mentia AI prototype"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

**Notes**

- Pages on a **private** repository requires a paid GitHub plan. A public repo is free.
- **Custom domain**: add it under **Settings → Pages → Custom domain**, then keep the generated `CNAME` file in the published artifact.
- **Manual alternative** (no Actions): `npm run build && npx gh-pages -d dist`. With this route set **Source** to **Deploy from a branch** and pick the `gh-pages` branch.
- Forgetting step 3 is the usual failure: the workflow builds fine but the deploy step is rejected until **Source** is set to **GitHub Actions**.

## Deploy to Vercel

The project is a plain static Vite site, so Vercel detects it with zero config.

**From the dashboard**
1. Push this folder to a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected settings: Framework **Vite**, Build command `npm run build`, Output directory `dist`.
4. Click **Deploy**.

**From the CLI**
```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

`vercel.json` only adds a fallback rewrite to `index.html`.

## Change the demo account or branding

Edit `src/config.ts`. It holds the signed-in account (`Alex Rivera`, `alex.rivera@example.com`, plan `Free`), the sidebar wordmark, the model list, the streaming speed, the "Think" delay and the safety note.

## Presenting

Press **?** (or open **Settings → General → Demo guide**) to show a small panel with 5 suggested steps:

1. Switch to the **Mentia AI** tab.
2. Click **"I'm feeling stressed"**. The reply streams in with a safety note and a breathing card. The detected feeling is not printed anywhere: it stays in the message data and only decides which follow-up is offered.
3. Press **Start** on the 4-7-8 breathing card.
4. Open **Daily check-in & mood history** (or the **Check-in** tab on mobile) and tap a face. It appears on the weekly chart.
5. Tap the blue **voice** button for the simulated voice mode.

## Project structure

```
src/
  config.ts            demo account, wordmark, models, timings
  store.tsx            app state (chats, streaming, moods, settings) + localStorage persistence
  types.ts
  data/
    responses.ts       canned replies chosen by keyword (stress, sad, anxious, sleep, default)
    moods.ts           7-day seed values for the mood chart + check-in merge
    suggestions.ts     greetings and suggestion cards per mode
    seedChats.ts       example "Recents"
    moods.ts           mood scale, seed week and weekly aggregation
    demoGuide.ts       the 5 presentation steps
  lib/
    markdown.tsx       small Markdown renderer (headings, lists, bold, code blocks + copy)
    placeholder.ts     locally generated SVG gradient images
    storage.ts         try/catch-wrapped localStorage
    utils.ts
  components/          Sidebar, TopBar, ModelPicker, ModeTabs, Greeting, SuggestionCards,
                       Composer, MessageList, Message, MoodCheckin, MoodChart, BreathingCard,
                       VoiceOverlay, SettingsModal, ScheduledView, WeeklyReview, Toast, BottomNav, …
tailwind.config.js     theme tokens (colors sampled from the design image)
.github/workflows/
  deploy-pages.yml     builds dist/ and publishes it to GitHub Pages
```

## Mood detection (tokenised lexicon)

`src/lib/lexicon.ts` replaces naive `text.includes('sad')` matching. It tokenises, strips punctuation and accents, normalises apostrophes, stems English inflections, and matches **word families** plus multi-word phrases.

- **Families:** crisis, depression, sadness, anger, stress, anxiety, fatigue, grief, bullying, reflective.
- **Stemming:** `stressed` / `stressing` / `stressful` / `stressor` all hit stress; `crying` / `cried`; `depression` / `depressed`; `bullied` / `bullying`.
- **Phrases** are matched on word boundaries: *fed up*, *had enough*, *can't cope*, *sick of*, *passed away*, *laughing at me*, *kill myself*.
- **Negation is clause-aware:** "I'm not stressed, just tired" resolves to fatigue, not stress. Negation is deliberately **ignored for crisis terms** — "I don't want to die" still routes to support.
- **Weighting and intensity:** one *panic* outweighs one *tired*; intensifiers (really, constantly, can't) raise intensity, hedges (a bit, sometimes) lower it.
- **Labels stay non-clinical:** the depression family is shown as **Low mood**, never "Depression" — say "sounds like", not "you have".

**Crisis routing:** a crisis match attaches a local support card (`src/components/CrisisCard.tsx`) with emergency numbers and "tell a person nearby", and suppresses the breathing exercise and the generic safety note. Nothing is logged and nobody is alerted — the card says so.

`npm run test:lexicon` runs 131 checks over families, stemming, phrase boundaries, negation, intensity and reply routing.

### Replies that don't repeat

The canned bank used to answer every sadness message with the same opener, which read as not listening. It now carries the conversation:

- **Rotation:** a reply already used for that feeling is not reused until the pool cycles, so consecutive turns differ.
- **Escalation:** when the same feeling comes back, or the first message is already severe ("had enough", "for weeks", "really"), the reply moves to an escalated pool: it names the weight, drops the question they just answered, and asks something more specific. A light tip is the wrong answer to a heavy disclosure.
- **Continuity:** a short keyword-free reply ("it has been weeks now") inherits the feeling from the previous assistant turn instead of falling back to the neutral bank.
- **The pill retires itself:** once you tap it, that same offer is not shown again for that exchange.

The prompt for the live model says the same thing in its *Continuity and severity* section (manifest v1.1.0), so the real backend and the demo behave alike.

### Scheduled check-ins

The sidebar is now the whole product: **Chats**, **Check-in** and **Scheduled**. The mock Library, Images, Plugins, Apps, Codes and Explore pages are gone rather than hidden.

*Scheduled* is a real settings page: turn the daily check-in and the weekly check-up on or off, choose a time and (for the weekly one) a day. Nothing is stored as a timestamp — `src/lib/schedule.ts` computes the next occurrence from the clock, so it cannot go stale, and the page lists what is coming up and marks a check-in as due once its time has passed.

*Check-in* gained the **weekly check-up**: days logged, average, streak, best and hardest day, said in a sentence, plus one note per week saved on this device. The note is keyed by the Sunday of that week, so a new week starts empty. Reminders are in-app only for now, and nothing here is compulsory.

*Scheduled* also has an **email reminder opt-in**: an address, a master switch and a choice of which reminder to send. Consent and address are stored on this device in `settings.reminders`, stamped with `agreedAt` so the card can show what was agreed and when, and **Withdraw** clears the address rather than leaving it behind switched off. There is no mail server in this build, so delivery starts when hosted accounts do — the card says that plainly instead of presenting a switch that sends nothing. Validation and the three opt-in states (`off`, `needs-email`, `ready`) are pure functions in `src/lib/notify.ts`, covered by `npm run test:notify`.

### The follow-up pills read the conversation

A pill that says *"Wanna talk about it?"* is a tell: it only makes sense if something was quietly classified, and it asks the person to explain themselves again. So the suggestions work like smart replies instead:

- **First person.** *"I keep coming back to the exam"*, not *"Feeling stressed?"*. Nothing in the text points at a detection.
- **The topic comes from what they wrote.** `src/lib/topics.ts` matches exam, coursework, parents, school, work, money, sleep, a person's name and so on, and the phrase is built so any of them fits: *"I can't switch off from the coursework"*, *"I want to talk about my nan"*, *"I'm still angry about work"*. No topic, no injection — the plain sentence is used instead.
- **Depth matters.** After two or three turns, *"tell me more"* is the wrong offer, so it moves to a next step: *"I want to say the whole thing"*, *"I want to work out what comes first"*.
- **The prompt still lands in the right bank.** Every shaped message keeps its feeling word, and `followUpFor` falls back to the plain phrasing if `detectCategory` would send it somewhere else. Crisis is never reworded.

### Handing over to Mentia AI

Tapping *Let me help you…* on a Chat or Work reply opens a Mentia chat that starts with the exchange you just had, under a small *Carried over from Chat* divider. Your message and the reply you got are shown as read-only history and passed to the live model as context, so "I got a 3/10 on my exam" is still on the table. The composer is prefilled with your own words plus a request to talk it through — nothing is sent until you press send — and the first Mentia reply continues from there instead of greeting you again.

### Sarcasm and understatement

Keyword matching reads "oh great, another exam" as praise. A separate tone pass sits on top of the lexicon:

- **Explicit markers** (`/s`, `yeah right`, `thanks a lot`, `love that for me`) and irony emoji (🙃 😒 🙄 😑) always count.
- **Praise next to a problem in the same clause** counts: *"brilliant, my phone broke again"*. Separate clauses do not, so *"I love my job but the deadlines stress me out"* stays sincere.
- Sarcasm **never downgrades a crisis**: a sarcastic message that mentions dying still routes to the support card.
- When sarcastic praise is all there is to go on, the reply answers the tone (`Frustration`, *"I'm going to read that as the opposite of what it says"*) rather than the literal words, and the *Want to vent?* button leads into the anger bank.

Loss words get the same object guard as *broken*: **my laptop died**, **lost the essay**, **missed the bus** and **lost my job** are not bereavement, while **my grandad died** and **I miss her** still are. A message that opens like a continuation ("and then…", "but…", "still…") keeps the previous feeling instead of falling back to the neutral bank.

Bare *broken* was removed from the low-mood family for the same reason — a phone or a bone is not a person. "I feel broken" and "I am broken" are kept as phrases.

### Follow-up buttons

Under every reply where a feeling was detected, the action row gets one contextual button next to Copy / Good / Bad / Regenerate: *Feeling stressed?*, *Wanna talk about it?*, *Want to let it out?*, *Tell me what happened*, *Can't switch off?*. Tapping it sends a matching opening line as the person's next message, so they don't have to find the words.

- The button text describes the feeling and never diagnoses it — Low mood stays *Want to talk about it?*.
- `Reflective` (the "nothing matched" label) gets no button on purpose.
- **Crisis is different:** the support card renders inline under the reply and there is no follow-up pill. The card leads with one call button (112) and puts the other numbers behind **More numbers**, so the stack is reply → one action, not reply → list → card → button.

### Chat/Work → Mentia AI handoff

In Chat and Work there is no mood layer and no support card, so when a reply answers a message with a detected feeling, a glowing pastel pill appears after the regenerate button: *Let me help with that anger*, *Let me help you switch off*, and so on. Clicking it opens a fresh **Mentia AI** chat with an editable first line already in the composer — nothing is sent on the person's behalf, and the original conversation stays in Recents.

- Crisis is the exception: the support card renders inline in Chat too, and no handoff pill is shown, because pointing someone at another tab is not help.
- `Reflective` (nothing detected) gets no pill.
- The pill wears the same animated ring as the Mentia AI tab (`src/components/MentiaGlow.tsx`), so it is recognisably that tab rather than a lookalike. The gradient's angle is a registered CSS property (`--glow-angle`), so the glow travels around the shape; browsers without `@property` keep the static ring.

## Demo conversations

`src/data/seedChats.ts` ships curated conversations so the product can be shown without typing a script live. Each ends on an assistant question, so opening one and replying continues the thread with full history.

- **School is really hard right now** — a 13-year-old describing exam stress *and* bullying. The arc escalates properly: name the behaviour, keep the evidence, tell one adult who can act, then a script for what to say, then a small revision plan. It deliberately does **not** answer bullying with a breathing exercise.
- **Fell out with my best friend**, **Exam week stress** — shorter examples with a concrete next step.
- Titles stay discreet ("School is really hard right now"), because a disclosure shouldn't be readable from the sidebar.

All content is fictional. Adding a conversation means bumping `SEED_VERSION` in `src/store.tsx`, so devices that already have chats merge the new ones instead of resetting. `npm run test:seeds` checks structure and asserts the safeguarding arc is present.

## Privacy controls

Three modes, stated plainly in **Settings → Data controls**:

| Mode | Stored | Leaves the device |
|---|---|---|
| **Temporary chat** | not stored at all — absent from Recents, gone on reload | to the model only, if a live model is on |
| **On this device** | `localStorage`, capped at the **newest 50 chats** and **30 days** | to the model only, if a live model is on |
| **Hosted account** | not built | — |

- **Clear history** deletes chats *and* mood check-ins (the sensitive part), with a confirm step.
- **Delete everything** removes chats, check-ins, projects, settings and the session API key, and resets the UI. No undo.
- The **live-model API key** is stored in `sessionStorage` by default; ticking **Remember this key** moves it to `localStorage` so a reload keeps the live model. It is never part of the settings blob, and the opt-in is explicit.
- Retention runs on load and on every save (`pruneChats` in `src/lib/utils.ts`).

`npm run test:ui` covers the composer's one-shot insert (so the handoff opener and dictation land once, not twice) plus the handoff buttons.

Checks: `npm run test:privacy` covers pruning, the wipe, the session-only key and blocked-storage fallback. Compliance-wise this is a prototype, not a product: no accounts, no server, and no lawful basis is claimed.

## Data and privacy

Chats, mood check-ins and settings are saved only in the browser's `localStorage`, under the `mentia-demo:` prefix. Every access is wrapped in `try/catch`, so the app still works when storage is blocked. **Settings → Data controls → Clear all chats** removes the chat history.

## Accessibility

- All icon buttons have `aria-label`s, and focus rings are visible.
- Menus support arrow keys. Menus, modals, the drawer, voice mode and the demo guide close with **Escape**.
- `prefers-reduced-motion` turns off animations. The breathing card then becomes a text-only countdown.
- Body text is at least 16px, and key actions are always visible (not hover-only).

The Mentia AI concept is not a substitute for professional care.
