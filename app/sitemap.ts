import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { WORKS } from '@/lib/works';

/**
 * /sitemap.xml — every route, generated from the data, so a new project
 * in lib/works.ts appears here on the next build. A sealed project is
 * still listed: its page exists and says so.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE.url}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE.url}/works`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE.url}/about`, lastModified: now, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${SITE.url}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.6 },
  ];
  const works: MetadataRoute.Sitemap = WORKS.map((w) => ({
    url: `${SITE.url}/works/${w.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: w.sealed ? 0.4 : 0.7,
  }));
  return [...pages, ...works];
}
