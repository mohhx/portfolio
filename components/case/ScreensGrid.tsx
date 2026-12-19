'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { gsap, ScrollTrigger } from '@/lib/gsapSetup';
import { BrowserFrame, PhoneFrame } from '@/components/works/DeviceFrame';
import type { Device } from '@/lib/works';

/**
 * The screens: phones three across (the middle one lifted), browsers two
 * across. Each frame resolves out of a soft blur as it enters — skipped
 * entirely with reduced motion, and the frames are visible without JS.
 */
export default function ScreensGrid({
  screens,
  device,
  name,
  tint,
  startAt = 2,
}: {
  screens: string[];
  device: Device;
  name: string;
  tint: string;
  /** the number shown in alt text for the first frame here */
  startAt?: number;
}) {
  const ref = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      const frames = gsap.utils.toArray<HTMLElement>('[data-frame]', root);
      gsap.set(frames, { opacity: 0, y: 36, filter: 'blur(14px)' });
      ScrollTrigger.batch(frames, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', stagger: 0.14, clearProps: 'filter' }),
      });
    }, root);
    return () => ctx.revert();
  }, [screens]);

  const phone = device === 'phone';
  const lift = phone && screens.length === 3;

  return (
    <ul
      ref={ref}
      className={`m-0 grid list-none gap-10 p-0 ${
        phone ? 'grid-cols-1 items-end sm:grid-cols-3 lg:gap-16' : 'grid-cols-1 gap-8 sm:grid-cols-2'
      }`}
    >
      {screens.map((src, i) => (
        <li
          key={src}
          data-frame
          className={`${phone ? 'mx-auto w-[min(100%,260px)] sm:w-full' : ''} ${lift && i === 1 ? 'sm:mb-12' : ''}`}
        >
          {phone ? (
            <PhoneFrame tint={tint}>
              <Image src={src} alt={`${name} — screen ${i + startAt}`} fill sizes="(min-width: 640px) 30vw, 260px" className="object-cover object-top" />
            </PhoneFrame>
          ) : (
            <BrowserFrame tint={tint}>
              <Image src={src} alt={`${name} — screen ${i + startAt}`} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
            </BrowserFrame>
          )}
        </li>
      ))}
    </ul>
  );
}
