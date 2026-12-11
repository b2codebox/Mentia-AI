import { useEffect, useRef } from 'react';
import { useStore } from './store';
import { useExit } from './lib/useExit';
import { cx } from './lib/utils';
import { BottomNav } from './components/BottomNav';
import { ChatView } from './components/ChatView';
import { CheckinView } from './components/CheckinView';
import { DemoGuide } from './components/DemoGuide';
import { DemoPlayer } from './components/DemoPlayer';
import { PlansModal } from './components/PlansModal';
import { ProDashboard } from './components/ProDashboard';
import { ProRegister } from './components/ProRegister';
import { ScheduledView } from './components/ScheduledView';
import { SettingsModal } from './components/SettingsModal';
import { PersonHandoff } from './components/PersonHandoff';
import { Sidebar } from './components/Sidebar';
import { MentiaIconDefs } from './components/MentiaIcon';
import { Toast } from './components/Toast';
import { ShortcutHints } from './components/ShortcutHints';
import { TopBar } from './components/TopBar';
import { VoiceOverlay } from './components/VoiceOverlay';

function Drawer() {
  const { drawerOpen, setDrawerOpen } = useStore();
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, exiting } = useExit(drawerOpen, () => setDrawerOpen(false), 160);

  useEffect(() => {
    if (!mounted || exiting) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="menu"]')) setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [mounted, exiting, setDrawerOpen]);

  if (!mounted) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className={cx("absolute inset-0 bg-black/40 animate-fade-in", exiting && "backdrop-exit")} onClick={() => setDrawerOpen(false)} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Sidebar" className={cx("absolute inset-y-0 left-0 shadow-pop animate-drawer-in", exiting && "drawer-exit")}>
        <Sidebar inDrawer />
      </div>
    </div>
  );
}

export default function App() {
  const { view, demoOpen, setDemoOpen, setDrawerOpen } = useStore();

  // "?" toggles the demo guide (ignored while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === '?') {
        e.preventDefault();
        setDemoOpen(!demoOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [demoOpen, setDemoOpen]);

  // close the mobile drawer when resizing to desktop
  useEffect(() => {
    const onResize = () => window.innerWidth >= 1024 && setDrawerOpen(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setDrawerOpen]);

  let page: React.ReactNode;
  switch (view) {
    case 'chat':
      page = <ChatView />;
      break;
    case 'checkin':
      page = <CheckinView />;
      break;
    case 'scheduled':
      page = <ScheduledView />;
      break;
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-ink lg:bg-shell">
      <MentiaIconDefs />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>
      <Drawer />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas lg:my-2 lg:mr-2 lg:rounded-[28px]">
        <TopBar />
        <DemoPlayer />
        <PlansModal />
        <main id="main" className="min-h-0 flex-1">
          <div key={view} className="h-full animate-fade-in">{page}</div>
        </main>
        <BottomNav />
      </div>

      <SettingsModal />
      <PersonHandoff />
      <ProRegister />
      <ProDashboard />
      <DemoGuide />
      <VoiceOverlay />
      <Toast />
      <ShortcutHints />
    </div>
  );
}
