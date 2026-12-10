# Refinement plan — Mentia AI (hackathon brief)

Reviewed on 10 Dec 2026 at the dev server, walking every surface: desktop 1440×900,
phone 390×844, light and dark.

Brief: connect distressed young people to qualified humans without losing privacy
or access. Today the app is a polished general-purpose AI chat with a pastel
"mental health" tab. The AI half of the brief is strong. The **human** half is
missing, and privacy is described in copy but not visible in the interface.

---

## 1. What the product promises vs. what a judge sees

| Brief | Today | Gap |
| --- | --- | --- |
| Young person in distress | Mentia AI tab, warm replies, breathing card, crisis card | Content is good; the entry point is one of three equal tabs |
| Connect to a **trained individual** | Nothing. No handoff, no booking, no queue, no counsellor | The central claim of the project is not demonstrated |
| Protect personal information | On-device storage, temporary chat, delete-all in Settings → Data controls | Invisible unless opened; the sidebar leaks the disclosure |
| Accessible | Skip link, focus rings, reduced motion, AA on body text | Composer is cramped on a phone; tertiary text fails AA |

## 2. P0 — the story fails without these

### 2.1 A real "talk to a person" path (the whole point)
**Started 10 Dec:** the entry, the per-message consent step and a prototype room are built (`src/components/PersonHandoff.tsx`, `src/lib/person.ts`). Still to do: a real queue, a verified counsellor identity and the hosted room. The points below describe the target.

There is no human in the product. Add one surface, even simulated:

- Entry: a standing `Talk to a person` action from the Mentia header and from the
  crisis card — not buried in Settings.
- Match: show *who* (role only: "school counsellor", "trained volunteer"), a
  waiting time, and their hours. No name, no photo, no profile wallpaper.
- Consent step before anything is shared: a preview of exactly what the
  counsellor will see ("your last 4 messages, no name, no email") with tick boxes
  per message. This is where the ethics of the project is proven.
- Room: a plain, slow chat with the status "connecting / in session / closed",
  and a note that the conversation ends when it ends.
- If it is simulated, say so once, in the room header. Do not imply staff exist.

`src/components/CrisisCard.tsx` already says "this prototype is not monitored".
That sentence is honest and good — the human path must keep the same honesty.

### 2.2 Privacy must be visible, not documented
- ~~**Sidebar leaks the disclosure.**~~ **Fixed 10 Dec.** Titles came from the
  first message (`titleFrom()`), and my test chat appeared in Recent chats as
  "I don't want to be here anymore, I want to k…". Mentia chats now use
  `chatTitle()` / `MENTIA_TITLES` ("A hard day", "Something on your mind"), and
  `test:ui` fails if a Mentia title depends on the message.
- Promote **Temporary** out of the composer. It is a 40px dotted circle
  (`Composer.tsx:140`) that reads as a loading spinner. Label it, or move it to a
  visible "This chat is temporary · turn off" bar above the thread.
- Put one trust line under the composer, always: "On this device only · delete
  anytime", with delete one tap away. `deleteEverything()` already exists.
- Keep the three storage modes distinct, as AGENTS.md requires — but show the
  active one in the header, not only in Settings.

### 2.3 Safety needs one hierarchy
**Fixed 10 Dec.** The reply is now two short paragraphs that point at the card,
with no number list and no follow-up pill. `CrisisCard.tsx` leads with one big
**Call 112** button, puts 999 / 911 / 000 behind **More numbers**, then keeps
"tell a person nearby" and "stay with people". The jump helper
(`revealSupport`) and its flash animation are gone.

## 3. P1 — credibility and craft

### 3.1 Make Mentia the product, not a tab
`Chat · Work · Mentia AI` (`ModeTabs.tsx:12`) reads as a ChatGPT clone; "Projects",
"New project", "Upgrade plan", "Free" and "Share" in the sidebar read as SaaS.
For this brief, drop or rename them:
- default mode = Mentia;
- replace Chat/Work with two honest jobs: "Talk" and "Understand" (or hide Work
  for the demo);
- remove Projects, Share, Upgrade from the sidebar; the sidebar becomes:
  New chat · Check-in · Scheduled · Recent chats · account.
