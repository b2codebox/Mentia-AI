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
        avatar: '#9A4F2A', // white label text on this was 4.20:1; deepened to ~5.96:1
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
          '"Mentia Sans"',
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
        display: ['"Mentia Display"', '"Sitka Display"', '"Sitka Text"', '"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'serif'],
        mono: ['ui-monospace', '"Cascadia Code"', 'Menlo', 'Consolas', 'monospace'],
      },
      // Type scale (docs/inspirations-guideline.md Phase 1): every step is on
      // the 4pt grid (multiples of 4px size, 4px leading). Legacy text-[Npx]
      // classes still work; new code uses these. 12 caption / 14 small /
      // 15 body-sm / 16 body / 18 body-lg / 20 title / 24 heading / 32 display.
      fontSize: {
        caption: ['12px', { lineHeight: '16px' }],
        small: ['14px', { lineHeight: '20px' }],
        'body-sm': ['15px', { lineHeight: '20px' }],
        body: ['16px', { lineHeight: '24px' }],
        'body-lg': ['18px', { lineHeight: '28px' }],
        title: ['20px', { lineHeight: '28px' }],
        heading: ['24px', { lineHeight: '32px' }],
        display: ['32px', { lineHeight: '40px', letterSpacing: '-0.01em' }],
        greeting: ['2rem', { lineHeight: '2.5rem', letterSpacing: '-0.01em' }],
      },
      // 4pt grid (docs/design-system.md): every spacing value is a multiple
      // of 4px in the source. .5 steps (2px) are reserved for optical nudges
      // on icons/text baselines only — never layout gaps/padding.
      spacing: {
        '0.5': '2px', '1': '4px', '1.5': '6px', '2': '8px', '2.5': '10px',
        '3': '12px', '3.5': '14px', '4': '16px', '5': '20px', '6': '24px',
        '7': '28px', '8': '32px', '9': '36px', '10': '40px', '11': '44px',
        '12': '48px', '14': '56px', '16': '64px', '20': '80px', '24': '96px',
        '28': '112px', '32': '128px', '36': '144px', '40': '160px',
      },
      // Uniform corner radius: one free radius everywhere. `full` (pills,
      // dots, avatars, switches) and `none` (full-bleed sheets) are the only
      // exceptions — geometry, not decoration. Continuous corners:
      // the radius is proportional, so nested corners stay concentric
      // (inner = outer - padding) — see docs/design-system.md.
      borderRadius: {
        DEFAULT: '12px', sm: '12px', md: '12px', lg: '12px', xl: '12px',
        '2xl': '12px', '3xl': '12px', '4xl': '12px', none: '0', full: '9999px',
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
      transitionTimingFunction: {
        // Everyday UI: ease-in-out travel, no bounce/spring (see docs/motion.md)
        move: 'cubic-bezier(0.45, 0, 0.2, 1)',
        // Entrances settle; exits accelerate away. Never overshoot on daily UI.
        enter: 'cubic-bezier(0.22, 1, 0.36, 1)',
        exit: 'cubic-bezier(0.5, 0, 0.75, 0)',
        // Switch knobs: quick out, settle in — squash comes from scaleX keyframes in CSS.
        knob: 'cubic-bezier(0.3, 1.4, 0.4, 1)',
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
        // Popovers/menus: 150ms in from 0.95 — never from nothing. Origin is
        // set inline by Popover so it grows out of its anchor.
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.95) translateY(2px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'pop-out': {
          from: { opacity: '1', transform: 'scale(1) translateY(0)' },
          to: { opacity: '0', transform: 'scale(0.97) translateY(1px)' },
        },
        // Modals & sheets are "big" moves: a small anticipation dip first
        // (0-18%), then travel with ease-out, settling by 82%.
        'modal-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.98)' },
          '18%': { opacity: '1', transform: 'translateY(2px) scale(0.995)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'modal-out': {
          from: { opacity: '1', transform: 'translateY(0) scale(1)' },
          to: { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
        },
        'fade-out': {
          from: { opacity: '1' },
          to: { opacity: '0' },
        },
        // Drawer slides in the same direction it arrived from.
        'drawer-in': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'drawer-out': {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-100%)' },
        },
        // List rows: travel (ease-in-out via utility class) + fade.
        'row-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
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
        'fade-in': 'fade-in 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        // 150ms entrance, 100ms exit — exits are always the shorter trip.
        'pop-in': 'pop-in 150ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-out': 'pop-out 100ms cubic-bezier(0.5, 0, 0.75, 0) both',
        'modal-in': 'modal-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'modal-out': 'modal-out 160ms cubic-bezier(0.5, 0, 0.75, 0) both',
        'fade-out': 'fade-out 120ms cubic-bezier(0.5, 0, 0.75, 0) both',
        'drawer-in': 'drawer-in 220ms cubic-bezier(0.45, 0, 0.2, 1) both',
        'drawer-out': 'drawer-out 160ms cubic-bezier(0.5, 0, 0.75, 0) both',
        'row-in': 'row-in 240ms cubic-bezier(0.45, 0, 0.2, 1) both',
        'ring-spin': 'ring-spin 6s linear infinite',
        'dot-pulse': 'pulse 1.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
