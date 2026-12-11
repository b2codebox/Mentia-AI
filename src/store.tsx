import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_MODEL, isKnownModel, isMentiaModel, STREAM_WORD_MS, THINK_MS, type ModelId } from './config';
import { genericReply, mentiaReply, type CannedReply, type PriorReply } from './data/responses';
import { DEFAULT_AI, aiReady, buildMessages, envAIConfig, proxyAIConfig, PROXY_API_KEY, streamChat, usesReasoning, type HistoryMessage } from './lib/qwen';
import { DEFAULT_VOICE, envVoiceConfig, proxyVoiceConfig, PROXY_VOICE_KEY } from './lib/elevenlabs';
import { SEED_CHATS } from './data/seedChats';
import type { HandoffPayload } from './data/followUps';
import { buildHandoffChat } from './lib/handoff';
import { DEFAULT_SCHEDULE, weekKey } from './lib/schedule';
import { DEFAULT_REMINDERS } from './lib/notify';
import type { ProProfile } from './lib/pro';
import { clearAll, load, loadSession, remove, removeSession, save, saveSession } from './lib/storage';
import { browserRegion, lookupRegion, resolveRegion, type Region } from './lib/region';
import { chatTitle, pruneChats, todayISO, uid } from './lib/utils';
import { playUiSound, setUiSoundEnabled } from './lib/uiSound';
import type { Attachment, Chat, Message, Mode, MoodEntry, Project, Settings, View } from './types';
import { createOneShot } from './lib/oneShot';
import { spokenMessages, type SpokenTurn } from './lib/spoken';
import { personaById } from './data/personas';
import type { RoleId } from './data/support';

export type SettingsTab = 'general' | 'personalization' | 'ai' | 'voice' | 'data';

export interface Demo {
  personaId: string;
  chatId: string;
  /** Changes on every start, so replaying the same persona restarts the player. */
  run: number;
  /** While true, Send only appends the message: the reply comes from the script. */
  playing: boolean;
  /** Where the person clicked, so the demo cursor starts from there. */
  from: { x: number; y: number };
}

interface Toast {
  id: number;
  text: string;
}

interface Store {
  chats: Chat[];
  activeChat: Chat | null;
  activeChatId: string | null;
  mode: Mode;
  model: ModelId;
  view: View;
  settings: Settings;
  moods: MoodEntry[];
  /** Weekly check-up notes, one per ISO week, keyed by weekKey(). */
  reviews: Record<string, string>;
  projects: Project[];
  temporary: boolean;
  think: boolean;
  thinking: boolean;
  streamingId: string | null;
  toast: Toast | null;
  settingsTab: SettingsTab | null;
  demoOpen: boolean;
  plansOpen: boolean;
  setPlansOpen: (open: boolean) => void;
  /** Demo professional account. Made-up, local only, never holds a password. */
  pro: ProProfile | null;
  setPro: (p: ProProfile | null) => void;
  /** Which professional screen is open, if any. */
  proScreen: 'register' | 'dashboard' | null;
  setProScreen: (s: 'register' | 'dashboard' | null) => void;
  /** The "Talk to a person" dialog: choose, consent, prototype room. */
  personOpen: boolean;
  voiceOpen: 'voice' | 'dictate' | null;
  sidebarCollapsed: boolean;
  drawerOpen: boolean;
  dictation: string | null;

