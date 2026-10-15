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
2. Click **"I'm feeling stressed"**. The reply streams in with a *Detected emotion* chip, a safety note and a breathing card.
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
    pages.ts           mock cards for Library, Explore, Codes, Scheduled, Plugins, Apps
    demoGuide.ts       the 5 presentation steps
  lib/
    markdown.tsx       small Markdown renderer (headings, lists, bold, code blocks + copy)
    placeholder.ts     locally generated SVG gradient images
    storage.ts         try/catch-wrapped localStorage
    utils.ts
  components/          Sidebar, TopBar, ModelPicker, ModeTabs, Greeting, SuggestionCards,
                       Composer, MessageList, Message, MoodCheckin, MoodChart, BreathingCard,
                       VoiceOverlay, SettingsModal, ImagesPage, Toast, BottomNav, …
tailwind.config.js     theme tokens (colors sampled from the design image)
```

## Data and privacy

Chats, mood check-ins and settings are saved only in the browser's `localStorage`, under the `mentia-demo:` prefix. Every access is wrapped in `try/catch`, so the app still works when storage is blocked. **Settings → Data controls → Clear all chats** removes the chat history.

## Accessibility

- All icon buttons have `aria-label`s, and focus rings are visible.
- Menus support arrow keys. Menus, modals, the drawer, voice mode and the demo guide close with **Escape**.
- `prefers-reduced-motion` turns off animations. The breathing card then becomes a text-only countdown.
- Body text is at least 16px, and key actions are always visible (not hover-only).

The Mentia AI concept is not a substitute for professional care.
