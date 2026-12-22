import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { parseCarUrlIdentifier } from '@/lib/registration';
import { getPublicCarBySlug } from '@/lib/public-car-queries';
import { buildPublicCarMetadata } from '@/lib/public-car-metadata';
import { PublicCarDetailView } from '@/components/buyer/PublicCarDetailView';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ reg: string }>;
}): Promise<Metadata> {
  const { reg } = await params;
  let decoded: string;
  try {
    decoded = decodeURIComponent(reg);
  } catch {
    return buildPublicCarMetadata(null);
  }
  const parsed = parseCarUrlIdentifier(decoded);
  if (!parsed.valid) {
    return buildPublicCarMetadata(null);
  }

  const car = await getPublicCarBySlug(parsed.normalized);
  return buildPublicCarMetadata(car);
}

export default async function PublicCarDetailPage({
  params,
}: {
  params: Promise<{ reg: string }>;
}) {
  const { reg } = await params;
  let decoded: string;
  try {
    decoded = decodeURIComponent(reg);
  } catch {
    notFound();
  }
  const parsed = parseCarUrlIdentifier(decoded);

  if (!parsed.valid) {
    notFound();
  }

  const car = await getPublicCarBySlug(parsed.normalized);
  if (!car) {
    notFound();
  }

  if (decoded !== car.publicSlug) {
    permanentRedirect(`/${car.publicSlug}`);
  }

  return <PublicCarDetailView car={car} />;
}
