import { CalendarCheck } from 'lucide-react';
import { BreathingCard } from './BreathingCard';
import { MoodChart } from './MoodChart';
import { MoodCheckin } from './MoodCheckin';
import { WeeklyReview } from './WeeklyReview';
import { Reveal } from '../lib/Reveal';
import { useStore } from '../store';
import { describeDue, nextDaily } from '../lib/schedule';

export function CheckinView() {
  const { settings, setView } = useStore();
  const { schedule } = settings;
  const now = new Date();

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-3 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight">Check-in</h1>
            <p className="mt-1 max-w-xl text-[16px] text-muted">
              A one-tap daily check-in, a longer weekly check-up, your trend, and a breathing break.
            </p>
          </div>
          <button type="button" className="pill-btn" onClick={() => setView('scheduled')}>
            <CalendarCheck size={16} aria-hidden />
            {schedule.daily.on ? `Daily · ${describeDue(nextDaily(schedule, now), now)}` : 'Set a reminder'}
          </button>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <MoodCheckin />
          </Reveal>
          <Reveal delay={50}>
            <MoodChart />
          </Reveal>
          <div className="lg:col-span-2">
            <Reveal delay={100}>
              <WeeklyReview />
            </Reveal>
          </div>
          <div className="lg:col-span-2">
            <Reveal delay={150}>
              <BreathingCard />
            </Reveal>
          </div>
        </div>
      </div>
    </div>
  );
}
