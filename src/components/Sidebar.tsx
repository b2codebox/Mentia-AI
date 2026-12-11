import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  BadgeCheck,
  CalendarCheck,
  Folder,
  HelpCircle,
  LogOut,
  MoreHorizontal,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  Share,
  Sparkles,
  SquarePen,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { ACCOUNT, BRAND_WORDMARK, planName } from '../config';
import { useStore } from '../store';
import { copyText, cx } from '../lib/utils';
import { dailyIsDue } from '../lib/schedule';
import type { Chat, View } from '../types';
import { Popover } from './Popover';
import { staggerDelay } from '../lib/useExit';
import { MentiaIcon, ScheduledIcon } from './MentiaIcon';
import { DemoChats } from './DemoChats';

/** The whole product surface: conversations, the check-in, and its schedule. */
const NAV: Array<{ view: View; label: string; icon: typeof Target }> = [
  { view: 'checkin', label: 'Check-in', icon: Target },
  { view: 'scheduled', label: 'Scheduled', icon: CalendarCheck },
];

export function Avatar({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-avatar font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden
    >
      {ACCOUNT.initials}
    </span>
  );
}

function RecentRow({ chat, active, index = 0 }: { chat: Chat; active: boolean; index?: number }) {
  const { openChat, renameChat, archiveChat, deleteChat, showToast } = useStore();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(chat.title);
  const btnRef = useRef<HTMLButtonElement>(null);

  if (editing) {
    return (
      <form
        className="px-1"
        onSubmit={(e) => {
          e.preventDefault();
          renameChat(chat.id, draft);
          setEditing(false);
        }}
      >
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            renameChat(chat.id, draft);
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(chat.title);
              setEditing(false);
            }
          }}
          aria-label="Rename chat"
          className="w-full rounded-xl border border-brand bg-surface px-3 py-2 text-[16px] outline-none"
        />
      </form>
    );
  }

  return (
    <div className={cx('stagger-row group relative flex items-center rounded-xl', active ? 'bg-active' : 'hover:bg-hover')} style={{ animationDelay: staggerDelay(index) }}>
      <button
        type="button"
        onClick={() => openChat(chat.id)}
        className="min-w-0 flex-1 truncate rounded-xl px-3 py-2 text-left text-[15px] leading-6"
        aria-current={active ? 'page' : undefined}
      >
        {chat.title}
      </button>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setMenu((v) => !v)}
        aria-label={`Options for ${chat.title}`}
        aria-haspopup="menu"
        aria-expanded={menu}
        className={cx(
          'mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-active hover:text-ink',
          active || menu ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
        )}
      >
        <MoreHorizontal size={18} aria-hidden />
      </button>
      <Popover open={menu} onClose={() => setMenu(false)} anchorRef={btnRef} placement="bottom-start" label="Chat options">
        <button
          role="menuitem"
          className="menu-item"
          onClick={() => {
            setMenu(false);
            setDraft(chat.title);
            setEditing(true);
          }}
        >
          <Pencil size={18} aria-hidden /> Rename
        </button>
        <button
          role="menuitem"
          className="menu-item"
          onClick={async () => {
            setMenu(false);
            await copyText(`https://mentia.example/share/${chat.id}`);
            showToast('Share link copied (demo link)');
          }}
        >
          <Share size={18} aria-hidden /> Share
        </button>
        <button
          role="menuitem"
          className="menu-item"
          onClick={() => {
            setMenu(false);
            archiveChat(chat.id);
          }}
        >
          <Archive size={18} aria-hidden /> Archive
        </button>
        <button
          role="menuitem"
          className="menu-item text-danger"
          onClick={() => {
            setMenu(false);
            deleteChat(chat.id);
          }}
        >
          <Trash2 size={18} aria-hidden /> Delete
        </button>
      </Popover>
    </div>
  );
}

