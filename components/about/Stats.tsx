'use client';

import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsapSetup';

const STATS = [
  { value: 2, suffix: '+', label: 'Years Building' },
  { value: 10, suffix: '+', label: 'Projects Shipped' },
  { value: 5, suffix: '+', label: 'Happy Clients' },
  { value: 100, suffix: '%', label: 'Hands-On' },
];

export default function Stats() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const numberEls = sectionRef.current?.querySelectorAll<HTMLElement>(
      '[data-stat-value]'
    );

    if (!numberEls) return;

    if (prefersReducedMotion) {
      numberEls.forEach((el) => {
        const target = Number(el.dataset.statValue);
        const suffix = el.dataset.statSuffix ?? '';
        el.textContent = `${target}${suffix}`;
      });
      return;
    }

    const ctx = gsap.context(() => {
      numberEls.forEach((el) => {
        const target = Number(el.dataset.statValue);
        const suffix = el.dataset.statSuffix ?? '';
        const counter = { value: 0 };

        gsap.to(counter, {
          value: target,
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = `${Math.round(counter.value)}${suffix}`;
          },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="w-full border-t border-ink/10 bg-cream px-6 py-16 text-ink sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-ink-muted">
              05 / 04
            </p>
            <h2 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              By the numbers
            </h2>
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            Still growing. Still building.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <p className="font-serif text-4xl text-ink sm:text-5xl">
                <span
                  data-stat-value={stat.value}
                  data-stat-suffix={stat.suffix}
                >
                  0{stat.suffix}
                </span>
              </p>
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-ink-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-10 max-w-md text-sm leading-relaxed text-ink-muted">
          Numbers tell part of the story. The real value is in the people,
          problems and ideas behind each project.
        </p>
      </div>
    </section>
  );
}