- `Sidebar.tsx:230` still toasts "projects are a placeholder in this demo", which
  AGENTS.md forbids. Delete the row instead.

### 3.2 Mobile composer is overcrowded
At 390px the placeholder wraps to two lines ("Ask the / assistant") and the text
field is about 90px wide. Six controls: plus, temporary, textarea, Think, mic,
voice. On phones: drop the Think label, move temporary to the thread header, and
keep plus / text / mic / send.

### 3.3 Messages scroll under the transparent header
On the phone, a message is clipped behind the Chat/Work/Mentia tabs while
scrolling (`TopBar.tsx` mobile header has no background). Give it a `bg-canvas`
plus a hairline when scrolled, or a gradient mask.

### 3.4 Contrast and type
- ~~`--subtle` (#808080) is **3.75–3.95:1** on the light canvas/surface.~~ **Fixed
  10 Dec:** #6C6C6C, which measures 5.07:1 on the canvas, 5.25:1 on a card and
  4.98:1 on the sidebar.
- Body copy in replies is 16px, fine; but several surfaces run 14–15px muted
  (CrisisCard footer, Scheduler descriptions, Weekly check-up). For a distressed
  13–17 reader, set a 16px floor for anything that is a sentence.
- One muted grey, not three. The design currently uses `muted`, `subtle`,
  `text-muted` at 0.7 and `opacity` variants.

### 3.5 Copy bug with visible weight
~~The stress follow-up pill reads **"There is too much on"**.~~ **Fixed 10 Dec:**
the label, `check-lexicon.mjs` and the manifest (v1.3.1) now say "There is too
much going on".

### 3.6 Dead controls
- Settings → Language stores `settings.language` and nothing reads it. Either wire
  it or remove it before a judge clicks it.
- The header badge "Demo" explains nothing. "Prototype" plus the sentence
  "replies are simulated on this device" is the honest version.

## 4. P2 — visual refinement (the "impeccable" pass)

1. **Empty state composition.** Desktop has ~250px of dead space under the check-in
   pill; the greeting sits alone. Anchor the group (greeting, cards, composer)
   slightly above centre and add one reassurance line under the greeting:
   "No account, no name. Nothing leaves this device."
2. **Suggestion cards.** Three different pastel gradients read as marketing tiles,
   and their labels are 3–8 words in 17px on a 320px card. Use one gradient family
   with a subtle hue shift, left-align the label, and add a 14px sub-line of what
   happens next. They are the strongest visual asset in the app — give them weight.
3. **Check-in has four doors.** Sidebar item, "Daily check-in & mood history" pill,
   compact mood card under the composer, and the bottom-nav tab with a glow dot.
   Keep the tab + one card; drop the pill and the compact chart from Chat.
4. **Scheduled page** reads like an admin console: two switch cards, a "Next up"
   list that repeats today/tomorrow, then a long email-reminders disclaimer.
   Collapse to: Daily time · Weekly day+time · one line on reminders. The honest
   "no mail server" note stays, in one sentence.
5. **Weekly check-up** card: the prompt paragraph, three questions and a textarea
   sit in one 380px box, and the Save button is cut at the fold. Split: questions
   as three lines, save button in view.
6. **Safety note repeats** on every assistant reply (`Message.tsx`). Show it once
   per conversation and keep a persistent shield chip in the composer row.
7. **Mood chart** is the only data visual; in the check-in view it floats in a
   tall white card with no baseline. Add a 1–5 axis or a soft band for "okay"
   range, so the wave means something.

## 5. What I could not check

- Real live-model replies (no key in this build) and voice/dictation overlays.
- Screen-reader behaviour; only DOM structure and focus rings were reviewed.
- Email reminders (no mail server, by design) and the hosted-storage mode (not
  built).

## 6. Suggested order for the remaining time

1. Human handoff + consent preview (2.1) — the brief's headline.
2. Discreet titles + visible temporary/on-device state (2.2) — one afternoon.
3. Crisis hierarchy (2.3) and the composer/mobile pass (3.2, 3.3) — half a day.
4. Sidebar/product framing cut (3.1) and the copy/contrast fixes (3.4–3.6).
5. Visual pass (4) only after the above holds.
