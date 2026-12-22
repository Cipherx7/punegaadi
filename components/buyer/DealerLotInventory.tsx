'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { CAR_BODY_TYPES, type CarBodyType } from '@/lib/car-validation';
import {
  BROWSE_SORT_OPTIONS,
  BUDGET_PRESETS,
  type BrowseSort,
  type BudgetPreset,
} from '@/lib/browse-filters';
import {
  buildDealerLotQueryString,
  filterAndSortDealerLotCars,
  parseDealerLotFilters,
  type DealerLotFilters,
} from '@/lib/dealer-lot';
import type { PublicCarSummary } from '@/lib/public-car-queries';
import { CarSilhouetteCard } from './CarSilhouetteCard';

const LOT_QUERY_EVENT = 'punegaadi:lot-query-change';

function subscribeLotSearch(callback: () => void) {
  window.addEventListener('popstate', callback);
  window.addEventListener(LOT_QUERY_EVENT, callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener(LOT_QUERY_EVENT, callback);
  };
}

function getClientSearch(): string {
  return window.location.search;
}

function getServerSearch(): string {
  return '';
}

export function DealerLotInventory({
  dealerSlug,
  cars,
}: {
  dealerSlug: string;
  cars: PublicCarSummary[];
}) {
  const rawSearch = useSyncExternalStore(
    subscribeLotSearch,
    getClientSearch,
    getServerSearch
  );

  const filters = useMemo<DealerLotFilters>(() => {
    if (!rawSearch) return parseDealerLotFilters({});
    const sp = new URLSearchParams(rawSearch);
    return parseDealerLotFilters({
      budget: sp.get('budget') ?? undefined,
      body: sp.get('body') ?? undefined,
      sort: sp.get('sort') ?? undefined,
    });
  }, [rawSearch]);

  const presentBodyTypes = useMemo(() => {
    const present = new Set(cars.map((c) => c.bodyType.toLowerCase()));
    return CAR_BODY_TYPES.filter((b) => present.has(b.value));
  }, [cars]);

  const filteredCars = useMemo(
    () => filterAndSortDealerLotCars(cars, filters),
    [cars, filters]
  );

  function updateFilters(patch: Partial<DealerLotFilters>) {
    const next: DealerLotFilters = { ...filters, ...patch };

    if (typeof window !== 'undefined') {
      const qs = buildDealerLotQueryString(next);
      const nextUrl = qs ? `/d/${dealerSlug}?${qs}` : `/d/${dealerSlug}`;
      window.history.replaceState(null, '', nextUrl);
      window.dispatchEvent(new Event(LOT_QUERY_EVENT));
    }
  }

  const hasActiveFilter = Boolean(filters.budget || filters.body);

  return (
    <section aria-label="Dealer inventory" className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by budget"
          >
            <button
              type="button"
              aria-pressed={!filters.budget}
              onClick={() => updateFilters({ budget: '' })}
              className={`min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                !filters.budget
                  ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              All budgets
            </button>
            {BUDGET_PRESETS.map((preset: BudgetPreset) => {
              const active = filters.budget === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateFilters({ budget: active ? '' : preset.id })
                  }
                  className={`min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <label htmlFor="lot-body-filter" className="sr-only">
              Filter by body type
            </label>
            <select
              id="lot-body-filter"
              value={filters.body}
              onChange={(e) =>
                updateFilters({ body: e.target.value as CarBodyType | '' })
              }
              className="h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm font-medium text-zinc-950 dark:text-zinc-50"
            >
              <option value="">All body types</option>
              {(presentBodyTypes.length > 0
                ? presentBodyTypes
                : CAR_BODY_TYPES
              ).map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>

            <label htmlFor="lot-sort" className="sr-only">
              Sort cars
            </label>
            <select
              id="lot-sort"
              value={filters.sort}
              onChange={(e) =>
                updateFilters({ sort: e.target.value as BrowseSort })
              }
              className="h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm font-medium text-zinc-950 dark:text-zinc-50"
            >
              {BROWSE_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400">
          <p data-testid="lot-filtered-count" className="tabular-nums">
            Showing {filteredCars.length} of {cars.length}{' '}
            {cars.length === 1 ? 'car' : 'cars'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => updateFilters({ budget: '', body: '' })}
              className="font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {filteredCars.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-12 text-center space-y-3">
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            No cars match this filter
          </p>
          <button
            type="button"
            onClick={() => updateFilters({ budget: '', body: '' })}
            className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            Show all {cars.length} {cars.length === 1 ? 'car' : 'cars'}
          </button>
        </div>
      ) : (
        <div
          data-testid="dealer-lot-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredCars.map((car) => (
            <CarSilhouetteCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </section>
  );
}
