/** @type {import('tailwindcss').Config} */

// Pastels were sampled from the original design image; they now mark Mentia AI only.
// Theme-dependent tokens resolve through CSS variables in src/index.css so dark mode can swap them.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: v('canvas'), // main area background  (#FBFBF9 sampled)
        surface: v('surface'), // cards, composer, pills (#FFFFFF)
        sidebar: v('sidebar'), // sidebar background
        shell: v('shell'), // frame around the main panel
        hover: v('hover'), // row hover
        active: v('active'), // active row             (#EAEBEA sampled)
        track: v('track'), // segmented tab track    (#EEEEEE sampled)
        line: v('line'), // hairline borders
        ink: v('ink'), // primary text
        muted: v('muted'), // secondary text
        subtle: v('subtle'), // tertiary text / placeholders
        brand: {
          DEFAULT: v('brand'), // send / voice button (#3E7AFC sampled)
          ink: v('brand-ink'), // blue text links ("Free offer")
        },
        // Pastel gradient stops (theme-independent, sampled from the suggestion cards)
        pastel: {
          sun: '#FEEC8B',
          sky: '#BBF1F8',
          blush: '#FCB5EB',
          lilac: '#E5CEFB',
          mint: '#B7F2CE',
          cream: '#FBF8F3', // page backdrop corner sample
        },
        avatar: '#B8663A',
        // Form validation only: errors must not borrow a chart hue.
        danger: v('danger'),
        // Chart series: hues from the image, deepened until scripts/validate_palette passed
        chart: {
          cyan: v('chart-cyan'),
          pink: v('chart-pink'),
          green: v('chart-green'),
        },
        onpastel: '#151515', // text on pastel cards in both themes
      },
      fontFamily: {
        sans: [
          '"Segoe UI Variable Text"',
          '"Segoe UI"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          'Inter',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        display: ['"Sitka Display"', '"Sitka Text"', '"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'serif'],
        mono: ['ui-monospace', '"Cascadia Code"', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        greeting: ['2rem', { lineHeight: '2.5rem', letterSpacing: '-0.01em' }],
      },
      width: {
        sidebar: '300px',
        rail: '64px',
      },
      maxWidth: {
        thread: '720px',
      },
      boxShadow: {
        composer: '0 1px 2px rgb(0 0 0 / 0.04), 0 6px 24px -6px rgb(0 0 0 / 0.10)',
        card: '0 1px 2px rgb(0 0 0 / 0.05), 0 4px 14px -4px rgb(0 0 0 / 0.10)',
        pop: '0 10px 38px -10px rgb(0 0 0 / 0.30), 0 2px 8px rgb(0 0 0 / 0.08)',
      },
      backgroundImage: {
        'card-1': 'linear-gradient(135deg, #FEEC8B 0%, #FCEDC0 22%, #BBF1F8 55%, #E5CEFB 100%)',
        'card-2': 'linear-gradient(135deg, #E4F0CB 0%, #BBF1F8 35%, #EFC7EE 70%, #FCB5EB 100%)',
        'card-3': 'linear-gradient(135deg, #EBBFE5 0%, #D9D6E3 40%, #B9EFCE 75%, #B7F2CE 100%)',
        'mentia-ring':
          'conic-gradient(from 200deg, #FEEC8B, #B7F2CE, #BBF1F8, #E5CEFB, #FCB5EB, #FEEC8B)',
        'backdrop':
          'radial-gradient(60% 50% at 0% 0%, #FBF3DA 0%, transparent 60%), radial-gradient(50% 40% at 100% 0%, #E3F4FB 0%, transparent 60%), radial-gradient(50% 40% at 50% 100%, #F6E1F3 0%, transparent 60%)',
      },
      keyframes: {
        'wave-bar': {
          '0%, 100%': { transform: 'scaleY(0.25)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'ring-spin': {
          to: { transform: 'rotate(360deg)' },
        },
        pulse: {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'wave-bar': 'wave-bar 1.1s ease-in-out infinite',
        'fade-in': 'fade-in 180ms ease-out',
        'ring-spin': 'ring-spin 6s linear infinite',
        'dot-pulse': 'pulse 1.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
