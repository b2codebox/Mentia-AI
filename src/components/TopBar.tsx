import { Menu, Share, Zap } from 'lucide-react';
import { useStore } from '../store';
import { aiReady } from '../lib/qwen';
import { copyText, cx } from '../lib/utils';
import { ModeTabs } from './ModeTabs';
import { ModelPicker } from './ModelPicker';

export function TopBar() {
  const { activeChat, view, showToast, setDrawerOpen, settings, openSettings } = useStore();
  const live = aiReady(settings.ai);
  const canShare = view === 'chat' && !!activeChat && activeChat.messages.length > 0 && !activeChat.temporary;

  return (
    <>
      {/* desktop / tablet */}
      <header className="relative hidden h-[72px] shrink-0 items-center justify-between px-3 md:flex">
        <div className="flex min-w-0 items-center gap-1">
          <button type="button" className="icon-btn lg:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open sidebar">
            <Menu size={20} aria-hidden />
          </button>
          <ModelPicker />
        </div>

        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <ModeTabs />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => openSettings('ai')}
            aria-label={live ? `Live replies from ${settings.ai.model}` : 'Demo replies, no live model connected'}
            title={live ? 'Live model connected' : 'Canned demo replies'}
            className={cx(
              'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-medium sm:inline-flex',
              live
                ? 'border-chart-green/60 bg-chart-green/15 text-ink'
                : 'border-line text-muted hover:bg-hover hover:text-ink',
            )}
          >
            <Zap size={14} aria-hidden className={live ? 'text-chart-green' : undefined} />
            {live ? 'Live' : 'Demo'}
          </button>
          {canShare && (
            <button
              type="button"
              className="pill-btn py-1.5"
              onClick={async () => {
                await copyText(`https://mentia.example/share/${activeChat!.id}`);
                showToast('Share link copied (demo link)');
              }}
            >
              <Share size={17} aria-hidden /> Share
            </button>
          )}
        </div>
      </header>

      {/* mobile: segmented tabs at the top, as on the phone in the design.
          Opaque on purpose: the tabs are the top edge of the screen, and message
          text must never read through the gutter around them. */}
      <header className="relative z-10 flex shrink-0 items-center gap-1.5 bg-canvas px-3 pb-2 pt-[max(12px,env(safe-area-inset-top))] md:hidden">
        <button type="button" className="icon-btn -ml-1 h-11 w-9" onClick={() => setDrawerOpen(true)} aria-label="Open sidebar">
          <Menu size={21} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <ModeTabs fullWidth />
        </div>
      </header>
    </>
  );
}
