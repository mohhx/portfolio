'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { gsap } from '@/lib/gsapSetup';
import { TRANSITION_SETTLED } from '@/lib/motion';

/**
 * Travel between pages, in the world's manner.
 *
 * Click an internal link and the destination's label — 02 — SELECTED
 * WORKS, 03 — MY JOURNEY — rolls in at the centre of the screen as the
 * page you're leaving settles out. When the next page arrives, the label
 * slides up into the top-left corner (where the indicator / page label
 * lives) and lets go, and the new page settles in. The same roll the
 * indicator uses; it tells you where you're going.
 *
 * Mounted once in the layout. It listens for clicks on internal links
 * anywhere in the page (no component needs a special Link), plays the
 * exit, then lets the router go. The listener runs in the capture phase,
 * ahead of next/link's own handler: next/link claims every click
 * (preventDefault) before a bubbling listener would ever see it, which
 * is why the exit never played before. Same-page moves (hash or query
 * only), external links, new-tab clicks and modified clicks are left
 * alone. Reduced motion: a plain cut. The label uses mix-blend
 * difference, so it reads ivory over the sky and ink over the cream page.
 *
 * Smoothness notes:
 * - The page fades by opacity only. A transform on <main> would become
 *   the containing block for position: fixed descendants (the /works and
 *   /about headers) and drag them around.
 * - The new page is hidden in a layout effect, before the first paint,
 *   so it never flashes fully visible for a frame.
 * - The router goes as soon as the old page has faded. The label's rest
 *   overlaps with the page loading; the entrance waits for whichever
 *   finishes last (the label's rest or the page arriving).
 */
const EXIT_S = 0.3;
const LABEL_IN_S = 0.35;
const REST_S = 0.25; // the label holds at the centre long enough to read
const ENTER_S = 0.7;
const LABEL_TRAVEL_S = 0.55;
// A route can take many seconds to compile on its first visit in dev, so the page stays
// hidden and the label stays up until the new route has really arrived. This is only the
// last resort for a route that never arrives.
const FAILSAFE_MS = process.env.NODE_ENV === 'development' ? 45000 : 10000;

// useLayoutEffect warns during server rendering; fall back to useEffect there
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ROOMS: { match: (path: string, hash: string) => boolean; number: string; title: string }[] = [
  { match: (p, h) => p === '/' && (h === '' || h === '#01'), number: '01', title: 'Intro' },
  { match: (p, h) => p === '/' && h === '#02', number: '02', title: 'Selected Works' },
  { match: (p, h) => p === '/' && h === '#03', number: '03', title: 'My Journey' },
  { match: (p, h) => p === '/' && h === '#04', number: '04', title: 'Contact' },
  { match: (p) => p.startsWith('/works'), number: '02', title: 'Selected Works' },
  { match: (p) => p.startsWith('/about'), number: '03', title: 'My Journey' },
  { match: (p) => p.startsWith('/contact'), number: '04', title: 'Contact' },
];

function labelFor(path: string, hash: string) {
  return ROOMS.find((r) => r.match(path, hash)) ?? { number: '——', title: 'Off the chart' };
}

