'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from '@/lib/gsapSetup';
import { WORKS, STAGE, anchorStar, type Work } from '@/lib/works';

/**
 * /works — the sky map.
 *
 * All four constellations in one chart, in the same stage space the
 * homepage uses (616 × 660), so the sky is recognisably the same sky.
 * At rest every constellation is a ghost with its name beside it. Hover
 * a row or a constellation and it lights in its tint — lines, stars, a
 * halo — and the orb travels over to rest on its brightest star. Click
 * either to open the case study. A sealed project lights only faintly,
 * and says so.
 *
 * Left (desktop): the index, the same rows as the homepage. Below lg the
 * chart sits on top and the rows beneath; a tap on a constellation opens.
 */
const centroid = (w: Work) => {
  const n = w.stars.length;
  return {
    x: w.stars.reduce((s, p) => s + p.x, 0) / n,
    y: w.stars.reduce((s, p) => s + p.y, 0) / n,
  };
};

// where each name hangs, in stage px — clear of the constellation itself
const NAME_AT: Record<string, { x: number; y: number; align: 'start' | 'end' }> = {
  centrides: { x: 130, y: 500, align: 'start' },
  'the-little-hanan': { x: 596, y: 196, align: 'end' },
  ssyr: { x: 470, y: 660, align: 'end' },
  'jiddahs-artistery': { x: 40, y: 660, align: 'start' },
};

