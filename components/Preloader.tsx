'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from '@/lib/gsapSetup';

/**
 * The site opens the way the rooms do: the loading screen is the first
 * frame of the hero. "Ascent and Decode".
 *
 * A dark screen. The hero's own arc draws itself in from the left with the
 * orb climbing at its tip; a large mono percentage and a hairline along the
 * bottom edge climb with it (they follow the draw, and hold at 99 until the
 * fonts and the page's assets are really in). Meanwhile "Moh" decodes out of
 * noise at the hero's left edge, in the hero's own serif, set at the
 * headline's full size and scaled down so it stays sharp. When the page is
 * ready the count lands on 100, the top-left counter rolls to 01 · INTRO,
 * and that same word glides and grows into the hero headline's box. It is
 * one element in one typeface, so nothing swaps or fades: the hero takes the
 * headline over on the last frame (see the `preload:done` event: its detail
 * carries the orb's viewport position and `morphed: true`) and the screen
 * fades over identical pixels. The arc you watched is the arc you're now
 * looking at (same path, same 1920 × 1080 viewBox, slice-fitted the same
 * way as HeroArc.tsx).
 *
 * Homepage only, once per session (`moh:preloaded` in sessionStorage; a
 * one-line script in the layout hides it before first paint on return
 * visits). Never more than MAX_MS. Reduced motion: a short fade, no
 * drawing. If the hero headline cannot be measured, the name simply fades
 * out and the hero plays its own entrance.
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
const NAME = 'Moh';
// calmer noise than code symbols: mostly letters that look at home in a serif
const GLYPHS = 'MOHabcdefghklmnorstuvwx·×/';
const DRAW_S = 1.9;
// the morph: the word's size while it decodes (a share of the viewport
// width, kept between these pixel limits)
const NAME_START_VW = 0.07;
const NAME_START_MIN_PX = 36;
const NAME_START_MAX_PX = 96;
// how it glides into the hero headline. All three tweens run the same time
// and finish on the same frame (so the handoff stays pixel-identical), but
// each has its own curve, so the path bends instead of sliding straight and
// growth does not feel front-loaded. Softer curves = gentler landing.
// To tune the feel, change only these. Other gentle options: 'sine.inOut',
// 'power1.inOut', 'power2.inOut', 'power3.inOut', 'expo.inOut'.
const MORPH_S = 1.5;
const EASE_X = 'power2.inOut'; // sideways travel
const EASE_Y = 'sine.inOut'; // vertical travel
const EASE_SCALE = 'power1.inOut'; // growth

export function preloadPending(): boolean {
  try {
    return window.location.pathname === '/' && !sessionStorage.getItem(PRELOAD_KEY);
  } catch {
    return false;
  }
}

/**
 * The stretch of the path that is actually on screen at this aspect ratio
 * (the arc's ends leave a portrait phone). The draw runs over this stretch
 * so the orb never climbs off-screen. Longest on-screen run wins.
 */
