import { ImageResponse } from 'next/og';
import { SITE } from '@/lib/site';

/**
 * The share card, 1200 × 630, rendered at build. The hero in miniature:
 * a dark sky, a few stars, the arc with the orb at rest, the wordmark in
 * Fraunces, the two words under it. Fraunces is fetched from Google Fonts
 * at build time (the same place next/font gets it); if that fails the
 * card falls back to the system serif rather than failing the build.
 */
export const runtime = 'edge';
export const alt = SITE.title;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const STARS: [number, number, number, number][] = [
  // x, y, r, alpha
  [120, 90, 1.5, 0.5], [310, 140, 1, 0.35], [520, 70, 2, 0.25], [760, 120, 1, 0.45],
  [980, 60, 1.5, 0.4], [1110, 160, 1, 0.3], [200, 420, 1, 0.3], [90, 560, 2, 0.15],
  [640, 520, 1, 0.4], [860, 470, 1.5, 0.3], [1050, 540, 1, 0.45], [1150, 380, 2, 0.2],
  [420, 300, 1, 0.3], [700, 330, 1, 0.25],
];

async function loadFraunces(): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400&display=swap',
      // an old UA makes Google serve TTF, which the renderer can read (not woff2)
      { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 6.1; rv:40.0) Gecko/20100101 Firefox/40.0' } }
    ).then((r) => r.text());
    const m = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/);
    if (!m) return null;
    return await fetch(m[1]).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

export default async function Image() {
  const fraunces = await loadFraunces();
  const serif = fraunces ? 'Fraunces' : 'Georgia, "Times New Roman", serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: '#0A0A09',
          color: '#F2EDE0',
          position: 'relative',
          overflow: 'hidden',
          fontFamily: serif,
        }}
      >
        {/* stars */}
        {STARS.map(([x, y, r, a], i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: r * 2,
              height: r * 2,
              borderRadius: 999,
              background: `rgba(242,237,224,${a})`,
            }}
          />
        ))}
        {/* the arc and the orb at rest */}
        <svg
          width="1200"
          height="630"
          viewBox="0 0 1200 630"
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          <path
            d="M-40 420 C 260 140, 760 120, 1240 260"
            stroke="rgba(242,237,224,0.22)"
            strokeWidth="1"
            fill="none"
          />
          <circle cx="880" cy="178" r="56" fill="rgba(203,181,154,0.14)" />
          <circle cx="880" cy="178" r="7" fill="rgba(203,181,154,0.45)" />
          <circle cx="880" cy="178" r="3.2" fill="#F2EDE0" />
        </svg>

        {/* top row */}
        <div
          style={{
            position: 'absolute',
            left: 72,
            top: 56,
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 16,
            letterSpacing: 4,
            color: '#9C978A',
          }}
        >
          <div style={{ display: 'flex' }}>
            <span style={{ color: 'rgba(242,237,224,0.8)' }}>01</span>
            <span style={{ margin: '0 10px', color: 'rgba(156,151,138,0.5)' }}>/</span>
            <span style={{ color: 'rgba(156,151,138,0.5)' }}>04</span>
          </div>
          <div style={{ marginTop: 10, color: 'rgba(242,237,224,0.7)' }}>INTRO</div>
          <div style={{ marginTop: 10, width: 40, height: 1, background: 'rgba(242,237,224,0.3)' }} />
        </div>

        {/* the wordmark */}
        <div
          style={{
            position: 'absolute',
            left: 66,
            top: 190,
            fontSize: 290,
            lineHeight: 0.9,
            letterSpacing: -6,
            color: '#F2EDE0',
          }}
        >
          Moh
        </div>
        <div
          style={{
            position: 'absolute',
            left: 72,
            top: 486,
            display: 'flex',
            alignItems: 'center',
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 26,
            letterSpacing: 9,
            color: '#F2EDE0',
          }}
        >
          <span>DEVELOPER</span>
          <span style={{ margin: '0 18px', color: '#CBB59A', fontSize: 20 }}>×</span>
          <span>DESIGNER</span>
        </div>

        {/* station, bottom right */}
        <div
          style={{
            position: 'absolute',
            right: 72,
            bottom: 52,
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 15,
            letterSpacing: 4,
            color: 'rgba(156,151,138,0.8)',
          }}
        >
          KADUNA, NIGERIA — WAT
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fraunces
        ? [{ name: 'Fraunces', data: fraunces, style: 'normal', weight: 400 }]
        : [],
    }
  );
}
