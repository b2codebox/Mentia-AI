import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_MODEL, isMentiaModel, STREAM_WORD_MS, THINK_MS, type ModelId } from './config';
import { genericReply, mentiaReply, type CannedReply } from './data/responses';
import { SEED_CHATS } from './data/seedChats';
import { load, save } from './lib/storage';
import { todayISO, uid } from './lib/utils';
import type { Attachment, Chat, Message, Mode, MoodEntry, Project, Settings, View } from './types';

export type SettingsTab = 'general' | 'personalization' | 'data';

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
  projects: Project[];
  temporary: boolean;
  think: boolean;
  thinking: boolean;
  streamingId: string | null;
  toast: Toast | null;
  settingsTab: SettingsTab | null;
  demoOpen: boolean;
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
  stop: () => void;
  regenerate: (messageId: string) => void;
  editMessage: (messageId: string, text: string) => void;
  setFeedback: (messageId: string, fb: 'up' | 'down') => void;
  renameChat: (id: string, title: string) => void;
  archiveChat: (id: string) => void;
  deleteChat: (id: string) => void;
  clearChats: () => void;
  addProject: () => void;
  checkIn: (level: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setTemporary: (on: boolean) => void;
  setThink: (on: boolean) => void;
  showToast: (text: string) => void;
  openSettings: (tab?: SettingsTab | null) => void;
  setDemoOpen: (open: boolean) => void;
  setVoiceOpen: (v: 'voice' | 'dictate' | null) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
  consumeDictation: () => string | null;
  setDictation: (t: string | null) => void;
}

const Ctx = createContext<Store | null>(null);

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
};

const DEFAULT_SETTINGS: Settings = { theme: 'light', language: 'English', customInstructions: '', aboutYou: '' };

