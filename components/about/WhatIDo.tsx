const PILLARS = [
  {
    number: '01',
    title: 'Product Design',
    description:
      'UI/UX, visual systems and the editorial sensibility that brings brands to life.',
  },
  {
    number: '02',
    title: 'Frontend Development',
    description: 'Next.js, performance and clean, scalable implementation.',
  },
  {
    number: '03',
    title: 'Motion & Interaction',
    description:
      'GSAP, ScrollTrigger, Lenis — turning static experiences into something alive.',
  },
  {
    number: '04',
    title: 'E-commerce Builds',
    description:
      'Paystack integration, Naira pricing and Nigerian logistics — because local commerce matters.',
  },
];

export default function WhatIDo() {
  return (
    <section className="w-full bg-cream px-6 py-16 text-ink sm:px-10 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-ink-muted">
              03 / 04
            </p>
            <h2 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              What I do
            </h2>
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            Four pillars. One vision.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, i) => (
            <div
              key={pillar.number}
              className={
                i > 0
                  ? 'border-t border-ink/10 pt-6 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0'
                  : 'pt-6 sm:pt-0'
              }
            >
              <p className="font-mono text-sm text-ink-muted">
                {pillar.number}
              </p>
              <h3 className="mt-2 text-lg font-medium text-ink">
                {pillar.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}