import type { CSSProperties, ReactNode } from 'react';
import type { Device } from '@/lib/works';

/**
 * Hairline device frames, drawn in CSS — no stock device art.
 *
 * Both frames are sized by their parent and scale everything inside with
 * container-query units (`cqw`), so the same markup reads at 250px or
 * 600px wide. The screen slot is a plain box; whatever you put in it
 * (a placeholder skeleton, a real screenshot) fills it.
 *
 * `tint` colours the soft shadow the device casts on the sky.
 */
export function DeviceFrame({
  device,
  tint,
  url,
  children,
  className = '',
  style,
}: {
  device: Device;
  tint: string;
  url?: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return device === 'phone' ? (
    <PhoneFrame tint={tint} className={className} style={style}>
      {children}
    </PhoneFrame>
  ) : (
    <BrowserFrame tint={tint} url={url} className={className} style={style}>
      {children}
    </BrowserFrame>
  );
}

export function PhoneFrame({
  tint,
  children,
  className = '',
  style,
}: {
  tint: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`relative aspect-[250/540] w-full [container-type:inline-size] ${className}`}
      style={style}
    >
      <div
        className="relative h-full w-full rounded-[16cqw] border border-ivory/25 bg-[#0C0D0C]"
        style={{ boxShadow: `0 20cqw 36cqw -16cqw ${tint}52, inset 0 0 0 1px rgba(10,10,9,0.9)` }}
      >
        {/* side ticks */}
        <span aria-hidden="true" className="absolute -left-[1.2cqw] top-[22%] h-[6.5%] w-[0.8cqw] rounded-sm bg-ivory/20" />
        <span aria-hidden="true" className="absolute -left-[1.2cqw] top-[31%] h-[10%] w-[0.8cqw] rounded-sm bg-ivory/20" />
        <span aria-hidden="true" className="absolute -right-[1.2cqw] top-[28%] h-[14%] w-[0.8cqw] rounded-sm bg-ivory/20" />
        {/* screen */}
        <div className="absolute inset-[3.2cqw] overflow-hidden rounded-[12.8cqw] bg-gradient-to-b from-[#0F1311] to-[#0B0D0C]">
          {children}
          {/* island, above whatever is on the screen */}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[4cqw] h-[8cqw] w-[27cqw] -translate-x-1/2 rounded-full border border-ivory/10 bg-bg"
          />
        </div>
      </div>
    </div>
  );
}

export function BrowserFrame({
  tint,
  url,
  children,
  className = '',
  style,
}: {
  tint: string;
  url?: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`relative aspect-[540/350] w-full [container-type:inline-size] ${className}`}
      style={style}
    >
      <div
        className="relative flex h-full w-full flex-col overflow-hidden rounded-[2.2cqw] border border-ivory/25 bg-[#0C0D0C]"
        style={{ boxShadow: `0 11cqw 19cqw -8.5cqw ${tint}59` }}
      >
        {/* chrome */}
        <div className="flex h-[6cqw] shrink-0 items-center gap-[1.5cqw] border-b border-ivory/10 px-[2.2cqw]">
          <span aria-hidden="true" className="h-[1.3cqw] w-[1.3cqw] rounded-full border border-ivory/30" />
          <span aria-hidden="true" className="h-[1.3cqw] w-[1.3cqw] rounded-full border border-ivory/30" />
          <span aria-hidden="true" className="h-[1.3cqw] w-[1.3cqw] rounded-full border border-ivory/30" />
          <span className="mx-auto rounded-full border border-ivory/10 px-[2.6cqw] py-[0.55cqw] font-mono text-[1.5cqw] tracking-[0.18em] text-ivory/60">
            {url ?? ''}
          </span>
          <span aria-hidden="true" className="w-[5.4cqw]" />
        </div>
        {/* page */}
        <div className="relative min-h-0 flex-1 bg-gradient-to-b from-[#0E0D11] to-[#0B0B0D]">
          {children}
        </div>
      </div>
    </div>
  );
}
