# Fresh-eyes review — Mentia AI prototype

*Written after re-reading the whole repo with new eyes (Dec 2026). This is a
plan, not a patch list: items are ordered by "fix before a real person touches
this", then by value. Nothing here needs a rewrite — the bones are good.*

## What's genuinely good (keep doing this)

1. **The tests are the product.** Nine offline suites (`test:ui`, `test:lexicon`,
   `test:voice`, …) assert behaviour, not just types: crisis handling, privacy
   stripping, prompt-manifest drift, seed-chat safeguarding arcs. Most prototypes
   have none of this. Any refactor should be judged by "did the suites stay green".
2. **Safety is structural, not cosmetic.** The crisis/breathing/safety UI comes
   from a deterministic classifier, never from the model (`src/lib/lexicon.ts`),
   and the live path falls back to canned replies instead of dead-ending. That's
   the right architecture for this category and it's already in place.
3. **Honest copy.** "Example profiles", "not monitored", "demo link", neutral
   model names, hidden emotion labels. The app refuses to lie about what it is,
   which is rarer than it should be — and it's load-bearing for trust.
4. **Privacy defaults are right.** Tab-only keys, 50-chat/30-day retention,
   temporary mode, `deleteEverything` actually wiping both stores. Tested.
5. **The prompt is a versioned artefact** (`src/prompts/manifest.ts` +
   generated doc + drift test). You can answer "what did the model see on
   Tuesday" — almost nobody can.

## P0 — before any real user (safety & honesty)

These repeat `docs/ethics-and-regulation.md` §5–7 because they're still the
whole ballgame. The repo already knows about them; the plan is to finally do them.

1. **Crisis recall.** `AGENTS.md` still flags the known severe gap: some crisis
   disclosures ("I'm being hit at home") fall through to the default
   "Reflective · low" branch. The narrow phrases that *are* caught work and are
   tested — widen the net (abuse-at-home, self-harm variants, third-person
   disclosures), accept false positives, and add tests per phrase in
   `check-lexicon.mjs`. This is the single most important item in this document.
