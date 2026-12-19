'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from '@/lib/gsapSetup';
import { WORKS, STAGE, anchorStar, type Work, type Device } from '@/lib/works';
import ConstellationMark from './works/ConstellationMark';
import { DeviceFrame } from './works/DeviceFrame';
import ScreenPlaceholder from './works/ScreenPlaceholder';

/**
 * 02 / 04 — Selected Works. Index + constellations.
 *
 * Left: a ledger of the four projects. Right: the sky is the stage. One
 * project is always charted — its stars join up in the project's tint,
 * the orb rests on its brightest star, and blueprint callouts name what
 * it is, the role and the stack. Hover (or focus) another row and the
 * old constellation fades back to a ghost, the new one draws itself in
 * line by line, and the orb travels across with a short tail. Click
 * opens /works/<slug>. On touch the first tap charts, the second opens.
 *
 * Sits on the shared sky (transparent background). Below lg it is a
 * one-viewport slide: compact stage on top, index beneath.
 */
const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';

// The device is the subject, the constellation the setting: the charted
// constellation's lines drop to this opacity once a frame sits over them.
// A sealed project's constellation stays unlit — drawn, but barely.
const ACTIVE_LINE_OPACITY = 0.32;
const SEALED_LINE_OPACITY = 0.14;
const SEALED_STAR_SCALE = 0.55;

// Where each frame sits in the stage (percent of stage width/top) and
// how it leans toward the viewer. The phone stands right of centre so
// the constellation stays readable beside it; the window is wide, so it
// takes the middle band and the constellation shows above and below.
const DEVICE_LAYOUT: Record<
  Device,
  { left: string; top: string; width: string; rotY: number; rotX: number }
> = {
  phone: { left: '57%', top: '7%', width: '40.5%', rotY: -9, rotX: 2 },
  browser: { left: '10%', top: '17%', width: '88%', rotY: -6, rotX: 2 },
};

// Callouts hang off the device rather than off stars: down the phone's
// left edge, along the window's top edge.
const CALLOUT_SLOTS: Record<
  Device,
  { left: string; top: string; align: 'start' | 'end'; tick: 'right' | 'down' }[]
> = {
  phone: [
    { left: '51%', top: '14%', align: 'end', tick: 'right' },
    { left: '51%', top: '45%', align: 'end', tick: 'right' },
    { left: '51%', top: '72%', align: 'end', tick: 'right' },
  ],
  browser: [
    { left: '12%', top: '7%', align: 'start', tick: 'down' },
    { left: '50%', top: '7%', align: 'start', tick: 'down' },
    { left: '80%', top: '7%', align: 'start', tick: 'down' },
  ],
};

const centroid = (w: Work) => {
  const n = w.stars.length;
  return {
    x: w.stars.reduce((s, p) => s + p.x, 0) / n,
    y: w.stars.reduce((s, p) => s + p.y, 0) / n,
  };
};

