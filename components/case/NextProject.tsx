import Link from 'next/link';
import { DeviceFrame } from '@/components/works/DeviceFrame';
import ScreenPlaceholder from '@/components/works/ScreenPlaceholder';
import type { Work } from '@/lib/works';

/**
 * The foot of a case study: the following project's name, and its device
 * rising from below the fold, tilted, cut by the section's edge.
 */
export default function NextProject({ next, number, total }: { next: Work; number: string; total: number }) {
  const phone = next.device === 'phone';
  return (
    <Link
      href={`/works/${next.slug}`}
      className="group relative mt-24 block h-[420px] overflow-hidden border-t border-ivory/15 lg:mt-32 lg:h-[540px]"
    >
      <span className="absolute left-0 top-10 flex flex-col gap-5 lg:top-16">
        <span className="font-mono text-xs tracking-[0.14em] text-warm-gray">
          NEXT · {number} / {String(total).padStart(2, '0')}
        </span>
        <span className="font-serif text-[clamp(2.25rem,5vw,4rem)] font-light leading-none tracking-[-0.02em] text-ivory/80 transition-colors duration-300 group-hover:text-ivory">
          {next.name} <span aria-hidden="true">↗</span>
        </span>
        <span className="font-mono text-xs tracking-[0.14em] text-warm-gray">
          {next.sealed ? 'SEALED UNTIL LAUNCH' : 'KEEP SCROLLING'}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`absolute -rotate-3 transition-transform duration-500 ease-out group-hover:-translate-y-3 ${
          phone
            ? 'left-[58%] top-[52%] w-[200px] lg:left-[62%] lg:top-[46%] lg:w-[260px]'
            : 'left-[34%] top-[58%] w-[420px] lg:left-[44%] lg:top-[48%] lg:w-[760px]'
        }`}
      >
        <DeviceFrame device={next.device} tint={next.tint} url={next.sealed ? undefined : next.url}>
          <ScreenPlaceholder work={next} />
        </DeviceFrame>
      </span>
    </Link>
  );
}
