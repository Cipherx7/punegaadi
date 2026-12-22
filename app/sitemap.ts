import type { MetadataRoute } from 'next';
import { getSiteOrigin } from '@/lib/site-url';
import {
  getSitemapPublicCars,
  getSitemapPublicDealers,
} from '@/lib/public-car-queries';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await getSiteOrigin();
  const [publicCars, publicDealers] = await Promise.all([
    getSitemapPublicCars(),
    getSitemapPublicDealers(),
  ]);

  return [
    {
      url: `${origin}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${origin}/cars`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${origin}/dealers`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.85,
    },
    ...publicDealers.map((dealer) => ({
      url: `${origin}/d/${dealer.slug}`,
      lastModified: dealer.createdAt,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...publicCars.map((car) => ({
      url: `${origin}/${car.publicSlug}`,
      lastModified: car.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
  ];
}