function visibleSpan(path: SVGPathElement, len: number) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scale = Math.max(w / 1920, h / 1080);
  const ox = (w - 1920 * scale) / 2;
  const oy = (h - 1080 * scale) / 2;
  const N = 96;
  const margin = 24;
  const runs: { lo: number; hi: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const p = path.getPointAtLength((len * i) / N);
    const x = ox + p.x * scale;
    const y = oy + p.y * scale;
    if (x < -margin || x > w + margin || y < -margin || y > h + margin) continue;
    const last = runs[runs.length - 1];
    if (last && last.hi === i - 1) last.hi = i;
    else runs.push({ lo: i, hi: i });
  }
  const best = runs.reduce<{ lo: number; hi: number } | null>(
    (b, r) => (!b || r.hi - r.lo > b.hi - b.lo ? r : b),
    null
  );
  return best ? { t0: best.lo / N, t1: best.hi / N } : { t0: 0, t1: 1 };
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
  const pctWrapRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const nameWrapRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLSpanElement | null>(null);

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

    // where the orb stands, in viewport pixels (the same slice fit as the SVG)
    let last = { x: 0, y: 0 };
    const orbViewportPos = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const s = Math.max(w / 1920, h / 1080);
      return { x: (w - 1920 * s) / 2 + last.x * s, y: (h - 1080 * s) / 2 + last.y * s };
    };

    // tell the hero (and the sky's orb) it can start — once, whichever path gets here first
    let announced = false;
    // morphed: the name has already become the hero's headline, so the hero
    // must not play its own headline entrance over it
    const announce = (morphed = false) => {
      if (announced) return;
      announced = true;
      window.dispatchEvent(
        new CustomEvent('preload:done', { detail: { ...orbViewportPos(), morphed } })
      );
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
    const pctWrap = pctWrapRef.current;
    const nameWrap = nameWrapRef.current;
    const nameEl = nameRef.current;
    const pctEl = pctRef.current;
    const bar = barRef.current;

    // The name is laid out at the hero headline's full size (same classes)
    // and shrunk with a transform, from its left edge and vertical middle.
    // No will-change on purpose: GSAP sets the transform from JS, so the
    // browser re-draws the text at every scale and it stays sharp all the
    // way up to full size.
    if (nameEl) {
      const fs = parseFloat(getComputedStyle(nameEl).fontSize);
      const px = Math.min(
        Math.max(window.innerWidth * NAME_START_VW, NAME_START_MIN_PX),
        NAME_START_MAX_PX
      );
      gsap.set(nameEl, { transformOrigin: '0 50%', scale: fs > 0 ? px / fs : 0.2 });
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (board) gsap.set(board, { opacity: 1 });
      if (nameWrap) gsap.set(nameWrap, { opacity: 1 });
      if (nameEl) nameEl.textContent = NAME;
      gsap.to(root, { opacity: 0, duration: 0.4, delay: 0.3, onComplete: done });
      return;
    }

    const len = path.getTotalLength();
    const { t0, t1 } = visibleSpan(path, len);
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    const at = (t: number) => path.getPointAtLength(len * t);
    last = at(t0);
    gsap.set(orb, { x: last.x, y: last.y, opacity: 0 });

    // one number drives the arc, the orb, the percentage and the bar,
    // so they can never drift apart
    const prog = { v: 0 };
    const render = () => {
      const t = t0 + (t1 - t0) * prog.v;
      gsap.set(path, { strokeDashoffset: len * (1 - t) });
      last = at(t);
      gsap.set(orb, { x: last.x, y: last.y });
      // holds at 99 until the page is really ready
      if (pctEl) pctEl.textContent = String(Math.min(99, Math.floor(prog.v * 100))).padStart(3, '0');
      if (bar) gsap.set(bar, { scaleX: prog.v });
    };

    const tl = gsap.timeline();
    tl.to(orb, { opacity: 1, duration: 0.3 }, 0)
      .to(board, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.1)
      .to(pctWrap, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.1)
      // the ascent: slow to start, quick through the middle, a soft landing
      .to(prog, { v: 1, duration: DRAW_S, ease: 'power2.inOut', onUpdate: render }, 0.1)
      // the decode: Moh resolves out of noise while the arc is still climbing
      .fromTo(nameWrap, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.45)
      .to(
        nameEl,
        { duration: 1.2, ease: 'none', scrambleText: { text: NAME, chars: GLYPHS, revealDelay: 0.3, speed: 0.5 } },
        0.45
      );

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

      // never leave the decode half done
      if (nameEl) nameEl.textContent = NAME;

      // ---- measure the morph before anything moves -------------------------
      // The hero's headline is laid out already, just not visible. This very
      // word travels to its box: same font, same size at the end, so there is
      // nothing to swap.
      const heroH1 = document.querySelector<HTMLElement>('[data-section="01"] h1');
      let target: { x: number; y: number; scale: number } | null = null;

      if (heroH1 && nameWrap && nameEl) {
        const r = heroH1.getBoundingClientRect();
        // the hero's headline may be nudged a few px by its cursor drift; the
        // hero sets that back to 0 when it takes over, so measure without it
        const hx = Number(gsap.getProperty(heroH1, 'x')) || 0;
        const hy = Number(gsap.getProperty(heroH1, 'y')) || 0;
        const heroFS = parseFloat(getComputedStyle(heroH1).fontSize);
        const nameFS = parseFloat(getComputedStyle(nameEl).fontSize);
        if (r.width > 0 && heroFS > 0 && nameFS > 0) {
          // the word's untransformed box: put it at scale 1 for a moment
          // (nothing paints in between), read it, and put it back
          const curScale = Number(gsap.getProperty(nameEl, 'scaleX')) || 1;
          gsap.set(nameEl, { x: 0, y: 0, scale: 1 });
          const n = nameEl.getBoundingClientRect();
          gsap.set(nameEl, { x: 0, y: 0, scale: curScale });
          target = {
            x: r.left - hx - n.left,
            y: r.top - hy - n.top,
            scale: heroFS / nameFS,
          };
        }
      }

      const out = gsap.timeline({ onComplete: done });
      // the count lands on 100 and the bar closes
      out.add(() => {
        if (pctEl) pctEl.textContent = '100';
        if (bar) gsap.set(bar, { scaleX: 1 });
      });
      // the counter rolls to 01, the title arrives, then the screen goes
      if (counterRef.current && titleRef.current) {
        out
          .to(counterRef.current, { yPercent: -110, opacity: 0, duration: 0.2, ease: 'power2.in' }, '+=0.12')
          .add(() => {
            if (counterRef.current) counterRef.current.textContent = '01';
          })
          .set(counterRef.current, { yPercent: 110 })
          .to(counterRef.current, { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' })
          .fromTo(titleRef.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.28 }, '-=0.2');
      }
      // a short hold, then the word glides into the hero's headline
      out.addLabel('dissolve', '+=0.25');
      out.to(pctWrap, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 'dissolve');
      if (target) {
        // transform only: position and scale, no blur, no fade, no swap.
        // Three tweens, one start and one end, three different curves.
        out
          .to(nameEl, { x: target.x, duration: MORPH_S, ease: EASE_X }, 'dissolve')
          .to(nameEl, { y: target.y, duration: MORPH_S, ease: EASE_Y }, 'dissolve')
          .to(nameEl, { scale: target.scale, duration: MORPH_S, ease: EASE_SCALE }, 'dissolve');
        // the hero takes the headline over on the last frame, and the screen
        // goes — the two are the same pixels
        out.add(() => announce(true), `dissolve+=${MORPH_S}`);
        out.to(root, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, `dissolve+=${MORPH_S + 0.05}`);
      } else {
        out.add(() => announce(), 'dissolve');
        out.to(nameWrap, { opacity: 0, y: -8, duration: 0.4, ease: 'power2.in' }, 'dissolve');
        out.to(root, { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 'dissolve');
      }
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

      {/* the name, on the hero headline's left edge, vertically centred (flex,
          not a CSS translate, so GSAP can move it without losing the centring).
          The word carries the hero headline's own type classes, so at scale 1
          it is the hero's "Moh"; it starts shrunk and grows into place. */}
      <div
        ref={nameWrapRef}
        className="absolute inset-y-0 left-0 flex items-center px-6 sm:px-10 lg:px-16 opacity-0"
      >
        <span
          ref={nameRef}
          className="inline-block select-none whitespace-pre font-serif text-[clamp(4.5rem,19vw,22rem)] leading-[0.82] tracking-[-0.02em] text-ivory"
        >
          {NAME}
        </span>
      </div>

      {/* the percentage, bottom-left, and the hairline that closes along the bottom edge */}
      <div
        ref={pctWrapRef}
        className="absolute bottom-8 left-0 flex items-end gap-3 px-6 font-mono sm:bottom-10 sm:px-10 lg:px-16 opacity-0"
      >
        <span
          ref={pctRef}
          className="text-[clamp(3rem,11vw,9rem)] leading-[0.8] tabular-nums text-ivory/90"
        >
          000
        </span>
        <span className="mb-1 text-xs tracking-widest text-warm-gray/60">%</span>
      </div>
      <div
        ref={barRef}
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-accent/70"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