export default function SelectedWorks() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<SVGSVGElement | null>(null);
  const orbRef = useRef<SVGGElement | null>(null);
  const tailRefs = useRef<(SVGCircleElement | null)[]>([]);
  const calloutsRef = useRef<HTMLDivElement | null>(null);
  const devicesRef = useRef<HTMLDivElement | null>(null);
  const mobileStageRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(0);

  const [active, setActive] = useState(0);
  const [touch, setTouch] = useState(false);
  const reducedRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    reducedRef.current = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
  }, []);

  // ── chart a project: fade the others to ghosts, draw this one in, move the orb
  const chart = (next: number, immediate: boolean) => {
    const instant = immediate || reducedRef.current;
    const work = WORKS[next];
    const anchor = anchorStar(work);

    // the phone stage is its own element; the desktop stage only exists
    // from lg up (display:none below), and SVG geometry calls throw on a
    // non-rendered element — so everything stage-side is skipped there
    if (mobileStageRef.current) {
      gsap.fromTo(
        mobileStageRef.current,
        { opacity: 0, x: 24 },
        { opacity: 1, x: 0, duration: instant ? 0 : 0.45, ease: 'power3.out' }
      );
    }

    const svg = stageRef.current;
    if (!svg || svg.getClientRects().length === 0) return;

    svg.querySelectorAll<SVGGElement>('[data-active-layer]').forEach((g) => {
      const i = Number(g.dataset.activeLayer);
      if (i !== next) gsap.to(g, { opacity: 0, duration: instant ? 0 : 0.35 });
    });

    const layer = svg.querySelector<SVGGElement>(
      `[data-active-layer="${next}"]`
    );
    if (layer) {
      gsap.set(layer, { opacity: 1 });
      const lines = Array.from(layer.querySelectorAll<SVGLineElement>('[data-draw]'));
      lines.forEach((l) => {
        const len = l.getTotalLength();
        gsap.set(l, {
          strokeDasharray: len,
          strokeDashoffset: instant ? 0 : len,
        });
      });
      if (!instant) {
        gsap.to(lines, {
          strokeDashoffset: 0,
          duration: 0.4,
          ease: 'power2.out',
          stagger: 0.05,
        });
      }
      const stars = layer.querySelectorAll('[data-star]');
      const halo = layer.querySelector('[data-halo]');
      if (instant) {
        gsap.set(stars, { opacity: 1, scale: 1 });
        gsap.set(halo, { opacity: 1 });
      } else {
        gsap.fromTo(
          stars,
          { opacity: 0.2, scale: 0.5, transformOrigin: '50% 50%' },
          { opacity: 1, scale: 1, duration: 0.45, stagger: 0.04, ease: 'power3.out' }
        );
        gsap.fromTo(halo, { opacity: 0 }, { opacity: 1, duration: 0.7 });
      }
    }

    // the device: outgoing slides off left, incoming arrives from the right
    devicesRef.current
      ?.querySelectorAll<HTMLElement>('[data-device-layer]')
      .forEach((layer) => {
        const i = Number(layer.dataset.deviceLayer);
        const tilt = layer.querySelector<HTMLElement>('[data-device-tilt]');
        if (i === next) {
          gsap.set(layer, { display: 'block' });
          if (tilt) {
            const base = DEVICE_LAYOUT[WORKS[i].device];
            gsap.set(tilt, {
              transformPerspective: 1400,
              rotationY: base.rotY,
              rotationX: base.rotX,
            });
          }
          gsap.fromTo(
            layer,
            { opacity: 0, x: instant ? 0 : 48, scale: instant ? 1 : 0.98 },
            { opacity: 1, x: 0, scale: 1, duration: instant ? 0 : 0.6, ease: 'power3.out', delay: instant ? 0 : 0.05 }
          );
        } else {
          gsap.to(layer, {
            opacity: 0,
            x: instant ? 0 : -28,
            duration: instant ? 0 : 0.3,
            ease: 'power2.in',
            onComplete: () => gsap.set(layer, { display: 'none', x: 0 }),
          });
        }
      });

    // the orb, and its tail lagging behind
    const dur = instant ? 0 : 0.7;
    gsap.to(orbRef.current, { x: anchor.x, y: anchor.y, duration: dur, ease: 'power3.inOut' });
    tailRefs.current.forEach((t, k) => {
      if (t)
        gsap.to(t, {
          x: anchor.x,
          y: anchor.y,
          duration: instant ? 0 : dur + (k + 1) * 0.09,
          ease: 'power3.inOut',
        });
    });

    // callouts (HTML overlay) and the summary
    const overlay = calloutsRef.current;
    if (overlay) {
      overlay.querySelectorAll<HTMLElement>('[data-callouts]').forEach((el) => {
        const i = Number(el.dataset.callouts);
        if (i === next) {
          gsap.set(el, { display: 'block' });
          gsap.fromTo(
            el.children,
            { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: instant ? 0 : 0.4, stagger: instant ? 0 : 0.08, delay: instant ? 0 : 0.35 }
          );
        } else {
          gsap.to(el, { opacity: 0, duration: instant ? 0 : 0.2, onComplete: () => gsap.set(el, { display: 'none', opacity: 1 }) });
        }
      });
    }
    gsap.fromTo(
      '[data-works-summary]',
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: instant ? 0 : 0.45, delay: instant ? 0 : 0.2 }
    );
  };

  // ── reveal on scroll, then chart the first project
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (reducedRef.current) {
        gsap.set('[data-works-fade]', { opacity: 1, x: 0 });
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 70%',
          once: true,
        },
      });
      tl.fromTo(
        '[data-works-fade="row"]',
        { opacity: 0, x: 60 },
        { opacity: 1, x: 0, duration: 0.7, stagger: 0.08 },
        0
      )
        .fromTo(
          '[data-works-fade="stage"]',
          { opacity: 0, x: 80 },
          { opacity: 1, x: 0, duration: 1 },
          0.1
        )
        .fromTo(
          '[data-works-fade="foot"]',
          { opacity: 0 },
          { opacity: 1, duration: 0.5 },
          0.7
        );
    }, sectionRef);

    // place everything for the initial project without animation, then
    // let the reveal timeline above bring the stage in
    chart(0, true);
    mountedRef.current = true;

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mountedRef.current) return;
    activeRef.current = active;
    chart(active, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // cursor parallax on the charted device: a few degrees around its resting lean
  const handleStagePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touch || reducedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    const i = activeRef.current;
    const tilt = devicesRef.current?.querySelector<HTMLElement>(
      `[data-device-layer="${i}"] [data-device-tilt]`
    );
    if (!tilt) return;
    const base = DEVICE_LAYOUT[WORKS[i].device];
    gsap.to(tilt, {
      rotationY: base.rotY + relX * 7,
      rotationX: base.rotX - relY * 5,
      duration: 0.6,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const handleStageLeave = () => {
    const i = activeRef.current;
    const tilt = devicesRef.current?.querySelector<HTMLElement>(
      `[data-device-layer="${i}"] [data-device-tilt]`
    );
    if (!tilt) return;
    const base = DEVICE_LAYOUT[WORKS[i].device];
    gsap.to(tilt, { rotationY: base.rotY, rotationX: base.rotX, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
  };

  const work = WORKS[active];

  return (
    <section
      ref={sectionRef}
      data-section="02"
      data-title="Selected Works"
      className={`relative flex h-[100svh] w-full flex-col overflow-hidden bg-transparent pb-6 pt-32 text-ivory sm:pt-36 lg:h-auto lg:min-h-screen lg:flex-row lg:items-center lg:py-24 ${GRID_PADDING}`}
    >
      <div className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col lg:grid lg:h-auto lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
        {/* ── phone stage: the device over its constellation, sized to
            whatever height the index leaves (container-query units) ── */}
        <div className="relative mb-3 flex min-h-0 flex-1 flex-col lg:hidden">
          <div
            ref={mobileStageRef}
            key={work.slug}
            className="relative min-h-0 flex-1 [container-type:size]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-10%] rounded-full"
              style={{
                background: `radial-gradient(circle, ${work.tint}24 0%, ${work.tint}0a 45%, transparent 72%)`,
              }}
            />
            <ConstellationMark
              work={work}
              className={`absolute inset-0 h-full w-full ${work.sealed ? 'opacity-25' : 'opacity-50'}`}
              lineOpacity={0.4}
            />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{
                width:
                  work.device === 'phone'
                    ? 'min(100cqw, calc(100cqh * 250 / 540))'
                    : 'min(100cqw, calc(100cqh * 540 / 350))',
              }}
            >
              <div style={{ transform: 'perspective(1200px) rotateY(-8deg) rotateX(2deg)' }}>
                <DeviceFrame device={work.device} tint={work.tint} url={work.url}>
                  <ScreenPlaceholder work={work} />
                </DeviceFrame>
              </div>
            </div>
          </div>
          <div className="mt-2 flex shrink-0 gap-5 font-mono text-[9px] tracking-[0.22em] text-warm-gray/85">
            <span>
              <span className="text-warm-gray/50">01</span>&nbsp;&nbsp;
              {work.callouts[0].label.toUpperCase()}
            </span>
            <span>
              <span className="text-warm-gray/50">02</span>&nbsp;&nbsp;
              {work.role.toUpperCase()}
            </span>
          </div>
        </div>

        {/* ── the index ─────────────────────────────────────────────── */}
        <div className="flex shrink-0 flex-col lg:flex-none">
          <div className="flex items-baseline justify-between border-b border-ivory/15 pb-2.5 font-mono text-[9px] tracking-[0.26em] text-warm-gray/70 lg:pb-3.5 lg:text-[10px]">
            <span>NO.&nbsp;&nbsp;&nbsp;PROJECT</span>
            <span>
              TYPE<span className="hidden lg:inline">&nbsp;&nbsp;·&nbsp;&nbsp;YEAR</span>
            </span>
          </div>

          <ol className="m-0 list-none p-0">
            {WORKS.map((w, i) => {
              const isActive = i === active;
              return (
                <li key={w.slug} data-works-fade="row" className="opacity-0">
                  <Link
                    href={`/works/${w.slug}`}
                    onMouseEnter={() => {
                      if (!touch) setActive(i);
                    }}
                    onFocus={() => {
                      // keyboard focus charts; on touch a tap focuses the
                      // link too, which would make the first tap count as
                      // the second — so there the click handler owns it
                      if (!touch) setActive(i);
                    }}
                    onClick={(e) => {
                      // touch: first tap charts, second tap opens
                      if (touch && !isActive) {
                        e.preventDefault();
                        setActive(i);
                      }
                    }}
                    aria-current={isActive ? 'true' : undefined}
                    className={[
                      'group flex items-baseline justify-between gap-4 border-b border-ivory/15 py-3.5 transition-colors duration-300 sm:py-4 lg:gap-6 lg:py-6',
                      isActive ? 'text-ivory' : 'text-ivory/40 hover:text-ivory/70',
                    ].join(' ')}
                  >
                    <span className="flex min-w-0 items-baseline gap-3.5 lg:gap-5">
                      <span
                        className="font-mono text-[10px] tracking-[0.22em] transition-colors duration-300 lg:text-[11px]"
                        style={{ color: isActive ? w.tint : undefined }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="relative inline-block truncate font-serif text-[1.75rem] leading-none tracking-[-0.01em] sm:text-[2rem] lg:text-[clamp(2.25rem,3.9vw,3.5rem)]">
                        {w.name}
                        <span
                          aria-hidden="true"
                          className={[
                            'absolute -bottom-1.5 left-0 h-px w-full origin-left transition-transform duration-500 ease-out lg:-bottom-2',
                            isActive ? 'scale-x-100' : 'scale-x-0',
                          ].join(' ')}
                          style={{ background: w.tint, opacity: 0.6 }}
                        />
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 whitespace-nowrap font-mono text-[9px] tracking-[0.2em] lg:gap-1.5 lg:text-[10px]">
                      <span className={isActive ? 'text-ivory/70' : 'text-warm-gray/60'}>
                        {(w.sealed ? 'Under NDA' : w.type).toUpperCase()}
                      </span>
                      <span className={`hidden lg:inline ${isActive ? 'text-warm-gray/60' : 'text-warm-gray/45'}`}>
                        {w.year}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>

          <div
            data-works-fade="foot"
            className="mt-auto flex items-center justify-between gap-4 pt-5 opacity-0 lg:mt-6 lg:justify-start lg:gap-3.5 lg:pt-0"
          >
            <span className="hidden h-px w-6 bg-warm-gray/40 lg:block" aria-hidden="true" />
            <span className="min-w-0 truncate font-mono text-[8px] tracking-[0.22em] text-warm-gray/60 sm:text-[9px] lg:text-[10px] lg:tracking-[0.24em]">
              {touch ? 'TAP TO CHART  ·  TAP AGAIN TO OPEN' : 'HOVER TO CHART  ·  SELECT TO OPEN'}
            </span>
            <Link
              href={`/works/${work.slug}`}
              className="group inline-flex shrink-0 flex-col gap-1 whitespace-nowrap font-mono text-[10px] tracking-[0.2em] text-ivory lg:hidden"
            >
              <span className="inline-flex items-center gap-1.5">
                {work.sealed ? 'SEALED' : 'CASE STUDY'} <span aria-hidden="true">↗</span>
              </span>
              <span className="h-px w-full bg-ivory/40" />
            </Link>
          </div>
        </div>

        {/* ── desktop stage ────────────────────────────────────────── */}
        <div
          data-works-fade="stage"
          onPointerMove={handleStagePointer}
          onPointerLeave={handleStageLeave}
          className="relative hidden w-full max-w-[616px] justify-self-end opacity-0 lg:block"
          style={{ aspectRatio: `${STAGE.w} / ${STAGE.h}` }}
        >
          <svg
            ref={stageRef}
            viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
            preserveAspectRatio="xMidYMid meet"
            fill="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              {WORKS.map((w, i) => (
                <radialGradient key={w.slug} id={`works-halo-${i}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={w.tint} stopOpacity="0.14" />
                  <stop offset="55%" stopColor={w.tint} stopOpacity="0.04" />
                  <stop offset="100%" stopColor={w.tint} stopOpacity="0" />
                </radialGradient>
              ))}
              <radialGradient id="works-orb-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#CBB59A" stopOpacity="0.26" />
                <stop offset="40%" stopColor="#CBB59A" stopOpacity="0.07" />
                <stop offset="100%" stopColor="#CBB59A" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* crosshairs — the stage is a plate too */}
            <g stroke="rgba(242,237,224,0.45)" strokeWidth="1">
              <path d="M36 36v11M30.5 41.5h11" />
              <path d="M584 300v11M578.5 305.5h11" />
            </g>

            {/* ghosts: every constellation, faint, always there */}
            {WORKS.map((w) => (
              <g key={`ghost-${w.slug}`}>
                <g stroke="rgba(242,237,224,0.08)" strokeWidth="1">
                  {w.edges.map(([a, b]) => (
                    <line key={`${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} />
                  ))}
                </g>
                <g fill="rgba(242,237,224,0.22)">
                  {w.stars.map((s, k) => (
                    <circle key={k} cx={s.x} cy={s.y} r={Math.max(1.1, s.r * 0.6)} />
                  ))}
                </g>
              </g>
            ))}

            {/* active layers: one per project, only the charted one visible */}
            {WORKS.map((w, i) => {
              const c = centroid(w);
              const lit = !w.sealed;
              return (
                <g key={`active-${w.slug}`} data-active-layer={i} opacity={0}>
                  <circle data-halo cx={c.x} cy={c.y} r="190" fill={`url(#works-halo-${i})`} opacity={lit ? 1 : 0.6} />
                  <g stroke={w.tint} strokeOpacity={lit ? ACTIVE_LINE_OPACITY : SEALED_LINE_OPACITY} strokeWidth="1" strokeLinecap="round">
                    {w.edges.map(([a, b]) => (
                      <line data-draw key={`${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} />
                    ))}
                    {w.dashed?.map(([a, b]) => (
                      <line key={`d${a}-${b}`} x1={w.stars[a].x} y1={w.stars[a].y} x2={w.stars[b].x} y2={w.stars[b].y} strokeDasharray="2 5" strokeOpacity="0.2" />
                    ))}
                  </g>
                  <g fill="#F2EDE0">
                    {w.stars.map((s, k) => (
                      <circle data-star key={k} cx={s.x} cy={s.y} r={s.r} fillOpacity={(0.6 + s.r * 0.14) * (lit ? 1 : SEALED_STAR_SCALE)} />
                    ))}
                  </g>
                </g>
              );
            })}

            {/* the orb: tail first (so it sits under), then the light */}
            {[0, 1, 2, 3].map((k) => (
              <circle
                key={k}
                ref={(el) => {
                  tailRefs.current[k] = el;
                }}
                r={1.7 - k * 0.25}
                fill="#CBB59A"
                fillOpacity={0.45 - k * 0.1}
              />
            ))}
            <g ref={orbRef}>
              <circle r="56" fill="url(#works-orb-glow)" />
              <circle r="5" fill="#CBB59A" fillOpacity="0.4" />
              <circle r="2.2" fill="#F2EDE0" fillOpacity="0.95" />
            </g>
          </svg>

          {/* the work itself: one hairline device per project, only the
              charted one shown. Sits over the dimmed constellation. */}
          <div ref={devicesRef} className="pointer-events-none absolute inset-0">
            {WORKS.map((w, i) => {
              const layout = DEVICE_LAYOUT[w.device];
              return (
                <div
                  key={w.slug}
                  data-device-layer={i}
                  className="absolute"
                  style={{
                    left: layout.left,
                    top: layout.top,
                    width: layout.width,
                    display: i === 0 ? 'block' : 'none',
                  }}
                >
                  <div data-device-tilt className="w-full">
                    <DeviceFrame device={w.device} tint={w.tint} url={w.url}>
                      <ScreenPlaceholder work={w} />
                    </DeviceFrame>
                  </div>
                </div>
              );
            })}
          </div>

          {/* callouts: HTML so the type stays crisp; slots depend on the frame */}
          <div ref={calloutsRef} className="pointer-events-none absolute inset-0">
            {WORKS.map((w, i) => (
              <div key={w.slug} data-callouts={i} style={{ display: i === 0 ? 'block' : 'none' }}>
                {w.callouts.map((co, k) => {
                  const slot = CALLOUT_SLOTS[w.device][k];
                  return (
                    <div
                      key={co.number}
                      className="absolute flex flex-col whitespace-nowrap font-mono text-[10px] leading-[1.6] tracking-[0.22em] text-warm-gray/85"
                      style={{
                        left: slot.left,
                        top: slot.top,
                        transform: slot.align === 'end' ? 'translate(-100%, 0)' : undefined,
                        alignItems: slot.align === 'end' ? 'flex-end' : 'flex-start',
                        textAlign: slot.align === 'end' ? 'right' : 'left',
                      }}
                    >
                      <span>
                        {co.number} <span className="text-warm-gray/50">—</span>
                      </span>
                      <span className="text-ivory">{co.label.toUpperCase()}</span>
                      {/* tick toward the device */}
                      {slot.tick === 'right' ? (
                        <span aria-hidden="true" className="absolute left-full top-[0.9em] ml-2 h-px w-8 bg-ivory/20" />
                      ) : (
                        <span aria-hidden="true" className="absolute left-[0.4em] top-full mt-1.5 h-5 w-px bg-ivory/20" />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* summary + CTA for the charted project, bottom-left */}
          <div
            data-works-summary
            className="absolute bottom-0 left-0 flex w-[300px] flex-col items-start gap-4"
          >
            <p className="m-0 font-mono text-xs leading-[1.75] text-warm-gray">
              {work.sealed ? work.sealed.note : work.summary}
            </p>
            <Link
              href={`/works/${work.slug}`}
              className="group inline-flex flex-col gap-1.5 font-mono text-xs tracking-[0.2em] text-ivory"
            >
              <span className="inline-flex items-center gap-2">
                {work.sealed ? 'SEALED UNTIL LAUNCH' : 'VIEW CASE STUDY'}
                <span
                  aria-hidden="true"
                  className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                >
                  ↗
                </span>
              </span>
              <span className="h-px w-full origin-left scale-x-50 bg-ivory/40 transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
