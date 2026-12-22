import Link from 'next/link';
import Image from 'next/image';
import { formatPriceInr } from '@/lib/currency';
import { formatIndianKm, formatOwnerCount } from '@/lib/share';
import { CarSilhouette } from './CarSilhouette';
import { FavoriteButton } from './FavoriteButton';

export interface CarSilhouetteCardData {
  publicSlug?: string;
  showRegNumber?: boolean;
  regNumber?: string | null;
  regNumberDisplay?: string;
  make: string;
  model: string;
  variant: string | null;
  bodyType: string;
  year: number;
  fuel: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  color: string | null;
  dealerName: string;
  area: string;
  coverUrl?: string | null;
  views?: number;
}

export function CarSilhouetteCard({
  car,
  headingLevel = 'h2',
}: {
  car: CarSilhouetteCardData;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  const coverUrl = car.coverUrl?.trim() || null;
  const slug = car.publicSlug || car.regNumber || '';

  return (
    <article className="group relative flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-xs transition">
      <div className="absolute top-2.5 right-2.5 z-10">
        <FavoriteButton
          car={{
            regNumber: slug,
            publicSlug: slug,
            make: car.make,
            model: car.model,
            variant: car.variant,
            bodyType: car.bodyType,
            year: car.year,
            fuel: car.fuel,
            kmDriven: car.kmDriven,
            ownerCount: car.ownerCount,
            priceInr: car.priceInr,
            color: car.color,
            dealerName: car.dealerName,
            area: car.area,
            coverUrl,
          }}
          variant="icon"
        />
      </div>

      <Link
        href={`/${slug}`}
        data-testid={`car-card-${slug}`}
        className="flex-1 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
      >
        {coverUrl ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200/80 dark:border-zinc-800">
            <Image
              src={coverUrl}
              alt={`${car.year} ${car.make} ${car.model}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              referrerPolicy="no-referrer"
              className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </div>
        ) : (
          <CarSilhouette bodyType={car.bodyType} color={car.color} />
        )}

        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <Heading className="text-base font-bold text-zinc-950 dark:text-zinc-50 leading-snug truncate group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors">
              {car.year} {car.make} {car.model}
            </Heading>

            {car.variant && (
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400 truncate">
                {car.variant}
              </p>
            )}

            <p className="mt-2 text-lg font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
              {formatPriceInr(car.priceInr)}
            </p>

            <p className="mt-1.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 tabular-nums">
              {formatIndianKm(car.kmDriven)} km · {car.fuel} ·{' '}
              {formatOwnerCount(car.ownerCount)}
            </p>
          </div>

          <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <p className="truncate">
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {car.dealerName}
              </span>{' '}
              · {car.area}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
