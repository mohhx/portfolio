import Image from 'next/image';
import type { MockCopy, Work } from '@/lib/works';

/**
 * What shows inside a DeviceFrame.
 *
 * Sealed (under NDA): a dark screen with the seal — a hairline ring and
 * a resting light in the project's tint, and the two lines that say so.
 * Nothing about the product is rendered, whatever else the entry holds.
 *
 * With `work.screens` present: the first screenshot, filling the screen.
 * Without: an in-world placeholder — a tinted UI skeleton with plausible
 * copy from `work.mock`, so the frame previews the real thing's
 * temperature without pretending to be a finished product. Three
 * skeletons: an app (map + card + action), a store (nav, hero, products),
 * a portfolio (nav, hero, a gallery).
 *
 * Everything is sized in `cqw` of the frame, so it scales with it.
 */
export default function ScreenPlaceholder({ work }: { work: Work }) {
  if (work.sealed || !work.mock) return <SealedScreen work={work} />;
  const mock = work.mock;
  const screen = work.screens?.[0];
  if (screen) {
    return (
      <Image
        src={screen}
        alt={`${work.name} — screen`}
        fill
        sizes="(min-width: 1024px) 40vw, 90vw"
        className="object-cover object-top"
      />
    );
  }
  if (work.device === 'phone') return <AppSkeleton work={work} mock={mock} />;
  if (work.slug === 'jiddahs-artistery') return <PortfolioSkeleton work={work} mock={mock} />;
  return <StoreSkeleton work={work} mock={mock} />;
}

/* ── sealed: the seal, and the two lines ─────────────────────────── */
function SealedScreen({ work }: { work: Work }) {
  const t = work.tint;
  const phone = work.device === 'phone';
  // the phone is tall and narrow, the window wide: scale the type and the
  // seal so both read at the same visual size on the stage
  const s = phone ? 1 : 0.46;
  const until = (work.sealed?.until ?? 'Soon').toUpperCase();
  return (
    <div className="absolute inset-0 font-mono text-ivory">
      {phone && (
        <div className="absolute left-[8.8cqw] right-[8.8cqw] top-[4.8cqw] flex justify-between text-[3.6cqw] tracking-[0.1em] text-ivory/50">
          <span>10:49</span>
          <span>●●●</span>
        </div>
      )}
      {/* a faint plate texture, so the screen is not a hole */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(242,237,224,0.022) 0 1px, transparent 1px 11cqw), repeating-linear-gradient(90deg, rgba(242,237,224,0.022) 0 1px, transparent 1px 11cqw)',
        }}
      />
      {/* the seal */}
      <div
        className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
        style={{ gap: `${7 * s}cqw` }}
      >
        <span
          className="whitespace-nowrap text-ivory/60"
          style={{ fontSize: `${3.2 * s}cqw`, letterSpacing: '0.28em' }}
        >
          UNDER NDA
        </span>
        <span
          aria-hidden="true"
          className="relative block rounded-full border"
          style={{
            width: `${38 * s}cqw`,
            height: `${38 * s}cqw`,
            borderColor: `${t}66`,
            boxShadow: `0 0 ${16 * s}cqw ${t}1f, inset 0 0 ${12 * s}cqw ${t}14`,
          }}
        >
          <span
            className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ width: `${3.6 * s}cqw`, height: `${3.6 * s}cqw`, background: t }}
          />
          <span
            className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: `${13 * s}cqw`,
              height: `${13 * s}cqw`,
              background: `radial-gradient(circle, ${t}59 0%, ${t}00 70%)`,
            }}
          />
        </span>
        <span
          className="flex flex-col items-center whitespace-nowrap text-ivory/60"
          style={{ fontSize: `${3.2 * s}cqw`, letterSpacing: '0.28em', gap: `${1.6 * s}cqw` }}
        >
          <span>SEALED UNTIL LAUNCH</span>
          <span style={{ color: t }}>{until}</span>
        </span>
      </div>
      {phone && (
        <div className="absolute inset-x-[5.6cqw] bottom-[6.4cqw] flex h-[17.6cqw] items-center justify-center rounded-full border border-ivory/15 text-[3.6cqw] tracking-[0.24em] text-ivory/40">
          {work.name.toUpperCase()}
        </div>
      )}
    </div>
  );
}

