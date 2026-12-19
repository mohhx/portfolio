/**
 * Selected Works — the four projects and their constellations.
 *
 * Every constellation is drawn in one shared "stage" space, 616 × 660
 * (the right-hand column of the section at desktop width). Stars are
 * points in that space; edges join star indices; callouts hang a label
 * off a star with a tick. The desktop stage shows all four at their
 * fixed positions (one charted, three as ghosts); the phone stage crops
 * to the charted one's bounding box.
 *
 * Tints are the brand colours brought down to our palette's lightness
 * with the chroma cut hard, so they read as a colour of the sky rather
 * than a second brand. They appear only in the charted constellation's
 * lines and halo and the active row number — never in type.
 *
 * Years and stacks are Mohh's (2026-10-02); `stack` is the full list,
 * the 03 callout carries the two that matter on the stage.
 */

export interface Star {
  x: number;
  y: number;
  /** radius in stage px; the largest star is where the orb rests */
  r: number;
}

export interface Callout {
  /** star index the tick starts from */
  star: number;
  /** label anchor in stage px */
  x: number;
  y: number;
  /** which side of the anchor the text grows toward */
  align: 'start' | 'end';
  number: '01' | '02' | '03';
  label: string;
}

/** Which hairline frame the project is shown in on the stage. */
export type Device = 'phone' | 'browser';

/**
 * Copy for the in-world placeholder screen shown inside the frame until a
 * real screenshot exists. Deliberately plausible, deliberately sparse.
 */
export interface MockCopy {
  /** small mono eyebrow, e.g. "NEW — SS26" */
  eyebrow: string;
  /** two-line serif headline; the second line takes the tint */
  headline: [string, string];
  /** the one call to action */
  cta: string;
  /** nav items (browser) or ignored (phone) */
  nav: string[];
  /** a footer or status line */
  footer: string;
}

/**
 * A project under NDA. While `sealed` is set, nothing about the product
 * ships: no summary, no URL, no placeholder copy, no screenshots (the
 * frame shows a sealed screen instead), and the constellation stays
 * unlit. Delete the field at launch and fill in the rest.
 */
export interface Sealed {
  /** the one line shown in place of the summary */
  note: string;
  /** when it opens, as shown in the callout — "2026", "Soon", "Q1 2027" */
  until: string;
}

/**
 * The case study's text. Short on purpose: the screens do the talking.
 * `brief` is what was asked, `outcome` what shipped and what Mohh is
 * proudest of; `highlights` are three or four things worth a line each.
 */
export interface CaseStudy {
  brief: string;
  outcome: string;
  highlights: string[];
  /** the problem section's lead (60–90 words); falls back to `brief` */
  problem?: string;
  /** one line on what Mohh owned — the "My role" note beside the problem */
  role?: string;
  /** one line on timeline, devices, limits — the "Constraints" note */
  constraints?: string;
  /** the pinned stack of stages; absent → the section is skipped */
  process?: ProcessStage[];
  /** up to three figures for the outcome; absent → the row is skipped */
  stats?: Stat[];
  /** one closing sentence, set in italic serif under the outcome */
  closing?: string;
}

