'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { gsap } from '@/lib/gsapSetup';

/**
 * 03 / 04 — My Journey. Homepage teaser for /about.
 *
 * Sits directly on the shared sky (transparent background — the fixed
 * ParticleField canvas shows through), so it carries no grid or grain of
 * its own. The section number and title live in the fixed
 * SectionIndicator; nothing here repeats them.
 *
 * Left: caps serif headline, copy, the DESIGN → CODE → PRODUCT line, CTA.
 * Right: circular portrait treated like a blueprint plate — crosshair
 * axes, an offset orbit ring that slowly wobbles, a warm halo, and three
 * numbered callouts around the plate. Hovering a journey step lights up
 * its matching callout.
 */
const JOURNEY_STEPS = [
  { id: 'design', label: 'DESIGN', number: '01', callout: 'DESIGN', focus: '35% 30%' },
  { id: 'code', label: 'CODE', number: '02', callout: 'DEVELOP', focus: '55% 55%' },
  { id: 'product', label: 'PRODUCT', number: '03', callout: 'BUILD', focus: '50% 50%' },
] as const;

type StepId = (typeof JOURNEY_STEPS)[number]['id'];

export default function AboutTeaser() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const orbitalRef = useRef<HTMLDivElement | null>(null);
  const [activeStep, setActiveStep] = useState<StepId | null>(null);

  const focus =
    JOURNEY_STEPS.find((s) => s.id === activeStep)?.focus ?? '50% 50%';

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const touchOnly = window.matchMedia('(pointer: coarse)').matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        gsap.set('[data-journey-fade]', { opacity: 1, x: 0, y: 0, clipPath: 'none' });
        gsap.set('[data-axis]', { scaleX: 1, scaleY: 1 });
        gsap.set('[data-callout]', { opacity: 1, y: 0 });
        gsap.set(imageWrapRef.current, {
          clipPath: 'circle(75% at 50% 50%)',
          opacity: 1,
        });
        return;
      }

      // Staged scroll-reveal. Everything enters from the right: with the
      // sky panning left behind it, the section reads as arriving from
      // the direction we're travelling. Then the blueprint furniture —
      // axes, callouts — draws in around the plate.
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 70%',
          once: true,
        },
      });

      tl.fromTo(
        '[data-journey-fade="headline"]',
        { opacity: 0, x: 60, y: 24, clipPath: 'inset(100% 0 0 0)' },
        { opacity: 1, x: 0, y: 0, clipPath: 'inset(0% 0 0 0)', duration: 0.9 },
        0
      )
        .fromTo(
          '[data-journey-fade="portrait"]',
          { x: 120 },
          { x: 0, duration: 1.2 },
          0.05
        )
        .fromTo(
          imageWrapRef.current,
          { clipPath: 'circle(0% at 50% 50%)', opacity: 0 },
          { clipPath: 'circle(75% at 50% 50%)', opacity: 1, duration: 1 },
          0.15
        )
        .fromTo(
          '[data-journey-fade="copy"]',
          { opacity: 0, x: 60, y: 16 },
          { opacity: 1, x: 0, y: 0, duration: 0.7 },
          0.45
        )
        .fromTo(
          '[data-journey-fade="steps"]',
          { opacity: 0, x: 60, y: 12 },
          { opacity: 1, x: 0, y: 0, duration: 0.6 },
          0.6
        )
        .fromTo(
          '[data-journey-fade="cta"]',
          { opacity: 0, x: 40 },
          { opacity: 1, x: 0, duration: 0.6 },
          0.75
        )
        // axes grow out of the plate…
        .fromTo(
          '[data-axis="v"]',
          { scaleY: 0 },
          { scaleY: 1, duration: 0.5, stagger: 0.05 },
          0.85
        )
        .fromTo(
          '[data-axis="h"]',
          { scaleX: 0 },
          { scaleX: 1, duration: 0.5, stagger: 0.05 },
          0.9
        )
        // …then the callouts settle in
        .fromTo(
          '[data-callout]',
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.45, stagger: 0.09 },
          1.05
        );

      // slow scrubbed drift of the whole portrait column, right to left,
      // across the section's time on screen — a second depth cue on top
      // of the sky's pan. Desktop only: on the phone slide the plate
      // nearly spans the width, so a sideways drift would clip.
      if (window.matchMedia('(min-width: 1024px)').matches) {
        gsap.fromTo(
          '[data-journey-parallax]',
          { x: 40 },
          {
            x: -40,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    // layered cursor parallax — desktop only. Plate moves a little, the
    // orbiting dots more, approximating depth from a single asset.
    let quickImgX: ReturnType<typeof gsap.quickTo> | null = null;
    let quickImgY: ReturnType<typeof gsap.quickTo> | null = null;
    let quickOrbitalX: ReturnType<typeof gsap.quickTo> | null = null;
    let quickOrbitalY: ReturnType<typeof gsap.quickTo> | null = null;

    const handlePointerMove = (e: PointerEvent) => {
      const root = sectionRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      quickImgX?.(relX * 7);
      quickImgY?.(relY * 7);
      quickOrbitalX?.(relX * 10);
      quickOrbitalY?.(relY * 10);
    };

    if (!prefersReducedMotion && !touchOnly) {
      const opts = { duration: 0.7, ease: 'power3.out' };
      quickImgX = gsap.quickTo(imageWrapRef.current, 'x', opts);
      quickImgY = gsap.quickTo(imageWrapRef.current, 'y', opts);
      quickOrbitalX = gsap.quickTo(orbitalRef.current, 'x', opts);
      quickOrbitalY = gsap.quickTo(orbitalRef.current, 'y', opts);
      window.addEventListener('pointermove', handlePointerMove);
    }

    return () => {
      ctx.revert();
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-section="03"
      data-title="My Journey"
      // Below lg this is a slide, not a page: exactly one small-viewport
      // tall, top padding equal to the fixed scrim band so the heading
      // parks right under the indicator, and the plate takes whatever
      // height is left. From lg up it's the two-column layout, centred.
      className="relative flex h-[100svh] w-full flex-col overflow-hidden bg-transparent px-6 pb-6 pt-32 text-ivory sm:px-10 sm:pt-36 lg:h-auto lg:min-h-screen lg:flex-row lg:items-center lg:px-16 lg:py-24"
    >
      <div className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col lg:grid lg:h-auto lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-20">
        {/* ── copy column ─────────────────────────────────────────── */}
        <div className="shrink-0">
          <h2
            data-journey-fade="headline"
            className="overflow-hidden font-serif text-[clamp(2.4rem,4.7vw,4.9rem)] uppercase leading-[0.98] tracking-[-0.01em] text-ivory opacity-0"
          >
            From design
            <br />
            <span className="italic text-accent">to code.</span>
          </h2>

          <p
            data-journey-fade="copy"
            className="mt-5 max-w-md font-mono text-[13px] leading-relaxed text-warm-gray opacity-0 sm:text-sm lg:mt-8 lg:text-base"
          >
            I started with design, then learned to build the things I
            imagined. Today I work across product design, frontend
            development and motion.
          </p>

          {/* journey line — hover a step to light its callout on the plate */}
          <div
            data-journey-fade="steps"
            className="mt-6 flex flex-wrap items-center gap-4 opacity-0 sm:gap-5 lg:mt-10"
          >
            <span aria-hidden="true" className="h-px w-10 bg-ivory/40" />
            {JOURNEY_STEPS.map((step, i) => (
              <div key={step.id} className="flex items-center gap-4 sm:gap-5">
                <button
                  type="button"
                  onMouseEnter={() => setActiveStep(step.id)}
                  onMouseLeave={() => setActiveStep(null)}
                  onFocus={() => setActiveStep(step.id)}
                  onBlur={() => setActiveStep(null)}
                  aria-describedby={`callout-${step.id}`}
                  className={[
                    'relative font-mono text-xs tracking-[0.2em] transition-colors duration-300 ease-out sm:text-sm',
                    activeStep === step.id
                      ? 'text-ivory'
                      : 'text-ivory/70 hover:text-ivory',
                  ].join(' ')}
                >
                  {step.label}
                  <span
                    aria-hidden="true"
                    className={[
                      'absolute -bottom-1 left-0 h-px bg-accent/80 transition-all duration-300 ease-out',
                      activeStep === step.id ? 'w-full' : 'w-0',
                    ].join(' ')}
                  />
                </button>
                {i < JOURNEY_STEPS.length - 1 && (
                  <span aria-hidden="true" className="text-warm-gray/50">
                    →
                  </span>
                )}
              </div>
            ))}
          </div>

          <a
            href="/about"
            data-journey-fade="cta"
            className="group mt-6 inline-flex flex-col gap-1.5 opacity-0 lg:mt-12"
          >
            <span className="inline-flex items-center gap-2 font-mono text-sm tracking-[0.2em] text-ivory">
              READ MY STORY
              <span
                aria-hidden="true"
                className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              >
                ↗
              </span>
            </span>
            <span className="h-px w-full origin-left scale-x-50 bg-ivory/40 transition-transform duration-300 ease-out group-hover:scale-x-100" />
          </a>
        </div>

        {/* ── portrait plate ──────────────────────────────────────── */}
        <div
          data-journey-parallax
          className="relative mt-5 flex min-h-0 flex-1 flex-col lg:mx-auto lg:mt-0 lg:block lg:w-full lg:max-w-lg"
        >
          <div
            data-journey-fade="portrait"
            className="relative flex min-h-0 flex-1 flex-col lg:block"
          >
            {/* measuring area: on phones the plate is a square that fits
                whatever height is left (container-query units), so it
                grows on tall screens and shrinks on short ones instead of
                pushing anything off the slide */}
            <div className="relative flex min-h-0 flex-1 flex-col justify-center [container-type:size] lg:block lg:flex-none lg:[container-type:normal]">
            <div className="relative mx-auto aspect-square h-[min(100cqh,100cqw)] w-[min(100cqh,100cqw)] lg:h-auto lg:w-full">
              {/* warm halo, behind everything */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[18%] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(203,181,154,0.16) 0%, rgba(203,181,154,0.05) 42%, rgba(203,181,154,0) 70%)',
                }}
              />

              {/* crosshair axes — lg+ only; they need the room */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden lg:block"
              >
                {/* vertical, above and below the plate */}
                <span
                  data-axis="v"
                  className="absolute -top-16 left-1/2 h-16 w-px origin-bottom bg-ivory/20"
                />
                <Crosshair className="absolute -top-[4.75rem] left-1/2 -translate-x-1/2 text-ivory/50" />
                <span
                  data-axis="v"
                  className="absolute left-1/2 top-full h-12 w-px origin-top bg-ivory/15"
                />
                {/* horizontal, left and right */}
                <span
                  data-axis="h"
                  className="absolute -left-16 top-1/2 h-px w-16 origin-right bg-ivory/20"
                />
                <span
                  data-axis="h"
                  className="absolute left-full top-1/2 h-px w-20 origin-left bg-ivory/20"
                />
                <Crosshair className="absolute left-[calc(100%+5.25rem)] top-1/2 -translate-y-1/2 text-ivory/50" />
              </div>

              {/* offset orbit ring — the wrapper spins, so the offset wobbles */}
              <div
                aria-hidden="true"
                className="ring-spin pointer-events-none absolute inset-0"
              >
                <div
                  className="absolute inset-0 rounded-full border border-accent/30"
                  style={{ transform: 'translate(-2.5%, 2.5%) scale(1.05)' }}
                />
              </div>

              {/* slow-orbiting trace dots */}
              <div
                ref={orbitalRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
              >
                <div className="orbital-spin absolute inset-0">
                  <span className="absolute left-1/2 top-0 h-1 w-1 rounded-full bg-ivory/40" />
                  <span className="absolute bottom-8 right-4 h-1 w-1 rounded-full bg-accent/50" />
                  <span className="absolute bottom-0 left-8 h-1 w-1 rounded-full bg-ivory/25" />
                </div>
              </div>

              {/* the plate itself */}
              <div ref={imageWrapRef} className="absolute inset-0 opacity-0">
                {/* cropped to the illustration's own circle (the original
                    PNG had a dark margin and sat a few px off-centre), so
                    the fisheye edge lands exactly on the mask */}
                <Image
                  src="/assets/aboutTeaser.webp"
                  alt="Illustration of Moh at his desk, headphones on, working across two screens"
                  fill
                  sizes="(min-width: 1024px) 40vw, 90vw"
                  quality={85}
                  className="rounded-full object-cover transition-[object-position] duration-700 ease-out"
                  style={{ objectPosition: focus }}
                />
                {/* vignette + hairline edge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-ivory/10"
                  style={{ boxShadow: 'inset 0 0 90px 24px rgba(10,10,9,0.6)' }}
                />
              </div>

              {/* callouts — the plate's corners are clear of the circle */}
              {JOURNEY_STEPS.map((step, i) => {
                const active = activeStep === step.id;
                const pos =
                  i === 0
                    ? 'left-[2%] top-[9%]'
                    : i === 1
                    ? 'right-0 top-[2%]'
                    : 'right-0 bottom-[7%]';
                return (
                  <div
                    key={step.id}
                    id={`callout-${step.id}`}
                    data-callout
                    className={[
                      'absolute hidden flex-col font-mono text-[10px] leading-[1.6] tracking-[0.22em] opacity-0 transition-colors duration-300 lg:flex',
                      pos,
                      active ? 'text-ivory' : 'text-warm-gray/80',
                    ].join(' ')}
                  >
                    {/* tick toward the plate: 02 hangs below its label, 03 rises above */}
                    {i === 2 && (
                      <span
                        aria-hidden="true"
                        className={[
                          'mb-2 ml-auto mr-3 block h-10 w-px transition-colors duration-300',
                          active ? 'bg-accent/80' : 'bg-ivory/20',
                        ].join(' ')}
                      />
                    )}
                    <span>
                      {step.number}
                      <span className="text-warm-gray/50"> —</span>
                    </span>
                    <span>{step.callout}</span>
                    {i === 1 && (
                      <span
                        aria-hidden="true"
                        className={[
                          'ml-auto mr-3 mt-2 block h-10 w-px transition-colors duration-300',
                          active ? 'bg-accent/80' : 'bg-ivory/20',
                        ].join(' ')}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            </div>

            {/* below lg the callouts become one quiet row under the plate */}
            <ul className="mt-4 flex shrink-0 justify-center gap-6 font-mono text-[10px] tracking-[0.22em] text-warm-gray/80 lg:hidden">
              {JOURNEY_STEPS.map((step) => (
                <li key={step.id} className="flex items-center gap-2">
                  <span className="text-warm-gray/50">{step.number}</span>
                  {step.callout}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <style jsx>{`
        .orbital-spin {
          animation: orbitalSpin 90s linear infinite;
        }
        .ring-spin {
          animation: orbitalSpin 80s linear infinite reverse;
        }
        @keyframes orbitalSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .orbital-spin,
          .ring-spin {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}

/** Blueprint "+" mark. */
function Crosshair({ className = '' }: { className?: string }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 11 11"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M5.5 0v11M0 5.5h11" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
