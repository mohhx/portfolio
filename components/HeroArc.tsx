/**
 * The orbital hairline. Just the path now — the light that travels along
 * it (node, halo, tail, local brightening) is drawn on the canvas in
 * ParticleField so it can share the trail particles' coordinate space and
 * the same arc maths. The path string below is mirrored there as control
 * points (ARC_P0 … ARC_P2); change one, change both.
 *
 * `focused`: true while the cursor is over the hero's visual half — lifts
 * the stroke a touch.
 */
export default function HeroArc({ focused = false }: { focused?: boolean }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path
        d="M 420 260 Q 1050 40 1500 470 T 1780 900"
        fill="none"
        stroke="rgba(243,238,231,1)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        style={{
          strokeOpacity: focused ? 0.15 : 0.09,
          transition: 'stroke-opacity 400ms ease',
        }}
      />
    </svg>
  );
}
