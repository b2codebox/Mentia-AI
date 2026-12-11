# Motion system

One set of rules for every animation. Tokens live in `tailwind.config.js`
(`ease-move`, `ease-enter`, `ease-exit`) and keyframes in the same file +
`src/index.css`. Exit helper: `src/lib/useExit.ts` (`useExit`, `staggerDelay`).

| Surface | Entrance | Exit | Notes |
|---|---|---|---|
| Dropdown / popover / menu | 150ms, from `scale(0.95)`, grows from its anchor (`transform-origin` per placement) | 100ms to `scale(0.97)` | `animate-pop-in` / `menu-exit` |
| Modal / sheet / voice overlay | 240ms with anticipation dip (0–18% pulls back 2px, then travels) | 160ms | `animate-modal-in` / `modal-exit` |
| Backdrop | 180ms fade | 120ms fade | exits also shorter |
| List rows | 240ms ease-in-out travel, **50ms apart**, capped at 8 rows (400ms) | — | `stagger-row` + `staggerDelay(i)` |
| Switch knob | stretch 1.28× along travel, squash 0.92× on landing, 180ms | same track | `.knob` + shared `<Switch>` |
| Description/support copy | settles 60ms after its card | — | `.settle` (follow-through) |
| Drawer | 220ms slide, ease-in-out | 160ms | `animate-drawer-in` |
| View switch | 180ms fade+rise | — | keyed on `view` in App |
| Toast / demo guide | 150ms pop from 0.95 | — (auto-dismiss) | `animate-pop-in` |
| Interface sound (Phase 7, opt-in) | `send` soft rise, `receive` soft fall, `toggle` tick — quiet sine blips, no assets | — | `src/lib/uiSound.ts` — default OFF, gesture-created context, never on crisis/error/escalated replies |
| Scroll reveal-once (Phase 5) | `row-in` 240ms ease-in-out, once, 50ms steps | — (stays) | `Reveal` + IntersectionObserver — visible immediately under reduced motion |
| Suggestion-card tilt (Phase 3) | ≤4° toward pointer, 200ms ease-move return | — (clears on leave) | `.tilt-card` + `useTilt` — pointer-fine only, off for touch/reduced-motion |
| Greeting (Mentia mode only) | words rise 6px + un-blur, 320ms ease-enter, **50ms apart**, once | — | `.greeting-word` + `staggerDelay` (Phase 2) |

Rules that apply everywhere:
- **Exits are always shorter than entrances.** Never a hard cut; `useExit` keeps the surface mounted through its exit.
- **No bounce/spring on everyday UI.** Travel uses `ease-move` (ease-in-out); entrances use `ease-enter` (ease-out settle); exits use `ease-exit` (accelerate away). The only overshoot is the switch knob's squash, which is deformation, not travel.
- **Anticipation only on big moves** (modals, voice overlays): a small wind-up before the main travel. Small surfaces (popovers, toasts) go straight in — winding up a menu would feel laggy.
- **Follow-through:** secondary copy (`.settle`) lands after its container.
- `prefers-reduced-motion` clamps everything to ~0ms globally, except the breathing disc when the user explicitly opts in (existing behaviour, unchanged).
