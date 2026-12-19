'use client';

import { useEffect, useLayoutEffect } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsapSetup';
import * as M from '@/lib/motion';

// hidden states must be set before the first paint, so a layout effect;
// it warns during server rendering, hence the fallback
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Step 2: the "What I do" section. One gesture: the section's hairline
 * draws left to right, then the three columns fade in (opacity only, no
 * rise, no blur). Renders nothing; the page is complete without it and
 * every hidden state is set here. Reduced motion: nothing is hidden.
 *
 * Wide screens: one trigger for the whole section. Stacked (below lg):
 * each column fades as it arrives, so the last one is not spent off screen.
 */
export default function AboutReveals() {
  useIsoLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const section = document.querySelector<HTMLElement>('[data-reveal="what"]');
    const line = section?.querySelector<HTMLElement>('[data-reveal-line]');
    if (!section || !line) return;
    const cols = Array.from(section.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== line
    );
    // no "already scrolled past" skip: right after a navigation the scroll position
    // is still the old page's. The trigger (or the failsafe) plays it when due.
    if (!cols.length) return;

    const touch = window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;
    const stacked = !window.matchMedia('(min-width: 1024px)').matches;
    const step = Math.min(touch ? M.STAGGER_TOUCH : M.STAGGER, M.STAGGER_CAP / cols.length);
    const runs: { tl: gsap.core.Timeline; el: HTMLElement }[] = [];
    let cancelled = false;

    const ctx = gsap.context(() => {
      gsap.set(line, { scaleX: 0, transformOrigin: '0% 50%' });
      const lineTl = gsap
        .timeline({ scrollTrigger: { trigger: section, start: 'top 82%', once: true } })
        .to(
          line,
          { scaleX: 1, duration: M.DUR.reveal, ease: M.EASE.signature, clearProps: 'transform,transformOrigin' },
          0
        );
      runs.push({ tl: lineTl, el: section });

      if (stacked) {
        cols.forEach((col) => {
          gsap.set(col, { opacity: 0 });
          const tl = gsap
            .timeline({ scrollTrigger: { trigger: col, start: 'top 88%', once: true } })
            .to(col, { opacity: 1, duration: M.DUR.reveal, ease: M.EASE.soft, clearProps: 'opacity' }, 0);
          runs.push({ tl, el: col });
        });
      } else {
        gsap.set(cols, { opacity: 0 });
        lineTl.to(
          cols,
          { opacity: 1, duration: M.DUR.reveal, ease: M.EASE.soft, stagger: step, clearProps: 'opacity' },
          0.25
        );
      }
    }, section);

    // trigger positions were measured before the fonts settled
    Promise.race([
      document.fonts.ready,
      new Promise((r) => window.setTimeout(r, M.FONT_WAIT_MS)),
    ]).then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });

    // anything in view that has not played by now just shows (a backgrounded tab)
    const failsafe = window.setTimeout(() => {
      runs.forEach(({ tl, el }) => {
        if (tl.progress() === 0 && el.getBoundingClientRect().top < window.innerHeight) tl.progress(1);
      });
    }, M.FAILSAFE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      ctx.revert();
    };
  }, []);

  return null;
}
