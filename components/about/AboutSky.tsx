'use client';

import { useEffect, useRef } from 'react';

/**
 * The night skin's space: a base fill, two still nebula washes, a three-depth
 * starfield (canvas, parallax, twinkle) and the planet's horizon. It is all
 * fixed behind the page (main is see-through in the night skin) and does
 * nothing at all in the day skin — no loop runs, nothing is drawn.
 *
 * Built to be cheap: the stars draw at 30 fps, at most 1.5x pixel density,
 * and stop when the tab is hidden or the skin is day. Touch devices get
 * about half the stars. Reduced motion: one still draw, no twinkle, no
 * parallax. Colours come from the skin's CSS variables.
 */
const LAYERS = [
  { n: 90, s: 0.6, p: 0.02 },
  { n: 55, s: 1, p: 0.06 },
  { n: 22, s: 1.6, p: 0.14 },
];

export default function AboutSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const planet = planetRef.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !planet || !ctx) return;
    const html = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const thin = window.matchMedia('(pointer: coarse)').matches ? 0.55 : 1;

    const layers = LAYERS.map((l) => ({
      ...l,
      stars: Array.from({ length: Math.round(l.n * thin) }, () => [Math.random(), Math.random(), Math.random() * 6.283]),
    }));

    let w = 0;
    let h = 0;
    let rgb = '230,235,221';
    let raf = 0;
    let running = false;
    let last = 0;
    let lastPy = -1;

    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    // the stars take the page's own text colour, so they follow the skin
    const colour = () => {
      const v = getComputedStyle(html).getPropertyValue('--c-ink').trim().split(/\s+/);
      if (v.length === 3) rgb = v.join(',');
    };
    const draw = (t: number) => {
      const sy = reduced ? 0 : window.scrollY;
      ctx.clearRect(0, 0, w, h);
      for (const l of layers) {
        for (const [u, v, ph] of l.stars) {
          let y = (v * h - sy * l.p) % h;
          if (y < 0) y += h;
          const tw = reduced ? 0.8 : 0.65 + 0.35 * Math.sin((t / 900) * l.s + ph);
          ctx.fillStyle = `rgba(${rgb},${(0.9 * tw * (0.5 + l.s * 0.3)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(u * w, y, l.s * 0.9, 0, 6.283);
          ctx.fill();
        }
      }
      // the horizon drifts down a little as you scroll
      const py = reduced ? 0 : Math.round(Math.min(window.scrollY * 0.05, 60));
      if (py !== lastPy) {
        lastPy = py;
        planet.style.transform = `translate3d(-50%, calc(92% - ${py}px), 0)`;
      }
    };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < 33) return; // 30 fps is plenty for a twinkle
      last = t;
      draw(t);
    };
    const sync = () => {
      const on = html.dataset.skin === 'night' && !document.hidden;
      if (on && !running) {
        running = true;
        colour();
        size();
        draw(performance.now());
        if (!reduced) raf = requestAnimationFrame(frame);
      } else if (!on && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
    const onResize = () => {
      if (!running) return;
      size();
      if (reduced) draw(0);
    };

    const mo = new MutationObserver(sync);
    mo.observe(html, { attributes: true, attributeFilter: ['data-skin'] });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', onResize);
    sync();
    return () => {
      mo.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="sky sky-base" />
      <div aria-hidden="true" className="sky sky-neb sky-neb-a" />
      <div aria-hidden="true" className="sky sky-neb sky-neb-b" />
      <canvas ref={canvasRef} aria-hidden="true" className="sky sky-stars" />
      <div ref={planetRef} aria-hidden="true" className="sky sky-planet" />
    </>
  );
}
