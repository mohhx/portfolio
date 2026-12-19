'use client';

import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap, ScrollTrigger } from '@/lib/gsapSetup';
import type { Stop } from '@/lib/about';
import * as M from '@/lib/motion';

// hidden states are set before the first paint, so a layout effect;
// it warns during server rendering, hence the fallback
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * The journey as a constellation, drawn in ink on the cream page.
 *
 * Desktop: an SVG stage (1312 × 560) — the stops are stars rising left to
 * right, joined by hairlines; a dashed trail runs on past the last one.
 * The orb rests on the brightest star. As the chart scrolls into view the
 * lines draw themselves in, the stars arrive, and the callouts (HTML, so
 * the type stays crisp) settle in one after another.
 *
 * Below lg: a vertical ladder — dot, line, the same words.
 */
const W = 1312;
const H = 560;

// one callout line, split so each part can move on its own: digits become
// rolling columns (the odometer), words become decode runs. The real text
// sits in an sr-only span; the moving glyphs are aria-hidden, so a screen
// reader never meets a half-scrambled word. At rest this renders as plain text.
function Ticker({ text }: { text: string }) {
  const parts = text.split(/(\d|\s+)/).filter(Boolean);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((p, i) =>
          /^\d$/.test(p) ? (
            <span key={i} data-digit="" className="inline-block h-[1.7em] overflow-hidden align-top">
              <span data-stack="" className="block leading-[1.7]">
                {p}
              </span>
            </span>
          ) : /^\s+$/.test(p) ? (
            ' '
          ) : (
            <span key={i} data-decode="">
              {p}
            </span>
          )
        )}
      </span>
    </>
  );
}

// star positions for five stops; more stops space evenly along the same rise
const PRESET: [number, number][] = [
  [80, 470],
  [360, 360],
  [640, 400],
  [920, 210],
  [1210, 120],
];
// where each callout hangs off its star
const PLACE: ('below' | 'above' | 'above-end')[] = ['below', 'above', 'below', 'below', 'above-end'];

function positions(n: number): [number, number][] {
  if (n === PRESET.length) return PRESET;
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return [80 + t * (W - 180), 470 - t * 350 + (i % 2 ? 40 : 0)];
  });
}

