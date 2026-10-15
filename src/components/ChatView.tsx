import { HeartPulse } from 'lucide-react';
import { useStore } from '../store';
import { Composer } from './Composer';
import { Greeting } from './Greeting';
import { MessageList } from './MessageList';
import { MoodChart } from './MoodChart';
import { SuggestionCards } from './SuggestionCards';

export function ChatView() {
  const { activeChat, mode, send, setView, temporary } = useStore();

  if (activeChat && activeChat.messages.length > 0) {
    return (
      <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1">
          <MessageList chat={activeChat} />
        </div>
        <div className="mx-auto w-full max-w-thread px-3 pb-3 md:px-6">
          <Composer />
          <p className="mt-2 hidden text-center text-[14px] text-subtle md:block">
            Prototype: all replies are simulated locally. {temporary && 'This temporary chat will not be saved.'}
          </p>
        </div>
      </div>
    );
  }

  // empty state
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-[704px] flex-col px-4 pb-6 pt-8 md:justify-center md:px-0 md:pb-[9vh] md:pt-0">
        {temporary && (
          <p className="mb-4 text-center text-[15px] text-muted">Temporary chat · this conversation won’t appear in Recents</p>
        )}
        <Greeting mode={mode} />
        {mode === 'mentia' ? (
          <>
            <div className="mt-7 md:mt-8">
              <SuggestionCards mode={mode} onPick={(t) => send(t)} />
            </div>
            <div className="mt-5 md:mt-7">
              <Composer autoFocus={false} />
            </div>
          </>
        ) : (
          <>
            <div className="mt-7 md:mt-8">
              <Composer autoFocus={false} />
            </div>
            <div className="mt-4 md:px-2">
              <SuggestionCards mode={mode} onPick={(t) => send(t)} />
            </div>
          </>
        )}

        {mode === 'mentia' && (
          <>
            {/* phone: weekly mood card under the composer, as in the design */}
            <div className="mt-5 md:hidden">
              <MoodChart compact onOpen={() => setView('checkin')} />
            </div>
            {/* desktop: a quiet link so the check-in view is one click away */}
            <div className="mt-5 hidden justify-center md:flex">
              <button type="button" onClick={() => setView('checkin')} className="pill-btn text-muted">
                <HeartPulse size={17} className="text-chart-pink" aria-hidden /> Daily check-in &amp; mood history
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
