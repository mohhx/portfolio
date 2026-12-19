'use client';

const SKILLS = [
  'Next.js',
  'React',
  'JavaScript',
  'TypeScript',
  'Tailwind CSS',
  'Three.js',
  'GSAP',
  'Lenis',
  'Node.js',
  'MongoDB',
  'Supabase',
  'Zustand',
  'Paystack',
  'Figma',
  'Git',
  'Vercel',
];

/**
 * Continuously drifting marquee — the "atmosphere" layer for the skills
 * section. Runs on a plain CSS animation (cheaper than GSAP for something
 * that just needs to loop forever) and pauses under reduced-motion.
 */
export default function SkillsMarquee() {
  // duplicate the list so the loop is seamless
  const track = [...SKILLS, ...SKILLS];

  return (
    <div className="w-full overflow-hidden border-y border-ivory/10 bg-bg py-4">
      <div className="flex items-center whitespace-nowrap">
        <span className="mx-6 shrink-0 font-mono text-xs tracking-widest text-warm-gray">
          ✦ SKILLS &amp; TOOLS
        </span>
        <div className="marquee-track flex shrink-0 items-center gap-8">
          {track.map((skill, i) => (
            <span
              key={`${skill}-${i}`}
              className="flex items-center gap-8 font-mono text-sm text-ivory/80"
            >
              <span>{skill}</span>
              <span className="text-warm-gray/40" aria-hidden="true">
                /
              </span>
            </span>
          ))}
        </div>
      </div>

      <style jsx>{`
        .marquee-track {
          animation: marquee 32s linear infinite;
        }
        @keyframes marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .marquee-track {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}