export default function JourneyChart({ stops }: { stops: readonly Stop[] }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  // the star and callout the pointer or keyboard is on (a re-render never touches GSAP's inline styles)
  const [active, setActive] = useState<number | null>(null);
  // per callout: finish its odometer and decode now (the pointer or focus arrived mid-roll)
  const settleRef = useRef<Record<number, () => void>>({});
  const pts = positions(stops.length);
  const bright = Math.max(0, stops.findIndex((s) => s.bright));
  const [bx, by] = pts[bright];
  const [lx, ly] = pts[pts.length - 1];

  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // reduced motion matches neither query below, so there is nothing to hide
    const mm = gsap.matchMedia();
    const live = new Set<{ tl: gsap.core.Timeline; el: Element }>();
    let cancelled = false;

    // desktop: one pen, star to star. Each segment slows into its star as it
    // lands; the star, then its callout, arrive with it; the trail comes last.
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const lines = Array.from(root.querySelectorAll<SVGLineElement>('[data-draw]'));
      const stars = Array.from(root.querySelectorAll<SVGCircleElement>('[data-star]'));
      const callouts = Array.from(root.querySelectorAll<HTMLElement>('[data-callout]'));
      const orb = root.querySelector<SVGGElement>('[data-orb]');
      const trail = root.querySelector<SVGLineElement>('[data-trail]');
      // no "already scrolled past" skip: right after a navigation the scroll position
      // is still the old page's. The trigger (or the failsafe) plays it when due.
      if (!stars.length) return undefined;

      lines.forEach((l) => {
        const len = l.getTotalLength();
        gsap.set(l, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.set(stars, { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
      gsap.set(callouts, { opacity: 0 });
      if (orb) gsap.set(orb, { opacity: 0 });
      if (trail) gsap.set(trail, { opacity: 0 });

      const SEG = 0.7; // one segment's draw
      const GAP = 0.35; // the pen moves on while the last one settles
      const landAt = (k: number) => (k === 0 ? 0 : (k - 1) * GAP + 0.45);
      const brightAt = Math.max(0, stars.findIndex((s) => s.hasAttribute('data-bright')));

      const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 75%', once: true } });
      lines.forEach((l, i) => {
        tl.to(
          l,
          { strokeDashoffset: 0, duration: SEG, ease: M.EASE.soft, clearProps: 'strokeDasharray,strokeDashoffset' },
          i * GAP
        );
      });
      stars.forEach((s, k) => {
        tl.to(
          s,
          { opacity: 1, scale: 1, duration: 0.5, ease: M.EASE.soft, clearProps: 'transform,transformOrigin,opacity' },
          landAt(k)
        );
      });
      // the odometer and the decode ride the callout's own arrival. Each callout
      // keeps a settle() — hover or focus mid-roll kills its tweens and shows the
      // final text, so nothing keeps scrambling under the pointer — and a restore().
      const restores: (() => void)[] = [];
      callouts.forEach((c, k) => {
        const at = landAt(k) + 0.1;
        tl.to(c, { opacity: 1, duration: 0.6, ease: M.EASE.soft, clearProps: 'opacity' }, at);

        const runs = Array.from(c.querySelectorAll<HTMLElement>('[data-decode]'));
        const finals = runs.map((r) => r.textContent ?? '');
        const rolls = Array.from(c.querySelectorAll<HTMLElement>('[data-stack]')).map((stack) => {
          const d = Number(stack.textContent);
          const rows = 10 + d + 1; // one full turn of the wheel, then on to the digit
          stack.textContent = '';
          for (let n = 0; n < rows; n++) {
            const row = document.createElement('span');
            row.style.display = 'block';
            row.style.lineHeight = '1.7';
            row.textContent = String(n % 10);
            stack.appendChild(row);
          }
          return { stack, d, pct: -((rows - 1) / rows) * 100 };
        });

        rolls.forEach(({ stack, pct }, j) => {
          tl.fromTo(stack, { yPercent: 0 }, { yPercent: pct, duration: 1.1, ease: M.EASE.soft }, at + j * 0.07);
        });
        runs.forEach((r, j) => {
          tl.to(
            r,
            { duration: 0.8, ease: 'none', scrambleText: { text: finals[j], chars: 'upperCase', speed: 0.6, revealDelay: 0.15, tweenLength: false } },
            at + j * 0.1
          );
        });

        settleRef.current[k] = () => {
          gsap.killTweensOf([...rolls.map((r) => r.stack), ...runs]);
          runs.forEach((r, j) => {
            r.textContent = finals[j];
          });
          rolls.forEach(({ stack, pct }) => gsap.set(stack, { yPercent: pct }));
        };
        restores.push(() => {
          runs.forEach((r, j) => {
            r.textContent = finals[j];
          });
          rolls.forEach(({ stack, d }) => {
            stack.textContent = String(d);
            stack.style.removeProperty('transform');
          });
        });
      });
      if (orb) {
        tl.to(orb, { opacity: 1, duration: 0.9, ease: M.EASE.soft, clearProps: 'opacity' }, landAt(brightAt) + 0.05);
      }
      if (trail) {
        tl.to(trail, { opacity: 1, duration: 0.8, ease: M.EASE.soft, clearProps: 'opacity' }, landAt(stars.length - 1) + 0.15);
      }
      if (orb) {
        // one slow pulse once everything has landed: the orb swells, then settles
        const c = orb.querySelector('circle');
        const svgOrigin = `${c?.getAttribute('cx') ?? 0} ${c?.getAttribute('cy') ?? 0}`;
        tl.to(
          orb,
          { scale: 1.22, svgOrigin, duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 1, clearProps: 'transform,transformOrigin,svgOrigin' },
          '>-0.3'
        );
      }

      const run = { tl, el: root as Element };
      live.add(run);
      return () => {
        live.delete(run);
        settleRef.current = {};
        restores.forEach((fn) => fn());
      };
    });

    // phones and tablets: each rung, as it arrives. The stem draws down to
    // the next one, the dot lands, the words fade in.
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const mine: { tl: gsap.core.Timeline; el: Element }[] = [];
      root.querySelectorAll<HTMLElement>('[data-rung]').forEach((rung) => {
        const dot = rung.querySelector<HTMLElement>('[data-rung-dot]');
        const stem = rung.querySelector<HTMLElement>('[data-rung-line]');
        const words = Array.from(rung.children).filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el !== dot && el !== stem
        );
        if (dot) gsap.set(dot, { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
        if (stem) gsap.set(stem, { scaleY: 0, transformOrigin: '50% 0%' });
        gsap.set(words, { opacity: 0 });

        const tl = gsap.timeline({ scrollTrigger: { trigger: rung, start: 'top 88%', once: true } });
        if (dot) {
          tl.to(dot, { opacity: 1, scale: 1, duration: 0.5, ease: M.EASE.soft, clearProps: 'transform,transformOrigin,opacity' }, 0);
        }
        if (stem) {
          tl.to(stem, { scaleY: 1, duration: M.DUR.reveal, ease: M.EASE.signature, clearProps: 'transform,transformOrigin' }, 0.1);
        }
        tl.to(words, { opacity: 1, duration: 0.6, ease: M.EASE.soft, clearProps: 'opacity' }, 0.1);
        mine.push({ tl, el: rung });
      });
      mine.forEach((r) => live.add(r));
      return () => {
        mine.forEach((r) => live.delete(r));
      };
    });

    // trigger positions were measured before the fonts settled
    Promise.race([
      document.fonts.ready,
      new Promise((r) => window.setTimeout(r, M.FONT_WAIT_MS)),
    ]).then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });

    // anything in view that has not played by now just shows (a backgrounded tab)
    const failsafe = window.setTimeout(() => {
      live.forEach(({ tl, el }) => {
        if (tl.progress() === 0 && el.getBoundingClientRect().top < window.innerHeight) tl.progress(1);
      });
    }, M.FAILSAFE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      mm.revert();
    };
  }, []);

  return (
    <div ref={rootRef}>
      {/* ── desktop: the chart ─────────────────────────────────────── */}
      <div className="relative hidden lg:block" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" fill="none" aria-hidden="true">
          <g stroke="rgba(26,26,24,0.45)" strokeWidth="1" strokeLinecap="round">
            {pts.slice(1).map(([x, y], i) => (
              <line data-draw key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x} y2={y} />
            ))}
          </g>
          <line
            data-trail
            x1={lx}
            y1={ly}
            x2={lx + 90}
            y2={ly - 30}
            stroke="rgba(26,26,24,0.3)"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
          <g fill="#1A1A18">
            {pts.map(([x, y], i) => {
              const r0 = i === bright ? 4 : 2.4 + (i % 2) * 0.4;
              return (
                <g
                  key={i}
                  onMouseEnter={() => {
                    setActive(i);
                    settleRef.current[i]?.();
                  }}
                  onMouseLeave={() => setActive(null)}
                >
                  {/* the star's small orb: a soft umber halo while it is the active one */}
                  <circle
                    cx={x}
                    cy={y}
                    r="20"
                    fill="rgba(138,115,82,0.14)"
                    pointerEvents="none"
                    style={{
                      transformBox: 'fill-box',
                      transformOrigin: 'center',
                      transform: active === i ? 'scale(1)' : 'scale(0.4)',
                      opacity: active === i ? 1 : 0,
                      transition: 'opacity 300ms ease, transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                  <circle
                    data-star
                    data-bright={i === bright ? '' : undefined}
                    cx={x}
                    cy={y}
                    r={active === i ? r0 * 1.8 : r0}
                    style={{ transition: 'r 250ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                  />
                  <circle cx={x} cy={y} r="18" fill="transparent" />
                </g>
              );
            })}
          </g>
          <g data-orb pointerEvents="none">
            <circle cx={bx} cy={by} r="34" fill="rgba(138,115,82,0.12)" />
            <circle cx={bx} cy={by} r="7" fill="rgba(138,115,82,0.4)" />
          </g>
          <g fill="rgba(26,26,24,0.2)">
            <circle cx="220" cy="140" r="1.3" />
            <circle cx="520" cy="80" r="1" />
            <circle cx="760" cy="520" r="1.4" />
            <circle cx="1080" cy="440" r="1" />
            <circle cx="440" cy="500" r="1" />
          </g>
        </svg>

        {stops.map((s, i) => {
          const [x, y] = pts[i];
          const place = PLACE[i] ?? (i % 2 ? 'above' : 'below');
          const style: React.CSSProperties =
            place === 'below'
              ? { left: `${(x / W) * 100}%`, top: `${((y + 26) / H) * 100}%` }
              : place === 'above'
                ? { left: `${(x / W) * 100}%`, bottom: `${100 - ((y - 22) / H) * 100}%` }
                : { right: `${100 - ((x + 60) / W) * 100}%`, bottom: `${100 - ((y - 22) / H) * 100}%`, textAlign: 'right' };
          return (
            <div
              key={s.title}
              data-callout
              className="absolute w-[220px] font-mono text-[10px] leading-[1.7] tracking-[0.22em]"
              style={style}
              onMouseEnter={() => {
                setActive(i);
                settleRef.current[i]?.();
              }}
              onMouseLeave={() => setActive(null)}
              onFocus={() => {
                setActive(i);
                settleRef.current[i]?.();
              }}
              onBlur={() => setActive(null)}
            >
              <div className="text-umber-ink">
                <Ticker text={s.when.toUpperCase()} />
              </div>
              <div className={i === stops.length - 1 ? 'text-[12px] text-ink' : 'text-ink'}>
                <Ticker text={s.title.toUpperCase()} />
              </div>
              <div className={`mt-1.5 text-[11px] leading-[1.6] tracking-[0.02em] transition-colors duration-300 ${active === i ? 'text-ink' : 'text-ink-muted'}`}>
                {s.line}
                {s.link && (
                  <>
                    {' '}
                    <Link
                      href={`/works/${s.link.slug}`}
                      className="border-b border-ink/30 text-ink outline-umber transition-colors hover:border-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4"
                    >
                      {s.link.number} <span aria-hidden="true">↗</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── phones and tablets: the ladder ─────────────────────────── */}
      <ol className="m-0 list-none p-0 lg:hidden">
        {stops.map((s, i) => (
          <li key={s.title} data-rung className="relative pb-7 pl-9 font-mono text-[10px] leading-[1.7] tracking-[0.22em]">
            {i < stops.length - 1 && (
              <span aria-hidden="true" data-rung-line className="absolute left-[3px] top-2 -bottom-2 w-px bg-ink/25" />
            )}
            <span
              aria-hidden="true"
              data-rung-dot
              className={`absolute left-0 top-[5px] rounded-full bg-ink ${s.bright ? 'h-[9px] w-[9px] -ml-px ring-4 ring-umber/20' : 'h-[7px] w-[7px]'}`}
            />
            <div className="text-umber-ink">{s.when.toUpperCase()}</div>
            <div className="text-ink">{s.title.toUpperCase()}</div>
            <div className="mt-1 text-[11px] leading-[1.6] tracking-[0.02em] text-ink-muted">
              {s.line}
              {s.link && (
                <>
                  {' '}
                  <Link href={`/works/${s.link.slug}`} className="border-b border-ink/30 text-ink outline-umber focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4">
                    {s.link.number} <span aria-hidden="true">↗</span>
                  </Link>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
