import { CircleDashed, Gift, Menu, Share } from 'lucide-react';
import { useStore } from '../store';
import { copyText, cx } from '../lib/utils';
import { ModeTabs } from './ModeTabs';
import { ModelPicker } from './ModelPicker';

export function TopBar() {
  const { activeChat, view, temporary, setTemporary, showToast, setDrawerOpen } = useStore();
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
          <button
            type="button"
            onClick={() => showToast('Free offer: 1 month of Pro (demo)')}
            className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[16px] font-medium text-brand-ink hover:bg-hover xl:inline-flex"
          >
            <Gift size={18} aria-hidden /> Free offer
          </button>
          <button
            type="button"
            onClick={() => setTemporary(!temporary)}
            aria-pressed={temporary}
            aria-label={temporary ? 'Turn off temporary chat' : 'Turn on temporary chat'}
            title="Temporary chat"
            className={cx('icon-btn', temporary && 'bg-ink text-canvas hover:bg-ink hover:text-canvas')}
          >
            <CircleDashed size={20} aria-hidden />
          </button>
        </div>
      </header>

      {/* mobile: segmented tabs at the top, as on the phone in the design */}
      <header className="flex shrink-0 items-center gap-1.5 px-3 pb-2 pt-[max(12px,env(safe-area-inset-top))] md:hidden">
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
