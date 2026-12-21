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
        // About page. These five are variables (globals.css) so the page can
        // change skins: by default the cream daylight page, and html[data-skin='night']
        // swaps the values. They are RGB channels so /opacity classes still work.
        // In the night skin `cream` is the page, `ink` the type on it.
        cream: 'rgb(var(--c-cream) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--c-ink-muted) / <alpha-value>)',
        // the accent's ink-side twin: the sky's tan is too pale on cream
        umber: 'rgb(var(--c-umber) / <alpha-value>)',
        // text-only twin of umber: 4.7:1 on cream, for small type
        'umber-ink': 'rgb(var(--c-umber-ink) / <alpha-value>)',
        // a fixed pale tone for small type and marks that sit on the portrait,
        // which stays a painting in either skin (the day cream, never swapped)
        paper: '#E8E1D2',
      },
    },
  },
  plugins: [],
};

export default config;