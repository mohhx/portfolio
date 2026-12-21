'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsapSetup';
import { CONTACT } from '@/lib/contact';
import RoomLabel from '@/components/RoomLabel';
import { useLocalTime } from '@/hooks/useLocalTime';

/**
 * 04 / 04 — Contact. The last room, and the end of the homepage.
 *
 * The email address is the object of the room: set huge in the serif,
 * a hairline under it, the orb come to rest at its end like a cursor
 * that has stopped. Click (or tap) copies it and says so for a moment;
 * the small ↗ opens mail, and on a phone a long-press on the address
 * does too, since it is a real mailto link. One serif line above it.
 * Socials as a quiet mono row; the hero's clock and location return.
 *
 * Then the ending: a hairline footer closes the journey. The sky itself
 * quietens as you arrive — ParticleField listens for the section change.
 *
 * `standalone` renders it as the /contact page: same room, no section
 * attributes, min-height instead of the homepage slide recipe.
 */
const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';
const COPIED_MS = 1600;

export default function Contact({ standalone = false }: { standalone?: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const orbRef = useRef<HTMLSpanElement | null>(null);
  const time = useLocalTime();
  const [copied, setCopied] = useState(false);
  const [touch, setTouch] = useState(false);
  const copiedTimer = useRef<number | null>(null);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  // reveal: line, then the address, then the orb slides along the
  // hairline to its resting place, then the rest settles in
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        gsap.set('[data-contact-fade]', { opacity: 1, x: 0, y: 0 });
        gsap.set(orbRef.current, { opacity: 1, xPercent: 0 });
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: standalone
          ? undefined
          : { trigger: sectionRef.current, start: 'top 70%', once: true },
      });
      tl.fromTo(
        '[data-contact-fade="line"]',
        { opacity: 0, x: 40 },
        { opacity: 1, x: 0, duration: 0.7 },
        0
      )
        .fromTo(
          '[data-contact-fade="address"]',
          { opacity: 0, x: 60, clipPath: 'inset(0 100% 0 0)' },
          { opacity: 1, x: 0, clipPath: 'inset(0 0% 0 0)', duration: 1.1 },
          0.15
        )
        .fromTo(
          orbRef.current,
          { opacity: 0, xPercent: -900 },
          { opacity: 1, xPercent: 0, duration: 1.2, ease: 'power3.inOut' },
          0.4
        )
        .fromTo(
          '[data-contact-fade="hint"]',
          { opacity: 0 },
          { opacity: 1, duration: 0.5 },
          1.3
        )
        .fromTo(
          '[data-contact-fade="row"]',
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 },
          1.0
        )
        .fromTo(
          '[data-contact-fade="foot"]',
          { opacity: 0 },
          { opacity: 1, duration: 0.8 },
          1.5
        );
    }, sectionRef);

    return () => {
      ctx.revert();
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    };
  }, [standalone]);

  const copy = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    // a click copies; the mailto stays reachable via the ↗ (and, on a
    // phone, a long-press on the address itself)
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // clipboard refused (insecure context, permissions): fall through to mail
      window.location.href = `mailto:${CONTACT.email}`;
    }
  };

  const backToTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [user, domain] = CONTACT.email.split('@');
  const Tag = standalone ? 'main' : 'section';

  return (
    <Tag
      ref={sectionRef as React.RefObject<HTMLElement>}
      {...(standalone ? {} : { 'data-section': '04', 'data-title': 'Contact' })}
      className={[
        'relative flex w-full flex-col overflow-hidden bg-transparent text-ivory',
        standalone
          ? 'min-h-screen bg-bg pb-6 pt-32 sm:pt-36 lg:pb-9'
          : 'h-[100svh] pb-6 pt-32 sm:pt-36 lg:h-auto lg:min-h-screen lg:pb-9',
        GRID_PADDING,
      ].join(' ')}
    >
      {standalone && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-20 h-32 bg-gradient-to-b from-bg via-bg/85 to-transparent sm:h-36"
          />
          <RoomLabel number="04" title="Contact" tone="light" />
        </>
      )}

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col">
        {/* ── the room ───────────────────────────────────────────────── */}
        <div className="flex min-h-0 flex-1 flex-col justify-center lg:justify-center">
          <p
            data-contact-fade="line"
            className="max-w-3xl font-serif text-[1.5rem] leading-[1.28] text-ivory/80 opacity-0 sm:text-[1.75rem] lg:text-[2.125rem] lg:leading-[1.25]"
          >
            {CONTACT.closing[0]}{' '}
            <em className="text-accent">{CONTACT.closing[1]}</em>
          </p>

          {/* the address */}
          <div className="relative mt-8 w-full max-w-full lg:mt-11 lg:w-max">
           <div className="relative">
            <a
              href={`mailto:${CONTACT.email}`}
              onClick={copy}
              data-contact-fade="address"
              aria-label={`${CONTACT.email} — click to copy`}
              className="group relative block w-full opacity-0 lg:w-max"
            >
              {/* phone: breaks at the @; desktop: one line */}
              <span className="block font-serif text-[2.5rem] leading-[1] tracking-[-0.02em] text-ivory sm:text-[3.25rem] lg:hidden">
                {user}
              </span>
              <span className="block font-serif text-[2.5rem] leading-[1] tracking-[-0.02em] text-ivory/60 sm:text-[3.25rem] lg:hidden">
                @{domain}
              </span>
              {/* sized so a 26-character address holds one line inside max-w-6xl */}
              <span className="hidden whitespace-nowrap font-serif text-[clamp(3rem,4.6vw,5.5rem)] leading-[0.95] tracking-[-0.02em] text-ivory lg:block">
                {CONTACT.email}
              </span>
              <span
                aria-hidden="true"
                className="mt-3.5 block h-px w-full bg-ivory/40 transition-colors duration-300 group-hover:bg-accent/70 lg:mt-[18px]"
              />
            </a>

            {/* the orb, resting at the end of the address */}
            <span
              ref={orbRef}
              aria-hidden="true"
              className="contact-orb pointer-events-none absolute bottom-0 right-0 opacity-0 lg:-right-[52px] lg:bottom-auto lg:top-[40px]"
            >
              <span className="absolute left-1/2 top-1/2 h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 rounded-full lg:h-[112px] lg:w-[112px]" style={{ background: 'radial-gradient(circle, rgba(203,181,154,0.26) 0%, rgba(203,181,154,0.07) 40%, rgba(203,181,154,0) 70%)' }} />
              <span className="absolute left-1/2 top-1/2 h-[10px] w-[10px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/40" />
              <span className="absolute left-1/2 top-1/2 h-[4.4px] w-[4.4px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory/95" />
            </span>
           </div>

            {/* hint / copied state + the mail link */}
            <div
              data-contact-fade="hint"
              className="mt-2.5 flex items-center justify-between gap-4 font-mono text-[9px] tracking-[0.24em] text-warm-gray/60 opacity-0 lg:absolute lg:-top-7 lg:right-0 lg:mt-0 lg:justify-end lg:text-[10px]"
              aria-live="polite"
            >
              <span className={copied ? 'text-accent' : undefined}>
                {copied ? 'COPIED' : touch ? 'TAP TO COPY' : 'CLICK TO COPY'}
              </span>
              <a
                href={`mailto:${CONTACT.email}`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-warm-gray/60 transition-colors hover:text-ivory"
              >
                OPEN MAIL <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* socials + station */}
          <div className="mt-9 flex flex-col gap-6 lg:mt-[72px] lg:flex-row lg:items-end lg:justify-between">
            <ul
              data-contact-fade="row"
              className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-3 p-0 font-mono text-[10px] tracking-[0.22em] text-ivory/70 opacity-0 lg:gap-x-7 lg:text-[11px]"
            >
              <li aria-hidden="true" className="hidden h-px w-6 bg-ivory/40 lg:block" />
              {CONTACT.socials.map((s, i) => (
                <li key={s.label} className="flex items-center gap-5 lg:gap-7">
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-ivory"
                    title={s.handle}
                  >
                    {s.label.toUpperCase()}
                  </a>
                  {i < CONTACT.socials.length - 1 && (
                    <span aria-hidden="true" className="hidden text-warm-gray/45 lg:inline">
                      ·
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <div
              data-contact-fade="row"
              className="flex flex-col gap-1.5 font-mono text-[10px] tracking-[0.22em] text-warm-gray opacity-0 lg:items-end lg:text-[11px]"
            >
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-ivory/70" aria-hidden="true" />
                <span>
                  {CONTACT.station.zone} — {time}
                </span>
              </div>
              <span className="text-warm-gray/60">
                {CONTACT.station.city.toUpperCase()} — {CONTACT.station.offset}
              </span>
            </div>
          </div>
        </div>

        {/* ── the ending ─────────────────────────────────────────────── */}
        <div
          data-contact-fade="foot"
          className="mt-8 flex shrink-0 items-center justify-between gap-4 border-t border-ivory/10 pt-3.5 font-mono text-[9px] tracking-[0.22em] text-warm-gray/60 opacity-0 lg:mt-12 lg:pt-[18px] lg:text-[10px]"
        >
          <span className="font-serif text-sm tracking-[0.04em] text-ivory/60 lg:text-base">
            {CONTACT.footer.wordmark}
          </span>
          <span className="hidden sm:inline">
            {CONTACT.footer.line.toUpperCase()}&nbsp;&nbsp;·&nbsp;&nbsp;© {new Date().getFullYear()}
          </span>
          <span className="sm:hidden">© {new Date().getFullYear()}</span>
          {standalone ? (
            <a href="/" className="inline-flex items-center gap-2 transition-colors hover:text-ivory">
              HOME <span aria-hidden="true">↗</span>
            </a>
          ) : (
            <a
              href="#top"
              onClick={backToTop}
              className="inline-flex items-center gap-2 transition-colors hover:text-ivory"
            >
              BACK TO 01 <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      <style jsx>{`
        .contact-orb {
          animation: contactBreathe 5.5s ease-in-out infinite;
        }
        @keyframes contactBreathe {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.12);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .contact-orb {
            animation: none;
          }
        }
      `}</style>
    </Tag>
  );
}
