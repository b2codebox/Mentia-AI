# Design system (4pt grid, uniform radius, continuous corners)

Tokens: `tailwind.config.js` (spacing, borderRadius), `src/index.css`
(`--radius`, `.rounded-inner`, `.safe-*`, `.knob`, `.settle`, skeleton).

## 4-point grid
Every layout spacing (padding, margin, gap) is a multiple of 4px:
4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64… (Tailwind `spacing` scale redefined
to exactly that). Half-steps (2, 6, 10, 14px) exist only for optical nudges —
icon alignment (`mt-[3px]`-style), text baselines, hairline borders — never
for layout gaps/padding between blocks.

## Uniform corner radius
One radius everywhere: **12px**. Tailwind aliases (`rounded`, `sm`, `md`,
`lg`, `xl`, `2xl`, `3xl`, `4xl`) all resolve to it, so old class names converge
instead of drifting. Only two exceptions, both geometry not decoration:
- `rounded-full` — pills, dots, avatars, switches, discs.
- `none` — full-bleed sheets on mobile (their top corners use the token).

The app-shell frame (`lg:rounded-[28px]`) is the one deliberate large radius:
it's the window, not a component.

## Continuous corners
Nested corners stay concentric: inner radius = outer radius − padding.
With the uniform 12px and our 4px paddings, use `.rounded-inner`
(`calc(var(--radius) - 4px)` = 8px) for a child sitting inside a padded
rounded parent, so the curve flows instead of breaking. Chips inside cards
and kbd hints use this.

## Interactive cues
- `cursor: pointer` on all real controls; `:disabled` = `not-allowed`.
- Press: global `:active` scale 0.97, 150ms ease-move (no bounce). Elements
  that own their transform opt out: `.press-lift` (cards), `.no-press` (Switch).
- `#root :focus-visible` ring (brand, 2px) — never removed, only moved.

## Skeleton loaders & pre-rendered graphics
- `src/components/Skeleton.tsx`: `SkeletonBlock` (shimmer, reserves exact
  space), `MessageSkeleton` (reply-shaped, shown while thinking),
  `SkeletonRegion` (ready/fallback wrapper).
- `PreRenderedImage`: tiny blurred LQIP (same seed) under the full graphic;
  fades in on decode. Use for every `<img>`; never a blank flash.
- Graphics that may load slowly get a skeleton at the *same aspect ratio*.

## Optimistic updates
Local-first = instant by construction (rename, check-in, feedback, archive).
The contract: UI updates immediately; `storage.save` returns success; on
failure the store toasts "could not be saved… this session only" instead of
pretending. Helper + rollback logic: `src/lib/optimistic.ts`.

## Right-click shortcut hints
Right-click on app chrome (not inputs/links) opens `ShortcutHints` at the
cursor: the real shortcuts, staggered 50ms at 150ms pop-in from 0.95.
Every row must name a wired handler — see `SHORTCUTS` in that file.

## Mobile safe areas
`.safe-pb/.safe-pt/.safe-px` = `max(16px, env(safe-area-inset-*))`.
Applied: BottomNav, mobile TopBar, chat composer wrapper, modal sheets
(`.sheet-safe/` on the overlay). Voice overlays already used `max()`.

## Tabular numbers
`body { font-feature-settings: 'tnum' 1 }` + `.tnum`/time/table helpers, so
timers, chart axes, counts and badges never jitter width.

## Phase 4 mesh + grain tokens (Dec 2026)

`--mesh-sun/sky/blush/mint` (RGB triplets) + `--mesh-alpha` (0.34 light /
0.16 dark) and `--grain-opacity` (0.03 / 0.05) live in `src/index.css`.
`.greeting-mesh` / `.grain-overlay` are used only on the Mentia empty state
(`ChatView.tsx`) — pastel marks Mentia moments only, never Chat/Work chrome.
Static gradients + inline SVG turbulence tile; no assets, no animation.
Alpha is asserted ≤0.4 in `test:ui` so ink contrast on canvas is preserved.

## Phase 6 colour audit (Dec 2026, measured WCAG ratios)

Every text token token↔surface pair below clears **4.5:1 (AA)** in all three
rooms — light, dark, and the always-dark `.rail` sidebar — asserted in
`test:ui` (P6 checks). Highlights:

| Pair | Light | Dark | Rail |
|---|---|---|---|
| ink / canvas | 14.06 | 14.16 | — (8.88 on rail surface) |
| muted / canvas | 6.51 | 8.41 | 5.93 (surface) |
| subtle / canvas | 5.74 | 6.53 | 5.44 (surface) / 5.36 (active) |
| brand-ink / canvas | 6.78 | 9.05 | 6.30 (surface) |
| danger / canvas | 5.96 | 8.14 | — |
| white / brand (buttons) | 5.93 | 6.52 | — |

Fixes applied in the audit (same hues, measured again after):
- Light `--chart-cyan` 34 179 211 (2.21:1) → 14 128 158 (≈4.1:1);
  `--chart-green` 33 157 99 (3.08:1) → 22 130 80 (≈4.3:1) — chart series now
  clear the 3:1 graphical floor on canvas *and* surface, both themes.
- Dark `--chart-pink` 187 61 147 (2.99:1 on surface) → 215 95 175 (≈4.4:1).
- Rail `--subtle` 170 192 182 (4.24:1 on active row) → 195 214 205 (5.36:1).

Jobs, locked: `canvas` app bg · `surface` cards/composer · `hover/active`
row states · `track` segmented troughs · `line` hairlines (decorative,
1.28:1 light — never the sole indicator of state) · `ink/muted/subtle`
primary/secondary/tertiary text · `brand` fills (white text) ·
`brand-ink` pine text/links/icons · `danger` errors + crisis only ·
`chart-*` data series only · pastels Mentia moments only (`onpastel`
#151515 clears 11:1 on every pastel). No hue family changed in Phase 6.

