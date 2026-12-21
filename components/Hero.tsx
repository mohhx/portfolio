'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ParticleField from './ParticleField';
import HeroArc from './HeroArc';
import { useLocalTime } from '@/hooks/useLocalTime';
import { preloadPending, PRELOAD_MAX_MS } from '@/components/Preloader';

const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';

export default function Hero() {
  const rootRef = useRef<HTMLElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const metaGroupRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<'developer' | 'designer' | null>(null);
  const [focused, setFocused] = useState(false);
  const [touchOnly, setTouchOnly] = useState(false);
  const time = useLocalTime();

  useEffect(() => {
    setTouchOnly(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const touchOnly = window.matchMedia('(pointer: coarse)').matches;

    // the reveal; on a first visit it waits for the preloader to dissolve
    let ctx: ReturnType<typeof gsap.context> | null = null;
    const play = (morphed = false) => {
    if (ctx) return;
    ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (prefersReducedMotion) {
        tl.to(['[data-fade]'], { opacity: 1, duration: 0.6, stagger: 0.05 }, 0);
        gsap.set(headlineRef.current, { opacity: 0 });
        tl.to(headlineRef.current, { opacity: 1, duration: 0.6 }, 0);
        return;
      }

      // one-time load glitch on "Moh" — ~130ms of jitter, then it locks
      // morphed: the preloader's serif Moh has already landed in this exact
      // box, so the headline simply is there — no glitch-in over it
      tl.set(
        headlineRef.current,
        morphed ? { opacity: 1, y: 0, x: 0, filter: 'blur(0px)' } : { opacity: 0, y: 40, filter: 'blur(10px)' }
      )
        .to(headlineRef.current, { opacity: 1, duration: 0.05 }, 0.15)
        .to(
          headlineRef.current,
          { x: morphed ? 0 : -3, duration: 0.02, ease: 'none' },
          0.16
        )
        .to(headlineRef.current, { x: morphed ? 0 : 2, duration: 0.02, ease: 'none' }, 0.18)
        .to(headlineRef.current, { x: morphed ? 0 : -1, duration: 0.02, ease: 'none' }, 0.2)
        .to(headlineRef.current, { x: 0, duration: 0.02, ease: 'none' }, 0.22)
        .to(
          headlineRef.current,
          { y: 0, filter: 'blur(0px)', duration: 0.9 },
          0.24
        )
        .fromTo(
          '[data-fade="nav"]',
          { opacity: 0, y: -8 },
          { opacity: 1, y: 0, duration: 0.6 },
          0
        )
        .fromTo(
          '[data-fade="subhead"]',
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.7 },
          0.9
        )
        .fromTo(
          '[data-fade="tagline-1"]',
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5 },
          1.1
        )
        .fromTo(
          '[data-fade="tagline-2"]',
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5 },
          1.22
        )
        .fromTo(
          '[data-fade="tagline-3"]',
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5 },
          1.34
        )
        .fromTo(
          '[data-fade="status"]',
          { opacity: 0 },
          { opacity: 1, duration: 0.6 },
          1.5
        )
        .fromTo(
          '[data-fade="scroll"]',
          { opacity: 0, y: -6 },
          { opacity: 1, y: 0, duration: 0.6 },
          1.6
        );
    }, rootRef);
    };
    let preloadFallback: number | null = null;
    const onPreloaded = (e?: Event) => {
      if (preloadFallback) window.clearTimeout(preloadFallback);
      play(Boolean((e as CustomEvent<{ morphed?: boolean }> | undefined)?.detail?.morphed));
    };
    if (preloadPending()) {
      // keep the headline hidden until the screen dissolves
      gsap.set(headlineRef.current, { opacity: 0 });
      window.addEventListener('preload:done', onPreloaded, { once: true });
      // outlast the preloader's own limit, or the hero would build while the screen still covers it
      preloadFallback = window.setTimeout(onPreloaded, PRELOAD_MAX_MS + 2000);
    } else {
      play();
    }

    // magnetic "Moh" + inverse parallax on metadata — desktop only
    let quickHeadlineX: ReturnType<typeof gsap.quickTo> | null = null;
    let quickHeadlineY: ReturnType<typeof gsap.quickTo> | null = null;
    let quickMetaX: ReturnType<typeof gsap.quickTo> | null = null;
    let quickMetaY: ReturnType<typeof gsap.quickTo> | null = null;

    const handlePointerMove = (e: PointerEvent) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
      const relY = (e.clientY - rect.top) / rect.height - 0.5;

      quickHeadlineX?.(relX * 6); // max ~3-4px drift, clamped by scale below
      quickHeadlineY?.(relY * 6);
      quickMetaX?.(relX * -3);
      quickMetaY?.(relY * -3);
    };

    if (!prefersReducedMotion && !touchOnly) {
      quickHeadlineX = gsap.quickTo(headlineRef.current, 'x', {
        duration: 0.6,
        ease: 'power3.out',
      });
      quickHeadlineY = gsap.quickTo(headlineRef.current, 'y', {
        duration: 0.6,
        ease: 'power3.out',
      });
      quickMetaX = gsap.quickTo(metaGroupRef.current, 'x', {
        duration: 0.6,
        ease: 'power3.out',
      });
      quickMetaY = gsap.quickTo(metaGroupRef.current, 'y', {
        duration: 0.6,
        ease: 'power3.out',
      });
      window.addEventListener('pointermove', handlePointerMove);
    }

    // scroll cue: disappear the moment the user actually scrolls
    const handleScroll = () => {
      if (window.scrollY > 4 && scrollCueRef.current) {
        gsap.to(scrollCueRef.current, {
          opacity: 0,
          duration: 0.3,
          pointerEvents: 'none',
        });
        window.removeEventListener('scroll', handleScroll);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      ctx?.revert();
      window.removeEventListener('preload:done', onPreloaded);
      if (preloadFallback) window.clearTimeout(preloadFallback);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <section
      ref={rootRef}
      data-section="01"
      data-title="Intro"
      className="relative h-screen w-full overflow-hidden bg-bg text-ivory"
    >
      {/* the sky is a fixed layer behind the whole homepage; the arc and
          orb inside it are anchored to this section so they leave with it */}
      <ParticleField hoverMode={hovered} focused={focused} anchorRef={rootRef} />
      <HeroArc focused={focused} />

      {/* focus zone: right half of the hero, roughly where the orbital
          visual sits — hovering it bumps the arc/trail opacity slightly.
          Desktop/pointer-fine only; touch has no real hover concept. */}
      {!touchOnly && (
        <div
          className="absolute inset-y-0 right-0 w-1/2"
          onMouseEnter={() => setFocused(true)}
          onMouseLeave={() => setFocused(false)}
          aria-hidden="true"
        />
      )}

      {/* metadata layer: the clock — moves opposite to the headline on
          cursor move. (The section indicator top-left is a page-level
          fixed element now — see components/SectionIndicator.tsx.) Must be
          a real box (not display:contents) for the GSAP transform to apply;
          pointer-events-none so it never sits between the cursor and the
          focus zone underneath.
          z-[25]: lifts the clock above the top scrim in SectionIndicator
          (z-20) but below the indicator (z-30) and the menu (z-50). It is
          set here, on the transformed wrapper, because the GSAP transform
          makes this a stacking context. */}
      <div
        ref={metaGroupRef}
        className="pointer-events-none absolute inset-0 z-[25]" // CHANGED: added z-[25]
      >
        {/* the clock sits at the end of the top row, left of the MENU
            trigger (FloatingNav, fixed in the corner): the margin is the
            trigger's width plus a gap, so the two share one baseline. On a
            phone the row has no room for it; the menu's foot carries it. */}
        <div
          data-fade="nav"
          className={`absolute right-0 top-6 mr-[124px] hidden items-center gap-2 font-mono text-xs tracking-widest text-ivory/80 opacity-0 sm:top-10 sm:flex ${GRID_PADDING}`} // CHANGED: text-warm-gray -> text-ivory/80
        >
          <span className="h-1.5 w-1.5 rounded-full bg-ivory/70" />
          <span>WAT — {time}</span>
        </div>
      </div>

      {/* main headline block. pointer-events-none on the wrapper so the
          full-height container doesn't swallow hover meant for the focus
          zone; the interactive words below opt back in. */}
      <div
        className={`pointer-events-none relative z-10 flex h-full w-full flex-col justify-center ${GRID_PADDING}`}
      >
        {/* fluid: holds ~38% of viewport width at every size, as in the comp */}
        <h1
          ref={headlineRef}
          className="select-none font-serif text-[clamp(4.5rem,19vw,22rem)] leading-[0.82] tracking-[-0.02em] text-ivory opacity-0"
        >
          Moh
        </h1>

        <div
          data-fade="subhead"
          className="mt-5 flex flex-wrap items-center gap-3 opacity-0 sm:mt-7 sm:gap-4"
        >
          <HoverWord
            label="DEVELOPER"
            active={hovered === 'developer'}
            dimmed={hovered === 'designer'}
            onHover={() => setHovered('developer')}
            onLeave={() => setHovered(null)}
          />
          <MotifX active={hovered !== null} />
          <HoverWord
            label="DESIGNER"
            active={hovered === 'designer'}
            dimmed={hovered === 'developer'}
            onHover={() => setHovered('designer')}
            onLeave={() => setHovered(null)}
          />
        </div>

        <div className="mt-6 h-px w-24 bg-ivory/30 sm:mt-8" />

        <div className="mt-6 font-mono text-sm text-ivory/70 sm:mt-8 sm:text-base">
          <p data-fade="tagline-1" className="opacity-0">
            I design it.
          </p>
          <p data-fade="tagline-2" className="opacity-0">
            I build it.
          </p>
          <p data-fade="tagline-3" className="opacity-0">
            It ships.
          </p>
        </div>
      </div>

      {/* scroll cue: hairline running into an arrowhead, label alongside */}
      <div
        ref={scrollCueRef}
        data-fade="scroll"
        className={`absolute bottom-8 left-0 flex items-end gap-3 opacity-0 sm:bottom-10 ${GRID_PADDING}`}
      >
        <span className="flex flex-col items-center" aria-hidden="true">
          <span className="h-10 w-px bg-ivory/40 sm:h-14" />
          <svg
            width="11"
            height="6"
            viewBox="0 0 11 6"
            fill="none"
            className="text-ivory/40"
          >
            <path
              d="M5.5 0V5M1 .5 5.5 5 10 .5"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="mb-px font-mono text-[10px] tracking-widest text-warm-gray">
          SCROLL
        </span>
      </div>

      {/* status line */}
      <div
        data-fade="status"
        className={`absolute bottom-8 right-0 font-mono text-[10px] tracking-widest text-warm-gray opacity-0 sm:bottom-10 ${GRID_PADDING}`}
      >
        AVAILABLE FOR SELECT PROJECTS
      </div>

    </section>
  );
}

