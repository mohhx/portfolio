'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import gsap from 'gsap';
import { CONTACT } from '@/lib/contact';
import { useLocalTime } from '@/hooks/useLocalTime';
import type { SectionTravelDetail } from './SectionIndicator';

/**
 * MENU — the site map, fixed top-right on every page from the first
 * frame. (The section indicator, top-left, is the in-page jump; this is
 * the rest of the site.)
 *
 * The plate is the works index in miniature: a hairline box with corner
 * ticks, the wordmark, then the four rooms — number · serif name · a
 * small label. The name travels to the room (on the homepage a smooth
 * scroll with one sky hop, via `section:travel`; elsewhere a link to
 * `/#02`). The small label opens the room's deeper page: INDEX ↗ /works,
 * ABOUT ↗ /about, PAGE ↗ /contact. The foot carries the clock and the
 * station, so the pages without a hero still have them.
 *
 * On the hero the trigger shares the top row with the clock (Hero leaves
 * room for it). Closes on outside click, Escape and route change.
 */
const ROOMS = [
  { id: '01', name: 'Intro', label: 'Top', href: '/' },
  { id: '02', name: 'Selected Works', label: 'Index', href: '/works' },
  { id: '03', name: 'My Journey', label: 'About', href: '/about' },
  { id: '04', name: 'Contact', label: 'Page', href: '/contact' },
] as const;

type RoomId = (typeof ROOMS)[number]['id'];

// the two palettes the chrome can wear: ivory on the sky, ink on cream
const IVORY = {
  trigger: 'bg-bg/70 border-ivory/20 text-ivory/80 hover:border-ivory/40 hover:text-ivory',
  triggerOpen: 'bg-bg/70 border-ivory/40 text-ivory',
  plus: 'text-ivory/50',
  plusOpen: 'text-ivory/70',
  plate: 'border-ivory/15 bg-bg/[0.92]',
  tick: 'bg-ivory/45',
  wordmark: 'text-ivory/85',
  muted: 'text-warm-gray/60',
  rule: 'border-ivory/15',
  rowRule: 'border-ivory/10',
  row: 'text-ivory/45 hover:text-ivory',
  rowCurrent: 'text-ivory',
  label: 'text-warm-gray/50 hover:text-ivory',
  labelCurrent: 'text-ivory/70 hover:text-ivory',
  dot: 'bg-ivory/60',
  number: 'text-accent',
  underline: 'bg-accent/60',
};
const INK = {
  trigger: 'bg-cream/70 border-ink/25 text-ink/80 hover:border-ink/50 hover:text-ink',
  triggerOpen: 'bg-cream/70 border-ink/50 text-ink',
  plus: 'text-ink/50',
  plusOpen: 'text-ink/70',
  plate: 'border-ink/15 bg-cream/[0.94]',
  tick: 'bg-ink/50',
  wordmark: 'text-ink/85',
  muted: 'text-ink-muted/70',
  rule: 'border-ink/15',
  rowRule: 'border-ink/10',
  row: 'text-ink/45 hover:text-ink',
  rowCurrent: 'text-ink',
  label: 'text-ink-muted/60 hover:text-ink',
  labelCurrent: 'text-ink/70 hover:text-ink',
  dot: 'bg-ink/60',
  number: 'text-umber',
  underline: 'bg-umber/60',
};

/** the room a deeper page belongs to */
function roomForPath(pathname: string): RoomId | null {
  if (pathname === '/') return null; // decided by scroll position instead
  if (pathname.startsWith('/works')) return '02';
  if (pathname.startsWith('/about')) return '03';
  if (pathname.startsWith('/contact')) return '04';
  return null;
}

/** the room under the viewport's midline — the indicator's own rule */
function roomInView(): RoomId | null {
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));
  if (!sections.length) return null;
  const line = window.innerHeight * 0.5;
  let current = sections[0];
  for (const s of sections) {
    if (s.getBoundingClientRect().top <= line) current = s;
  }
  return (current.dataset.section as RoomId) ?? null;
}