  setMode: (m: Mode) => void;
  setModel: (m: ModelId) => void;
  setView: (v: View) => void;
  newChat: () => void;
  openChat: (id: string) => void;
  send: (text: string, attachments?: Attachment[]) => void;
  /** Write a finished agent call into the chat. */
  saveCall: (turns: SpokenTurn[]) => void;
  /** Open a chat in which the assistant asks the first question (invitation cards). */
  askFirst: (title: string, question: string) => void;
  stop: () => void;
  regenerate: (messageId: string) => void;
  editMessage: (messageId: string, text: string) => void;
  setFeedback: (messageId: string, fb: 'up' | 'down') => void;
  renameChat: (id: string, title: string) => void;
  archiveChat: (id: string) => void;
  deleteChat: (id: string) => void;
  clearChats: () => void;
  deleteEverything: () => void;
  addProject: () => void;
  checkIn: (level: number) => void;
  /** Patch one half of the check-in schedule without replacing the other. */
  setSchedule: (patch: { daily?: Partial<Settings['schedule']['daily']>; weekly?: Partial<Settings['schedule']['weekly']> }) => void;
  /** Patch the email reminder opt-in. Withdrawing clears the stored address. */
  setReminders: (patch: Partial<Settings['reminders']>) => void;
  /** Save this week's reflection. An empty note clears it, so the week is "not done". */
  saveReview: (text: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setTemporary: (on: boolean) => void;
  setThink: (on: boolean) => void;
  showToast: (text: string) => void;
  openSettings: (tab?: SettingsTab | null) => void;
  setDemoOpen: (open: boolean) => void;
  setVoiceOpen: (v: 'voice' | 'dictate' | null) => void;
  /** The role picked before the dialog opened, if any. */
  personRole: RoleId | null;
  openPerson: (role?: RoleId) => void;
  /** The region in effect: the one picked in Settings, else the detected one. */
  region: Region;
  detectedRegion: Region;
  closePerson: () => void;
  /** The scripted persona conversation on screen, if any. */
  demo: Demo | null;
  startDemo: (personaId: string, from: Demo['from']) => void;
  playDemoReply: (reply: CannedReply, thinkMs: number) => void;
  finishDemo: () => void;
  stopDemo: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
  consumeDictation: () => string | null;
  setDictation: (t: string | null) => void;
  /** Cross-mode handoff: Chat/Work -> Mentia AI, with an editable opener. */
  handoffToMentia: (payload: HandoffPayload) => void;
}

const Ctx = createContext<Store | null>(null);

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
};

/** Bump when SEED_CHATS gains conversations, so existing devices merge them in. */
export const SEED_VERSION = 2;

