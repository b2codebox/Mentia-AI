import { useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { MOOD_LEVELS, SERIES, buildWeek, type WeekPoint } from '../data/moods';
import { useStore } from '../store';
import { cx, usePrefersReducedMotion } from '../lib/utils';

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as WeekPoint;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[14px] shadow-pop">
      <p className="mb-1 font-semibold">
        {label}
        {point.checkedIn && <span className="ml-1.5 font-normal text-muted">· checked in</span>}
      </p>
      {SERIES.map((s) => {
        const v = point[s.key];
        return (
          <p key={s.key} className="flex items-center gap-2">
            <span className="inline-block h-[3px] w-3.5 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="text-muted">{s.label}</span>
            <span className="ml-auto pl-3 font-medium tabular-nums">{v.toFixed(1)} / 5</span>
          </p>
        );
      })}
    </div>
  );
}

/** Weekly Mood History: smooth multi-line wave chart (cyan / pink / green), Sun–Sat. */
export function MoodChart({ compact = false, onOpen }: { compact?: boolean; onOpen?: () => void }) {
  const { moods } = useStore();
  const reduced = usePrefersReducedMotion();
  const [table, setTable] = useState(false);
  const data = useMemo(() => buildWeek(moods), [moods]);

  const Title = (
    <h2 className="text-[17px] font-semibold sm:text-[18px]">Weekly Mood History</h2>
  );

  return (
    <section className={cx('card', compact ? 'px-3.5 pb-2 pt-3' : 'p-4 sm:p-5')} aria-label="Weekly Mood History, 7 day trend">
      <div className="flex items-baseline justify-between gap-2">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="rounded-md text-left hover:underline">
            {Title}
          </button>
        ) : (
          Title
        )}
        <span className="text-[14px] text-muted">7 day trend</span>
      </div>

      {table ? (
        <table className="mt-3 w-full text-left text-[15px]">
          <caption className="sr-only">Mood, calm and energy per day, scale 1 to 5</caption>
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-medium">Day</th>
              {SERIES.map((s) => (
                <th key={s.key} className="py-1 font-medium">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {data.map((d) => (
              <tr key={d.day} className="border-t border-line">
                <td className="py-1">{d.day}</td>
                <td className="py-1">
                  {d.mood.toFixed(1)}
                  {d.checkedIn && <span className="text-muted"> ({MOOD_LEVELS[Math.round(d.mood) - 1]?.label})</span>}
                </td>
                <td className="py-1">{d.calm.toFixed(1)}</td>
                <td className="py-1">{d.energy.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className={cx('mt-1', compact ? 'h-[112px]' : 'h-[240px]')} role="img" aria-label="Line chart of mood, calm and energy from Sunday to Saturday">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 8 }}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                interval={0}
                padding={{ left: 14, right: 14 }}
                tick={{ fill: 'rgb(var(--subtle))', fontSize: compact ? 13 : 14 }}
                dy={4}
              />
              {/* compact card zooms to the data range so the waves read like the design */}
              <YAxis hide domain={compact ? ['dataMin - 0.15', 'dataMax + 0.15'] : [0.5, 5.5]} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line))', strokeWidth: 1.5 }} />
              {SERIES.map((s) => (
                <Line
                  key={s.key}
                  type="natural"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  isAnimationActive={!reduced}
                  animationDuration={900}
                  activeDot={{ r: 5, stroke: 'rgb(var(--surface))', strokeWidth: 2 }}
                  dot={
                    s.key === 'mood'
                      ? (props: { cx?: number; cy?: number; payload?: WeekPoint; index?: number }) =>
                          props.payload?.checkedIn ? (
                            <circle key={`dot-${props.index}`} cx={props.cx} cy={props.cy} r={5} fill={s.color} stroke="rgb(var(--surface))" strokeWidth={2} />
                          ) : (
                            <g key={`dot-${props.index}`} />
                          )
                      : false
                  }
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className={cx('flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted', compact ? 'mt-1' : 'mt-3')}>
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
          </span>
        ))}
        {!compact && (
          <button type="button" onClick={() => setTable((t) => !t)} className="ml-auto rounded-md px-1.5 py-0.5 underline-offset-2 hover:text-ink hover:underline" aria-pressed={table}>
            {table ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
    </section>
  );
}
