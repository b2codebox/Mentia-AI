# Font shoot-out — owner's four picks vs. "friendly & inviting" (Dec 2026)

Owner said go, showed four screenshots, and asked for comparison with the
brief: **user-friendly and inviting**, and the worry that Hugos is "really
modern but might be too modern". No font files were in the workspace yet
(`public/fonts/` holds only the README), and web verification failed twice
from here (search unavailable, page reads over budget), so licence notes
below rest on what the screenshots themselves show plus the known Fontshare
model. **Licence verdicts marked UNVERIFIED must be checked on the foundry
page before shipping** — this is a prototype, but the pipeline should not
silently bake in a personal-use-only face.

Scoring: 1–5 on friendliness/inviting feel for a teen wellbeing product,
legibility at chat sizes (14–17px), and fit with the current identity
(warm paper, pine, serif Mentia headings, pastel accents).

## 1. Quilon Medium + Rowan Regular — screenshot 1

**What it looks like:** Quilon is a warm, slightly condensed grotesque with
softened terminals — modern but human, not techy. Rowan is a sturdy,
old-style text serif with generous x-height. The pairing shown is headline
sans + body serif.

**Friendliness 4/5 · Legibility 4/5 · Identity fit 4/5**

This is the closest of the four to Mentia's brief. Quilon's warmth reads
"friendly product", Rowan's serif body carries the calm-journal feel the
app already has. Two cautions: (a) the screenshot uses the serif for long
body text — Mentia's body is chat UI, where a serif at 15px will tire
eyes faster than the current sans; the pairing works inverted (Rowan for
the Mentia display/greeting, Quilon for UI/body). (b) Quilon at small
sizes needs its `Medium` weight checked for hinting on Windows.

**Licence:** UNVERIFIED here. Fontshare faces are normally free for
commercial/web use under ITF's Fontshare licence — confirm on the page and
grab the woff2 from Fontshare directly (not a CDN rip).

## 2. Tanker Regular + Bespoke Serif — screenshot 2

**What it looks like:** Tanker is a tall, condensed, all-caps industrial
display face — loud, poster-like, sports-broadcast energy. Bespoke Serif
is a soft book serif.

**Friendliness 2/5 · Legibility 2/5 · Identity fit 1/5**

Tanker shouts. Everything in caps, tight, urgency-coded — the opposite of
inviting for someone opening a wellbeing chat at midnight. Legibility at
UI sizes is poor (condensed caps, no lowercase forms to lean on), and it
would fight the pastel Mentia mark, the pine palette, and the calm motion
system. Bespoke Serif alone is pleasant, but it cannot rescue the pairing.
**Recommendation: reject Tanker for Mentia.** If the energy appeals, it
belongs on a marketing landing hero, not inside the product.

**Licence:** UNVERIFIED (Fontshare-listed names; same check as above).

## 3. Inktera (Limitype) — screenshot 3

**What it looks like:** ultra-black, squat display letters with melted,
blobby joins; acid-lime/magenta presentation. The screenshot itself says
**"Free for personal use"**.

**Friendliness 3/5 (shape) · Legibility 1/5 · Identity fit 1/5 · Licence ✗**

Inktera is playful-gross — think skate zine, not safe space. At display
sizes only, never body; letterforms close up badly when small, and
accessibility (low vision, dyslexia) suffers exactly where Mentia can
least afford it. The personal-use label in your own screenshot settles it:
**cannot ship in this app.** Fun reference for "how far playfulness can
go" — Mentia should sit well before that line.

## 4. Hugos (SavStudio) — screenshot 4

**What it looks like:** geometric sans (Futura family resemblance) with a
custom `g` descender loop and the red dot on the `o` in the specimen.
Screenshot says **"Free for personal use"** again.

**Friendliness 3/5 · Legibility 3/5 · Identity fit 2/5 · Licence ✗**

The owner's instinct is right, and worth sharpening: Hugos is not merely
"modern" — geometric sans is *corporate-tech* modern (banking apps,
SaaS dashboards). Perfect circles read efficient and a bit cold; for a
teen checking in about stress, cold-efficient is the wrong first feeling.
Legibility is decent (geometric forms are clean) but `a`/`g` double-storey
forms and tight apertures are weaker at 14px than a humanist sans. The
novel `g` is a logo gesture — charming once on a specimen, odd repeated in
every sentence. And the licence blocks shipping anyway.