export default function FloatingNav() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<RoomId | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const onHome = pathname === '/';
  // the About page is the one cream room: the chrome goes to ink there
  const light = pathname.startsWith('/about');
  const t = light ? INK : IVORY;
  const time = useLocalTime();

  // close on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // which room are we in? read when the plate opens, not on every scroll
  useEffect(() => {
    if (!open) return;
    setCurrent(onHome ? roomInView() : roomForPath(pathname));
  }, [open, onHome, pathname]);

  // open / close
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const rows = panel.querySelectorAll<HTMLElement>('[data-nav-row]');
    gsap.killTweensOf([panel, rows]);

    if (open) {
      gsap.set(panel, { display: 'block', pointerEvents: 'auto' });
      if (prefersReducedMotion) {
        gsap.set(panel, { opacity: 1, y: 0 });
        gsap.set(rows, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        panel,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }
      );
      gsap.fromTo(
        rows,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, delay: 0.08, ease: 'power3.out' }
      );
    } else {
      gsap.to(panel, {
        opacity: 0,
        y: -6,
        duration: prefersReducedMotion ? 0 : 0.2,
        ease: 'power2.in',
        pointerEvents: 'none',
        onComplete: () => gsap.set(panel, { display: 'none' }),
      });
    }
  }, [open]);

  // close on outside click and on Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(t) &&
        triggerRef.current &&
        !triggerRef.current.contains(t)
      ) {
        setOpen(false);
      }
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

  // the name: travel within the homepage; from elsewhere, a link to /#NN
  const travel = (e: React.MouseEvent<HTMLAnchorElement>, id: RoomId) => {
    if (!onHome) return; // let the link navigate
    e.preventDefault();
    setOpen(false);
    window.dispatchEvent(
      new CustomEvent<SectionTravelDetail>('section:travel', { detail: { to: id } })
    );
  };

  return (
    <>
      {/* trigger: vertically centred on the top row's text line (the
          indicator's and the hero clock's), so the three share a baseline */}
      <div
        ref={triggerRef}
        className="fixed right-6 top-[15px] z-50 sm:right-10 sm:top-[31px] lg:right-16"
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls="site-menu"
          className={[
            'group flex items-center gap-2.5 rounded-full border px-4 py-2 font-mono text-xs tracking-[0.2em] backdrop-blur-sm transition-colors duration-300',
            open ? t.triggerOpen : t.trigger,
          ].join(' ')}
        >
          MENU
          <span
            aria-hidden="true"
            className={[
              'inline-block text-[13px] leading-none transition-transform duration-300',
              open ? `rotate-45 ${t.plusOpen}` : `${t.plus} group-hover:rotate-90`,
            ].join(' ')}
          >
            +
          </span>
        </button>
      </div>

      {/* the plate */}
      <div
        ref={panelRef}
        id="site-menu"
        role="dialog"
        aria-label="Site navigation"
        className={`pointer-events-none fixed left-6 right-6 top-[68px] z-50 hidden border px-[22px] pb-[18px] pt-5 font-mono opacity-0 backdrop-blur-md sm:left-auto sm:right-10 sm:top-24 sm:w-[372px] sm:px-[26px] sm:pb-5 sm:pt-[22px] lg:right-16 ${t.plate} ${light ? 'shadow-[0_40px_80px_-30px_rgba(26,26,24,0.35)]' : 'shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]'}`}
      >
        {/* corner ticks, like the stage's crosshairs */}
        <span aria-hidden="true" className={`absolute -left-px -top-px h-[7px] w-px ${t.tick}`} />
        <span aria-hidden="true" className={`absolute -left-px -top-px h-px w-[7px] ${t.tick}`} />
        <span aria-hidden="true" className={`absolute -right-px -top-px h-[7px] w-px ${t.tick}`} />
        <span aria-hidden="true" className={`absolute -right-px -top-px h-px w-[7px] ${t.tick}`} />

        <div className="flex items-baseline justify-between">
          <span className={`font-serif text-[17px] tracking-[0.04em] sm:text-lg ${t.wordmark}`}>
            {CONTACT.footer.wordmark}
          </span>
          <span className={`text-[9px] tracking-[0.24em] ${t.muted}`}>
            <span className="hidden sm:inline">ONE EXPERIENCE&nbsp;&nbsp;·&nbsp;&nbsp;</span>FOUR ROOMS
          </span>
        </div>

        <ul className={`m-0 mt-4 list-none border-t p-0 ${t.rule}`}>
          {ROOMS.map((r) => {
            const isCurrent = r.id === current;
            const roomHref = r.id === '01' ? '/' : `/#${r.id}`;
            return (
              <li
                key={r.id}
                data-nav-row
                className={[
                  'flex items-baseline justify-between gap-4 border-b py-[14px] transition-colors duration-200',
                  t.rowRule,
                  isCurrent ? t.rowCurrent : t.row,
                ].join(' ')}
              >
                <Link
                  href={roomHref}
                  onClick={(e) => travel(e, r.id)}
                  aria-current={isCurrent ? 'true' : undefined}
                  className="group flex items-baseline gap-3.5 sm:gap-4"
                >
                  <span className={`text-[10px] tracking-[0.22em] ${isCurrent ? t.number : ''}`}>
                    {r.id}
                  </span>
                  <span className="relative font-serif text-[25px] leading-none tracking-[-0.01em] sm:text-[26px]">
                    {r.name}
                    <span
                      aria-hidden="true"
                      className={[
                        `absolute -bottom-1.5 left-0 h-px w-full origin-left transition-transform duration-500 ease-out ${t.underline}`,
                        isCurrent ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      ].join(' ')}
                    />
                  </span>
                </Link>
                {r.id === '01' ? (
                  <Link
                    href={roomHref}
                    onClick={(e) => travel(e, r.id)}
                    className={`whitespace-nowrap text-[9px] tracking-[0.24em] transition-colors ${t.label}`}
                  >
                    {r.label.toUpperCase()}
                  </Link>
                ) : (
                  <Link
                    href={r.href}
                    className={[
                      'whitespace-nowrap text-[9px] tracking-[0.24em] transition-colors',
                      isCurrent ? t.labelCurrent : t.label,
                    ].join(' ')}
                  >
                    {r.label.toUpperCase()} <span aria-hidden="true">↗</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>

        <div className={`mt-4 flex items-center justify-between text-[9px] tracking-[0.22em] ${t.muted}`}>
          <span className="flex items-center gap-2">
            <span className={`h-[5px] w-[5px] rounded-full ${t.dot}`} aria-hidden="true" />
            {CONTACT.station.zone} — {time}
          </span>
          <span className="hidden sm:inline">{CONTACT.station.city.toUpperCase()}</span>
          <span className="sm:hidden">{CONTACT.station.city.split(',')[0].toUpperCase()}</span>
        </div>
      </div>
    </>
  );
}
