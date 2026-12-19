import type { Metadata } from 'next';

/**
 * Site-wide facts and the one place page metadata is assembled, so every
 * route gets a title in the same shape, a description, and a share card.
 *
 * Set `url` to the real domain at launch — it is what Open Graph and
 * canonical links resolve against.
 */
export const SITE = {
  name: 'Moh',
  title: 'Moh — Developer × Designer',
  description:
    'Developer and designer in Kaduna, Nigeria. One digital experience: selected works, the journey, and a short email away.',
  url: 'https://mohhx-dev.vercel.app', // set the real domain here
  locale: 'en_NG',
  ogImage: '/opengraph-image', // app/opengraph-image.tsx renders it
} as const;

/**
 * Metadata for a route. `title` is the page's own name ("Contact"); the
 * layout's template turns it into "Contact — Moh". `path` is the route,
 * for the canonical and the share card's url.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
}: {
  title?: string;
  description: string;
  path: string;
  /** a route-specific share image, if the route provides one */
  image?: string;
}): Metadata {
  const fullTitle = title ? `${title} — ${SITE.name}` : SITE.title;
  return {
    title: title ?? SITE.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      locale: SITE.locale,
      url: path,
      title: fullTitle,
      description,
      images: [{ url: image ?? SITE.ogImage, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image ?? SITE.ogImage],
    },
  };
}
