import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { PUBLIC_CAR_ID_REGEX } from '@/lib/registration';
import { getPublicCarBySlug } from '@/lib/public-car-queries';
import { buildPublicCarMetadata } from '@/lib/public-car-metadata';
import { PublicCarDetailView } from '@/components/buyer/PublicCarDetailView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const cleanId = id.trim().toLowerCase();
  if (!PUBLIC_CAR_ID_REGEX.test(cleanId)) {
    return buildPublicCarMetadata(null);
  }
  const car = await getPublicCarBySlug(`c/${cleanId}`);
  return buildPublicCarMetadata(car);
}

export default async function HiddenPlateCarDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cleanId = id.trim().toLowerCase();
  if (!PUBLIC_CAR_ID_REGEX.test(cleanId)) {
    notFound();
  }

  const car = await getPublicCarBySlug(`c/${cleanId}`);
  if (!car) {
    notFound();
  }

  if (car.plateVisibility === 'shown' && car.publicSlug) {
    permanentRedirect(`/${car.publicSlug}`);
  }

  return <PublicCarDetailView car={car} />;
}
