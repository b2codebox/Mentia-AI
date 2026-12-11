# Inspirations guideline — outside references vs. Mentia UI

**Status: APPROVED IN PART (Dec 2026).** Owner approved starting Phase 1 and
approved the Phase 7 sound experiment (opt-in, default off — runs in its own
phase). Phase 1 **landed live** (owner shortlist kept, Dec 2026): Quilon = `Mentia Sans`
(UI/body), Rowan = `Mentia Display` (serif) — woff2 files in `public/fonts/`,
`@font-face` + preloads active, type scale in use. Hugos compared against the
pairing in `/font-specimen.html` (stand-in only — its zip arrived corrupted and
is personal-use demo licence); verdict in `docs/font-shootout-2026-12.md`. Phase 2 shipped (kinetic greeting, Dec 2026 — see `docs/font-shootout-2026-12.md` for the font comparison done in the same pass; Quilon+Rowan now live, Tanker/Inktera/Hugos rejected). Phase 3 shipped (tilt + micro-patterns — copy morph and mood selection already landed in the unslop pass, verified and completed with tilt, checkbox/model-picker swaps, and composer/mood confirm-pulse). Phases 4–5 shipped (static mesh+grain Mentia-only; Reveal-once on Check-in/Images + thread edge fade). Phase 6 shipped as audit-only (no hue families changed; three chart tones + rail subtle deepened/lightened to measured floors — see `docs/design-system.md`). Phase 7 shipped opt-in/default-off (see `docs/motion.md`). **Font licence gate:** Inktera and Hugos screenshots read “Free for personal use” — excluded from Mentia regardless of aesthetics; Quilon/Rowan ship under Fontshare's ITF licence (web/commercial permitted; re-confirm before public launch — see `public/fonts/README.md`).
Written Dec 2026. Sources are the sites named in the brief; where a named
source couldn't be verified from here, it's marked UNVERIFIED rather than
guessed.

How to read this: each section says (1) what the reference actually offers,
(2) what Mentia already does, (3) the gap worth closing, (4) what *not* to
copy. The plan of attack (phased, approval-gated) is at the end.

---

## 1. Components — 21st.dev · OriginKit · Spell UI

**References.** 21st.dev is a marketplace of ~12,000 hand-crafted React/Tailwind
components/themes with live previews, copy-the-TSX and one-command install via
the shadcn CLI. OriginKit is a large free animated component library (copy code,
or use in Framer / via MCP). Spell UI is a free MIT React+Tailwind library of
~26–33 animated components: Blur Reveal, Words Stagger, Slide Up Text, Shimmer
Text, Highlighted Text, Special (scramble) Text, Tilt Card, Pop/Rich/Flow/Copy
Button, Animated Checkbox, Keyboard Shortcuts panel, marquee, WebGL backgrounds.

**Mentia today.** Hand-built primitives done properly: `Switch`, `Popover`,
`Modal`, `Toast`, `Skeleton`, `MentiaGlow`, `ModeTabs`, plus `.pill-btn` /
`.primary-btn` / `.icon-btn` classes and the motion system in `docs/motion.md`
(150ms pop-in from 0.95, shorter exits, 50ms staggers, anticipation on modals,
knob squash-and-stretch). Behaviour and a11y (focus trap, arrow keys, dismiss)
are already at library standard.

**Gap worth closing.**
- No *copy-button success morph* — Message copy just swaps icon→check + toast.
  Spell UI's Copy Button pattern fits perfectly here.
- No *tilt* anywhere; suggestion cards only lift 2px on hover.
- No *animated checkbox/selection* — the mood check-in is a static ring swap.
- No component catalogue: patterns live in components, not in a browsable
  inventory. (A user-facing gallery page would violate the intentionally
  three-view navigation — see `AGENTS.md` — so this stays a docs inventory.)

**Don't copy:** Spell UI's springy/exploding buttons wholesale. They conflict
with the app's own rule — *no bounce on everyday UI* — and with a calm,
teen-facing wellbeing product. Borrow the *patterns*, re-timed to our curves.

## 2. Text animation — "Kawaii Kinetics" dictionary · Spell UI text effects

