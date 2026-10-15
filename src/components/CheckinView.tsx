import { BreathingCard } from './BreathingCard';
import { MoodChart } from './MoodChart';
import { MoodCheckin } from './MoodCheckin';

export function CheckinView() {
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-3 md:px-8 md:pt-6">
        <h1 className="text-[28px] font-semibold tracking-tight">Check-in</h1>
        <p className="mt-1 text-[16px] text-muted">A daily one-tap mood log, your weekly trend, and a quick breathing break.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <MoodCheckin />
          <MoodChart />
          <div className="lg:col-span-2">
            <BreathingCard />
          </div>
        </div>
      </div>
    </div>
  );
}