/**
 * A single headline word that reacts on hover with a weight/brightness
 * shift, while dimming its counterpart — communicates "two disciplines,
 * one person" rather than a generic hover state.
 */
function HoverWord({
  label,
  active,
  dimmed,
  onHover,
  onLeave,
}: {
  label: string;
  active: boolean;
  dimmed: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  return (
    <span
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      className={[
        // sized with vw so the lockup keeps pace with the fluid wordmark and
        // ends roughly flush with the "h" of Moh on desktop widths
        'pointer-events-auto cursor-default font-mono text-[clamp(0.9rem,2.15vw,2.4rem)] tracking-[0.3em] transition-all duration-300 ease-out',
        active
          ? '-translate-y-px text-ivory tracking-[0.34em]'
          : dimmed
          ? 'text-ivory/40'
          : 'text-ivory/90',
      ].join(' ')}
    >
      {label}
    </span>
  );
}

/** The "×" motif between DEVELOPER and DESIGNER — subtle reaction on hover. */
function MotifX({ active }: { active: boolean }) {
  return (
    <span
      className={[
        'font-mono text-[clamp(0.75rem,1.5vw,1.6rem)] transition-all duration-300 ease-out',
        active ? 'rotate-45 text-ivory/70' : 'rotate-0 text-warm-gray/50',
      ].join(' ')}
    >
      ×
    </span>
  );
}