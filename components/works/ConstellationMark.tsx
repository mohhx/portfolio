import { bounds, type Work } from '@/lib/works';

/**
 * A project's constellation on its own, cropped to its bounding box.
 * Pure SVG, no client code — used on the /works index and the case-study
 * pages, and as the phone stage in SelectedWorks. Lines in the tint,
 * stars in ivory.
 */
export default function ConstellationMark({
  work,
  className = '',
  lineOpacity = 0.6,
}: {
  work: Work;
  className?: string;
  lineOpacity?: number;
}) {
  const b = bounds(work, 36);
  return (
    <svg
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      fill="none"
      className={className}
      role="img"
      aria-label={`${work.name} — ${work.markName}`}
    >
      <g stroke={work.tint} strokeOpacity={lineOpacity} strokeWidth="1" vectorEffect="non-scaling-stroke">
        {work.edges.map(([a, b2]) => (
          <line
            key={`${a}-${b2}`}
            x1={work.stars[a].x}
            y1={work.stars[a].y}
            x2={work.stars[b2].x}
            y2={work.stars[b2].y}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {work.dashed?.map(([a, b2]) => (
          <line
            key={`d${a}-${b2}`}
            x1={work.stars[a].x}
            y1={work.stars[a].y}
            x2={work.stars[b2].x}
            y2={work.stars[b2].y}
            strokeDasharray="2 5"
            strokeOpacity={lineOpacity * 0.6}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <g fill="#F2EDE0">
        {work.stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fillOpacity={0.55 + s.r * 0.15} />
        ))}
      </g>
    </svg>
  );
}