**References.** Spell UI's text set: character blur-reveal, word stagger,
slide-up, shimmer sweep, sliding highlight, scramble. "Kawaii Kinetics" as an
animation dictionary was **UNVERIFIED** from this workspace (no matching public
source found) — treated below as "playful kinetic typography" per the name; if
you have the exact link, send it and this section gets revised.

**Mentia today.** The greeting (`Greeting.tsx`) is a static serif `<h1>`; only
the date line settles. Assistant text *streams* word-by-word (38ms/word) but
words just appear. Suggestion cards stagger as blocks.

**Gap worth closing.**
- Greeting: word-stagger + slight blur reveal, **once**, on Mentia mode only —
  the app's one bold move on the empty state (see §7).
- Streaming: a gentle per-word fade is tempting but fights legibility and the
  crisis-card reveal; recommend *against* animating message bodies.

**Don't copy:** scramble/marquee/gradient-wave text in a support product.
Playful ≠ trustworthy here; kinetic type belongs on the greeting, nowhere near
crisis or safety copy. All split-text must keep `aria-label` with the full
string and be inert under `prefers-reduced-motion` (global clamp already helps).

## 3. Fonts — Fontshare · Fonts In Use · Fontesk

**References.** Fontshare (Indian Type Foundry): free, high-quality webfonts
with clean licensing and pairings. Fonts In Use: searchable archive of real
typographic design by typeface. Fontesk: curated free-font catalogue.

**Mentia today.** *No webfont is loaded.* Sans falls back through Segoe UI →
SF Pro → Inter → Roboto → Arial; display serif through Sitka → Iowan → Georgia
→ Palatino. So the "calm journal" identity renders differently on every OS —
Georgia on Mac, Sitka on Windows, default serif on Linux. Sizes are also
hand-scattered (`text-[15px]`, `[16px]`, `[28px]`…).

**Gap worth closing.** This is the biggest identity gap in the app. Self-host
**one** display serif + **one** sans from Fontshare (subset, `font-display:
swap`, preload the display face for the greeting), keeping the current stacks
as fallbacks. Also consolidate the scattered text sizes into a type scale
(building on the 4pt grid in `docs/design-system.md`).

**Don't copy:** Fonts In Use is for *study*, not shopping — and don't load a
display novelty face for body text. Two families maximum, or the brand thins out.

## 4. 3D & scroll — Scrolltide · GetLayers · MotionSites

**References.** Scrolltide: scroll-driven templates, pinned scenes, parallax
layers, 3D cards/carousels, GPU shader backgrounds — one prompt/component at a
time. MotionSites: the same, categorised by scroll / hover / parallax / 3D /
marquee / shader. GetLayers: design layers, prompts and 3D scenes for AI-assisted builds.

**Mentia today.** It's an app shell, not a scrolling page: the thread scrolls
internally (`overflow-y-auto`), pinned-to-bottom while streaming. Reveals are
mount-time staggers only — nothing responds to scroll position. The breathing
disc is a flat 2D scale; the voice halo spins/scales but has no depth.

**Gap worth closing (subtle, app-appropriate versions only).**
- `IntersectionObserver` reveal-once for Check-in / Images / Settings sections
  (reuse existing `row-in`; no new animation language).
- A scroll-linked *edge fade/shadow* where the thread meets the composer.
- Pointer-fine tilt (max ~4°) on suggestion cards and the voice orb —
  disabled on touch and under reduced motion.
- Depth on the breathing disc: layered radial highlight already exists;
  a soft inner shadow that follows scale would sell it without 3D assets.

**Don't copy:** pinned scroll-jacking, parallax layers, or 3D scenes *inside a
chat product*. Those are marketing-page moves; in a support tool they read as
dizzying and they break the "keep the view pinned" streaming contract.

## 5. Colours — Pinterest · Coolors

**References.** Coolors: fast palette generation/sharing with contrast checks.
Pinterest: broad mood-boarding.

**Mentia today.** Already disciplined: tokenised CSS variables (`--canvas`,
`--surface`, `--brand`…), light + dark themes, a separate always-dark `.rail`,
pastels reserved for Mentia moments only, chart hues deepened until they passed
a palette validation. Warm-paper + pine identity is distinctive.