function AccountMenu({ collapsed }: { collapsed: boolean }) {
  const { openSettings, showToast, setDemoOpen, setPlansOpen, settings, pro, setProScreen } = useStore();
  const plan = planName(settings.plan);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${ACCOUNT.name}, ${plan} plan`}
        className={cx('flex w-full items-center gap-3 rounded-xl text-left hover:bg-hover', collapsed ? 'justify-center p-1.5' : 'px-2 py-1.5')}
      >
        <Avatar size={collapsed ? 32 : 30} />
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[16px] font-medium">{ACCOUNT.name}</span>
            <span className="block text-[14px] text-muted">{plan}</span>
          </span>
        )}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} placement={collapsed ? 'right-start' : 'top-start'} label="Account menu" className="w-[264px]">
        <div className="px-3 pb-2 pt-1.5 text-[14px] text-muted">{ACCOUNT.email}</div>
        <div className="mb-1 border-t border-line" />
        <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); openSettings('general'); }}>
          <SettingsIcon size={18} aria-hidden /> Settings
        </button>
        <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); setPlansOpen(true); }}>
          <Sparkles size={18} aria-hidden /> Upgrade plan
        </button>
        <button role="menuitem" data-demo="pro-register" className="menu-item" onClick={() => { setOpen(false); setProScreen(pro ? 'dashboard' : 'register'); }}>
          <BadgeCheck size={18} aria-hidden /> {pro ? 'Professional dashboard' : 'Register as a professional'}
        </button>
        <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); setDemoOpen(true); }}>
          <HelpCircle size={18} aria-hidden /> Help
        </button>
        <div className="my-1 border-t border-line" />
        <button role="menuitem" className="menu-item" onClick={() => { setOpen(false); showToast('Demo account: logout disabled'); }}>
          <LogOut size={18} aria-hidden /> Log out
        </button>
      </Popover>
    </>
  );
}

interface SidebarProps {
  /** rendered inside the mobile drawer */
  inDrawer?: boolean;
}

export function Sidebar({ inDrawer = false }: SidebarProps) {
  const { chats, activeChatId, view, newChat, setView, projects, addProject, sidebarCollapsed, setSidebarCollapsed, setDrawerOpen, showToast, moods, settings } = useStore();
  const checkinDue = dailyIsDue(settings.schedule, moods);
  const collapsed = sidebarCollapsed && !inDrawer;
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  const recents = useMemo(
    () =>
      chats
        .filter((c) => !c.archived && !c.temporary)
        .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [chats, query],
  );

  const onEmptyChat = view === 'chat' && !activeChatId;

  if (collapsed) {
    return (
      <nav aria-label="Sidebar" className="rail flex h-full w-rail flex-col items-center gap-1 bg-sidebar py-3">
        <button type="button" className="icon-btn" onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar">
          <PanelLeft size={20} aria-hidden />
        </button>
        <button type="button" className={cx('icon-btn', onEmptyChat && 'bg-active text-ink')} onClick={newChat} aria-label="New chat">
          <SquarePen size={20} aria-hidden />
        </button>
        <button type="button" className="icon-btn" onClick={() => { setSidebarCollapsed(false); setSearching(true); }} aria-label="Search chats">
          <Search size={20} aria-hidden />
        </button>
        {NAV.map(({ view: v, label, icon: Icon }) => (
          <button
            key={v}
            type="button"
            className={cx('icon-btn relative', view === v && 'bg-active text-ink')}
            onClick={() => setView(v)}
            aria-label={label}
            title={label}
            aria-current={view === v ? 'page' : undefined}
          >
            {v === 'checkin' ? (
              <MentiaIcon icon={Icon} size={20} />
            ) : v === 'scheduled' ? (
              <ScheduledIcon size={20} />
            ) : (
              <Icon size={20} aria-hidden />
            )}
            {v === 'checkin' && checkinDue && <DueDot className="absolute right-1.5 top-1.5" />}
          </button>
        ))}
        <div className="mt-auto">
          <AccountMenu collapsed />
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Sidebar" className={cx('rail flex h-full flex-col bg-sidebar', inDrawer ? 'w-[min(300px,86vw)]' : 'w-sidebar')}>
      {/* header */}
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <span className="px-1 font-display text-[26px] leading-8">{BRAND_WORDMARK}</span>
        <div className="flex items-center">
          <button type="button" className="icon-btn" onClick={() => setSearching((v) => !v)} aria-label="Search chats" aria-expanded={searching}>
            <Search size={20} aria-hidden />
          </button>
          {inDrawer ? (
            <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close sidebar">
              <X size={20} aria-hidden />
            </button>
          ) : (
            <button type="button" className="icon-btn" onClick={() => setSidebarCollapsed(true)} aria-label="Collapse sidebar">
              <PanelLeft size={20} aria-hidden />
            </button>
          )}
        </div>
      </div>

      {searching && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3">
            <Search size={18} className="text-subtle" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setQuery('');
                  setSearching(false);
                }
              }}
              placeholder="Search chats"
              aria-label="Search chats"
              className="h-10 w-full bg-transparent text-[16px] outline-none placeholder:text-subtle"
            />
          </div>
        </div>
      )}

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <button
          type="button"
          onClick={newChat}
          className="mx-1 mb-3 mt-1 flex w-[calc(100%-8px)] items-center justify-center gap-2 rounded-2xl bg-brand px-3 py-2.5 text-[15px] font-semibold text-shell transition-opacity hover:opacity-90"
        >
          <SquarePen size={18} aria-hidden /> New chat
        </button>
        {NAV.map(({ view: v, label, icon: Icon }) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={cx('nav-row', view === v && 'bg-active')}
            aria-current={view === v ? 'page' : undefined}
          >
            {/* Check-in is the mood-aware surface, so both it and Scheduled's
                check are painted in the Mentia colours rather than plain ink. */}
            {v === 'checkin' ? (
              <MentiaIcon icon={Icon} />
            ) : v === 'scheduled' ? (
              <ScheduledIcon />
            ) : (
              <Icon size={19} aria-hidden />
            )}{' '}
            {label}
            {v === 'checkin' && checkinDue && <DueDot className="ml-auto" />}
          </button>
        ))}

        <div className="mt-6 flex items-center justify-between px-3 pb-1">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Projects</h3>
          <button type="button" onClick={addProject} className="inline-flex items-center gap-1 rounded-xl px-1.5 py-0.5 text-[14px] text-muted hover:bg-hover hover:text-ink">
            <Plus size={15} aria-hidden /> New project
          </button>
        </div>
        {projects.length === 0 ? (
          <p className="px-3 py-1.5 text-[15px] text-subtle">No projects</p>
        ) : (
          projects.map((p, i) => (
            <button key={p.id} type="button" className="nav-row stagger-row" style={{ animationDelay: staggerDelay(i) }} onClick={() => showToast(`${p.name}: projects are a placeholder in this demo`)}>
              <Folder size={19} aria-hidden /> <span className="truncate">{p.name}</span>
            </button>
          ))
        )}

        <DemoChats />

        <h3 className="mt-6 px-3 pb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Recent chats</h3>
        {recents.length === 0 ? (
          <p className="px-3 py-1.5 text-[15px] text-subtle">{query ? 'No matching chats' : 'No chats yet'}</p>
        ) : (
          recents.map((c, i) => <RecentRow key={c.id} chat={c} index={i} active={c.id === activeChatId && view === 'chat'} />)
        )}
      </div>

      {/* footer */}
      <div className="border-t border-line px-3 pb-4 pt-3">
        <AccountMenu collapsed={false} />
      </div>
    </nav>
  );
}

/**
 * "Check-in due" marker in the Mentia pastel gradient.
 *
 * A flat `bg-mentia-ring` dot is a conic gradient squeezed into 8px, which
 * reads as one washed-out colour. A crisp gradient dot over a soft halo keeps
 * the multi-hue look of the Mentia AI ring at that size.
 */
function DueDot({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Check-in due" title="Check-in due" className={cx('relative inline-flex h-2.5 w-2.5 shrink-0', className)}>
      <span aria-hidden className="absolute -inset-1 rounded-full mentia-glow opacity-70 blur-[3px]" />
      <span aria-hidden className="relative block h-full w-full rounded-full mentia-glow" />
    </span>
  );
}
