/**
 * My Journey — the /about page's words, in one place. Mohh's answers
 * (2026-10-02), edited; everything here is his to change.
 */
export interface Stop {
  /** shown in umber above the title — "2019", "DEC 2025", "NOW" */
  when: string;
  title: string;
  line: string;
  /** a case study this stop points at, as its index number + slug */
  link?: { number: string; slug: string };
  /** the brightest star: the orb rests here */
  bright?: boolean;
}

export const ABOUT = {
  opening: ['It started with', 'a game I', 'never made.'] as const,
  story:
    'I’ve been curious about how phones and computers work for as long as I can remember. Back then the dream was to build a game of my own. The more I learned, the more the game became software itself — I studied computer science, graduated, and wrote my first hello world in 2019. I haven’t stopped since.',
  portrait: {
    src: '/assets/aboutTeaser.webp',
    alt: 'Moh',
    caption: 'KADUNA — WAT',
    figure: 'FIG. 03',
  },
  whatIDo: 'Full-stack. Design and build, front to back.',
  whoFor:
    'Anyone with something worth making — a shop, a brand, a booking page, an app. I’m at my best when the project is interesting.',
  how: [
    'Remote, from Kaduna — sometimes Abuja',
    'Next.js / React · Tailwind · Supabase',
    'One pair of hands, brief to launch',
  ],
  journey: [
    { when: '2019', title: 'Hello, world', line: 'The first line. The game dream becomes software.' },
    { when: '2024', title: 'Computer science', line: 'Graduated. School projects for anyone who asked, and a few for fun.' },
    {
      when: 'Dec 2025',
      title: 'First client',
      line: 'Jiddah’s Artistery — a makeup artist’s portfolio, brief to live.',
      link: { number: '04', slug: 'jiddahs-artistery' },
    },
    {
      when: '2026',
      title: 'First contract',
      line: 'Centrides. Under NDA until launch; the work is done.',
      link: { number: '01', slug: 'centrides' },
      bright: true,
    },
    { when: 'Now', title: 'Kaduna, remote', line: 'Sometimes Abuja. The next stop is yours.' },
  ] as Stop[],
  offTheClock: 'Not much outside work at the moment. I eat code.',
  closing: ['Design and code from one pair of hands —', 'nothing gets lost in the handoff.'] as const,
  cta: 'Start with a short email',
} as const;
