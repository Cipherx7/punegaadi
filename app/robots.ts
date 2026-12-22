import type { MetadataRoute } from 'next';
import { getStaticSiteOrigin } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  const origin = getStaticSiteOrigin();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dealer', '/dealer/', '/api/'],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
