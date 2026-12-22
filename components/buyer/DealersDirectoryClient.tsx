'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronRight, MapPin } from 'lucide-react';
import type { PublicDirectoryDealer } from '@/lib/public-car-queries';

export function DealersDirectoryClient({
  dealers,
  areas,
}: {
  dealers: PublicDirectoryDealer[];
  areas: string[];
}) {
  const searchParams = useSearchParams();
  const selectedArea = searchParams.get('area')?.trim() ?? '';

  const filteredDealers = useMemo(() => {
    if (!selectedArea) return dealers;
    const target = selectedArea.toLowerCase();
    return dealers.filter((d) => d.area.toLowerCase() === target);
  }, [dealers, selectedArea]);

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Dealers in Pune
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 tabular-nums">
          {filteredDealers.length}{' '}
          {filteredDealers.length === 1 ? 'dealer' : 'dealers'}
          {selectedArea ? ` in ${selectedArea}` : ' across Pune'}
        </p>
      </section>

      {areas.length > 1 && (
        <nav
          aria-label="Filter dealers by Pune area"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href="/dealers"
            aria-current={!selectedArea ? 'page' : undefined}
            className={`min-h-[40px] px-3.5 inline-flex items-center rounded-xl border text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              !selectedArea
                ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            All Pune ({dealers.length})
          </Link>
          {areas.map((area) => {
            const active = selectedArea.toLowerCase() === area.toLowerCase();
            return (
              <Link
                key={area}
                href={`/dealers?area=${encodeURIComponent(area)}`}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[40px] px-3.5 inline-flex items-center rounded-xl border text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                  active
                    ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {area}
              </Link>
            );
          })}
        </nav>
      )}

      {filteredDealers.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-12 text-center space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {selectedArea
              ? `No dealers listed in ${selectedArea} yet.`
              : 'Pune dealers are onboarding now. Check back shortly.'}
          </p>
          {selectedArea && (
            <Link
              href="/dealers"
              className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              Show all Pune dealers
            </Link>
          )}
        </div>
      ) : (
        <ul
          data-testid="dealers-directory-list"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredDealers.map((dealer) => (
            <li key={dealer.id}>
              <Link
                href={`/d/${dealer.slug}`}
                data-testid={`dealer-card-${dealer.slug}`}
                className="group h-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-zinc-400 dark:hover:border-zinc-600 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {dealer.logoUrl && (
                    <img
                      src={dealer.logoUrl}
                      alt={dealer.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded-xl border border-zinc-200 dark:border-zinc-700 object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Dealer
                    </span>
                    <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 truncate group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors">
                      {dealer.name}
                    </h2>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500"
                        aria-hidden="true"
                      />
                      <span className="truncate">{dealer.area}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                    {dealer.activeCarCount}{' '}
                    {dealer.activeCarCount === 1 ? 'car' : 'cars'}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
