'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Image from 'next/image';
import { gsap } from '@/lib/gsapSetup';
import type { ProcessStage } from '@/lib/works';

/**
 * The process, as a stack of cards.
 *
 * Without JS, on phones, and with reduced motion: the cards simply sit one
 * under another, fully readable. On desktop with motion allowed, the section
 * pins and each card rises over the one before it, leaving the earlier
 * cards peeking out behind (24px apart) — the state the comp shows.
 *
 * `fallback` is what the right-hand pane shows for a stage with no image
 * (the project's constellation, passed in from the server page).
 */
const CARD_H = 620;
const STEP = 24;

export default function ProcessStack({
  stages,
  tint,
  fallback,
}: {
  stages: ProcessStage[];
  tint: string;
  fallback: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);
  const n = stages.length;

  useEffect(() => {
    const wrap = wrapRef.current;
    const stack = stackRef.current;
    if (!wrap || !stack || n < 2) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-card]', stack);
      gsap.set(stack, { position: 'relative', height: CARD_H + STEP * (n - 1), overflow: 'hidden' });
      cards.forEach((c, i) =>
        gsap.set(c, { position: 'absolute', left: 0, right: 0, top: i * STEP, height: CARD_H, zIndex: i, transformOrigin: 'top center' }),
      );

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: 'top 8%',
          end: () => `+=${(n - 1) * window.innerHeight * 0.6}`,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
      cards.forEach((c, i) => {
        if (i === 0) return;
        gsap.set(c, { yPercent: 115 });
        tl.to(c, { yPercent: 0, ease: 'none', duration: 1 });
        tl.to(cards[i - 1], { scale: 0.97, opacity: 0.6, ease: 'none', duration: 1 }, '<');
      });
    });

    return () => mm.revert();
  }, [n]);

  return (
    <div ref={wrapRef}>
      <div ref={stackRef} className="flex flex-col gap-6">
        {stages.map((s, i) => (
          <article
            key={s.stage}
            data-card
            className="grid grid-cols-1 gap-8 rounded-[4px] border border-ivory/25 bg-bg p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14"
          >
            <div className="flex flex-col gap-6 lg:gap-7">
              <div className="font-mono text-xs tracking-[0.14em]" style={{ color: tint }}>
                {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
              </div>
              <h3 className="m-0 font-serif text-5xl font-light leading-none tracking-[-0.02em] text-ivory lg:text-[56px]">
                {s.stage}
              </h3>
              <p className="m-0 max-w-[440px] font-mono text-[13px] leading-[1.8] tracking-[0.03em] text-warm-gray">
                {s.copy}
              </p>
              <ol className="m-0 mt-auto flex list-none flex-wrap gap-x-5 gap-y-2 p-0 font-mono text-[11px] tracking-[0.14em] text-warm-gray">
                {stages.map((t, j) => (
                  <li key={t.stage} className={j === i ? 'text-ivory' : undefined} aria-current={j === i ? 'step' : undefined}>
                    {t.stage.toUpperCase()}
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-ivory/20 lg:aspect-auto">
              {s.image ? (
                <Image src={s.image} alt={`${s.stage}`} fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-10 opacity-70">{fallback}</div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
