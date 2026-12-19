'use client';

import { useEffect } from 'react';
import { gsap } from '@/lib/gsapSetup';
import * as M from '@/lib/motion';

/**
 * The /about arrival, "drawn in ink". Renders nothing: the page is complete
 * without it, and every hidden state is set here.
 *
 * Reached from inside the site: headline, intro, portrait, corner marks and
 * dust. Direct load or refresh: the text and portrait are already on screen,
 * so only the marks, caption and dust play.
 */
export default function AboutMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-about]');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const phase = document.documentElement.dataset.arrival; // unset on a direct load
    const inSite = phase !== undefined;
    const touch = window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;
    const all = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    const figure = root.querySelector<HTMLElement>('[data-portrait]');
    // scrolled past already: leave it alone
    const passed = (el: Element) => el.getBoundingClientRect().bottom < 0;
    const below = !!figure && figure.getBoundingClientRect().top > window.innerHeight * 0.85;

    let cancelled = false;
    let started = false;
    let observer: IntersectionObserver | undefined;
    let onSettled: (() => void) | undefined;
    let text: gsap.core.Timeline | undefined;
    let portrait: gsap.core.Timeline | undefined;
    let dust: gsap.core.Timeline | undefined;
    let ink: gsap.core.Timeline | undefined;

    const ctx = gsap.context(() => {
      const words = all('[data-word]');
      const masks = all('[data-mask]');
      const intro = root.querySelector<HTMLElement>('[data-intro]');
      const blur = (px: number) => (touch ? {} : { filter: `blur(${px}px)` });
      const unblur = touch ? {} : { filter: 'blur(0px)' };

      if (inSite && words.length && intro && !passed(intro)) {
        const step = Math.min(touch ? M.STAGGER_TOUCH : M.STAGGER, M.STAGGER_CAP / words.length);
        // a clip on the static wrapper is the mask; unlike overflow it moves no layout
        gsap.set(masks, { clipPath: 'inset(-0.1em -0.15em -0.18em -0.15em)' });
        text = gsap
          .timeline({ paused: true })
          .fromTo(
            words,
            { yPercent: 115, opacity: 0, ...blur(6) },
            { yPercent: 0, opacity: 1, ...unblur, duration: 0.9, ease: M.EASE.signature, stagger: step, clearProps: 'transform,opacity,filter' },
            0
          )
          .fromTo(
            intro,
            { opacity: 0, ...blur(8) },
            { opacity: 1, ...unblur, duration: M.DUR.reveal, ease: M.EASE.soft, clearProps: 'opacity,filter' },
            0.45
          )
          .set(masks, { clearProps: 'clipPath' });
      }

      if (figure && !passed(figure)) {
        const at = below ? 0 : 0.2;
        const q = gsap.utils.selector(figure);
        portrait = gsap.timeline({ paused: true });
        if (inSite) {
          portrait
            .fromTo(
              figure,
              { clipPath: 'inset(100% 0% 0% 0%)' },
              { clipPath: 'inset(0% 0% 0% 0%)', duration: M.DUR.signature, ease: M.EASE.signature, clearProps: 'clipPath' },
              at
            )
            .fromTo(
              q('img'),
              { scale: 1.1 },
              { scale: 1, duration: M.DUR.signature, ease: M.EASE.signature, clearProps: 'transform' },
              at
            );
        }
        const marks = at + (inSite ? 0.8 : 0);
        portrait
          .fromTo(
            q('[data-tick]'),
            { scale: 0, opacity: 0, transformOrigin: (_: number, el: HTMLElement) => el.dataset.tick! },
            { scale: 1, opacity: 1, duration: M.DUR.reveal, ease: M.EASE.soft, stagger: M.STAGGER, clearProps: 'transform,transformOrigin,opacity' },
            marks
          )
          .fromTo(
            q('figcaption'),
            { opacity: 0 },
            { opacity: 1, duration: M.DUR.reveal, ease: M.EASE.soft, clearProps: 'opacity' },
            marks
          );
      }

      const specks = all('[data-dust]');
      dust = gsap.timeline({ paused: true }).fromTo(
        specks,
        { opacity: 0 },
        { opacity: (_: number, el: HTMLElement) => Number(el.dataset.alpha), duration: M.DUR.signature, ease: M.EASE.soft, stagger: 0.12 },
        inSite ? 0.6 : 0
      );
      // the ink underline under the umber words: clipped open left to right once
      // the words have landed (after the last one on arrival, early on a direct load).
      // Its hidden state is CSS (globals.css), so it is never seen before it draws.
      const strokes = all('[data-ink]');
      if (strokes.length) {
        ink = gsap.timeline({ paused: true }).fromTo(
          strokes,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: M.EASE.signature, stagger: 0.2 },
          inSite && text ? 1.0 : 0.5
        );
      }
      if (!touch) {
        specks.forEach((s) => {
          gsap.to(s, {
            x: gsap.utils.random(-12, 12),
            y: gsap.utils.random(-16, 16),
            duration: gsap.utils.random(14, 22),
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          });
        });
      }
    }, root);

    const start = () => {
      if (cancelled || started) return;
      started = true;
      text?.play();
      dust?.play();
      ink?.play();
      if (below && figure && portrait) {
        observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            portrait?.play();
            observer?.disconnect();
          },
          { rootMargin: '0px 0px -15% 0px' }
        );
        observer.observe(figure);
      } else {
        portrait?.play();
      }
    };

    const fonts = Promise.race([
      document.fonts.ready,
      new Promise((r) => window.setTimeout(r, M.FONT_WAIT_MS)),
    ]);
    const settled = new Promise<void>((resolve) => {
      if (phase !== 'pending') return resolve();
      onSettled = () => resolve();
      window.addEventListener(M.TRANSITION_SETTLED, onSettled, { once: true });
    });
    Promise.all([fonts, settled]).then(start);

    // whatever has not played by now (a backgrounded tab, a lost event) shows
    const failsafe = window.setTimeout(() => {
      start();
      text?.progress(1);
      dust?.progress(1);
      ink?.progress(1);
      if (!below) portrait?.progress(1);
    }, M.FAILSAFE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      if (onSettled) window.removeEventListener(M.TRANSITION_SETTLED, onSettled);
      observer?.disconnect();
      ctx.revert();
    };
  }, []);

  return null;
}
