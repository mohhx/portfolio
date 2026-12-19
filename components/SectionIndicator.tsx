'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/**
 * Persistent section indicator, fixed top-left of the homepage:
 *
 *   03 / 04
 *   MY JOURNEY
 *   ——
 *
 * Sections register themselves with `data-section="03" data-title="My
 * Journey"` on their root element; the active one is whichever section's
 * top has crossed the vertical midpoint of the viewport. When it changes,
 * the number and the title roll vertically — old line up and out, new
 * line up and in — with the number leading the title by a beat.
 *
 * It is also the in-page jump. Hover it (tap on a phone, or focus and
 * press Enter) and the rooms unfold beneath the rule as a ladder:
 *
 *   01 — INTRO
 *   02 —— SELECTED WORKS      ← the current one, in ivory
 *   03 — MY JOURNEY
 *   04 — CONTACT
 *
 * Click a room and the page travels there in one smooth scroll with one
 * `section:change` at the end — the rooms passed on the way don't fire,
 * so the sky hops once. `section:travel {to}` on window does the same
 * (FloatingNav sends it); a `#02`-style hash on load lands there too.
 */
const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';
const TOTAL = '04';
const TRAVEL_TIMEOUT_MS = 1800;

/** Payload of the `section:change` window event fired on every change. */
export interface SectionChangeDetail {
  from: string | null;
  to: string;
  direction: 1 | -1;
}

/** Payload of the `section:travel` window event (a request to go somewhere). */
export interface SectionTravelDetail {
  to: string;
}

interface Room {
  id: string;
  title: string;
}

