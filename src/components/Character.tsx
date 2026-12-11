import type { RoleId } from '../data/support';

/** Drawn, never photographed: nobody here is a real person. */
const LOOKS: Record<RoleId, { bg: string; skin: string; hair: string; shirt: string; long: boolean }> = {
  school: { bg: '#FBE6CF', skin: '#E9B48F', hair: '#4A2E23', shirt: '#2F6F62', long: true },
  graduate: { bg: '#DCEBF5', skin: '#B97F5A', hair: '#1F1A17', shirt: '#3B5C8C', long: false },
  freelance: { bg: '#E6EFDD', skin: '#F2C7A5', hair: '#A8602F', shirt: '#8A4F7D', long: true },
};

export function Character({ role, className }: { role: RoleId; className?: string }) {
  const look = LOOKS[role];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" fill={look.bg} />
      {look.long && <path d="M17 29c0-22 30-22 30 0v18H17z" fill={look.hair} />}
      <path d="M12 64c0-24 40-24 40 0z" fill={look.shirt} />
      <rect x="28" y="36" width="8" height="10" rx="4" fill={look.skin} />
      <circle cx="32" cy="29" r="11" fill={look.skin} />
      <path d="M21 28c0-17 22-17 22 0-6 0-11-3-13-7-2 4-5 6-9 7z" fill={look.hair} />
      <circle cx="28" cy="30" r="1.3" fill="#2B1D17" />
      <circle cx="36" cy="30" r="1.3" fill="#2B1D17" />
      <path d="M28 34.5q4 3.5 8 0" fill="none" stroke="#2B1D17" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
