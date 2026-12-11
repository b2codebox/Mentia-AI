# Mentia fonts — live faces

Chosen shortlist (owner, Dec 2026): **Quilon** = Mentia Sans (UI/body),
**Rowan** = Mentia Display (serif headings/greeting). Hugos was compared
against this pairing in `/font-specimen.html` — verdict in
`docs/font-shootout-2026-12.md`.

Files here are the latin-subset woff2 from the Fontshare CDN
(`api.fontshare.com/v2/css`), renamed for clarity:

- `quilon-regular.woff2` / `-medium` / `-bold` — weights 400/500/700
- `rowan-regular.woff2` / `-italic` / `-bold` — 400, 400 italic, 700

`@font-face` blocks live at the top of `src/index.css` (families:
`Mentia Sans`, `Mentia Display`); `index.html` preloads the two regulars.
Tailwind stacks in `tailwind.config.js` carry system fallbacks.

Licence: Fontshare faces ship under ITF's Fontshare licence (web/commercial
use permitted). Re-confirm current terms on fontshare.com before a public
launch. Do not add winkingly-named demo/personal-use files here.