export default function SectionIndicator() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const numberRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLSpanElement | null>(null);
  const ladderRef = useRef<HTMLUListElement | null>(null);
  const activeRef = useRef<string | null>(null);
  const travellingRef = useRef<string | null>(null);
  const travelTimer = useRef<number | null>(null);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [touch, setTouch] = useState(false);
  const reducedRef = useRef(false);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const numberEl = numberRef.current;
    const titleEl = titleRef.current;
    if (!root || !numberEl || !titleEl) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-section]')
    );
    if (!sections.length) return;
    setRooms(
      sections.map((s) => ({
        id: s.dataset.section ?? '',
        title: s.dataset.title ?? '',
      }))
    );

    // entrance, timed with the hero's own top-row fade
    gsap.fromTo(
      root,
      { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
    );

    const roll = (el: HTMLElement, text: string, delay: number) => {
      gsap.killTweensOf(el);
      if (prefersReducedMotion) {
        gsap
          .timeline({ delay })
          .to(el, { opacity: 0, duration: 0.15 })
          .add(() => {
            el.textContent = text;
          })
          .to(el, { opacity: 1, duration: 0.25 });
        return;
      }
      gsap
        .timeline({ delay })
        .to(el, {
          yPercent: -110,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.in',
        })
        .add(() => {
          el.textContent = text;
        })
        .set(el, { yPercent: 110 })
        .to(el, {
          yPercent: 0,
          opacity: 1,
          duration: 0.5,
          ease: 'power3.out',
        });
    };

    const commit = (id: string, title: string) => {
      const first = activeRef.current === null;
      const previous = activeRef.current;
      activeRef.current = id;
      setActive(id);
      if (first) {
        numberEl.textContent = id;
        titleEl.textContent = title;
        return;
      }
      roll(numberEl, id, 0);
      roll(titleEl, title, 0.08);

      // tell the sky we've moved on (ParticleField listens and hops).
      // direction: +1 travelling forward through the sections, -1 back.
      const direction = previous !== null && id < previous ? -1 : 1;
      window.dispatchEvent(
        new CustomEvent<SectionChangeDetail>('section:change', {
          detail: { from: previous, to: id, direction },
        })
      );
    };

    const update = () => {
      const line = window.innerHeight * 0.5;
      let current = sections[0];
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= line) current = s;
      }
      const id = current.dataset.section ?? '';
      if (id === activeRef.current) return;
      // mid-travel: hold the rooms we pass through, land on the target only
      if (travellingRef.current !== null) {
        if (id !== travellingRef.current) return;
        travellingRef.current = null;
        if (travelTimer.current) window.clearTimeout(travelTimer.current);
      }
      commit(id, current.dataset.title ?? '');
    };

    const travel = (to: string, instant = false) => {
      const target = sections.find((s) => s.dataset.section === to);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY;
      const behavior = instant || prefersReducedMotion ? 'auto' : 'smooth';
      if (to === activeRef.current) {
        window.scrollTo({ top, behavior });
        return;
      }
      travellingRef.current = to;
      if (travelTimer.current) window.clearTimeout(travelTimer.current);
      // if the scroll never settles on the target (a short last room,
      // say), fall back to committing wherever we are
      travelTimer.current = window.setTimeout(() => {
        if (travellingRef.current === null) return;
        travellingRef.current = null;
        update();
      }, TRAVEL_TIMEOUT_MS);
      window.scrollTo({ top, behavior });
      // an instant jump fires its scroll event before the next frame
      requestAnimationFrame(update);
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    const onTravel = (e: Event) => {
      const detail = (e as CustomEvent<SectionTravelDetail>).detail;
      if (detail?.to) travel(detail.to);
    };
    const fromHash = (instant: boolean) => {
      const m = /^#(0[1-9])$/.exec(window.location.hash);
      if (m) travel(m[1], instant);
    };
    const onHash = () => fromHash(false);

    update();
    // landing from /#02 (a deeper page's menu): go there straight away
    fromHash(true);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('section:travel', onTravel);
    window.addEventListener('hashchange', onHash);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('section:travel', onTravel);
      window.removeEventListener('hashchange', onHash);
      if (travelTimer.current) window.clearTimeout(travelTimer.current);
      gsap.killTweensOf([root, numberEl, titleEl]);
    };
  }, []);

  // the ladder unfolds from the rule, 40 ms a rung; folds on close
  useEffect(() => {
    const ladder = ladderRef.current;
    if (!ladder) return;
    const rungs = Array.from(ladder.children);
    if (!rungs.length) return;
    gsap.killTweensOf(rungs);
    if (open) {
      gsap.set(ladder, { display: 'flex' });
      if (reducedRef.current) {
        gsap.set(rungs, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        rungs,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power3.out' }
      );
    } else {
      gsap.to(rungs, {
        opacity: 0,
        y: -4,
        duration: reducedRef.current ? 0 : 0.2,
        stagger: reducedRef.current ? 0 : 0.02,
        ease: 'power2.in',
        onComplete: () => gsap.set(ladder, { display: 'none' }),
      });
    }
  }, [open, rooms]);

  // close on outside tap / click and on Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    window.dispatchEvent(
      new CustomEvent<SectionTravelDetail>('section:travel', { detail: { to: id } })
    );
  };

  return (
    <>
      {/* scrim: a soft fade of the page background across the top band, so
          content scrolling under the fixed chrome (this indicator, the menu
          trigger) never sits on top of it. Taller on phones, where the
          headline arrives first. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-32 bg-gradient-to-b from-bg via-bg/85 to-transparent sm:h-36"
      />
      <div
        ref={rootRef}
        className={`pointer-events-none fixed left-0 top-6 z-30 opacity-0 sm:top-10 ${GRID_PADDING}`}
        onMouseEnter={() => {
          if (!touch) setOpen(true);
        }}
        onMouseLeave={() => {
          if (!touch) setOpen(false);
        }}
      >
        <div className="pointer-events-auto flex flex-col gap-2 font-mono text-xs tracking-widest text-warm-gray">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Rooms on this page"
            className="flex flex-col items-start gap-2 text-left"
          >
            <span className="flex items-center gap-2 overflow-hidden">
              <span ref={numberRef} className="inline-block text-ivory/80">
                01
              </span>
              <span className="text-warm-gray/50">/</span>
              <span className="text-warm-gray/50">{TOTAL}</span>
            </span>
            <span className="overflow-hidden">
              <span ref={titleRef} className="inline-block uppercase text-ivory/70">
                Intro
              </span>
            </span>
            <span className="h-px w-8 bg-ivory/30" aria-hidden="true" />
          </button>

          {/* the ladder */}
          <ul
            ref={ladderRef}
            className="m-0 -ml-2.5 mt-1 hidden list-none flex-col gap-[9px] bg-bg/80 px-2.5 py-2.5 text-[10px] tracking-[0.24em] backdrop-blur-sm"
          >
            {rooms.map((r) => {
              const isActive = r.id === active;
              return (
                <li key={r.id} className="opacity-0">
                  <button
                    type="button"
                    onClick={() => go(r.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={[
                      'group flex items-center gap-3 uppercase transition-colors duration-200',
                      isActive ? 'text-ivory' : 'text-warm-gray/70 hover:text-ivory',
                    ].join(' ')}
                  >
                    <span className={`w-[18px] ${isActive ? 'text-accent' : 'text-warm-gray/50'}`}>
                      {r.id}
                    </span>
                    <span
                      aria-hidden="true"
                      className={[
                        'block h-px transition-all duration-300 ease-out',
                        isActive
                          ? 'w-[22px] bg-accent/70'
                          : 'w-[10px] bg-ivory/20 group-hover:w-[22px] group-hover:bg-ivory/50',
                      ].join(' ')}
                    />
                    <span>{r.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </>
  );
}
