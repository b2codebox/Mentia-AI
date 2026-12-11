# New-eyes review — after the unslop pass (Dec 2026)

Written after removing filler badges/labels, depthless italics, stray mono,
off-palette icons, low contrast, and adding feedback animation. This is a
fresh look at what is left, ranked by what a professional reviewer would
notice next. **Nothing below is implemented yet — approval-gated like the
inspirations plan (`docs/inspirations-guideline.md`).**

## What the unslop pass fixed (for the record)

- Filler badges gone: TopBar `Demo`/`Live` word pill → icon-only status
  button; ShortcutHints `right-click` chip; CounsellorCards `Example profiles`
  chip and the misleading `Verified & trusted` row on fictional people;
  Settings `In use`/`Inactive` pills → one quiet `Current` word on the active
  mode only; voice status lines are now plain text, not pills (privacy words
  kept — they mean something).
- Redundant labels: ModelPicker `Live backend` eyebrow above the model name.
- Italics: the only decorative italic (stopped-response line) is plain now.
  Markdown `*em*` from model text stays — that is content, not chrome.
- Mono: only key material (API keys, agent/voice IDs, base URL), code,
  shortcuts, and literal wire fields. The Model name field is sans again.
- Icons: success/state icons moved from chart-green (3.08:1 on canvas) to
  Mentia pine `brand-ink`; waveform bars use the Mentia pastel stops; raw
  `red-*` utilities replaced by the `danger` token (crisis stays red — that
  is safety semantics, not decoration).
- Contrast (measured, now asserted in `test:ui`): light `subtle` 4.33→5.74:1,
  dark `subtle` 5.33→5.74:1 on surface, rail `subtle` 4.28→5.44:1, dark
  `brand` with white text 4.36→6.52:1, avatar brown 4.20→5.96:1.
- Feedback animation: copy→check icon-swap, thumbs-up/down fill + swap,
  mood-tile selection, temporary-chat toggle swap, toast now exits (100ms
  pop-out) before the store clears it, and all buttons/links ease hover
  colour over 150ms instead of snapping.

## What a reviewer would still flag (new eyes)

### 1. The sidebar still whispers filler
`No projects`, `No chats yet`, `No matching chats`, section eyebrows
(PROJECTS / RECENT CHATS) and the account `Free` plan line all repeat what
the empty space already says. Recommendation: drop the two empty-state
sentences (keep the eyebrows — they orient), and drop `Free` under the
account name (the Upgrade-plan menu item already carries it). Low risk,
same direction as this pass.

### 2. Icon-only TopBar status lost its word — check discoverability
The Zap button is now icon-only. Its `aria-label`/title carry the meaning,
but a first-time viewer won't know demo vs live. Recommendation: keep
icon-only, but add the state as a one-time hint in the ModelPicker menu
footer (already says canned-vs-live) — or accept it, since the picker shows
the real model name when live. Decide, don't drift.

### 3. Chevron doesn't rotate
ModelPicker and account menus use a static chevron while their popovers
animate. A 150ms rotate-to-open is standard useful feedback and consistent
with the motion rules. Small, safe.

### 4. Focus ring is brand green on a green wash
In the sidebar rail (dark green), the `:focus-visible` outline uses
`--brand`, which inside `.rail` is the gold token — fine — but on Mentia
pastel cards the green outline on pastel is low-contrast. Recommendation:
audit focus visibility per surface; consider `ink` outline on pastel.

### 5. Greeting still static (inspirations Phase 2, unapproved)
The empty-state hero (`Ready when you are.`) is still the plainest surface
in the app. Phase 2 (word-stagger reveal, Mentia mode only) and Phase 4
(static mesh + grain) remain the biggest visual wins available. Still
awaiting go-ahead.

### 6. Feedback animation coverage is uneven
Send button unmounts on submit (no landing feedback), settings switches
animate but segmented groups (ModelPicker check, retention pills in
VoiceSettings/Settings) swap instantly. Recommendation: keyed icon-swap on
the selected radio/check in those groups; a brief `confirm-pulse` on the
composer frame when a message sends. Same 150ms language.

### 7. `confirm-pulse` — ✅ wired in Phase 3
Now consumed by the composer send ring and the mood-saved icon (both asserted in `test:ui`). Resolved Dec 2026.

### 8. Type sizes still hand-scattered
Phase 1 added the scale but components still use `text-[14px]` etc.
Consolidating to the scale tokens is mechanical and makes the rhythm
visible. Do alongside the font drop-in, not before.

### 9. Dark-mode chart/pastel check
Chart hues were deepened for light; dark-mode equivalents (`--chart-*`
in `.dark`) haven't had the same measured audit this pass. Run the same
contrast script over chart series + pastel-on-dark text before shipping.

### 10. Fonts remain the identity gap
Everything above is polish on system fonts. Owner-named woff2 files in
`public/fonts/` still unlock the real brand step. Everything else is
incremental; this is the step change.

## Suggested order (each needs a go-ahead)

1. **Micro-cleanup batch** (#1, #3, #7-wire-or-delete): ~30 minutes, zero risk.
2. **Feedback completion** (#6): radio/check swaps + send pulse.
3. **Focus audit** (#4) + **dark chart audit** (#9): measured, token-only changes.
4. **Inspirations Phases 2–5** (greeting motion, micro-patterns, static mesh,
   scroll reveals) — already approved in principle, gated on Phase 1 review.
5. **Fonts** (#10) when names/files arrive; then type-scale consolidation (#8).
6. **Phase 7 sound** (approved, opt-in, separate) — last, easiest to revert.

## Explicitly not recommended

Re-adding badges for "status" that a word or the picker already carries;
bounce/elastic motion anywhere outside the switch knob; colour changes
beyond the measured contrast fixes above without the Phase 6 audit.
