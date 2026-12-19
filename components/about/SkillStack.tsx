const SKILLS = [
  { name: 'Next.js', note: 'React framework, SSR, App Router' },
  { name: 'React', note: 'Component-driven UI' },
  { name: 'JavaScript', note: 'Core language' },
  { name: 'TypeScript', note: 'Type-safe development' },
  { name: 'Tailwind CSS', note: 'Utility-first styling' },
  { name: 'Three.js', note: '3D/WebGL experiences' },
  { name: 'GSAP', note: 'Animation & scroll interaction' },
  { name: 'Lenis', note: 'Smooth scrolling' },
  { name: 'Node.js', note: 'Server-side JavaScript' },
  { name: 'MongoDB', note: 'Document database' },
  { name: 'Supabase', note: 'Database & auth' },
  { name: 'Zustand', note: 'State management' },
  { name: 'Paystack', note: 'Payments & subscriptions' },
  { name: 'Figma', note: 'UI/UX design & prototyping' },
  { name: 'Git', note: 'Version control' },
  { name: 'Vercel', note: 'Deployment & hosting' },
];

export default function SkillStack() {
  return (
    <section className="w-full bg-cream px-6 py-16 text-ink sm:px-10 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-ink-muted">
              04 / 04
            </p>
            <h2 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
              My skill stack
            </h2>
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            Tools I use. Skills I&rsquo;ve built.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {SKILLS.map((skill, i) => (
            <div key={skill.name} className="flex gap-4">
              <span className="font-mono text-sm text-ink-muted">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="font-medium text-ink">{skill.name}</p>
                <p className="text-sm text-ink-muted">{skill.note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}