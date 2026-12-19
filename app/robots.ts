import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

/** /robots.txt — everything open, and where the sitemap is. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
