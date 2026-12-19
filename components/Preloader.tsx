'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from '@/lib/gsapSetup';

/**
 * The site opens the way the rooms do: the loading screen is the first
 * frame of the hero.
 *
 * A dark screen. The hero's own arc draws itself in from the left with
 * the orb at its tip, while a mono counter waits at 00 / 04. When the
 * fonts are ready and the arc is complete, the orb settles, the counter
 * rolls to 01 · INTRO, and the screen dissolves — the arc you watched is
 * the arc you're now looking at, because it is the same path in the same
 * 1920 × 1080 viewBox, slice-fitted the same way (HeroArc.tsx).
 *
 * Homepage only, once per session (`moh:preloaded` in sessionStorage; a
 * one-line script in the layout hides it before first paint on return
 * visits). At least MIN_MS, never more than MAX_MS. Reduced motion: a
 * short fade, no drawing. Dispatches `preload:done` on window as the
 * dissolve begins, so the hero builds underneath the fading screen
 * instead of waiting for it to be gone; the hero waits for it on a first
 * visit. About 2.5 s end to end.
 */
export const PRELOAD_KEY = 'moh:preloaded';
const MIN_MS = 900;
// The cap is only the last resort. The screen waits for the fonts and for the page's own
// assets (the window load event) and clears once they are in; a first compile in dev or a
// slow network needs room, and the hero's fallback is derived from this.
export const PRELOAD_MAX_MS = process.env.NODE_ENV === 'development' ? 30000 : 8000;
const MAX_MS = PRELOAD_MAX_MS;
const ARC = 'M 420 260 Q 1050 40 1500 470 T 1780 900';
// first-paint dash length: longer than the arc at any screen size, so the
// server-rendered arc is already hidden before the animation takes over
const HIDDEN_DASH = 8000;

export function preloadPending(): boolean {
  try {
    return window.location.pathname === '/' && !sessionStorage.getItem(PRELOAD_KEY);
  } catch {
    return false;
  }
}

export default function Preloader() {
  const pathname = usePathname();
  // the preloader belongs only to a visit that starts on the homepage; React
  // removes it (never root.remove(), which breaks the next navigation)
  const [show, setShow] = useState(() => pathname === '/');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<SVGGElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLSpanElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  // started elsewhere, or left the homepage: it is over for this session, so
  // the hero must not wait for it
  useEffect(() => {
    if (pathname === '/') return;
    setShow(false);
    try {
      sessionStorage.setItem(PRELOAD_KEY, '1');
    } catch {
      /* private mode: nothing to remember */
    }
  }, [pathname]);

  useEffect(() => {
    const root = rootRef.current;
    const path = pathRef.current;
    const orb = orbRef.current;
    if (!root || !path || !orb) return;

    // tell the hero it can start — once, whichever path gets here first
    let announced = false;
    const announce = () => {
      if (announced) return;
      announced = true;
      window.dispatchEvent(new Event('preload:done'));
    };

    const done = () => {
      try {
        sessionStorage.setItem(PRELOAD_KEY, '1');
      } catch {
        /* private mode: fine, it just plays again next time */
      }
      announce();
      document.documentElement.classList.remove('preloading');
      setShow(false);
    };

    // already seen this session (the layout script hid us before paint)
    if (document.documentElement.classList.contains('preloaded')) {
      done();
      return;
    }
    document.documentElement.classList.add('preloading');
    const board = boardRef.current;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (board) gsap.set(board, { opacity: 1 });
      gsap.to(root, { opacity: 0, duration: 0.4, delay: 0.3, onComplete: done });
      return;
    }

    const len = path.getTotalLength();
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    const at = (t: number) => path.getPointAtLength(len * t);
    const start = at(0);
    gsap.set(orb, { x: start.x, y: start.y, opacity: 0 });

    // the draw: slow to start, quick through the middle, a soft landing
    const draw = { t: 0 };
    const tl = gsap.timeline();
    tl.to(orb, { opacity: 1, duration: 0.3 }, 0)
      .to(
        draw,
        {
          t: 1,
          duration: 1.5,
          ease: 'power3.inOut',
          onUpdate: () => {
            gsap.set(path, { strokeDashoffset: len * (1 - draw.t) });
            const p = at(draw.t);
            gsap.set(orb, { x: p.x, y: p.y });
          },
        },
        0.1
      );
    // the board arrives with the draw instead of sitting there from first paint
    if (board) tl.to(board, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.1);

    const loaded = new Promise<void>((r) => {
      if (document.readyState === 'complete') r();
      else window.addEventListener('load', () => r(), { once: true });
    });
    const ready = Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      loaded,
      new Promise((r) => setTimeout(r, MIN_MS)),
    ]);
    const timeout = new Promise((r) => setTimeout(r, MAX_MS));

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const out = gsap.timeline({ onComplete: done });
      // the counter rolls to 01, the title arrives, then the screen goes
      if (counterRef.current && titleRef.current) {
        out
          .to(counterRef.current, { yPercent: -110, opacity: 0, duration: 0.2, ease: 'power2.in' })
          .add(() => {
            if (counterRef.current) counterRef.current.textContent = '01';
          })
          .set(counterRef.current, { yPercent: 110 })
          .to(counterRef.current, { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' })
          .fromTo(titleRef.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.28 }, '-=0.2');
      }
      // a short hold, then the dissolve — and the hero starts building
      // underneath it the moment it begins
      out.addLabel('dissolve', '+=0.1');
      out.add(announce, 'dissolve');
      out.to(root, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 'dissolve');
    };
    Promise.race([ready, timeout]).then(() => {
      // never cut the draw short
      if (tl.progress() < 1) tl.eventCallback('onComplete', finish);
      else finish();
    });

    return () => {
      tl.kill();
    };
  }, []);

  if (!show || pathname !== '/') return null;

  return (
    <div
      ref={rootRef}
      className="preloader fixed inset-0 z-[60] bg-bg text-ivory"
      aria-hidden="true"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="preload-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#CBB59A" stopOpacity="0.28" />
            <stop offset="40%" stopColor="#CBB59A" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#CBB59A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          ref={pathRef}
          d={ARC}
          fill="none"
          stroke="rgba(243,238,231,0.35)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          style={{ strokeDasharray: HIDDEN_DASH, strokeDashoffset: HIDDEN_DASH }}
        />
        <g ref={orbRef} opacity={0}>
          <circle r="64" fill="url(#preload-glow)" />
          <circle r="7" fill="#CBB59A" fillOpacity="0.4" />
          <circle r="3" fill="#F2EDE0" fillOpacity="0.95" />
        </g>
      </svg>

      {/* the counter, where the indicator will be */}
      <div
        ref={boardRef}
        className="absolute left-0 top-6 flex flex-col gap-2 px-6 font-mono text-xs tracking-widest text-warm-gray sm:top-10 sm:px-10 lg:px-16 opacity-0"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <span ref={counterRef} className="inline-block text-ivory/80">
            00
          </span>
          <span className="text-warm-gray/50">/</span>
          <span className="text-warm-gray/50">04</span>
        </div>
        <div className="overflow-hidden">
          <span ref={titleRef} className="inline-block uppercase text-ivory/70 opacity-0">
            Intro
          </span>
        </div>
        <span className="h-px w-8 bg-ivory/30" />
      </div>
    </div>
  );
}