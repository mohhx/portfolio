import type { Metadata, Viewport } from 'next';
import { Fraunces, JetBrains_Mono } from 'next/font/google';
import FloatingNav from '@/components/FloatingNav';
import PageTransition from '@/components/PageTransition';
import Preloader from '@/components/Preloader';
import { SITE } from '@/lib/site';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
  display: 'swap',
});

// Site-wide defaults; each route refines them through lib/site.ts
// (`pageMeta`), which is where titles, descriptions and share cards are
// assembled. The favicon is app/icon.svg; the share image is
// app/opengraph-image.tsx — both picked up by file convention.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s — ${SITE.name}` },
  description: SITE.description,
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: SITE.locale,
    title: SITE.title,
    description: SITE.description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: SITE.title, description: SITE.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0A0A09',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fraunces.variable} ${jetbrainsMono.variable}`}>
      <head>
        {/* before first paint: if this session has already seen the
            preloader, hide it (see Preloader.tsx and globals.css) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('moh:preloaded'))document.documentElement.classList.add('preloaded')}catch(e){}",
          }}
        />
      </head>
      <body>
        <Preloader />
        {children}
        <FloatingNav />
        <PageTransition />
        <svg className="grain-overlay" aria-hidden="true">
          <filter id="grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </body>
    </html>
  );
}