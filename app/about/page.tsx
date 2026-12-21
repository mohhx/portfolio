import { Fragment } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ABOUT } from '@/lib/about';
import { CONTACT } from '@/lib/contact';
import { pageMeta } from '@/lib/site';
import JourneyChart from '@/components/about/JourneyChart';
import PortraitInk from '@/components/about/PortraitInk';
import AboutMotion from '@/components/about/AboutMotion';
import AboutSkin from '@/components/about/AboutSkin';
import AboutSky from '@/components/about/AboutSky';
import ThemeSun from '@/components/about/ThemeSun';
import AboutReveals from '@/components/about/AboutReveals';
import RoomLabel from '@/components/RoomLabel';

/**
 * /about — My Journey. The one cream page: you step out of the sky into
 * daylight. Same serif / mono / hairline language as everywhere else,
 * ink instead of ivory, umber where the sky has its tan.
 *
 * Five parts, each with the works' numbered label: the opening line and
 * the story beside the portrait; what I do / who for / how; the journey
 * as a constellation drawn in ink (JourneyChart); off the clock and the
 * one line, with the way to Contact; the footer, BACK TO 03 returning to
 * the teaser on the homepage.
 *
 * The earlier /about components (components/about/Bio, WhatIDo, …) are
 * no longer rendered; they stay in the tree untouched.
 */
export const metadata = pageMeta({
  title: 'My Journey',
  description: `${ABOUT.opening.join(' ')} ${ABOUT.story.split('. ')[0]}.`,
  path: '/about',
});

const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';

