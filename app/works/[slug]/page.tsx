import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { WORKS, workBySlug } from '@/lib/works';
import { pageMeta } from '@/lib/site';
import ConstellationMark from '@/components/works/ConstellationMark';
import { DeviceFrame } from '@/components/works/DeviceFrame';
import ScreenPlaceholder from '@/components/works/ScreenPlaceholder';
import ProcessStack from '@/components/case/ProcessStack';
import ScreensGrid from '@/components/case/ScreensGrid';
import NextProject from '@/components/case/NextProject';

/**
 * /works/<slug> — the case study, in six movements (the Centrides comp):
 * hero (ledger on the left; the device, tilted, over the dimmed
 * constellation on the right) → the problem, with role and constraints →
 * the process, a pinned stack of stages → the screens → the outcome
 * (figures, write-up, a closing line) → the next project, rising.
 * Every part after the hero renders only when its data exists, so a
 * project with the older three-field `case` still reads whole. A sealed
 * project (NDA) shows its note, the sealed screen, no live link, and a
 * pointer to Contact.
 */
const GRID_PADDING = 'px-6 sm:px-10 lg:px-16';

export function generateStaticParams() {
  return WORKS.map((w) => ({ slug: w.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const work = workBySlug(params.slug);
  if (!work) return {};
  return pageMeta({
    title: work.name,
    description: work.sealed ? work.sealed.note : work.summary,
    path: `/works/${work.slug}`,
  });
}

function Label({ number, children }: { number: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.26em] text-warm-gray/70">
      <span className="text-ivory/80">{number}</span>
      <span className="h-px w-6 bg-warm-gray/40" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
    >
      ↗
    </span>
  );
}

export default function WorkPage({ params }: { params: { slug: string } }) {
  const work = workBySlug(params.slug);
  if (!work) notFound();

  const index = WORKS.findIndex((w) => w.slug === work.slug);
  const number = String(index + 1).padStart(2, '0');
  const nextIndex = (index + 1) % WORKS.length;
  const next = WORKS[nextIndex];
  const nextNumber = String(nextIndex + 1).padStart(2, '0');
  const screens = work.sealed ? [] : (work.screens ?? []);
  const gallery = screens.slice(1);
  const study = work.sealed ? undefined : work.case;
  const total = WORKS.length;
  const facts: [string, string][] = [
    ['Role', work.role],
    ['Year', work.year],
    ['Stack', work.stack],
  ];
  const cta =
    'group inline-flex flex-col gap-1.5 font-mono text-xs tracking-[0.2em] text-ivory';
  const ctaRule =
    'h-px w-full origin-left scale-x-50 bg-ivory/40 transition-transform duration-300 ease-out group-hover:scale-x-100';

  const sectionNo = (n: number) => String(n).padStart(2, '0');
  const hasNotes = Boolean(study?.role || study?.constraints);

  return (
    <main className="min-h-screen bg-bg text-ivory">
      {/* ── hero ───────────────────────────────────────────────────── */}
      <section className={`relative overflow-hidden pb-20 pt-32 sm:pt-36 lg:py-36 ${GRID_PADDING}`}>
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-20">
          <div>
            <Link
              href="/works"
              className="group inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-warm-gray transition-colors hover:text-ivory"
            >
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
                ←
              </span>
              SELECTED WORKS
            </Link>

            <div className="mt-10 flex items-center gap-4 font-mono text-xs tracking-[0.12em] text-warm-gray">
              <span className="text-ivory">
                {number} / {sectionNo(total)}
              </span>
              <span>{work.sealed ? 'UNDER NDA' : work.type.toUpperCase()}</span>
            </div>

            <h1 className="mt-6 font-serif text-[clamp(3rem,7vw,6rem)] font-light leading-[0.98] tracking-[-0.02em] text-ivory">
              {work.name}
            </h1>
            <div className="mt-7 h-px w-full max-w-[620px] bg-ivory/20" aria-hidden="true" />

            <dl className="m-0 mt-7 flex max-w-[620px] flex-wrap gap-x-7 gap-y-3 font-mono text-xs tracking-[0.1em] text-warm-gray">
              {facts.map(([k, v], i) => (
                <div key={k} className="flex items-baseline gap-7">
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <dt className="sr-only">{k}</dt>
                  <dd className="m-0">{v.toUpperCase()}</dd>
                </div>
              ))}
              {!work.sealed && work.url && (
                <div className="flex items-baseline gap-7">
                  <span aria-hidden="true">·</span>
                  <dd className="m-0">
                    <a href={`https://${work.url}`} target="_blank" rel="noreferrer" className="text-ivory">
                      {work.url} ↗
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-9 max-w-[480px] font-serif text-xl font-light leading-[1.5] text-warm-gray">
              {work.sealed ? work.sealed.note : work.summary}
            </p>

            {work.sealed && (
              <>
                <div className="mt-12 flex items-center gap-3 font-mono text-[10px] tracking-[0.24em] text-warm-gray/60">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: work.tint }} aria-hidden="true" />
                  SEALED UNTIL LAUNCH — {work.sealed.until.toUpperCase()}
                </div>
                <Link href="/contact" className={`mt-6 ${cta}`}>
                  <span className="inline-flex items-center gap-2">
                    ASK ME ABOUT IT <Arrow />
                  </span>
                  <span className={ctaRule} />
                </Link>
              </>
            )}
          </div>

          {/* the device, landed from the stage, over the dimmed constellation */}
          <div className="relative mx-auto flex min-h-[420px] w-full max-w-md items-center justify-center lg:max-w-none">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-8%] rounded-full opacity-[0.14]"
              style={{ background: `radial-gradient(closest-side, ${work.tint} 0%, transparent 70%)` }}
            />
            <ConstellationMark
              work={work}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
              lineOpacity={work.sealed ? 0.25 : 0.6}
            />
            <div
              className={
                work.device === 'phone'
                  ? 'relative w-[min(70%,260px)] -rotate-6 lg:w-[300px]'
                  : 'relative w-full -rotate-3'
              }
            >
              <DeviceFrame device={work.device} tint={work.tint} url={work.url}>
                {screens[0] ? (
                  <Image
                    src={screens[0]}
                    alt={`${work.name} — first screen`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 45vw, 90vw"
                    className="object-cover object-top"
                  />
                ) : (
                  <ScreenPlaceholder work={work} />
                )}
              </DeviceFrame>
            </div>
          </div>
        </div>
      </section>

      <div className={GRID_PADDING}>
        <div className="mx-auto w-full max-w-6xl">
          {/* ── 01 · the problem ────────────────────────────────────── */}
          {study && (
            <section className="border-t border-ivory/20 py-24 lg:py-32">
              <div className={`grid grid-cols-1 gap-12 ${hasNotes ? 'lg:grid-cols-2 lg:gap-20' : ''}`}>
                <div className="flex flex-col gap-7">
                  <Label number="01">THE PROBLEM</Label>
                  <p className="m-0 font-serif text-[clamp(1.5rem,2.4vw,2.125rem)] font-light leading-[1.3] tracking-[-0.01em] text-ivory">
                    {study.problem ?? study.brief}
                  </p>
                </div>
                {hasNotes && (
                  <div className="flex flex-col gap-10 font-mono text-[13px] leading-[1.8] tracking-[0.04em] text-warm-gray lg:pt-11">
                    {study.role && (
                      <div className="flex flex-col gap-2.5">
                        <div className="text-[11px] tracking-[0.14em] text-ivory">MY ROLE</div>
                        <div className="h-px bg-ivory/15" aria-hidden="true" />
                        <p className="m-0">{study.role}</p>
                      </div>
                    )}
                    {study.constraints && (
                      <div className="flex flex-col gap-2.5">
                        <div className="text-[11px] tracking-[0.14em] text-ivory">CONSTRAINTS</div>
                        <div className="h-px bg-ivory/15" aria-hidden="true" />
                        <p className="m-0">{study.constraints}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── 02 · the process ────────────────────────────────────── */}
          {study?.process && study.process.length > 0 && (
            <section className="pb-24 lg:pb-32">
              <div className="mb-10">
                <Label number="02">PROCESS</Label>
              </div>
              <ProcessStack
                stages={study.process}
                tint={work.tint}
                fallback={
                  <ConstellationMark work={work} className="h-full max-h-[320px] w-full" lineOpacity={0.5} />
                }
              />
            </section>
          )}

          {/* ── 03 · the screens ────────────────────────────────────── */}
          <section className={study ? 'pb-24 lg:pb-32' : 'py-24 lg:py-32'}>
            <div className="mb-10 flex items-center justify-between">
              <Label number="03">{work.sealed ? 'SCREENS — SEALED' : 'SCREENS'}</Label>
              {gallery.length > 0 && (
                <span className="font-mono text-xs tracking-[0.14em] text-warm-gray">
                  {sectionNo(gallery.length)} FRAMES
                </span>
              )}
            </div>
            {gallery.length > 0 ? (
              <ScreensGrid screens={gallery} device={work.device} name={work.name} tint={work.tint} />
            ) : (
              <p className="font-mono text-[10px] tracking-[0.24em] text-warm-gray/50">
                {work.sealed
                  ? 'THE SCREENS WAIT FOR LAUNCH'
                  : 'MORE SCREENS ON THEIR WAY — THE FRAME ABOVE SHOWS THE FIRST'}
              </p>
            )}
          </section>

          {/* ── 04 · the outcome ────────────────────────────────────── */}
          {study && (
            <section className="border-t border-ivory/20 py-24 lg:py-32">
              <Label number="04">OUTCOME</Label>

              {study.stats && study.stats.length > 0 && (
                <dl className="m-0 mt-14 grid grid-cols-1 gap-10 sm:grid-cols-3 lg:gap-16">
                  {study.stats.map((st) => (
                    <div key={st.label} className="flex flex-col-reverse gap-3.5">
                      <dt className="font-mono text-[11px] tracking-[0.14em] text-warm-gray">{st.label.toUpperCase()}</dt>
                      <dd className="m-0 font-serif text-5xl font-light leading-none tracking-[-0.02em] text-ivory lg:text-[56px]">
                        {st.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16">
                <p className="m-0 font-mono text-sm leading-[1.8] text-warm-gray sm:text-[15px]">{study.outcome}</p>
                <ul className="m-0 list-none p-0">
                  {study.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-start gap-3 border-b border-ivory/10 py-3.5 font-mono text-xs leading-relaxed tracking-[0.04em] text-ivory/80"
                    >
                      <span className="mt-[9px] h-px w-4 shrink-0" style={{ background: work.tint }} aria-hidden="true" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              {study.closing && (
                <p className="m-0 mt-16 max-w-[820px] font-serif text-[clamp(1.5rem,2.6vw,1.875rem)] font-light italic leading-[1.35] text-ivory">
                  {study.closing}
                </p>
              )}
            </section>
          )}
          {!work.sealed && !work.case && (
            <div className="flex items-center gap-3 border-t border-ivory/15 py-12 font-mono text-[10px] tracking-[0.24em] text-warm-gray/60">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: work.tint }} aria-hidden="true" />
              FULL CASE STUDY IN PROGRESS
            </div>
          )}

          {/* ── next ────────────────────────────────────────────────── */}
          <div className="pb-0">
            <NextProject next={next} number={nextNumber} total={total} />
          </div>
        </div>
      </div>
    </main>
  );
}
