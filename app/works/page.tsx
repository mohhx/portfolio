import { pageMeta } from '@/lib/site';
import WorksIndex from '@/components/works/WorksIndex';

export const metadata = pageMeta({
  title: 'Selected Works',
  description: 'Four projects, from design to code — charted.',
  path: '/works',
});

const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';

/**
 * /works — the index as its own page: the sky map (all four
 * constellations in one chart) beside the rows. For the nav and for
 * deep links; the homepage's 02 is the same four, one at a time.
 */
export default function WorksPage() {
  return (
    <main className={`min-h-screen bg-bg pb-20 pt-32 text-ivory sm:pt-36 lg:pb-28 ${GRID_PADDING}`}>
      {/* the deeper pages have no indicator; the label stands in its place */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-32 bg-gradient-to-b from-bg via-bg/85 to-transparent sm:h-36"
      />
      <div className={`fixed left-0 top-6 z-30 flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] text-warm-gray/70 sm:top-10 ${GRID_PADDING}`}>
        <span className="text-ivory/80">02</span>
        <span className="h-px w-6 bg-warm-gray/40" aria-hidden="true" />
        <span>SELECTED WORKS</span>
      </div>

      <div className="mx-auto w-full max-w-6xl">
        <WorksIndex
          intro={
            <>
              <h1 className="font-serif text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.01em] text-ivory">
                Four projects,
                <br />
                <span className="italic text-accent">charted.</span>
              </h1>
              <p className="mt-6 max-w-md font-mono text-sm leading-relaxed text-warm-gray">
                One sky, four constellations. Light one up; open it to read how it was made.
              </p>
            </>
          }
        />
      </div>
    </main>
  );
}
