'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { gsap } from '@/lib/gsapSetup';

export default function Bio() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-bio-fade]',
        { opacity: 0, y: prefersReducedMotion ? 0 : 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.08,
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="w-full bg-cream px-6 pb-20 pt-28 text-ink sm:px-10 sm:pt-36 lg:px-16"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-16 lg:grid-cols-2">
        <div>
          <div
            data-bio-fade
            className="flex items-center gap-3 font-mono text-xs tracking-widest text-ink-muted opacity-0"
          >
            <span>02</span>
            <span className="text-ink-muted/50">/</span>
            <span className="text-ink-muted/50">04</span>
          </div>

          <h1
            data-bio-fade
            className="mt-4 font-serif text-4xl leading-[1.1] text-ink opacity-0 sm:text-5xl lg:text-6xl"
          >
            Designing with intention,
            <br />
            building for real people.
          </h1>

          <p
            data-bio-fade
            className="mt-6 max-w-lg text-sm leading-relaxed text-ink-muted opacity-0 sm:text-base"
          >
            Computer science graduate. Over time, I found myself caring as
            much about how things looked as how they worked — so I picked
            up design alongside development. Now I handle both sides of a
            project: the interface and the build. Most of my work is in
            e-commerce — storefronts built for real markets, not just
            portfolio pieces.
            <br />
            <br />
            Design it, build it, ship it — that&rsquo;s the process.
          </p>

          <div
            data-bio-fade
            className="mt-6 flex items-center gap-3 font-mono text-xs tracking-widest text-ink-muted/70 opacity-0"
          >
            <span className="h-px w-8 bg-ink/20" />
            <span>DESIGN / CODE / IMPACT</span>
          </div>
        </div>

        <div
          data-bio-fade
          className="relative mx-auto aspect-[4/5] w-full max-w-sm opacity-0"
        >
          {/* Drop the formal painted portrait in at this path */}
          <Image
            src="/images/about-portrait.png"
            alt="Illustrated portrait of Moh"
            fill
            sizes="(max-width: 1024px) 320px, 420px"
            className="object-contain"
            priority={false}
          />
          <div className="absolute bottom-0 left-0 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <p className="font-medium text-ink">Moh</p>
            <p>Product Designer</p>
            <p>Frontend Developer</p>
          </div>
        </div>
      </div>
    </section>
  );
}