function Label({ number, children }: { number?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] text-ink-muted">
      {number && <span className="text-ink">{number}</span>}
      <span className="h-px w-6 bg-ink/30" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// the stroke drawn under a word, in ink. A hand-set line, slightly off level;
// AboutMotion clips it open left to right after the words land. It sits beside
// the word's mask, not inside it, so the mask never clips it.
const INK_GAP = 'bottom-[0.05em]'; // how far under the baseline the stroke rides

function InkStroke() {
  return (
    <span data-ink="" aria-hidden="true" className={`pointer-events-none absolute inset-x-0 ${INK_GAP} h-[0.09em] text-ink/80`}>
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-full w-full overflow-visible" fill="none">
        <path d="M1 4.2C18 2 40 5.4 62 3.2S90 3.6 99 2.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

// one mask and one mover per word, for the arrival (AboutMotion);
// with ink, each word also carries its own underline, so a wrapped line keeps both
function Words({ text, ink = false }: { text: string; ink?: boolean }) {
  return (
    <>
      {text.split(' ').map((word, i) => {
        const w = (
          <span data-mask="" className="inline-block">
            <span data-word="" className="inline-block">
              {word}
            </span>
          </span>
        );
        return (
          <Fragment key={i}>
            {i > 0 && ' '}
            {ink ? (
              <span className="relative inline-block">
                {w}
                <InkStroke />
              </span>
            ) : (
              w
            )}
          </Fragment>
        );
      })}
    </>
  );
}

function Tick({ className, origin }: { className: string; origin: string }) {
  return <span data-tick={origin} aria-hidden="true" className={`absolute h-[9px] w-[9px] border-paper/80 ${className}`} />;
}

export default function AboutPage() {
  const year = new Date().getFullYear();
  return (
    <main data-theme="light" data-about="" className={`isolate min-h-screen bg-cream pb-10 pt-32 text-ink sm:pt-36 ${GRID_PADDING}`}>
      {/* a little ink dust, so the page is still a sky */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[1400px] overflow-hidden">
        {[
          [12, 130, 2, 0.25], [44, 90, 1, 0.35], [70, 160, 1, 0.4], [89, 110, 3, 0.1],
          [29, 450, 1, 0.3], [6, 760, 2, 0.15], [94, 700, 1, 0.3], [58, 1100, 1, 0.3],
        ].map(([x, y, s, a], i) => (
          <span
            key={i}
            data-dust=""
            data-alpha={a}
            className="absolute rounded-full bg-ink"
            style={{ left: `${x}%`, top: y, width: s, height: s, opacity: a }}
          />
        ))}
      </div>

      {/* the scrim under the fixed chrome, in cream */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-32 bg-gradient-to-b from-cream via-cream/85 to-transparent sm:h-36"
      />
      <div className="relative mx-auto w-full max-w-6xl">
        {/* the deeper pages have no indicator; the label stands in its place */}
        <RoomLabel number="03" title="My Journey" tone="dark" />

        {/* ── 1 · the opening ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:gap-16">
          <div>
            <h1 className="font-serif text-[clamp(2.75rem,6.2vw,5.5rem)] leading-[1] tracking-[-0.015em] text-ink">
              <Words text={ABOUT.opening[0]} />
              <br className="hidden lg:block" /> <Words text={ABOUT.opening[1]} />{' '}
              <em className="text-umber">
                <Words text={ABOUT.opening[2]} ink />
              </em>
            </h1>
            <p data-intro="" className="mt-8 max-w-[620px] font-serif text-[1.2rem] leading-[1.45] text-ink/80 sm:text-[1.5rem] lg:mt-11">
              {ABOUT.story}
            </p>
          </div>

          {/* the portrait, as a plate */}
          <figure data-portrait="" className="relative m-0 aspect-[4/5] w-full overflow-hidden border border-ink/20 bg-[#E6DFD2] lg:mx-0 lg:max-w-[420px] lg:justify-self-end">
            <Image
              src={ABOUT.portrait.src}
              alt={ABOUT.portrait.alt}
              fill
              sizes="(min-width: 1024px) 420px, 100vw"
              className="object-cover"
              priority
            />
            {/* the ink study, opened under a liquid cursor (desktop, motion allowed) */}
            <PortraitInk />
            {/* the sun: swaps the page between day and the night sky */}
            <ThemeSun />
            <Tick origin="0% 0%" className="left-1.5 top-1.5 border-l border-t" />
            <Tick origin="100% 0%" className="right-1.5 top-1.5 border-r border-t" />
            <Tick origin="0% 100%" className="bottom-1.5 left-1.5 border-b border-l" />
            <Tick origin="100% 100%" className="bottom-1.5 right-1.5 border-b border-r" />
            <figcaption className="absolute inset-x-4 bottom-3.5 flex justify-between font-mono text-[9px] tracking-[0.24em] text-paper/80 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
              <span>{ABOUT.portrait.caption}</span>
              <span>{ABOUT.portrait.figure}</span>
            </figcaption>
          </figure>
        </div>

        {/* ── 2 · what I do ────────────────────────────────────────── */}
        <section data-reveal="what" className="relative mt-16 grid grid-cols-1 gap-10 border-t border-transparent pt-10 lg:mt-24 lg:grid-cols-3 lg:gap-16">
          <span aria-hidden="true" data-reveal-line className="absolute inset-x-0 -top-px h-px origin-left bg-ink/15" />
          <div>
            <Label>WHAT I DO</Label>
            <p className="mt-5 font-serif text-[1.125rem] leading-[1.35] text-ink sm:text-[1.25rem]">{ABOUT.whatIDo}</p>
          </div>
          <div>
            <Label>WHO FOR</Label>
            <p className="mt-5 font-mono text-[13px] leading-[1.8] text-ink-muted sm:text-sm">{ABOUT.whoFor}</p>
          </div>
          <div>
            <Label>HOW</Label>
            <ul className="m-0 mt-3 list-none p-0 font-mono text-xs leading-[1.7] text-ink/80">
              {ABOUT.how.map((h) => (
                <li key={h} className="flex gap-3 border-b border-ink/10 py-[11px]">
                  <span className="mt-[10px] h-px w-4 shrink-0 bg-umber" aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── 3 · the journey ──────────────────────────────────────── */}
        <section className="mt-16 lg:mt-24">
          <Label>THE ROAD SO FAR</Label>
          <div className="mt-6 lg:mt-10">
            <JourneyChart stops={ABOUT.journey} />
          </div>
        </section>

        {/* ── 4 · off the clock + the one line ─────────────────────── */}
        <section className="mt-12 grid grid-cols-1 gap-8 border-t border-ink/15 pt-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <Label>OFF THE CLOCK</Label>
            <p className="mt-5 max-w-[360px] font-mono text-[13px] leading-[1.8] text-ink-muted sm:text-sm">{ABOUT.offTheClock}</p>
          </div>
          <div>
            <p className="font-serif text-[1.75rem] leading-[1.2] tracking-[-0.01em] text-ink sm:text-[2.25rem] lg:text-[2.75rem] lg:leading-[1.15]">
              {ABOUT.closing[0]} <em className="text-umber">{ABOUT.closing[1]}</em>
            </p>
            <Link
              href="/contact"
              className="group relative mt-7 inline-flex items-center pb-2 font-mono text-[11px] tracking-[0.2em] text-ink outline-umber focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 sm:text-xs lg:mt-9"
            >
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-50 bg-ink/60 transition-transform duration-500 ease-out group-hover:scale-x-100" />
              <span className="inline-flex items-center gap-2">
                {ABOUT.cta.toUpperCase()}
                <span aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
              </span>
            </Link>
          </div>
        </section>

        {/* ── the footer, in ink ───────────────────────────────────── */}
        <div className="mt-20 flex items-center justify-between gap-4 border-t border-ink/10 pt-3.5 font-mono text-[9px] tracking-[0.22em] text-ink-muted lg:mt-28 lg:pt-[18px] lg:text-[10px]">
          <span className="font-serif text-sm tracking-[0.04em] text-ink/70 lg:text-base">{CONTACT.footer.wordmark}</span>
          <span className="hidden sm:inline">
            {CONTACT.footer.line.toUpperCase()}&nbsp;&nbsp;·&nbsp;&nbsp;© {year}
          </span>
          <span className="sm:hidden">© {year}</span>
          <Link href="/#03" className="inline-flex items-center gap-2 outline-umber transition-colors hover:text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4">
            BACK TO 03 <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
      <AboutSkin />
      <AboutSky />
      <AboutMotion />
      <AboutReveals />
    </main>
  );
}
