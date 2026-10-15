import { Compass, MessageCircle, Target } from 'lucide-react';
import { useStore } from '../store';
import { cx, todayISO } from '../lib/utils';
import type { View } from '../types';

const ITEMS: Array<{ view: View; label: string; icon: typeof Compass }> = [
  { view: 'chat', label: 'Chats', icon: MessageCircle },
  { view: 'checkin', label: 'Check-in', icon: Target },
  { view: 'explore', label: 'Explore', icon: Compass },
];

/** Mobile-only bottom navigation (Chats · Check-in · Explore). */
export function BottomNav() {
  const { view, setView, moods } = useStore();
  const checkedIn = moods.some((m) => m.date === todayISO());

  return (
    <nav aria-label="Primary" className="shrink-0 border-t border-line bg-sidebar pb-[max(6px,env(safe-area-inset-bottom))] md:hidden">
      <ul className="grid grid-cols-3">
        {ITEMS.map(({ view: v, label, icon: Icon }) => {
          const active = view === v || (v === 'chat' && !['checkin', 'explore'].includes(view));
          return (
            <li key={v}>
              <button
                type="button"
                onClick={() => setView(v)}
                aria-current={active ? 'page' : undefined}
                className={cx('flex w-full flex-col items-center gap-0.5 pb-1.5 pt-2.5 text-[14px]', active ? 'font-semibold text-ink' : 'text-subtle')}
              >
                <span className="relative">
                  <Icon size={24} strokeWidth={active ? 2.3 : 1.8} aria-hidden />
                  {v === 'checkin' && !checkedIn && (
                    <span className="absolute -right-3.5 -top-1.5 h-3 w-5 rounded-full bg-mentia-ring ring-2 ring-sidebar" aria-hidden />
                  )}
                </span>
                {label}
                {v === 'checkin' && !checkedIn && <span className="sr-only">(not checked in today)</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
