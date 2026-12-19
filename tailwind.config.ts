import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-serif)', 'serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        // dark theme (hero, homepage teaser)
        bg: '#0A0A09',
        ivory: '#F2EDE0',
        'warm-gray': '#9C978A',
        // the one warm note: the orb, its trail, the portrait's halo and ring
        accent: '#CBB59A',
        // light theme (About page)
        cream: '#E8E1D2',
        ink: '#1A1A18',
      'ink-muted': '#625D53',
        // the accent's ink-side twin: the sky's tan is too pale on cream
        umber: '#8A7352',
        // text-only twin of umber: 4.7:1 on cream, for small type
        'umber-ink': '#735E40',
      },
    },
  },
  plugins: [],
};

export default config;