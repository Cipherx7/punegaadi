import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { getHomePageData } from '@/lib/browse-queries';
import { HomeHeroFinder } from '@/components/buyer/HomeHeroFinder';
import { CarSilhouetteCard } from '@/components/buyer/CarSilhouetteCard';

export const dynamic = 'force-dynamic';

export default async function BuyerHomePage() {
  const data = await getHomePageData();

  return (
    <div>
      <HomeHeroFinder suggestions={data.suggestions} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        <section aria-labelledby="featured-cars-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="featured-cars-heading"
              className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              Featured cars
            </h2>
            <Link
              href="/cars"
              className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300 whitespace-nowrap"
            >
              All cars
            </Link>
          </div>

          {data.mostViewedCars.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 py-8 text-center">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                No active cars listed in Pune yet. Check back shortly.
              </p>
            </div>
          ) : (
            <div
              data-testid="home-most-viewed-cars"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {data.mostViewedCars.map((car) => (
                <CarSilhouetteCard key={car.id} car={car} headingLevel="h3" />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="top-dealers-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="top-dealers-heading"
              className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              Top dealers in Pune
            </h2>
            <Link
              href="/dealers"
              className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300 whitespace-nowrap"
            >
              All dealers ({data.totalDealerCount})
            </Link>
          </div>

          {data.topDealers.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 py-8 text-center">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Pune dealers are listing cars now. Check back shortly.
              </p>
            </div>
          ) : (
            <ol
              data-testid="home-top-dealers"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
            >
              {data.topDealers.map((dealer, index) => (
                <li key={dealer.id}>
                  <Link
                    href={`/d/${dealer.slug}`}
                    className="group h-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center justify-between gap-3 hover:border-zinc-400 dark:hover:border-zinc-600 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-sm font-bold text-zinc-400 dark:text-zinc-500 tabular-nums shrink-0 pt-0.5">
                        #{index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base font-bold text-zinc-950 dark:text-zinc-50 truncate group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors">
                          {dealer.name}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400"
                            aria-hidden="true"
                          />
                          <span className="truncate">{dealer.area}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 whitespace-nowrap">
                        {dealer.activeCarCount}{' '}
                        {dealer.activeCarCount === 1 ? 'car' : 'cars'}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