/** One card in the process stack. `image` is 16:10; without it the card shows the constellation. */
export interface ProcessStage {
  stage: string;
  copy: string;
  image?: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface Work {
  slug: string;
  name: string;
  /** short label for the index row */
  type: string;
  year: string;
  role: string;
  stack: string;
  summary: string;
  /** set while the project is under NDA — see `Sealed` */
  sealed?: Sealed;
  /** the write-up for /works/<slug>; absent → "full case study in progress" */
  case?: CaseStudy;
  /** brand colour, for the case-study page only */
  brand: string;
  /** desaturated tint used on the sky */
  tint: string;
  /** what the constellation is, in two words, for alt text and the case-study page */
  markName: string;
  stars: Star[];
  edges: [number, number][];
  /** edges drawn dashed — a trailing hint rather than a firm line */
  dashed?: [number, number][];
  callouts: Callout[];
  /** frame type on the stage */
  device: Device;
  /** shown in the browser frame's address pill (not needed while sealed) */
  url?: string;
  /** placeholder screen copy; used only while `screens` is empty (not needed while sealed) */
  mock?: MockCopy;
  /**
   * Real screenshots, public paths — e.g. ['/works/<slug>/01.png'].
   * Phone: portrait, ≥ 390×844. Browser: landscape, ≥ 1440×900.
   * The first one is shown in the frame; the rest are for the case study.
   * Ignored while sealed.
   */
  screens?: string[];
}

export const WORKS: Work[] = [
  {
    slug: 'centrides',
    name: 'Centrides',
    type: 'Mobile app',
    year: 'TBA',
    role: 'Design × Build',
    stack: 'Undisclosed',
    // sealed: the summary is not shown anywhere while `sealed` is set.
    // At launch, delete `sealed`, write the summary, add url / mock / screens.
    summary: '',
    sealed: {
      note: 'Under NDA until launch. The work is done; the details wait.',
      until: 'Soon',
    },
    brand: '#2FA36B',
    tint: '#A3B8A0',
    markName: 'Unnamed',
    stars: [
      { x: 130, y: 420, r: 2.2 },
      { x: 196, y: 330, r: 1.6 },
      { x: 268, y: 352, r: 2.6 },
      { x: 340, y: 250, r: 1.8 },
      { x: 420, y: 268, r: 2.2 },
      { x: 392, y: 380, r: 1.5 },
      { x: 470, y: 214, r: 1.2 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 2],
    ],
    dashed: [[4, 6]],
    callouts: [
      { star: 0, x: 130, y: 478, align: 'start', number: '01', label: 'Under NDA' },
      { star: 4, x: 420, y: 192, align: 'start', number: '02', label: 'Design × Build' },
      { star: 3, x: 340, y: 168, align: 'end', number: '03', label: 'Launching soon' },
    ],
    device: 'phone',
  },
  {
    slug: 'the-little-hanan',
    name: 'The Little Hanan',
    type: 'E-commerce',
    year: 'Aug 2026',
    role: 'Design × Build',
    stack: 'Next.js · Tailwind CSS · Supabase · JavaScript · EmailJS',
    summary:
      'An online shop for women’s fashion in Kaduna and Abuja — dresses, kimonos, two-pieces and head veils, priced in naira — and the admin that runs it.',
    brand: '#F2B8C6',
    tint: '#C9A9AE',
    markName: 'The bow',
    stars: [
      { x: 430, y: 70, r: 1.6 },
      { x: 500, y: 96, r: 2.6 },
      { x: 570, y: 70, r: 1.6 },
      { x: 430, y: 128, r: 1.4 },
      { x: 570, y: 128, r: 1.4 },
      { x: 500, y: 40, r: 1.4 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [3, 1],
      [1, 4],
      [1, 5],
    ],
    callouts: [
      { star: 3, x: 430, y: 186, align: 'start', number: '01', label: 'Online store' },
      { star: 5, x: 500, y: 14, align: 'start', number: '02', label: 'Design × Build' },
      { star: 4, x: 570, y: 186, align: 'end', number: '03', label: 'Next.js · Supabase' },
    ],
    device: 'browser',
    url: 'the-little-hanan.vercel.app',
    // DRAFT — written from the live site; Mohh to correct in his own words
    screens: [
      '/works/the-little-hanan/01.webp',
      '/works/the-little-hanan/02.webp',
      '/works/the-little-hanan/03.webp',
      '/works/the-little-hanan/04.webp',
    ],
    case: {
      brief:
        'A women’s fashion brand selling across Kaduna and Abuja needed more than an Instagram page: a storefront that could hold dresses, kimonos, two-pieces and head veils, take orders in naira, run a sale, publish a blog — and an admin behind it the owner could actually use.',
      outcome:
        'A full store on Next.js and Supabase: catalogue, product pages, wishlist and search, a sale with strikethrough pricing, a blog, and order emails through EmailJS. The admin at /admin/login manages products and orders without touching code.',
      highlights: [
        'Catalogue, wishlist, search and a sale — all data-driven from Supabase',
        'Orders confirmed by email through EmailJS',
        'An admin the owner runs herself',
      ],
      // DRAFT (template pass) — every line below is drawn from what the site
      // and Mohh have already said; Mohh to rewrite in his own words
      role: 'Design and build, brief to launch — storefront, admin, ordering and data.',
      constraints:
        'Prices in naira, customers in two cities, and an admin the owner can run without a developer.',
      process: [
        {
          stage: 'Research',
          copy: 'Catalogue first: dresses, kimonos, two-pieces and head veils, priced in naira and sold across Kaduna and Abuja — and a checkout that fits how those customers already order.',
        },
        {
          stage: 'Design',
          copy: 'A storefront that lets the clothes lead: a calm layout, an animated shop front, a sale with strikethrough pricing, wishlist and search.',
        },
        {
          stage: 'Build',
          copy: 'Next.js and Tailwind on the front, Supabase behind products, orders and the admin, EmailJS for order emails. Two ways to check out: bank transfer or WhatsApp.',
        },
        {
          stage: 'Launch',
          copy: 'Live on Vercel, with the admin at /admin/login so the owner manages products and orders herself.',
        },
      ],
      stats: [
        { value: '4', label: 'Product categories' },
        { value: '2', label: 'Cities served' },
        { value: '2', label: 'Ways to check out' },
      ],
      closing: 'A shop that takes orders, and an owner who runs it herself.',
    },
    // the site's own words, until the screenshots land
    mock: {
      eyebrow: 'KADUNA · ABUJA',
      headline: ['The Art of', 'Getting Dressed.'],
      cta: 'SHOP',
      nav: ['SHOP', 'SALE', 'BLOG', 'CONTACT'],
      footer: 'DRESSES · KIMONOS · TWO PIECES · HEAD VEILS',
    },
  },
  {
    slug: 'ssyr',
    name: 'SSYR',
    type: 'Brand + e-commerce',
    year: 'May 2026',
    role: 'Design × Build',
    stack: 'React · Tailwind CSS · Supabase · JavaScript · EmailJS',
    summary:
      'Brand identity and an online store for a premium disposable-vape label — the mark, the drop pages, and a shop built around 24–48 h delivery.',
    brand: '#7A4FB8',
    tint: '#A99CB8',
    markName: 'The plume',
    stars: [
      { x: 520, y: 640, r: 2.2 },
      { x: 512, y: 590, r: 1.6 },
      { x: 534, y: 546, r: 2.6 },
      { x: 508, y: 506, r: 1.6 },
      { x: 538, y: 466, r: 2.0 },
      { x: 520, y: 430, r: 1.4 },
      { x: 572, y: 520, r: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 6],
    ],
    dashed: [[4, 5]],
    callouts: [
      { star: 0, x: 470, y: 640, align: 'end', number: '01', label: 'Vape brand + store' },
      { star: 4, x: 538, y: 398, align: 'start', number: '02', label: 'Design × Build' },
      { star: 6, x: 600, y: 520, align: 'start', number: '03', label: 'React · Supabase' },
    ],
    device: 'browser',
    url: 'ssyr.vercel.app',
    // DRAFT — written from the live site; Mohh to correct in his own words
    case: {
      brief:
        'A premium disposable-vape label launching in northern Nigeria needed a brand that felt like the product — cold, precise, a little electric — and a store that could sell drops fast across Abuja, Kaduna, Kano and Damaturu with 24–48 h delivery.',
      outcome:
        'The SSYR identity and a React storefront built around the drop: product pages per device (Lunaire, VaultX, AmberGlow, AL-FAKEER), deals, WhatsApp-first support, and an admin at /admin for stock and orders. “Iced. Perfected.” is the voice; the site keeps it.',
      highlights: [
        'Brand, voice and the storefront from one hand',
        'Drop pages built to move stock in 48 hours',
        'Admin for stock, deals and orders',
      ],
    },
    // the site's own words, until the screenshots land
    mock: {
      eyebrow: 'FUTURE, INHALED',
      headline: ['Iced.', 'Perfected.'],
      cta: 'SHOP THE DROP',
      nav: ['PRODUCTS', 'DEALS', 'CONTACT'],
      footer: '24–48H DELIVERY · ABUJA · KADUNA · KANO',
    },
  },
  {
    slug: 'jiddahs-artistery',
    name: 'Jiddah’s Artistery',
    type: 'Portfolio',
    year: 'Dec 2025',
    role: 'Design × Build',
    stack: 'React · Tailwind CSS · Supabase · JavaScript · EmailJS',
    summary:
      'A portfolio for a makeup artist — the work, the looks, and a way to book.',
    brand: '#7EC8E3',
    tint: '#9FB3BE',
    markName: 'The brush',
    stars: [
      { x: 40, y: 600, r: 2.0 },
      { x: 84, y: 552, r: 1.6 },
      { x: 136, y: 528, r: 2.2 },
      { x: 192, y: 524, r: 2.6 },
      { x: 236, y: 546, r: 1.6 },
      { x: 216, y: 494, r: 1.3 },
      { x: 240, y: 508, r: 1.4 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [5, 6],
    ],
    callouts: [
      { star: 0, x: 40, y: 648, align: 'start', number: '01', label: 'Makeup portfolio' },
      { star: 5, x: 216, y: 436, align: 'start', number: '02', label: 'Design × Build' },
      { star: 4, x: 236, y: 596, align: 'end', number: '03', label: 'React · Supabase' },
    ],
    device: 'browser',
    url: 'jiddahs-artistery.onrender.com',
    // DRAFT — the site blocks fetching, so this is from the brief Mohh gave;
    // Mohh to correct in his own words
    case: {
      brief:
        'A makeup artist in Lagos needed a place for her work to live that wasn’t a feed: the looks, the services, and a way for clients to book without a back-and-forth in DMs.',
      outcome:
        'A portfolio on React and Supabase: a gallery that leads with the work, bridal / editorial / events laid out as services, and a booking flow that lands in her inbox through EmailJS.',
      highlights: [
        'The work first — a gallery that gets out of the way',
        'Booking that replaces the DM back-and-forth',
        'Services laid out as bridal · editorial · events',
      ],
    },
    mock: {
      eyebrow: 'MAKEUP ARTIST — LAGOS',
      headline: ['Faces,', 'finished.'],
      cta: 'BOOK A SESSION',
      nav: ['LOOKS', 'ABOUT', 'BOOK'],
      footer: 'BRIDAL · EDITORIAL · EVENTS',
    },
  },
];

export const STAGE = { w: 616, h: 660 } as const;

export function workBySlug(slug: string) {
  return WORKS.find((w) => w.slug === slug);
}

/** the star the orb rests on — the largest one */
export function anchorStar(work: Work): Star {
  return work.stars.reduce((a, b) => (b.r > a.r ? b : a), work.stars[0]);
}

/** padded bounding box, for the phone stage's crop */
export function bounds(work: Work, pad = 40) {
  const xs = work.stars.map((s) => s.x);
  const ys = work.stars.map((s) => s.y);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return {
    x,
    y,
    w: Math.max(...xs) + pad - x,
    h: Math.max(...ys) + pad - y,
  };
}