/* ── phone: map, nearest card, one action ─────────────────────────── */
function AppSkeleton({ work, mock }: { work: Work; mock: MockCopy }) {
  const t = work.tint;
  return (
    <div className="absolute inset-0 font-mono text-ivory">
      {/* status */}
      <div className="absolute left-[8.8cqw] right-[8.8cqw] top-[4.8cqw] flex justify-between text-[3.6cqw] tracking-[0.1em] text-ivory/70">
        <span>10:49</span>
        <span>●●●</span>
      </div>
      {/* header */}
      <div className="absolute left-[8cqw] right-[8cqw] top-[21cqw] flex flex-col gap-[2.4cqw]">
        <span className="text-[3.2cqw] tracking-[0.24em]" style={{ color: t }}>
          {mock.eyebrow}
        </span>
        <span className="font-serif text-[8cqw] leading-[1.05]">
          {mock.headline[0]}
          <br />
          {mock.headline[1]}
        </span>
      </div>
      {/* map */}
      <div
        className="absolute left-[5.6cqw] right-[5.6cqw] top-[48cqw] h-[92cqw] overflow-hidden rounded-[7cqw] border border-ivory/10 bg-[#0D100E]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(242,237,224,0.035) 0 1px, transparent 1px 11cqw), repeating-linear-gradient(90deg, rgba(242,237,224,0.035) 0 1px, transparent 1px 11cqw)',
        }}
      >
        <svg viewBox="0 0 206 232" fill="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path
            d="M22 196 C 60 170, 70 120, 104 118 S 150 90, 176 40"
            stroke={t}
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeDasharray="4 5"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx="22" cy="196" r="4" fill="#0D100E" stroke={t} strokeWidth="1.5" />
          <circle cx="176" cy="40" r="9" fill={t} fillOpacity="0.18" />
          <circle cx="176" cy="40" r="3.5" fill={t} />
          <circle cx="120" cy="60" r="2" fill="rgba(242,237,224,0.35)" />
          <circle cx="66" cy="84" r="2" fill="rgba(242,237,224,0.35)" />
          <circle cx="150" cy="170" r="2" fill="rgba(242,237,224,0.35)" />
        </svg>
        <span className="absolute left-[4.8cqw] top-[4.8cqw] rounded-full border border-ivory/15 bg-bg/60 px-[3.2cqw] py-[2cqw] text-[2.8cqw] tracking-[0.18em] text-ivory/75">
          {mock.footer}
        </span>
      </div>
      {/* card */}
      <div className="absolute left-[5.6cqw] right-[5.6cqw] top-[146cqw] flex flex-col gap-[4cqw] rounded-[6.4cqw] border border-ivory/10 bg-ivory/[0.02] p-[5.6cqw]">
        <div className="flex justify-between text-[2.8cqw] tracking-[0.2em] text-warm-gray/85">
          <span>NEAREST</span>
          <span style={{ color: t }}>120 M</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-serif text-[6.4cqw]">Unit 0471</span>
          <span className="text-[3.2cqw] text-ivory/70">84%</span>
        </div>
        <div className="h-px bg-ivory/[0.08]" />
        <div className="flex justify-between text-[2.8cqw] tracking-[0.18em] text-warm-gray/85">
          <span>₦150 / MIN</span>
          <span>2 MIN WALK</span>
        </div>
      </div>
      {/* action */}
      <div
        className="absolute inset-x-[5.6cqw] bottom-[6.4cqw] flex h-[17.6cqw] items-center justify-center rounded-full text-[3.6cqw] tracking-[0.24em] text-bg"
        style={{ background: t }}
      >
        {mock.cta}&nbsp;&nbsp;→
      </div>
    </div>
  );
}