**Gap worth closing.** Not a new palette — an *audit*: document each token's
job and measured contrast (esp. `subtle` tertiary text and pastel-on-dark),
lock it in `docs/design-system.md`, and only then consider whether the pine
brand wants one nudge. Trend palettes (any given Pinterest board) would destroy
the recognisable identity for zero product gain.

**Don't copy:** palette-of-the-week. One locked, tested palette beats five
inspired ones.

## 6. Sections & details — Unsection · details.so · Supahero

**References.** Unsection: real SaaS sections (pricing, hero, CTA…) from live
sites. details.so: hero/section detail studies — its core finding is
*restraint*: one sharp headline, one primary action, one strong visual idea,
everything else quiet. Supahero: curated hero-section library.

**Mentia today.** Our "hero" is the empty-chat state: greeting + suggestion
cards + composer + mood chart/link — four things competing at once. Settings
and Check-in are dense single-column stacks with no section rhythm.

**Gap worth closing.**
- Empty state: make the greeting the hero (kinetic type, §2), demote the mood
  link, keep exactly one primary action (the composer).
- Settings/Check-in: section headers with the details.so rhythm — small
  eyebrow, one-line description, then content — applied consistently.

**Don't copy:** landing-page sections wholesale (pricing/testimonial blocks
have no analogue in an app). Steal the *hierarchy discipline*, not the layouts.

## 7. Backgrounds — Backgrounds Supply (Gradient Lab) · SuperVisuals

**References.** Backgrounds Supply: Gradient Lab makes animated shader
gradients (20+ live modes, mesh/aurora/grain) in-browser with PNG/video export;
the library has 2,300+ backgrounds in 62 collections. "SuperVisuals" was
**UNVERIFIED** from here — likely a visual-assets gallery; treated as static
art direction reference only.

**Mentia today.** Static radial `backdrop` (three soft blobs, voice screens
only), three linear card gradients, the breathing radial disc, and the
rotating conic `MentiaGlow`. Flat and calm — but the main canvas is the
plainest surface in the app.

**Gap worth closing.**
- A *static mesh gradient* (CSS/SVG, no WebGL, no video) behind the empty-state
  greeting, in the existing pastel family.
- Optional fine grain overlay (SVG turbulence data-URI, ~3% opacity) on the
  canvas to kill flatness — cheap, no assets.
- Keep `MentiaGlow` as the one animated background; it's already the signature.

**Don't copy:** animated video/shader backgrounds behind chat or crisis copy.
Perf, battery, legibility — and calm is the brand. Static mesh first; a shader
is a separate, later decision with a perf budget attached.

## 8. General inspiration — Pinterest · Awwwards · curated.design

**References.** Awwwards/curated.design: juried live sites — the recurring
lesson is *one bold move, everything else quiet*, generous spacing, confident
type. Pinterest: volume/mood.

**Mentia today.** Already aligned more than it knows: 4pt grid, uniform 12px
radius, continuous corners, anticipation/follow-through motion, skeleton
loaders, safe areas. What it lacks is the *one bold move* per screen (§6/§7),
not more decoration.

**Don't copy:** trend-chasing (brutalism, glassmorphism-for-its-own-sake,
custom cursors). For a teen wellbeing prototype, recognisable calm beats
award-shaped novelty every time.

## 9. Sounds — UI SFX · Bencho

**Reference.** Bencho: 180+ interface sounds in eight families (Actions,
Feedback, Navigation, Notifications, Selection, Movement, Progress, System),
previewable in-page; WAV downloads (Pro) rendered at preview loudness.

**Mentia today.** **Zero UI sound.** The only audio is voice mode (ElevenLabs)
and the breathing timer is silent. Send/receive/toggle all happen quietly.

**Gap worth closing — gated experiment only.** Tiny synthesised blips via
WebAudio (no asset files, no licence question): soft pop on send, gentle
landing tone on reply-complete, tick on toggle. **Default OFF**, a Settings
switch ("Interface sounds"), created only after a user gesture, never on
crisis/error paths, respectful of silent mode/OS settings.