## Verdict — where they end up

| Pick | Verdict | Role if used |
|---|---|---|
| **Quilon + Rowan** | **Shortlist #1** (pending licence check + woff2) | Quilon = UI/body sans; Rowan = Mentia display serif (greeting, headings). Inverted vs. the screenshot — that's the friendly direction. |
| Tanker + Bespoke Serif | Reject Tanker; Bespoke conceivable as a display alternative | None recommended |
| Inktera | Reject (licence + legibility) | Reference only |
| Hugos | Reject (licence + too corporate-cold) | Reference only; owner's "too modern" instinct confirmed |

**Recommended next step:** confirm Quilon/Rowan's licence on Fontshare,
download subset woff2 (Regular + Medium suffices; add Bold only if UI
weights need it), drop into `public/fonts/` per that folder's README, and
uncomment the pipeline. Mentia Display stack already expects the serif;
wire Quilon as `Mentia Sans` (UI) and Rowan as `Mentia Display`, then run
the preview at 14–16px before committing — friendliness is judged at chat
size, not on a specimen poster.

If Quilon/Rowan fails the licence check, the fallback direction (humanist
sans + warm serif, Fontshare-licenced) is a different shortlist conversation
— the pipeline in Phase 1 makes that a rename, not a rebuild.

## Phase 2 note (same "go")

Done alongside this comparison: Mentia greeting now reveals word-by-word
(rise 6px + un-blur, 320ms, 50ms apart, once) with the full sentence on
`aria-label` and plain rendering under reduced motion. Chat/Work greetings
unchanged. Details in `docs/motion.md`.

## Update — Hugos & Inktera packs supplied (Dec 2026)

Owner uploaded `uploads/hugos.zip` (`HugosDEMO-Regular.ttf` + README) and
`uploads/inktera.zip` (`InkteraDemo.otf` + Readme). Both arrived corrupted in
transit (binary bytes replaced with U+FFFD — same fault as the earlier
Mentia zip), so neither file's data is recoverable here; neither contains
more than the demo file named. Owner chose "compare them on screen first"
over implementing either blind.

Specimen page `public/font-specimen.html` (preview-verified) compares
metric stand-ins at Mentia sizes — Poppins for Hugos (geometric sans),
Titan One for Inktera (squat blobby display) — with size/leading/tracking
controls and a confusables row. It is wired to load the real faces from
`/fonts/hugos.woff2` (or `.ttf`) and `/fonts/inktera.woff2` (or `.otf`/`.ttf`)
the moment clean files land in `public/fonts/`.

Fresh-eyes read: Hugos is the more accessible face (survives 14–17px chat
sizes; weaknesses are corporate-cold tone and the looped `g` in paragraphs).
Inktera is warm/playful only at display sizes; at chat sizes counters close
and word shapes blur — worst for low-vision/dyslexic readers. Both packs as
supplied are DEMO/personal-use only: neither ships without a commercial
licence. No app font changed pending owner's pick after viewing the specimen.

## Resolution — Quilon + Rowan implemented (Dec 2026)

Owner kept the shortlist ("keep the earlier shortlist standing") and asked for
it compared against Hugos, then to implement and prepare for publishing.

- **Live now:** Quilon (400/500/700) as `Mentia Sans` for UI/body, Rowan
  (400/400-italic/700) as `Mentia Display` for serif headings/greeting.
  woff2 subsets (15–23 KB each) in `public/fonts/`, fetched from the Fontshare
  CDN (`api.fontshare.com/v2/css`), verified `wOF2` magic. `@font-face` +
  preloads active; system stacks remain as fallbacks. Asserted in `test:ui`.
- **Licence:** Fontshare (ITF) licence permits web/commercial use. Re-confirm
  current terms at fontshare.com before any public launch; recorded in
  `public/fonts/README.md`.
- **vs Hugos:** `/font-specimen.html` shows the real Quilon+Rowan pairing in
  the Mentia mesh greeting vs Hugos-everywhere (Poppins stand-in — hugos.zip
  arrived corrupted and is a personal-use DEMO). Verdict unchanged: warm
  grotesque + journal serif beats cold geometric single-voice, legally and
  tonally. Specimen stays in `public/` as a reference page; it is not linked
  from app navigation.

