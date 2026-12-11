// Hand-drawn SVG icons that lucide does not provide: the Mentia flower mark and mood faces.

import { MOOD_LEVELS } from '../data/moods';

const PETALS = ['#FEE27A', '#9FE6F2', '#F9A6DD', '#D6B8FA', '#9DEBC0'];

export function MentiaMark({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <g transform="translate(16 16)">
        {PETALS.map((c, i) => (
          <ellipse key={c} rx="6" ry="8.5" cy="-7" fill={c} transform={`rotate(${i * 72})`} />
        ))}
        <circle r="3.6" fill="#fff" />
      </g>
    </svg>
  );
}

/** level: 1 (awful) … 5 (great). Mouth curvature and brows change with the level. */
export function MoodFace({ level, size = 44 }: { level: number; size?: number }) {
  const meta = MOOD_LEVELS[Math.min(4, Math.max(0, level - 1))];
  const curve = [-7, -3.5, 0, 4, 8][level - 1] ?? 0; // + smile, - frown
  const mouthY = 30 - curve / 3;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" fill={meta.color} />
      <circle cx="24" cy="24" r="21" fill="none" stroke="#151515" strokeOpacity=".12" strokeWidth="1.5" />
      <circle cx="17" cy="20" r="2.4" fill="#151515" />
      <circle cx="31" cy="20" r="2.4" fill="#151515" />
      {level === 1 && (
        <path d="M13 14.5 L20 16.5 M35 14.5 L28 16.5" stroke="#151515" strokeWidth="2" strokeLinecap="round" />
      )}
      <path
        d={`M15 ${mouthY} Q24 ${mouthY + curve} 33 ${mouthY}`}
        fill="none"
        stroke="#151515"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {level === 5 && <circle cx="12" cy="27" r="2.6" fill="#F49AC8" opacity=".7" />}
      {level === 5 && <circle cx="36" cy="27" r="2.6" fill="#F49AC8" opacity=".7" />}
    </svg>
  );
}
