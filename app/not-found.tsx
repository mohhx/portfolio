import Link from 'next/link';
import { pageMeta } from '@/lib/site';

/**
 * 404 — off the chart. The indicator's shape with no number in it, one
 * serif line, and the two ways back. A few stars, no sky animation (the
 * canvas lives in the hero), so it loads light and reads calm.
 */
export const metadata = {
  ...pageMeta({
    title: 'Off the chart',
    description: 'Nothing charted here.',
    path: '/404',
  }),
  robots: { index: false },
};

const STARS: [number, number, number, number][] = [
  // x%, y%, size px, alpha
  [12, 18, 1, 0.45], [31, 12, 3, 0.1], [57, 9, 1, 0.35], [83, 16, 2, 0.3],
  [92, 44, 1, 0.4], [68, 58, 1, 0.3], [22, 64, 2, 0.15], [44, 82, 1, 0.35],
  [76, 86, 1, 0.3], [9, 90, 2, 0.12],
];

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-bg px-6 pb-10 pt-32 text-ivory sm:px-10 sm:pt-36 lg:px-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {STARS.map(([x, y, s, a], i) => (
          <span
            key={i}
            className="absolute rounded-full bg-ivory"
            style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, opacity: a }}
          />
        ))}
        {/* a constellation that never got its lines */}
        <svg
          viewBox="0 0 616 660"
          className="absolute right-[6%] top-[18%] h-[60vh] w-auto opacity-70"
          fill="none"
        >
          <g stroke="rgba(242,237,224,0.08)" strokeWidth="1" strokeDasharray="2 6">
            <line x1="130" y1="420" x2="196" y2="330" />
            <line x1="196" y1="330" x2="268" y2="352" />
            <line x1="268" y1="352" x2="340" y2="250" />
            <line x1="340" y1="250" x2="420" y2="268" />
          </g>
          <g fill="rgba(242,237,224,0.25)">
            <circle cx="130" cy="420" r="1.6" />
            <circle cx="196" cy="330" r="1.2" />
            <circle cx="268" cy="352" r="2" />
            <circle cx="340" cy="250" r="1.2" />
            <circle cx="420" cy="268" r="1.5" />
            <circle cx="470" cy="214" r="1" />
          </g>
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col">
        <div className="flex flex-col gap-2 font-mono text-xs tracking-widest text-warm-gray">
          <div className="flex items-center gap-2">
            <span className="text-ivory/80">——</span>
            <span className="text-warm-gray/50">/</span>
            <span className="text-warm-gray/50">04</span>
          </div>
          <span className="uppercase text-ivory/70">Off the chart</span>
          <span className="h-px w-8 bg-ivory/30" aria-hidden="true" />
        </div>

        <div className="my-auto max-w-2xl py-16">
          <h1 className="font-serif text-[clamp(2.75rem,7vw,6rem)] leading-[0.98] tracking-[-0.01em] text-ivory">
            Nothing charted
            <br />
            <span className="italic text-accent">here.</span>
          </h1>
          <p className="mt-8 max-w-md font-mono text-sm leading-relaxed text-warm-gray sm:text-base">
            The address you followed isn’t one of the four rooms. The sky goes on; the page doesn’t.
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 font-mono text-xs tracking-[0.2em] text-ivory">
            <Link href="/" className="group inline-flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-2">
                BACK TO 01
                <span aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
              </span>
              <span className="h-px w-full origin-left scale-x-50 bg-ivory/40 transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </Link>
            <Link href="/works" className="group inline-flex items-center gap-2 text-warm-gray transition-colors hover:text-ivory">
              SELECTED WORKS
              <span aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                ↗
              </span>
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-warm-gray/60">
          <span>404</span>
          <span>NOT FOUND</span>
        </div>
      </div>
    </main>
  );
}