const REMOVED_CHAT_TITLES = new Set([
  'revision plan for science',
  'fell out with my best friend',
  'exam week stress',
  'lesson plan: fractions',
  'better sleep routine',
  'edit 1980s photo',
]);

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  uiSound: false,
  language: 'English',
  customInstructions: '',
  aboutYou: '',
  ai: DEFAULT_AI,
  voice: DEFAULT_VOICE,
  schedule: DEFAULT_SCHEDULE,
  reminders: DEFAULT_REMINDERS,
  region: 'auto',
  plan: 'free',
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<Chat[]>(() => {
    const stored = load<Chat[]>('chats', SEED_CHATS);
    // Demo content ships with the build. When new example chats are added,
    // merge in the ones this device has not seen instead of resetting, so a
    // returning demo keeps its own conversations.
    const seen = load<number>('seedVersion', 0);
    const merged =
      seen >= SEED_VERSION ? stored : [...SEED_CHATS.filter((s) => !stored.some((c) => c.id === s.id)), ...stored];
    // Remove the requested example/history chats from both seeded and saved data.
    return pruneChats(merged.filter((chat) => !REMOVED_CHAT_TITLES.has(chat.title.trim().toLocaleLowerCase())));
  });

  useEffect(() => { save('seedVersion', SEED_VERSION); } , []);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [mode, setModeState] = useState<Mode>(() => load('mode', 'chat'));
  const [model, setModel] = useState<ModelId>(() => {
    // A returning visitor may have picked a demo style that no longer exists.
    const stored = load<string>('model', DEFAULT_MODEL);
    return (isKnownModel(stored) ? stored : DEFAULT_MODEL) as ModelId;
  });
  const [view, setViewState] = useState<View>('chat');
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = load<Partial<Settings>>('settings', {});
    // `ai` was added later, so merge it field by field for returning visitors.
    // The key is deliberately not read from localStorage: it lives in sessionStorage.
    // A build made with VITE_AI_API_KEY starts live. A key the user chose to
    // remember (localStorage) or typed in this tab (sessionStorage) wins.
    const seeded = envAIConfig();
    const proxySeed = proxyAIConfig();
    const rememberedRaw = load<string>('aiKey', '');
    const remembered = rememberedRaw === PROXY_API_KEY ? '' : rememberedRaw;
    const ai = { ...DEFAULT_AI, ...(saved.ai ?? {}), ...seeded };
    // `schedule` arrived later than the first saved settings blobs: merge each
    // half so an older device gets defaults instead of undefined.
    const schedule = {
      daily: { ...DEFAULT_SCHEDULE.daily, ...(saved.schedule?.daily ?? {}) },
      weekly: { ...DEFAULT_SCHEDULE.weekly, ...(saved.schedule?.weekly ?? {}) },
    };
    // `reminders` is newer still: an older blob has no opt-in at all, which
    // must read as "not opted in", never as a half-filled consent.
    const reminders = { ...DEFAULT_REMINDERS, ...(saved.reminders ?? {}) };
    const rememberedVoiceRaw = load<string>('voiceKey', '');
    const rememberedVoice = rememberedVoiceRaw === PROXY_VOICE_KEY ? '' : rememberedVoiceRaw;
    const seededVoice = envVoiceConfig();
    const proxyVoiceSeed = proxyVoiceConfig();
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      schedule,
      voice: {
        ...DEFAULT_VOICE,
        ...(saved.voice ?? {}),
        ...seededVoice,
        // Proxy seed only fills a blank key: a key the user typed wins.
        ...(proxyVoiceSeed && !rememberedVoice && !loadSession('voiceKey') && !seededVoice.apiKey ? proxyVoiceSeed : {}),
        apiKey:
          proxyVoiceSeed && !rememberedVoice && !loadSession('voiceKey') && !seededVoice.apiKey
            ? PROXY_VOICE_KEY
            : rememberedVoice || loadSession('voiceKey') || seededVoice.apiKey || '',
        remember: !!rememberedVoice && !loadSession('voiceKey'),
      },
      reminders,
      ai: {
        ...ai,
        // Proxy seed only fills a blank key; a typed/remembered key wins and
        // stays direct. The sentinel is stripped again before any save.
        ...(proxySeed && !remembered && !loadSession('aiKey') && !seeded.apiKey ? proxySeed : {}),
        apiKey:
          proxySeed && !remembered && !loadSession('aiKey') && !seeded.apiKey
            ? PROXY_API_KEY
            : remembered || loadSession('aiKey') || seeded.apiKey,
        remember: !!remembered && !loadSession('aiKey'),
      },
    };
  });
  const [moods, setMoods] = useState<MoodEntry[]>(() => load('moods', []));
  const [reviews, setReviews] = useState<Record<string, string>>(() => load('reviews', {}));
  const [projects, setProjects] = useState<Project[]>(() => load('projects', []));
  const [temporary, setTemporaryState] = useState(false);
  const [think, setThink] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [pro, setPro] = useState<ProProfile | null>(() => load('pro', null));
  const [proScreen, setProScreen] = useState<'register' | 'dashboard' | null>(null);
  const [personOpen, setPersonOpen] = useState(false);
  const [personRole, setPersonRole] = useState<RoleId | null>(null);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [detectedRegion, setDetectedRegion] = useState<Region>(
    () => (loadSession('region') as Region) || browserRegion(),
  );
  const regionLookedUp = useRef(false);
  const [voiceOpen, setVoiceOpen] = useState<'voice' | 'dictate' | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => load('sidebarCollapsed', false));
  const [drawerOpen, setDrawerOpen] = useState(false);
  // One pending dictation/handoff insert. The slot is the source of truth for
  // "already consumed": React state alone would let two effect runs (StrictMode
  // mounts twice) both read the same value and paste it twice.
  const [dictation, setDictationState] = useState<string | null>(null);
  const dictationSlot = useRef(createOneShot<string>());
  const setDictation = useCallback((t: string | null) => {
    dictationSlot.current.set(t);
    setDictationState(t);
  }, []);

  const timer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  // ---- persistence -------------------------------------------------------
  useEffect(() => { if (!save('chats', pruneChats(chats.filter((c) => !c.temporary)))) showToast('Could not save on this device — changes last for this session only'); }, [chats]); // optimistic: UI already updated
  useEffect(() => {
    // Keys never go into the settings blob. Each lives either in
    // localStorage (opted in with "remember") or sessionStorage (tab only).
    save('settings', { ...settings, ai: { ...settings.ai, apiKey: '' }, voice: { ...settings.voice, apiKey: '' } });
    const keep = (name: string, key: string, remember: boolean) => {
      // Proxy sentinels are deployment flags, not credentials: never persist
      // them (a returning device re-seeds from the build config instead).
      const cleanKey = key === PROXY_API_KEY || key === PROXY_VOICE_KEY ? '' : key;
      if (remember && cleanKey) {
        save(name, cleanKey);
        removeSession(name);
      } else if (cleanKey) {
        saveSession(name, cleanKey);
        remove(name);
      } else {
        remove(name);
        removeSession(name);
      }
    };
    keep('aiKey', settings.ai.apiKey, settings.ai.remember);
    keep('voiceKey', settings.voice.apiKey, settings.voice.remember);
  }, [settings]);
  useEffect(() => { if (!save('moods', moods)) showToast('Check-in could not be saved on this device'); }, [moods]);
  useEffect(() => { save('reviews', reviews); } , [reviews]);
  useEffect(() => { if (!save('projects', projects)) showToast('Project could not be saved on this device'); }, [projects]);
  useEffect(() => { save('mode', mode); } , [mode]);
  useEffect(() => { save('model', model); } , [model]);
  useEffect(() => { save('sidebarCollapsed', sidebarCollapsed); } , [sidebarCollapsed]);
  useEffect(() => {
    if (pro) save('pro', pro);
    else remove('pro');
  }, [pro]);
  // Asked once, at load, so the request says nothing about what is on screen.
  // A region picked by hand means it is never made.
  useEffect(() => {
    if (settings.region !== 'auto' || regionLookedUp.current || loadSession('region')) return;
    regionLookedUp.current = true;
    lookupRegion().then((found) => {
      if (!found) return;
      saveSession('region', found);
      setDetectedRegion(found);
    });
  }, [settings.region]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Phase 7: keep the sound module's gate in sync with the setting (default off).
  useEffect(() => { setUiSoundEnabled(settings.uiSound === true); }, [settings.uiSound]);

  useEffect(
    () => () => {
      clearTimer();
      abortRef.current?.abort();
    },
    [],
  );

  const activeChat = useMemo(() => chats.find((c) => c.id === activeChatId) ?? null, [chats, activeChatId]);

  // ---- helpers -------------------------------------------------------------
  function clearTimer() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      window.clearInterval(timer.current);
      timer.current = null;
    }
  }

  const showToast = useCallback((text: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text });
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const patchChat = (chatId: string, fn: (c: Chat) => Chat) =>
    setChats((cs) => cs.map((c) => (c.id === chatId ? fn(c) : c)));

  const patchMessage = (chatId: string, msgId: string, patch: Partial<Message>) =>
    patchChat(chatId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) }));

  const abortRef = useRef<AbortController | null>(null);

  /** Appends an empty assistant message so streaming can fill it in. */
  const beginReply = (chatId: string, reply: CannedReply) => {
    const msgId = uid();
    patchChat(chatId, (c) => ({
      ...c,
      updatedAt: Date.now(),
      messages: [...c.messages, { id: msgId, role: 'assistant', content: '', emotion: reply.emotion, variant: reply.variant, escalated: reply.escalated }],
    }));
    setStreamingId(msgId);
    return msgId;
  };

  /** Replays the canned reply word by word. Used by default and as the fallback. */
  const streamCanned = (chatId: string, reply: CannedReply) => {
    const tokens = reply.content.match(/\s*\S+/g) ?? [reply.content];
    const msgId = beginReply(chatId, reply);
    let i = 0;
    let acc = '';
    timer.current = window.setInterval(() => {
      // a few words per tick for long replies so the demo never drags
      const step = tokens.length > 120 ? 3 : tokens.length > 60 ? 2 : 1;
      for (let k = 0; k < step && i < tokens.length; k++) acc += tokens[i++];
      if (i >= tokens.length) {
        clearTimer();
        patchMessage(chatId, msgId, { content: acc, widget: reply.widget });
        setStreamingId(null);
        if (reply.widget !== 'crisis' && !reply.escalated) playUiSound('receive');
      } else {
        patchMessage(chatId, msgId, { content: acc });
      }
    }, STREAM_WORD_MS);
  };

  /**
   * Streams a reply. With a live model configured, the prose comes from the API;
   * the emotion chip, widget and safety note stay deterministic. Any failure
   * falls back to the canned reply so the prototype never dead-ends.
   */
  const generate = (
    chat: Pick<Chat, 'id' | 'mode' | 'model' | 'messages'>,
    userText: string,
    history: HistoryMessage[],
    prior?: PriorReply[],
  ) => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;

    // Prior replies let the canned bank rotate instead of repeating itself,
    // and escalate when the same feeling comes back.
    const seen =
      prior ??
      chat.messages
        // Carried messages came from Chat/Work, not from this conversation's
        // reply bank: counting them would make the first Mentia reply claim
        // they are repeating themselves. An invitation question is not a reply
        // either, so a fresh "Write or edit" chat starts at the first variant.
        .filter((m) => m.role === 'assistant' && !m.carriedFrom && !m.invitation)
        .map((m) => ({ label: m.emotion?.label, variant: m.variant, escalated: m.escalated }));

    // A carried chat whose first Mentia reply has not happened yet: they have
    // already been given tips on the other side, so the reply must not greet
    // them again.
    const resume = chat.messages.some((m) => m.carriedFrom) && !chat.messages.some((m) => m.role === 'assistant' && !m.carriedFrom);

    let reply: CannedReply;
    if (chat.mode === 'mentia') {
      reply = mentiaReply(userText, { prior: seen, resume });
    } else {
      reply = genericReply(chat.mode, userText, seen.length);
    }

    if (!aiReady(settings.ai)) {
      if (think) {
        setThinking(true);
        setStreamingId('pending');
        timer.current = window.setTimeout(() => {
          setThinking(false);
          streamCanned(chat.id, reply);
        }, THINK_MS);
      } else {
        streamCanned(chat.id, reply);
      }
      return;
    }

    // ---- live path -------------------------------------------------------
    setThinking(true);
    const msgId = beginReply(chat.id, reply);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let acc = '';
    let firstToken = true;
    let stalled = false;

    // If the provider never answers, give up and use the canned reply.
    // Thinking models need more room: reasoning tokens arrive before any text,
    // so the same 20 s guard would abort a reply that was working.
    const stall = window.setTimeout(() => {
      stalled = true;
      ctrl.abort();
    }, usesReasoning(settings.ai, think) ? 45000 : 20000);

    streamChat(
      settings.ai,
      buildMessages(chat.mode, history, { think }),
      (token) => {
        if (firstToken) {
          firstToken = false;
          window.clearTimeout(stall);
          setThinking(false);
        }
        acc += token;
        patchMessage(chat.id, msgId, { content: acc });
      },
      ctrl.signal,
      { think },
    )
      .then((full) => {
        window.clearTimeout(stall);
        abortRef.current = null;
        setThinking(false);
        setStreamingId(null);
        patchMessage(chat.id, msgId, { content: full, widget: reply.widget });
        if (reply.widget !== 'crisis' && !reply.escalated) playUiSound('receive');
      })
      .catch((err: unknown) => {
        window.clearTimeout(stall);
        if (ctrl.signal.aborted && !stalled) {
          // The user pressed Stop: keep whatever arrived, add nothing else.
          abortRef.current = null;
          setThinking(false);
          setStreamingId(null);
          if (!acc.trim()) {
            setChats((cs) => cs.map((c) => (c.id === chat.id ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) } : c)));
          }
          return;
        }
        abortRef.current = null;
        setThinking(false);
        const message = stalled ? 'The model took too long to answer.' : err instanceof Error ? err.message : 'Unknown error';
        if (acc.trim()) {
          // partial answer: keep it rather than lose the text
          patchMessage(chat.id, msgId, { content: acc, widget: reply.widget, stopped: true });
          setStreamingId(null);
          showToast('Live reply was cut short');
          return;
        }
        // nothing arrived: drop the placeholder and replay the demo reply
        setChats((cs) => cs.map((c) => (c.id === chat.id ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) } : c)));
        streamCanned(chat.id, reply);
        showToast(`Live model unavailable — using demo replies. ${message}`);
      });
  };

  // ---- actions -------------------------------------------------------------
  const setView = useCallback((v: View) => {
    setViewState(v);
    setDrawerOpen(false);
  }, []);

  const newChat = useCallback(() => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingId(null);
    setThinking(false);
    setActiveChatId(null);
    setViewState('chat');
    setDrawerOpen(false);
  }, []);

  const setMode = useCallback(
    (m: Mode) => {
      setModeState(m);
      setModel((cur) => (m === 'mentia' ? (isMentiaModel(cur) ? cur : 'mentia-1') : isMentiaModel(cur) ? 'standard' : cur));
      newChat();
    },
    [newChat],
  );

  /**
   * Moves the person from Chat/Work into Mentia AI, bringing the exchange that
   * caused the offer with it. An empty Mentia chat loses the point: the whole
   * reason they tapped was "this answer did not deal with my exam". The carried
   * messages are read-only history in the new thread and are sent to the model
   * as real context; the opener sits in the composer, so nothing is sent on
   * their behalf.
   */
  const handoffToMentia = useCallback(
    ({ opener, from, exchange }: HandoffPayload) => {
      clearTimer();
      abortRef.current?.abort();
      abortRef.current = null;
      setStreamingId(null);
      setThinking(false);

      const built = buildHandoffChat(
        { opener, from, exchange },
        { temporary, titleIndex: chats.filter((c) => c.mode === 'mentia').length },
      );
      // Taken inside a demo, the new chat is still the demo: never saved, and
      // it replaces the Chat half so the script carries on in Mentia AI.
      const demoChat = demo && activeChat?.id === demo.chatId ? activeChat : null;
      const chat: Chat = demoChat
        ? { ...built, id: `demo-${built.id}`, title: demoChat.title, temporary: true, demo: true }
        : built;
      setChats((cs) => [chat, ...cs.filter((c) => c.id !== demoChat?.id)]);
      if (demoChat) setDemo((d) => d && { ...d, chatId: chat.id });
      setActiveChatId(chat.id);
      setModeState('mentia');
      setModel('mentia-1');
      setViewState('chat');
      setDrawerOpen(false);
      setDictation(opener);
      showToast('Opened in Mentia AI with your conversation — nothing is sent until you press send');
    },
    [activeChat, chats, demo, setDictation, showToast, temporary],
  );

  const openChat = (id: string) => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingId(null);
    setThinking(false);
    setActiveChatId(id);
    setViewState('chat');
    setDrawerOpen(false);
    const c = chats.find((x) => x.id === id);
    if (c) setModeState(c.mode);
  };

  const send = (text: string, attachments: Attachment[] = []) => {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    if (streamingId) return;
    playUiSound('send');
    const userMsg: Message = { id: uid(), role: 'user', content: trimmed, attachments: attachments.length ? attachments : undefined };
    let chat = view === 'chat' ? activeChat : null;
    // A playing demo writes its own replies: nothing is classified or sent.
    if (demo?.playing && chat?.id === demo.chatId) {
      patchChat(chat.id, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: Date.now() }));
      return;
    }
    if (!chat) {
      chat = {
        id: uid(),
        // Mentia chats get a discreet title: the sidebar is on screen, and a
        // title built from the first message can expose a crisis disclosure.
        title: chatTitle(mode, trimmed || attachments[0]?.name || 'New chat', chats.filter((c) => c.mode === 'mentia').length),
        mode,
        model,
        messages: [userMsg],
        updatedAt: Date.now(),
        temporary: temporary || undefined,
      };
      const created = chat;
      setChats((cs) => [created, ...cs]);
      setActiveChatId(created.id);
      setViewState('chat');
      generate(created, trimmed || 'attachment', [{ role: 'user', content: trimmed || 'attachment' }]);
    } else {
      const history: HistoryMessage[] = [
        ...chat.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: trimmed || 'attachment' },
      ];
      patchChat(chat.id, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: Date.now() }));
      generate(chat, trimmed || 'attachment', history);
    }
  };

  /** Nothing is generated here: the agent already answered out loud. */
  const saveCall = (turns: SpokenTurn[]) => {
    const current = view === 'chat' ? activeChat : null;
    const messages = spokenMessages(turns, current?.messages ?? []);
    if (!messages.length) return;
    if (current) {
      patchChat(current.id, (c) => ({ ...c, messages: [...c.messages, ...messages], updatedAt: Date.now() }));
      return;
    }
    const created: Chat = {
      id: uid(),
      title: chatTitle('mentia', messages[0].content, chats.filter((c) => c.mode === 'mentia').length),
      mode: 'mentia',
      model: 'mentia-1',
      messages,
      updatedAt: Date.now(),
      temporary: temporary || undefined,
    };
    setChats((cs) => [created, ...cs]);
    setActiveChatId(created.id);
    setModeState('mentia');
    setModel('mentia-1');
    setViewState('chat');
  };

  /**
   * Opens a chat where the assistant speaks first, asking what the person wants.
   *
   * Used by invitation cards like "Write or edit": sending that label as their
   * message would put a request in their mouth. The question is not streamed —
   * it appears at once, so the composer is ready for their answer.
   */
  const askFirst = (title: string, question: string) => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingId(null);
    setThinking(false);

    const chat: Chat = {
      id: uid(),
      title: chatTitle(mode, title, chats.filter((c) => c.mode === 'mentia').length),
      mode,
      model,
      messages: [{ id: uid(), role: 'assistant', content: question, invitation: true }],
      updatedAt: Date.now(),
      temporary: temporary || undefined,
    };
    setChats((cs) => [chat, ...cs]);
    setActiveChatId(chat.id);
    setViewState('chat');
    setDrawerOpen(false);
  };

  // ---- demo chats ----------------------------------------------------------
  const startDemo = (personaId: string, from: Demo['from']) => {
    const persona = personaById(personaId);
    if (!persona) return;
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingId(null);
    setThinking(false);
    setPersonOpen(false);
    setVoiceOpen(null);

    const chat: Chat = {
      id: `demo-${uid()}`,
      title: `Demo: ${persona.name}`,
      mode: 'chat',
      model: 'standard',
      messages: [],
      updatedAt: Date.now(),
      temporary: true,
      demo: true,
    };
    setChats((cs) => [chat, ...cs.filter((c) => !c.demo)]);
    setActiveChatId(chat.id);
    setModeState('chat');
    setModel('standard');
    setViewState('chat');
    setDrawerOpen(false);
    setDemo({ personaId, chatId: chat.id, run: Date.now(), playing: true, from });
  };

  const playDemoReply = (reply: CannedReply, thinkMs: number) => {
    if (!demo) return;
    const { chatId } = demo;
    clearTimer();
    setThinking(true);
    setStreamingId('pending');
    timer.current = window.setTimeout(() => {
      setThinking(false);
      streamCanned(chatId, reply);
    }, thinkMs);
  };

  const finishDemo = () => setDemo((d) => (d ? { ...d, playing: false } : d));

  /** Ends the demo and throws its conversation away. */
  const stopDemo = () => {
    if (!demo) return;
    setDemo(null);
    setPersonOpen(false);
    setChats((cs) => cs.filter((c) => c.id !== demo.chatId));
    if (activeChatId === demo.chatId) newChat();
  };

  const stop = () => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setThinking(false);
    if (activeChat && streamingId && streamingId !== 'pending') {
      patchMessage(activeChat.id, streamingId, { stopped: true });
    }
    setStreamingId(null);
  };

  const regenerate = (messageId: string) => {
    if (!activeChat || streamingId) return;
    const idx = activeChat.messages.findIndex((m) => m.id === messageId);
    if (idx < 1) return;
    const before = activeChat.messages.slice(0, idx);
    const prevUser = [...before].reverse().find((m) => m.role === 'user');
    const old = activeChat.messages[idx];
    patchChat(activeChat.id, (c) => ({ ...c, messages: c.messages.slice(0, idx) }));
    generate(
      activeChat,
      prevUser?.content ?? '',
      before.map((m) => ({ role: m.role, content: m.content })),
      // include the reply being replaced, so regenerate cannot land on it again
      [...before.filter((m) => m.role === 'assistant'), old].map((m) => ({
        label: m.emotion?.label,
        variant: m.variant,
        escalated: m.escalated,
      })),
    );
  };

  const editMessage = (messageId: string, text: string) => {
    if (!activeChat || streamingId) return;
    const idx = activeChat.messages.findIndex((m) => m.id === messageId);
    if (idx < 0 || !text.trim()) return;
    const before = activeChat.messages.slice(0, idx);
    patchChat(activeChat.id, (c) => ({
      ...c,
      messages: [...before, { ...c.messages[idx], content: text.trim() }],
    }));
    generate(activeChat, text.trim(), [...before.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: text.trim() }]);
  };

  const setFeedback = (messageId: string, fb: 'up' | 'down') => {
    if (!activeChat) return;
    const current = activeChat.messages.find((m) => m.id === messageId)?.feedback;
    patchMessage(activeChat.id, messageId, { feedback: current === fb ? undefined : fb });
    if (current !== fb) showToast('Thanks for your feedback');
  };

  const renameChat = (id: string, title: string) => {
    if (title.trim()) patchChat(id, (c) => ({ ...c, title: title.trim() }));
  };

  const archiveChat = (id: string) => {
    patchChat(id, (c) => ({ ...c, archived: true }));
    if (id === activeChatId) newChat();
    showToast('Chat archived');
  };

  const deleteChat = (id: string) => {
    setChats((cs) => cs.filter((c) => c.id !== id));
    if (id === activeChatId) newChat();
    showToast('Chat deleted');
  };

  const clearChats = () => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setChats([]);
    setMoods([]);
    newChat();
    showToast('Chats and mood history cleared');
  };

  /**
   * The single "delete everything" action: chats, mood check-ins, projects,
   * settings and the session API key. Writes through even if storage is blocked.
   */
  const deleteEverything = () => {
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    setDemo(null);
    setPro(null);
    setProScreen(null);
    setChats([]);
    setMoods([]);
    setProjects([]);
    setSettings(DEFAULT_SETTINGS);
    setTemporaryState(false);
    setThink(false);
    setVoiceOpen(null);
    setSidebarCollapsed(false);
    setModeState('chat');
    setModel(DEFAULT_MODEL);
    setActiveChatId(null);
    setViewState('chat');
    document.documentElement.classList.remove('dark');
    clearAll();
    showToast('All local data deleted');
  };

  const addProject = () => {
    setProjects((ps) => [...ps, { id: uid(), name: `New project ${ps.length + 1}` }]);
    showToast('Project created');
  };

  const checkIn = (level: number) => {
    const date = todayISO();
    setMoods((ms) => [...ms.filter((m) => m.date !== date), { date, level }]);
  };

  const setSchedule = (patch: { daily?: Partial<Settings['schedule']['daily']>; weekly?: Partial<Settings['schedule']['weekly']> }) =>
    setSettings((s) => ({
      ...s,
      schedule: {
        daily: { ...s.schedule.daily, ...(patch.daily ?? {}) },
        weekly: { ...s.schedule.weekly, ...(patch.weekly ?? {}) },
      },
    }));

  /**
   * Patch the email opt-in. Turning it off, or clearing the address, withdraws
   * the consent and removes the address, so nothing is left behind to send to.
   * Turning it on with no address yet is allowed: the card asks for one.
   */
  const setReminders = (patch: Partial<Settings['reminders']>) =>
    setSettings((s) => {
      const next = { ...s.reminders, ...patch };
      const clearedAddress = 'email' in patch && !String(patch.email ?? '').trim();
      if (patch.on === false || clearedAddress) {
        return {
          ...s,
          reminders: { ...next, email: '', on: false, agreedAt: undefined },
        };
      }
      return {
        ...s,
        reminders: {
          ...next,
          agreedAt: next.on && !s.reminders.on ? new Date().toISOString() : s.reminders.agreedAt,
        },
      };
    });

  const saveReview = (text: string) => {
    const key = weekKey();
    const trimmed = text.trim();
    setReviews((rs) => {
      const next = { ...rs };
      if (trimmed) next[key] = trimmed;
      else delete next[key];
      return next;
    });
  };

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));

  const setTemporary = (on: boolean) => {
    setTemporaryState(on);
    newChat();
    showToast(on ? 'Temporary chat on: this chat won’t be saved' : 'Temporary chat off');
  };

  const openSettings = (tab: SettingsTab | null = 'general') => setSettingsTab(tab);

  /** Returns the pending text at most once, however many times it is called. */
  const consumeDictation = useCallback(() => {
    const d = dictationSlot.current.take();
    if (d !== null) setDictationState(null);
    return d;
  }, []);

  const value: Store = {
    chats,
    activeChat,
    activeChatId,
    mode,
    model,
    view,
    settings,
    moods,
    reviews,
    projects,
    temporary,
    think,
    thinking,
    streamingId,
    toast,
    settingsTab,
    demoOpen,
    plansOpen,
    setPlansOpen,
    pro,
    setPro,
    proScreen,
    setProScreen,
    personOpen,
    voiceOpen,
    sidebarCollapsed,
    drawerOpen,
    dictation,
    setMode,
    setModel,
    setView,
    newChat,
    openChat,
    send,
    saveCall,
    askFirst,
    stop,
    regenerate,
    editMessage,
    setFeedback,
    renameChat,
    archiveChat,
    deleteChat,
    clearChats,
    deleteEverything,
    addProject,
    checkIn,
    setSchedule,
    setReminders,
    saveReview,
    updateSettings,
    setTemporary,
    setThink,
    showToast,
    openSettings,
    setDemoOpen,
    setVoiceOpen,
    region: resolveRegion(settings.region, detectedRegion),
    detectedRegion,
    personRole,
    openPerson: (role) => {
      setPersonRole(role ?? null);
      setPersonOpen(true);
    },
    closePerson: () => setPersonOpen(false),
    demo,
    startDemo,
    playDemoReply,
    finishDemo,
    stopDemo,
    setSidebarCollapsed,
    setDrawerOpen,
    consumeDictation,
    setDictation,
    handoffToMentia,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