2. **Safety note → contextual.** `SAFETY_NOTE` ("contact your local emergency
   number") sits on every first Mentia reply, so it's wallpaper, and it names
   no number. Show it on distress signals and with the crisis card (with real
   numbers, as `CrisisCard` already does), not as furniture on every reply.
3. **First-run disclosure screen.** AI, not a therapist, not monitored, data
   stays on this device — before the first message, not in Settings. EU AI Act
   Art. 50 + basic honesty both point here. One screen, dismissible, stored once.
4. **Age band.** `docs/age-appropriate-tone.md` is documented-not-built, and
   Google Sign-In doesn't return age/DOB (correctly noted). If/when built: ask
   for a band, store the band only, and let it change *wording* only — never
   which safety UI appears. Until then, keep the audience "adults demoing to
   teachers" explicit in the README.

## P1 — product quality (what a user or judge notices)

5. **Split the god-store.** `src/store.tsx` is ~800 lines holding chats,
   settings, voice, toasts, moods, scheduling and generation. It works, but
   every feature now touches it, and re-renders are coarse. Plan: extract
   `settings` persistence and `generation` (streaming/canned) into hooks the
   store composes; keep the public `useStore()` shape so components don't churn.
   Suites are the safety net — refactor behind them, one extraction per PR.
6. **One switch, done** (this pass): five hand-rolled switch implementations
   became `<Switch>` so knob squash-stretch, track colour and geometry can't
   drift again. Apply the same treatment next to the other duplicated
   patterns when touched: segmented theme control (Settings) vs `ModeTabs`,
   and the two near-identical preset-chip rows (AI/Voice settings).
7. **Bundle weight.** ~740 kB JS, mostly Recharts for one mood line chart.
   Plan: lazy-load `MoodChart` (route-level `React.lazy`), or replace with a
   hand-rolled SVG sparkline if the chart stays a simple line — the app is a
   720px column, a bespoke chart would also match the design better. Measure
   before/after; don't guess.
8. **Dead/placeholder surfaces.** Projects, Share, Upgrade, Log out and image
   generation toast "placeholder in this demo". `AGENTS.md` bans placeholder
   *pages*, but placeholder *buttons* still teach users to ignore feedback.
   Plan: either wire them minimally (rename already exists — share could copy
   the transcript text) or remove the button. Every visible control should do
   something true.
9. **GitHub `main` is stale.** The merged-on-GitHub story caused a whole
   debugging round-trip this session (the new code lived in PR #1, not `main`).
   Plan: merge PR #1 (or its successor), then make `main` the demo branch and
   deploy previews from it. One source of truth, always.
10. **README vs reality.** The README's live-model section is excellent but long
    enough to hide the three commands people actually need. Plan: 10-line
    quickstart at the top, details below. (Your future self, presenting at 9am,
    thanks you.)

## P2 — polish & robustness

11. **Motion is now a system** (`docs/motion.md`, this pass). Next step when
    someone touches nearby code: apply `ease-move` to remaining `transition`
    classes (composer buttons, `Message` actions) and `stagger` to WeeklyReview
    rows. Don't do a dedicated sweep — fold it into feature work so diffs stay reviewable.
12. **Keyboard & focus audit.** ARIA is strong (109 labelled spots), but there
    has never been a tab-through pass recorded anywhere. Plan: one manual
    keyboard-only run (menus, modal trap, drawer, voice overlay), note gaps,
    fix the top three. Screen-reader pass for the streaming `aria-live` region
    in `MessageList` while you're there.
13. **Live-voice failure paths.** `LiveVoice`/`AgentVoice` handle drops well in
    tests, but the "call failed → simulated overlay" handoff is the least-tested
    seam in the app. Plan: one test that kills the agent mid-call and asserts
    the fallback notice + crisis card survive (the pieces exist; the join doesn't).
14. **Error copy audit.** Live-model failures toast the raw provider message.
    Good for debugging a demo, noisy for a real user. Plan: short human summary
    + "details" affordance in Settings → AI, keeping the raw string for diagnosis.
15. **Type the seams.** `store.tsx` casts through `as` in a few storage/load
    paths (necessary for legacy localStorage shapes, but worth a comment per
    cast saying which legacy shape it tolerates, so nobody "fixes" it blind).

## P3 — worth doing, not urgent

16. **Locale-aware crisis resources.** `CrisisCard` numbers are EU/UK/US/AU and
    the copy says so — good. A settings-level country pick (used only to order
    the list, never stored with mood data) would finish §7.1 of the ethics doc.
17. **Idle wipe on shared devices.** Mentioned in the ethics doc, not built:
    after N minutes idle on a school machine, drop to a neutral screen. Pairs
    with per-student sessions if that ever happens.
18. **Empty states.** "No chats yet" / "No projects" are plain text. Once P1.8
    decides what Projects *is*, give these the same care as the chat empty
    state (which is genuinely nice).
19. **Docs drift.** `AGENTS.md` is superb and current — protect it. The one gap:
    `docs/refinement-plan.md` was deleted in the PR branch while the ethics doc
    still reads as written-before-crisis-detection. Date-stamp the ethics doc's
    findings when P0 lands so nobody re-fixes what's already fixed.

## Suggested order

1. Merge the PR branch into `main` (15 mins, unblocks everything).
2. P0.1 crisis recall + tests (half a day) — highest value per hour in the repo.
3. P0.3 first-run disclosure (small, self-contained).
4. P1.7 bundle (lazy chart) and P1.8 placeholder buttons (one sitting each).
5. P1.5 store split, one extraction at a time, suites green throughout.
6. P2 items folded into whatever feature work touches those files next.

## What not to do

- Don't add a backend, accounts, or sync "to make it real" before P0. The
  local-only design is the privacy story; a server is a different product with
  a different threat model (see ethics doc §2).
- Don't let the live model write safety UI, pick widgets, or soften escalation
  rules. The deterministic split is the design.
- Don't reintroduce visible emotion labels, vendor model names in the menu, or
  engagement nudges tied to detected mood. The tests will (correctly) fail.
- Don't chase a bigger test framework. The script suites cover the risks that
  matter for this app; a browser test for the keyboard pass (P2.12) is enough.