**Don't copy:** sound on every hover/click. In a classroom this is a
distraction and a trust risk until it's proven welcome. This phase needs its
own explicit approval (§Plan, Phase 7).

---

## Scorecard

| Area | Already strong | Gap | Risk if overdone |
|---|---|---|---|
| Components | Primitives + a11y at library standard | Copy morph, tilt, selection animation | Bounce everywhere; library bloat |
| Text/kinetic | Word streaming | Greeting reveal (one move) | Illegible crisis/safety copy |
| Fonts | Sensible fallback stacks | **No webfont — identity varies by OS** | Slow LCP if loaded carelessly |
| 3D/scroll | Pinned streaming scroll | In-view reveals, edge fades, light tilt | Dizzy chat; broken pinning |
| Colour | Locked tokens, tested contrast | Contrast audit doc | Trend-chasing brand loss |
| Sections | Density is honest | Hero discipline on empty state | Landing-page cosplay |
| Backgrounds | Signature conic glow | Static mesh + grain | Video/shader perf & legibility |
| Sound | Silence (safe default) | Opt-in micro-SFX experiment | Classroom annoyance |

## Plan of attack (approval-gated phases)

Each phase ends with: build + all nine test suites green, reduced-motion and
keyboard spot-checks, and a preview for your OK before the next phase starts.
No phase starts without approval; Phases 6–7 need *separate* approvals.

- **Phase 1 — Typography.** Self-host one Fontshare display serif + one sans
  (subset, swap, preload display only). Introduce a type scale; keep fallbacks.
  *Decision needed from you:* approve the shortlist approach, or name a pairing.
- **Phase 2 — Greeting kinetic type.** Word-stagger/blur reveal on the Mentia
  greeting only, `aria-label` intact, reduced-motion inert. Implemented
  in-repo (no new dependency).
- **Phase 3 — Component micro-patterns.** Copy-button success morph; mood
  check-in selection animation; pointer-fine tilt on suggestion cards
  (≤4°, touch/reduced-motion off). All re-timed to `docs/motion.md` curves.
- **Phase 4 — Backgrounds.** Static mesh gradient behind the empty-state
  greeting + optional grain overlay. No video/WebGL.
- **Phase 5 — Scroll reveals.** `IntersectionObserver` reveal-once utility
  applied to Check-in/Images/Settings; thread edge fade at the composer.
- **Phase 6 — Colour audit.** Document token jobs + measured contrast; lock in
  `docs/design-system.md`. *Separate approval if any hue actually changes.*
- **Phase 7 — Sound experiment.** Opt-in (default off) WebAudio micro-SFX for
  send/receive/toggle. *Separate approval; easy to rip out if it feels wrong.*

### Explicitly not doing
Landing-page cosplay, pinned/parallax scrolling in chat, video backgrounds,
scramble/marquee text near safety copy, new fonts beyond two families,
sound-on-by-default, or any change to the deterministic safety paths
(classifier → crisis/breathing widgets), which stay exactly as they are.

### Open questions for you
1. Font pairing: shortlist-and-try (Phase 1), or do you have specific
   Fontshare/Fontesk faces in mind?
2. "Kawaii Kinetics" and "SuperVisuals": links, if you have the exact pages —
   both were unverifiable from here and are currently treated generically.
3. Sound: in scope at all (Phase 7), or out for a school-facing demo?

---

*Sources: 21st.dev (21st.dev), OriginKit (originkit.dev), Spell UI (21st.dev
@tom_ui / xxtomm/spell-ui), Scrolltide (scrolltide.co), MotionSites
(motionsites.org/.ai), details.so (details.so/inspo), Supahero (supahero.io),
UI Sections/Unsection (uisections.com, unsection.com), Backgrounds Supply
(backgrounds.supply / gradient-lab), Fontshare (fontshare.com), Fonts In Use
(fontsinuse.com), Fontesk (fontesk.com), Coolors (coolors.co), curated.design,
Awwwards (awwwards.com), Bencho (bencho.dev/sounds).*