const titleFrom = (text: string) => {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > 38 ? t.slice(0, 36) + '…' : t || 'New chat';
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<Chat[]>(() => load('chats', SEED_CHATS));
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [mode, setModeState] = useState<Mode>(() => load('mode', 'chat'));
  const [model, setModel] = useState<ModelId>(() => load('model', DEFAULT_MODEL));
  const [view, setViewState] = useState<View>('chat');
  const [settings, setSettings] = useState<Settings>(() => ({ ...DEFAULT_SETTINGS, ...load('settings', {}) }));
  const [moods, setMoods] = useState<MoodEntry[]>(() => load('moods', []));
  const [projects, setProjects] = useState<Project[]>(() => load('projects', []));
  const [temporary, setTemporaryState] = useState(false);
  const [think, setThink] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState<'voice' | 'dictate' | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => load('sidebarCollapsed', false));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dictation, setDictation] = useState<string | null>(null);

  const timer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  // ---- persistence -------------------------------------------------------
  useEffect(() => save('chats', chats.filter((c) => !c.temporary)), [chats]);
  useEffect(() => save('settings', settings), [settings]);
  useEffect(() => save('moods', moods), [moods]);
  useEffect(() => save('projects', projects), [projects]);
  useEffect(() => save('mode', mode), [mode]);
  useEffect(() => save('model', model), [model]);
  useEffect(() => save('sidebarCollapsed', sidebarCollapsed), [sidebarCollapsed]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  useEffect(() => () => clearTimer(), []);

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

  /** Streams a canned reply word by word into a new assistant message. */
  const generate = (chat: Pick<Chat, 'id' | 'mode' | 'model'>, userText: string, avoidVariant?: number) => {
    clearTimer();
    let reply: CannedReply;
    if (chat.mode === 'mentia') {
      reply = mentiaReply(userText, { fast: chat.model === 'mentia-fast', avoidVariant });
    } else {
      reply = genericReply(chat.mode, userText, avoidVariant);
    }
    const msgId = uid();
    const tokens = reply.content.match(/\s*\S+/g) ?? [reply.content];

    const start = () => {
      setThinking(false);
      patchChat(chat.id, (c) => ({
        ...c,
        updatedAt: Date.now(),
        messages: [
          ...c.messages,
          { id: msgId, role: 'assistant', content: '', emotion: reply.emotion, variant: reply.variant },
        ],
      }));
      setStreamingId(msgId);
      let i = 0;
      let acc = '';
      timer.current = window.setInterval(() => {
        // a few words per tick for long replies so the demo never drags
        const step = tokens.length > 120 ? 3 : tokens.length > 60 ? 2 : 1;
        for (let k = 0; k < step && i < tokens.length; k++) acc += tokens[i++];
        if (i >= tokens.length) {
          clearTimer();
          patchMessage(chat.id, msgId, { content: acc, widget: reply.widget });
          setStreamingId(null);
        } else {
          patchMessage(chat.id, msgId, { content: acc });
        }
      }, STREAM_WORD_MS);
    };

    if (think) {
      setThinking(true);
      setStreamingId('pending');
      timer.current = window.setTimeout(start, THINK_MS);
    } else {
      start();
    }
  };

  // ---- actions -------------------------------------------------------------
  const setView = useCallback((v: View) => {
    setViewState(v);
    setDrawerOpen(false);
  }, []);

  const newChat = useCallback(() => {
    clearTimer();
    setStreamingId(null);
    setThinking(false);
    setActiveChatId(null);
    setViewState('chat');
    setDrawerOpen(false);
  }, []);

  const setMode = useCallback(
    (m: Mode) => {
      setModeState(m);
      setModel((cur) => (m === 'mentia' ? (isMentiaModel(cur) ? cur : 'mentia-1') : isMentiaModel(cur) ? 'gpt-5' : cur));
      newChat();
    },
    [newChat],
  );

  const openChat = (id: string) => {
    clearTimer();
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
    const userMsg: Message = { id: uid(), role: 'user', content: trimmed, attachments: attachments.length ? attachments : undefined };
    let chat = view === 'chat' ? activeChat : null;
    if (!chat) {
      chat = {
        id: uid(),
        title: titleFrom(trimmed || attachments[0]?.name || 'New chat'),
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
    } else {
      patchChat(chat.id, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: Date.now() }));
    }
    generate(chat, trimmed || 'attachment');
  };

  const stop = () => {
    clearTimer();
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
    const prevUser = [...activeChat.messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
    const old = activeChat.messages[idx];
    patchChat(activeChat.id, (c) => ({ ...c, messages: c.messages.slice(0, idx) }));
    generate(activeChat, prevUser?.content ?? '', old.variant ?? 0);
  };

  const editMessage = (messageId: string, text: string) => {
    if (!activeChat || streamingId) return;
    const idx = activeChat.messages.findIndex((m) => m.id === messageId);
    if (idx < 0 || !text.trim()) return;
    patchChat(activeChat.id, (c) => ({
      ...c,
      messages: [...c.messages.slice(0, idx), { ...c.messages[idx], content: text.trim() }],
    }));
    generate(activeChat, text.trim());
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
    setChats([]);
    newChat();
    showToast('All chats cleared');
  };

  const addProject = () => {
    setProjects((ps) => [...ps, { id: uid(), name: `New project ${ps.length + 1}` }]);
    showToast('Project created');
  };

  const checkIn = (level: number) => {
    const date = todayISO();
    setMoods((ms) => [...ms.filter((m) => m.date !== date), { date, level }]);
  };

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));

  const setTemporary = (on: boolean) => {
    setTemporaryState(on);
    newChat();
    showToast(on ? 'Temporary chat on: this chat won’t be saved' : 'Temporary chat off');
  };

  const openSettings = (tab: SettingsTab | null = 'general') => setSettingsTab(tab);

  const consumeDictation = () => {
    const d = dictation;
    if (d !== null) setDictation(null);
    return d;
  };

  const value: Store = {
    chats,
    activeChat,
    activeChatId,
    mode,
    model,
    view,
    settings,
    moods,
    projects,
    temporary,
    think,
    thinking,
    streamingId,
    toast,
    settingsTab,
    demoOpen,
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
    stop,
    regenerate,
    editMessage,
    setFeedback,
    renameChat,
    archiveChat,
    deleteChat,
    clearChats,
    addProject,
    checkIn,
    updateSettings,
    setTemporary,
    setThink,
    showToast,
    openSettings,
    setDemoOpen,
    setVoiceOpen,
    setSidebarCollapsed,
    setDrawerOpen,
    consumeDictation,
    setDictation,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