export default function WorksIndex({ intro }: { intro?: React.ReactNode }) {
  const rowRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const orbRef = useRef<SVGGElement | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);
  const reducedRef = useRef(false);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // the orb: rests on the active constellation's anchor, else drifts to
  // the stage's centre-ish and dims
  useEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;
    const target = active === null ? { x: 308, y: 330 } : anchorStar(WORKS[active]);
    gsap.to(orb, {
      x: target.x,
      y: target.y,
      opacity: active === null ? 0.5 : 1,
      duration: reducedRef.current ? 0 : 0.7,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
  }, [active]);

  // a constellation opens its case study by clicking its own row's link,
  // so the page transition (which listens for link clicks) sees it too
  const open = (i: number) => rowRefs.current[i]?.click();

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-16 lg:gap-y-16">
      {/* intro: first on every screen; top of the left column on desktop */}
      {intro && <div className="lg:col-start-1 lg:row-start-1">{intro}</div>}

      {/* ── the chart: the right column, both rows, on desktop; between
          the intro and the index below ── */}
      <div
        className="relative mx-auto w-full max-w-[616px] lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:justify-self-end"
        style={{ aspectRatio: `${STAGE.w} / ${STAGE.h}` }}
        onMouseLeave={() => {
          if (!touch) setActive(null);
        }}
      >
        <svg
          viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
          preserveAspectRatio="xMidYMid meet"
          fill="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {WORKS.map((w, i) => (
              <radialGradient key={w.slug} id={`map-halo-${i}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={w.tint} stopOpacity="0.16" />
                <stop offset="55%" stopColor={w.tint} stopOpacity="0.04" />
                <stop offset="100%" stopColor={w.tint} stopOpacity="0" />
              </radialGradient>
            ))}
            <radialGradient id="map-orb-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#CBB59A" stopOpacity="0.26" />
              <stop offset="40%" stopColor="#CBB59A" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#CBB59A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* crosshairs — the chart is a plate */}
          <g stroke="rgba(242,237,224,0.45)" strokeWidth="1">
            <path d="M36 36v11M30.5 41.5h11" />
            <path d="M584 300v11M578.5 305.5h11" />
          </g>

          {WORKS.map((w, i) => {
            const c = centroid(w);
            const lit = i === active;
            const dim = active !== null && !lit;
            const sealed = Boolean(w.sealed);
            return (
              <g
                key={w.slug}
                className="cursor-pointer transition-opacity duration-500"
                style={{ opacity: dim ? 0.45 : 1 }}
                onMouseEnter={() => {
                  if (!touch) setActive(i);
                }}
                onClick={() => open(i)}
              >
                {/* a generous hit area around the constellation */}
                <circle cx={c.x} cy={c.y} r="120" fill="transparent" />
                {/* halo */}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="190"
                  fill={`url(#map-halo-${i})`}
                  className="transition-opacity duration-700"
                  style={{ opacity: lit ? (sealed ? 0.5 : 1) : 0 }}
                />
                {/* ghost lines, always */}
                <g stroke="rgba(242,237,224,0.1)" strokeWidth="1">
                  {w.edges.map(([a, b]) => (
                    <line key={`${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} />
                  ))}
                </g>
                {/* lit lines */}
                <g
                  stroke={w.tint}
                  strokeOpacity={sealed ? 0.22 : 0.6}
                  strokeWidth="1"
                  strokeLinecap="round"
                  className="transition-opacity duration-500"
                  style={{ opacity: lit ? 1 : 0 }}
                >
                  {w.edges.map(([a, b]) => (
                    <line key={`${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} />
                  ))}
                  {w.dashed?.map(([a, b]) => (
                    <line key={`d${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} strokeDasharray="2 5" strokeOpacity="0.3" />
                  ))}
                </g>
                {/* stars: brighter when lit */}
                <g fill="#F2EDE0">
                  {w.stars.map((s, k) => (
                    <circle
                      key={k}
                      cx={s.x}
                      cy={s.y}
                      r={lit ? s.r : Math.max(1.1, s.r * 0.7)}
                      className="transition-all duration-500"
                      style={{ opacity: lit ? (sealed ? 0.5 : 0.6 + s.r * 0.14) : 0.3 }}
                    />
                  ))}
                </g>
              </g>
            );
          })}

          {/* the orb */}
          <g ref={orbRef} opacity={0.5} style={{ pointerEvents: 'none' }}>
            <circle r="56" fill="url(#map-orb-glow)" />
            <circle r="5" fill="#CBB59A" fillOpacity="0.4" />
            <circle r="2.2" fill="#F2EDE0" fillOpacity="0.95" />
          </g>
        </svg>

        {/* names, HTML so the type stays crisp */}
        <div className="pointer-events-none absolute inset-0">
          {WORKS.map((w, i) => {
            const at = NAME_AT[w.slug] ?? { x: centroid(w).x, y: centroid(w).y + 60, align: 'start' as const };
            const lit = i === active;
            const dim = active !== null && !lit;
            return (
              <div
                key={w.slug}
                className="absolute flex flex-col whitespace-nowrap font-mono text-[9px] tracking-[0.22em] transition-opacity duration-500 sm:text-[10px]"
                style={{
                  left: `${(at.x / STAGE.w) * 100}%`,
                  top: `${(at.y / STAGE.h) * 100}%`,
                  transform: `translate(${at.align === 'end' ? '-100%' : '0'}, -100%)`,
                  alignItems: at.align === 'end' ? 'flex-end' : 'flex-start',
                  opacity: dim ? 0.4 : 1,
                }}
              >
                <span style={{ color: lit ? w.tint : 'rgba(156,151,138,0.6)' }}>{String(i + 1).padStart(2, '0')}</span>
                <span className={`font-serif text-base tracking-normal transition-colors duration-300 sm:text-lg ${lit ? 'text-ivory' : 'text-ivory/60'}`}>
                  {w.name}
                </span>
                <span className="text-warm-gray/60">{(w.sealed ? 'Sealed' : w.type).toUpperCase()}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── the index ────────────────────────────────────────────── */}
      <div className="lg:col-start-1 lg:row-start-2">
        <div className="flex items-baseline justify-between border-b border-ivory/15 pb-3 font-mono text-[9px] tracking-[0.26em] text-warm-gray/70 lg:pb-3.5 lg:text-[10px]">
          <span>NO.&nbsp;&nbsp;&nbsp;PROJECT</span>
          <span>
            TYPE<span className="hidden sm:inline">&nbsp;&nbsp;·&nbsp;&nbsp;YEAR</span>
          </span>
        </div>
        <ol className="m-0 list-none p-0">
          {WORKS.map((w, i) => {
            const lit = i === active;
            return (
              <li key={w.slug}>
                <Link
                  href={`/works/${w.slug}`}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  onMouseEnter={() => {
                    if (!touch) setActive(i);
                  }}
                  onFocus={() => {
                    if (!touch) setActive(i);
                  }}
                  className={[
                    'group flex items-baseline justify-between gap-4 border-b border-ivory/15 py-4 transition-colors duration-300 lg:gap-6 lg:py-6',
                    lit ? 'text-ivory' : active === null ? 'text-ivory/80' : 'text-ivory/40',
                  ].join(' ')}
                >
                  <span className="flex min-w-0 items-baseline gap-3.5 lg:gap-5">
                    <span
                      className="font-mono text-[10px] tracking-[0.22em] transition-colors duration-300 lg:text-[11px]"
                      style={{ color: lit ? w.tint : undefined }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="relative inline-block truncate font-serif text-[1.75rem] leading-none tracking-[-0.01em] sm:text-[2rem] lg:text-[clamp(2.25rem,3.6vw,3.25rem)]">
                      {w.name}
                      <span
                        aria-hidden="true"
                        className={[
                          'absolute -bottom-1.5 left-0 h-px w-full origin-left transition-transform duration-500 ease-out lg:-bottom-2',
                          lit ? 'scale-x-100' : 'scale-x-0',
                        ].join(' ')}
                        style={{ background: w.tint, opacity: 0.6 }}
                      />
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 whitespace-nowrap font-mono text-[9px] tracking-[0.2em] lg:gap-1.5 lg:text-[10px]">
                    <span className={lit ? 'text-ivory/70' : 'text-warm-gray/60'}>
                      {(w.sealed ? 'Under NDA' : w.type).toUpperCase()}
                    </span>
                    <span className={`hidden sm:inline ${lit ? 'text-warm-gray/60' : 'text-warm-gray/45'}`}>
                      {w.year.toUpperCase()}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <div className="mt-5 flex items-center gap-3.5 font-mono text-[9px] tracking-[0.24em] text-warm-gray/60 lg:mt-6 lg:text-[10px]">
          <span className="h-px w-6 bg-warm-gray/40" aria-hidden="true" />
          {touch ? 'TAP A CONSTELLATION OR A ROW TO OPEN' : 'HOVER TO LIGHT  ·  SELECT TO OPEN'}
        </div>
      </div>
    </div>
  );
}
