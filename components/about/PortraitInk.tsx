'use client';

import { useEffect, useId, useRef } from 'react';

/**
 * The portrait's second state: the same drawing as an ink study. A liquid
 * blob follows the pointer across the plate and opens the study under it —
 * six circles that trail one another, merged into one body by a gooey
 * filter, used as the mask. Desktop only (a fine pointer that can hover),
 * and never with reduced motion: there it renders an empty, inert layer and
 * the study image is never even requested.
 *
 * Interruptible by construction: every frame eases toward wherever the
 * pointer is now, so entering, leaving and re-entering mid-motion just
 * retarget it. Decorative, so aria-hidden. Sits inside the portrait <figure>
 * and listens on it.
 */
const SRC = '/assets/aboutTeaser-ink.webp';
const BLOBS = 6;
const RADIUS = 76; // px, at full presence

export default function PortraitInk() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const uid = useId().replace(/:/g, '');
  const maskId = `ink-mask-${uid}`;
  const gooId = `ink-goo-${uid}`;

  useEffect(() => {
    const svg = svgRef.current;
    const fig = svg?.parentElement;
    if (!svg || !fig) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;

    const image = svg.querySelector('image')!;
    const goo = svg.querySelector('filter')!;
    const blobs = Array.from(svg.querySelectorAll<SVGCircleElement>('mask circle'));

    // the plate's inside, in px (the figure has a border): the svg is drawn in the same units as the pointer
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = fig;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      image.setAttribute('width', String(w));
      image.setAttribute('height', String(h));
      goo.setAttribute('width', String(w));
      goo.setAttribute('height', String(h));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(fig);

    // the study loads quietly once the arrival is over; nothing shows until the pointer asks
    const load = window.setTimeout(() => image.setAttribute('href', SRC), 2500);

    const trail = Array.from({ length: BLOBS }, () => ({ x: 0, y: 0 }));
    let tx = 0;
    let ty = 0;
    let presence = 0; // 0 = closed, 1 = fully open
    let inside = false;
    let raf = 0;

    const tick = () => {
      presence += ((inside ? 1 : 0) - presence) * 0.12;
      let px = tx;
      let py = ty;
      trail.forEach((pt, i) => {
        const k = 0.34 - i * 0.04; // each blob lags the one before it
        pt.x += (px - pt.x) * k;
        pt.y += (py - pt.y) * k;
        px = pt.x;
        py = pt.y;
        blobs[i].setAttribute('cx', pt.x.toFixed(1));
        blobs[i].setAttribute('cy', pt.y.toFixed(1));
        blobs[i].setAttribute('r', Math.max(0, RADIUS * presence * (1 - i * 0.11)).toFixed(1));
      });
      if (inside || presence > 0.01) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        blobs.forEach((b) => b.setAttribute('r', '0'));
      }
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const place = (e: PointerEvent) => {
      const r = fig.getBoundingClientRect();
      tx = e.clientX - r.left - fig.clientLeft;
      ty = e.clientY - r.top - fig.clientTop;
    };
    const enter = (e: PointerEvent) => {
      place(e);
      // opening from rest: begin at the pointer, not wherever the last visit ended
      if (presence < 0.01) trail.forEach((pt) => ((pt.x = tx), (pt.y = ty)));
      inside = true;
      run();
    };
    const move = (e: PointerEvent) => {
      place(e);
      run();
    };
    const leave = () => {
      inside = false;
      run();
    };

    fig.addEventListener('pointerenter', enter);
    fig.addEventListener('pointermove', move);
    fig.addEventListener('pointerleave', leave);
    return () => {
      window.clearTimeout(load);
      cancelAnimationFrame(raf);
      ro.disconnect();
      fig.removeEventListener('pointerenter', enter);
      fig.removeEventListener('pointermove', move);
      fig.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <svg ref={svgRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 420 525">
      <defs>
        <filter id={gooId} filterUnits="userSpaceOnUse" x="0" y="0" width="420" height="525">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <g filter={`url(#${gooId})`} fill="#fff">
            {Array.from({ length: BLOBS }, (_, i) => (
              <circle key={i} cx="-200" cy="-200" r="0" />
            ))}
          </g>
        </mask>
      </defs>
      <image x="0" y="0" width="420" height="525" preserveAspectRatio="xMidYMid slice" mask={`url(#${maskId})`} />
    </svg>
  );
}