export default function PageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const labelRef = useRef<HTMLDivElement | null>(null);
  const numberRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLSpanElement | null>(null);
  const leavingRef = useRef(false);
  // the path we last handled; comparing against it (rather than a "first
  // run" flag) keeps the entrance from playing on first load, even when
  // React StrictMode runs effects twice in dev
  const prevPathRef = useRef(pathname);
  // when the label started to show, so the entrance can wait out its rest
  const shownAtRef = useRef(0);
  const failsafeRef = useRef<number | undefined>(undefined);
  const exitRef = useRef<gsap.core.Tween | null>(null);

  const page = () => document.querySelector<HTMLElement>('main');
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // entrance on every pathname change (not the first paint — the hero
  // and the other rooms have their own reveals)
  useIsoLayoutEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    window.clearTimeout(failsafeRef.current);
    const wasLeaving = leavingRef.current;
    leavingRef.current = false;
    // how the page is arriving: 'pending' while the label is still travelling
    const html = document.documentElement;
    html.dataset.arrival = wasLeaving ? 'pending' : 'settled';
    const el = page();
    const label = labelRef.current;
    // no entrance event will follow on these paths, so nobody should wait for one
    if (!el || reduced()) html.dataset.arrival = 'settled';
    if (!el) return;

    if (reduced()) {
      gsap.set(el, { opacity: 1 });
      if (label) gsap.set(label, { opacity: 0 });
      return;
    }

    // hide the new page before the browser paints it
    gsap.set(el, { opacity: 0 });

    // if the page arrived before the label has rested long enough, wait
    const hold = wasLeaving
      ? Math.max(0, LABEL_IN_S + REST_S - (performance.now() - shownAtRef.current) / 1000)
      : 0;

    const tl = gsap.timeline({ delay: hold });
    if (wasLeaving && label) {
      // the label travels from the centre to its corner, then lets go
      tl.to(label, { x: 0, y: 0, scale: 1, duration: LABEL_TRAVEL_S, ease: 'power3.inOut' }, 0).to(
        label,
        { opacity: 0, duration: 0.3, ease: 'power2.out' },
        LABEL_TRAVEL_S - 0.05
      );
    }
    if (wasLeaving) {
      tl.call(
        () => {
          html.dataset.arrival = 'settled';
          window.dispatchEvent(new Event(TRANSITION_SETTLED));
        },
        undefined,
        LABEL_TRAVEL_S - 0.15
      );
    }
    tl.to(el, { opacity: 1, duration: ENTER_S, ease: 'sine.out' }, wasLeaving ? 0.1 : 0);
  }, [pathname]);

  // exit: intercept internal link clicks
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // same page (hash or query only) — the pathname won't change, so
      // there is no entrance to bring the page back; leave it alone
      if (url.pathname === window.location.pathname) return;
      if (reduced()) return;
      // Works index on touch: the first tap only charts the project (the
      // row's own handler), the second opens it — let the first through
      if (
        window.matchMedia('(pointer: coarse)').matches &&
        a.closest('[data-works-fade="row"]') &&
        a.getAttribute('aria-current') !== 'true'
      )
        return;
      const el = page();
      const label = labelRef.current;
      if (!el || leavingRef.current) return;

      e.preventDefault();
      leavingRef.current = true;
      shownAtRef.current = performance.now();
      const href = url.pathname + url.search + url.hash;

      // go as soon as the old page has faded; the label's rest overlaps
      // with the new page loading
      exitRef.current = gsap.to(el, {
        opacity: 0,
        duration: EXIT_S,
        ease: 'power2.in',
        onComplete: () => router.push(href),
      });

      if (label && numberRef.current && titleRef.current) {
        const to = labelFor(url.pathname, url.hash);
        numberRef.current.textContent = to.number;
        titleRef.current.textContent = to.title;
        // place it at the centre of the screen, a touch larger; it travels
        // back to its own (top-left) position on arrival
        gsap.set(label, { x: 0, y: 0, scale: 1 });
        const r = label.getBoundingClientRect();
        const dx = window.innerWidth / 2 - r.width / 2 - r.left;
        const dy = window.innerHeight / 2 - r.height / 2 - r.top;
        gsap.set(label, { x: dx, y: dy + 10, scale: 1.4, opacity: 0, transformOrigin: '0 0' });
        gsap.to(label, { opacity: 1, y: dy, duration: LABEL_IN_S, ease: 'power3.out' });
      }

      // if the route never changes (a 404 that renders in place, say),
      // don't leave the page invisible
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = window.setTimeout(() => {
        if (leavingRef.current) {
          leavingRef.current = false;
          gsap.set(el, { opacity: 1 });
          if (label) gsap.set(label, { opacity: 0 });
        }
      }, FAILSAFE_MS);
    };
    // Back pressed while waiting: if we are on the page we were leaving, bring it back
    const onPop = () => {
      if (!leavingRef.current) return;
      exitRef.current?.kill();
      window.setTimeout(() => {
        if (!leavingRef.current || window.location.pathname !== prevPathRef.current) return;
        leavingRef.current = false;
        window.clearTimeout(failsafeRef.current);
        const el = page();
        const label = labelRef.current;
        if (el) gsap.to(el, { opacity: 1, duration: ENTER_S, ease: 'sine.out' });
        if (label) gsap.to(label, { opacity: 0, duration: 0.2 });
      }, 60);
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPop);
    };
  }, [router]);

  return (
    <div
      ref={labelRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-6 z-[55] flex flex-col gap-2 px-6 font-mono text-xs tracking-widest opacity-0 mix-blend-difference sm:top-10 sm:px-10 lg:px-16"
    >
      <div className="flex items-center gap-2">
        <span ref={numberRef} className="inline-block text-ivory/90">
          01
        </span>
        <span className="text-ivory/50">/</span>
        <span className="text-ivory/50">04</span>
      </div>
      <span ref={titleRef} className="inline-block uppercase text-ivory/80">
        Intro
      </span>
      <span className="h-px w-8 bg-ivory/40" />
    </div>
  );
}