/* ── browser: store — nav, hero, product tiles ────────────────────── */
function StoreSkeleton({ work, mock }: { work: Work; mock: MockCopy }) {
  const t = work.tint;
  return (
    <div className="absolute inset-0 font-mono text-ivory">
      <PageNav work={work} mock={mock} />
      <div className="absolute left-[4.4cqw] top-[9.6cqw] flex flex-col gap-[1.5cqw]">
        <span className="text-[1.5cqw] tracking-[0.24em]" style={{ color: t }}>
          {mock.eyebrow}
        </span>
        <span className="font-serif text-[7.4cqw] leading-[0.95]">
          {mock.headline[0]}
          <br />
          <em style={{ color: t }}>{mock.headline[1]}</em>
        </span>
        <span className="mt-[1.5cqw] w-max rounded-full border border-ivory/30 px-[2.6cqw] py-[1.3cqw] text-[1.5cqw] tracking-[0.22em]">
          {mock.cta}
        </span>
      </div>
      {/* product tiles */}
      <div className="absolute right-[4.4cqw] top-[9.6cqw] grid w-[43.7cqw] grid-cols-2 gap-[1.85cqw]">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="relative h-[19.2cqw] rounded-[1.5cqw] border border-ivory/10 bg-ivory/[0.02]"
            style={
              i === 0
                ? { backgroundImage: `radial-gradient(circle at 50% 35%, ${t}47, transparent 60%)` }
                : undefined
            }
          >
            <span
              className="absolute left-1/2 top-[4cqw] h-[10cqw] w-[3.3cqw] -translate-x-1/2 rounded-full"
              style={{
                background:
                  i === 0
                    ? `linear-gradient(180deg, ${t}, ${t}66)`
                    : `linear-gradient(180deg, #F2EDE0cc, ${t}99)`,
              }}
            />
          </div>
        ))}
        <div className="flex justify-between text-[1.3cqw] tracking-[0.18em] text-warm-gray/85">
          <span>ONE</span>
          <span>₦12,000</span>
        </div>
        <div className="flex justify-between text-[1.3cqw] tracking-[0.18em] text-warm-gray/85">
          <span>TWO</span>
          <span>₦12,000</span>
        </div>
      </div>
      <PageFoot mock={mock} />
    </div>
  );
}

/* ── browser: portfolio — nav, hero, gallery ──────────────────────── */
function PortfolioSkeleton({ work, mock }: { work: Work; mock: MockCopy }) {
  const t = work.tint;
  return (
    <div className="absolute inset-0 font-mono text-ivory">
      <PageNav work={work} mock={mock} />
      <div className="absolute left-[4.4cqw] top-[9.6cqw] flex w-[34cqw] flex-col gap-[1.5cqw]">
        <span className="text-[1.5cqw] tracking-[0.24em]" style={{ color: t }}>
          {mock.eyebrow}
        </span>
        <span className="font-serif text-[7.4cqw] leading-[0.95]">
          {mock.headline[0]}
          <br />
          <em style={{ color: t }}>{mock.headline[1]}</em>
        </span>
        <span className="mt-[1.5cqw] w-max rounded-full border border-ivory/30 px-[2.6cqw] py-[1.3cqw] text-[1.5cqw] tracking-[0.22em]">
          {mock.cta}
        </span>
      </div>
      {/* gallery: three tiles, staggered */}
      <div className="absolute right-[4.4cqw] top-[8.8cqw] grid w-[50cqw] grid-cols-3 gap-[1.6cqw]">
        {[
          { h: 'h-[30cqw]', o: 0.45, mt: 'mt-0' },
          { h: 'h-[24cqw]', o: 0.28, mt: 'mt-[4cqw]' },
          { h: 'h-[34cqw]', o: 0.36, mt: 'mt-[1.5cqw]' },
        ].map((tile, i) => (
          <div
            key={i}
            className={`${tile.h} ${tile.mt} rounded-[1.5cqw] border border-ivory/10`}
            style={{
              background: `linear-gradient(160deg, ${t}${Math.round(tile.o * 255)
                .toString(16)
                .padStart(2, '0')} 0%, rgba(242,237,224,0.02) 70%)`,
            }}
          />
        ))}
      </div>
      <PageFoot mock={mock} />
    </div>
  );
}

function PageNav({ work, mock }: { work: Work; mock: MockCopy }) {
  const t = work.tint;
  return (
    <div className="absolute left-[4.4cqw] right-[4.4cqw] top-[2.6cqw] flex items-center justify-between text-[1.5cqw] tracking-[0.22em] text-ivory/70">
      <span className="font-serif text-[2.4cqw] tracking-[0.02em]">{work.name}</span>
      <span className="flex gap-[3cqw] text-warm-gray/85">
        {mock.nav.map((item, i) => (
          <span key={item} style={i === mock.nav.length - 1 ? { color: t } : undefined}>
            {item}
          </span>
        ))}
      </span>
    </div>
  );
}

function PageFoot({ mock }: { mock: MockCopy }) {
  return (
    <>
      <div className="absolute inset-x-[4.4cqw] bottom-[3cqw] h-px bg-ivory/[0.08]" />
      <div className="absolute bottom-[4cqw] left-[4.4cqw] text-[1.3cqw] tracking-[0.2em] text-warm-gray/60">
        {mock.footer}
      </div>
    </>
  );
}
