// Locally generated placeholder artwork: soft pastel gradient "blob" scenes as SVG data URIs.
// Deterministic per seed, no external images.

const MENTIA_PALETTE = ['#FEEC8B', '#BBF1F8', '#FCB5EB', '#E5CEFB', '#B7F2CE', '#FFD6A5', '#A5C8FF', '#FFB3B3'];

function rand(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const NEUTRAL_PALETTE = ['#E4E4E1', '#CFCFCB', '#BDBDB8', '#EFEFEC', '#A9A9A4', '#D8D8D4'];

/** Pastel palette is reserved for Mentia AI; everything else uses neutral greys. */
export function gradientSvg(seed: number, w = 600, h = 600, palette: string[] = NEUTRAL_PALETTE): string {
  const r = rand(seed + 1);
  const pick = () => palette[Math.floor(r() * palette.length)];
  const a = pick();
  const b = pick();
  const blobs = Array.from({ length: 4 }, () => {
    const cx = Math.round(r() * w);
    const cy = Math.round(r() * h);
    const rad = Math.round((0.25 + r() * 0.35) * Math.max(w, h));
    return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${pick()}" opacity="${(0.55 + r() * 0.4).toFixed(2)}" filter="url(#b)"/>`;
  }).join('');
  const hill = `<path d="M0 ${h * 0.72} Q ${w * 0.3} ${h * (0.55 + r() * 0.15)} ${w * 0.6} ${h * 0.7} T ${w} ${h * 0.66} V ${h} H 0 Z" fill="#ffffff" opacity=".35"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(w / 9)}"/></filter></defs><rect width="100%" height="100%" fill="url(#g)"/>${blobs}${hill}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const IMAGE_TITLES = [
  'Foggy morning',
  'Quiet meadow',
  'Classroom daydream',
  'Soft sunrise',
  'Distant horizon',
  'Misty hills',
  'Evening clouds',
  'Still lake',
  'Spring field',
  'Evening glow',
  'Ocean breeze',
  'Gentle dunes',
];

export { MENTIA_PALETTE };
