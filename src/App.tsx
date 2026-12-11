import { useEffect, useRef } from 'react';
import { useStore } from './store';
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
import { Sidebar } from './components/Sidebar';
import { MentiaIconDefs } from './components/MentiaIcon';
import { PersonHandoff } from './components/PersonHandoff';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import { VoiceOverlay } from './components/VoiceOverlay';

function Drawer() {
  const { drawerOpen, setDrawerOpen } = useStore();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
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
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => setDrawerOpen(false)} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Sidebar" className="absolute inset-y-0 left-0 shadow-pop animate-fade-in">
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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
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
          {page}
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
    </div>
  );
}
