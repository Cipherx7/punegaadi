import type { Metadata } from 'next';
import type { PublicCarDetail } from './public-car-queries';
import { buildCarOgMeta } from './share';
import { getStaticSiteOrigin } from './site-url';

export function buildPublicCarMetadata(car: PublicCarDetail | null): Metadata {
  if (!car) {
    return { title: 'Car not found · PuneGaadi' };
  }

  const origin = getStaticSiteOrigin();
  const canonicalUrl = `${origin}/${car.publicSlug}`;
  const ogImageUrl = `${origin}/api/og/car/${car.publicSlug}`;
  const og = buildCarOgMeta({
    year: car.year,
    make: car.make,
    model: car.model,
    priceInr: car.priceInr,
    kmDriven: car.kmDriven,
    fuel: car.fuel,
    ownerCount: car.ownerCount,
    area: car.dealer.area,
  });

  return {
    title: `${og.title} · PuneGaadi`,
    description: og.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots:
      car.visibility === 'link_only'
        ? { index: false, follow: false }
        : { index: true, follow: true },
    openGraph: {
      title: og.title,
      description: og.description,
      url: canonicalUrl,
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: `${car.year} ${car.make} ${car.model}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: og.title,
      description: og.description,
      images: [ogImageUrl],
    },
  };
}
