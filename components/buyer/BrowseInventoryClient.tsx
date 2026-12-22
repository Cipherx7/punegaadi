'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { CAR_BODY_TYPES, type CarBodyType } from '@/lib/car-validation';
import { formatPriceInr } from '@/lib/currency';
import {
  BROWSE_SORT_OPTIONS,
  BUDGET_PRESETS,
  buildBrowseHref,
  buildBrowseQueryString,
  countActiveBrowseFilters,
  type BrowseFilters,
  type BrowseSort,
  type OwnersFilter,
} from '@/lib/browse-filters';
import type {
  BrowseCarCardItem,
  BrowseFacets,
  ModelPriceRange,
} from '@/lib/browse-queries';
import { resolvePriceBand } from '@/lib/analytics';
import { trackSearchEvent } from '@/lib/client-tracker';
import { CarSilhouetteCard } from './CarSilhouetteCard';

const OWNERS_OPTIONS: readonly { value: OwnersFilter; label: string }[] = [
  { value: '1', label: '1st' },
  { value: '2', label: '2nd' },
  { value: '3+', label: '3+' },
];

interface RangeDrafts {
  minPriceLakh: string;
  maxPriceLakh: string;
  minYear: string;
  maxYear: string;
  minKm: string;
  maxKm: string;
}

function deriveRangeDrafts(filters: BrowseFilters): RangeDrafts {
  return {
    minPriceLakh:
      !filters.budget && filters.minPrice != null
        ? String(filters.minPrice / 100_000)
        : '',
    maxPriceLakh:
      !filters.budget && filters.maxPrice != null
        ? String(filters.maxPrice / 100_000)
        : '',
    minYear: filters.minYear != null ? String(filters.minYear) : '',
    maxYear: filters.maxYear != null ? String(filters.maxYear) : '',
    minKm: filters.minKm != null ? String(filters.minKm) : '',
    maxKm: filters.maxKm != null ? String(filters.maxKm) : '',
  };
}

export function BrowseInventoryClient({
  filterKey,
  initialFilters,
  initialItems,
  initialTotalCount,
  initialHasMore,
  initialModelPriceRange,
  facets,
}: {
  filterKey: string;
  initialFilters: BrowseFilters;
  initialItems: BrowseCarCardItem[];
  initialTotalCount: number;
  initialHasMore: boolean;
  initialModelPriceRange: ModelPriceRange | null;
  facets: BrowseFacets;
}) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [isFiltering, startFilterTransition] = useTransition();
  const [loadedMoreState, setLoadedMoreState] = useState<{
    forKey: string;
    extraItems: BrowseCarCardItem[];
    hasMore: boolean;
  } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadErrorState, setLoadErrorState] = useState<{
    forKey: string;
    message: string;
  } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchDraftState, setSearchDraftState] = useState<{
    forKey: string;
    value: string;
  } | null>(null);
  const lastTrackedSearchRef = useRef<string>('');

  const searchQuery =
    searchDraftState?.forKey === filterKey
      ? searchDraftState.value
      : initialFilters.q;

  const isCurrentPagination = loadedMoreState?.forKey === filterKey;
  const extraItems = isCurrentPagination ? loadedMoreState.extraItems : [];
  const items =
    extraItems.length > 0 ? [...initialItems, ...extraItems] : initialItems;
  const hasMore = isCurrentPagination
    ? loadedMoreState.hasMore
    : initialHasMore;
  const loadError =
    loadErrorState?.forKey === filterKey ? loadErrorState.message : null;

  const inferredBudgetBand =
    initialFilters.budget ||
    (initialFilters.maxPrice != null
      ? resolvePriceBand(Math.max(0, initialFilters.maxPrice - 1))
      : initialFilters.minPrice != null
        ? resolvePriceBand(initialFilters.minPrice)
        : '');

  const searchBody = initialFilters.body || '';
  const searchMake = initialFilters.make || '';
  const searchModel =
    initialFilters.model || (!searchMake ? initialFilters.q : '');
  const searchKey = `${searchBody}|${searchMake}|${searchModel}|${inferredBudgetBand}|${initialTotalCount}`;

  useEffect(() => {
    if (!searchBody && !searchMake && !searchModel && !inferredBudgetBand) {
      return;
    }
    if (lastTrackedSearchRef.current === searchKey) {
      return;
    }
    lastTrackedSearchRef.current = searchKey;

    const timer = window.setTimeout(() => {
      trackSearchEvent({
        bodyType: searchBody || null,
        make: searchMake || null,
        model: searchModel || null,
        budgetBand: inferredBudgetBand || null,
        resultCount: initialTotalCount,
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    searchKey,
    searchBody,
    searchMake,
    searchModel,
    inferredBudgetBand,
    initialTotalCount,
  ]);

  // Local text drafts for range inputs (apply on blur/submit)
  const [rangeDraftState, setRangeDraftState] = useState<{
    forKey: string;
    drafts: RangeDrafts;
  } | null>(null);

  const rangeDrafts =
    rangeDraftState?.forKey === filterKey
      ? rangeDraftState.drafts
      : deriveRangeDrafts(initialFilters);

  const { minPriceLakh, maxPriceLakh, minYear, maxYear, minKm, maxKm } =
    rangeDrafts;

  function updateRangeDraft(field: keyof RangeDrafts, value: string) {
    setRangeDraftState((prev) => {
      const base =
        prev?.forKey === filterKey
          ? prev.drafts
          : deriveRangeDrafts(initialFilters);
      return {
        forKey: filterKey,
        drafts: { ...base, [field]: value },
      };
    });
  }

  const activeFilterCount = countActiveBrowseFilters(initialFilters);
  const nonSearchFilterCount = Math.max(
    0,
    activeFilterCount - (initialFilters.q ? 1 : 0)
  );
  const availableModels =
    initialFilters.make && facets.modelsByMake[initialFilters.make]
      ? facets.modelsByMake[initialFilters.make]
      : facets.allModels;

  function applyFilters(patch: Partial<BrowseFilters>) {
    const next: BrowseFilters = {
      ...initialFilters,
      ...patch,
    };
    const nextHref = buildBrowseHref(next);
    startFilterTransition(() => {
      router.push(nextHref, { scroll: false });
    });
  }

  function resetAllFilters() {
    setSearchDraftState({ forKey: filterKey, value: '' });
    startFilterTransition(() => {
      router.push('/cars', { scroll: false });
    });
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = searchQuery.trim();
    applyFilters({ q: cleaned });
  }

  function handleClearSearch() {
    setSearchDraftState({ forKey: filterKey, value: '' });
    if (initialFilters.q) {
      applyFilters({ q: '' });
    }
  }

  function applyRangeInputs(closeAfter = false) {
    const parsedMinPrice =
      minPriceLakh.trim() !== '' && Number(minPriceLakh) >= 0
        ? Math.round(Number(minPriceLakh) * 100_000)
        : null;
    const parsedMaxPrice =
      maxPriceLakh.trim() !== '' && Number(maxPriceLakh) >= 0
        ? Math.round(Number(maxPriceLakh) * 100_000)
        : null;
    const parsedMinYear =
      minYear.trim() !== '' && Number(minYear) >= 1980
        ? Math.round(Number(minYear))
        : null;
    const parsedMaxYear =
      maxYear.trim() !== '' && Number(maxYear) >= 1980
        ? Math.round(Number(maxYear))
        : null;
    const parsedMinKm =
      minKm.trim() !== '' && Number(minKm) >= 0
        ? Math.round(Number(minKm))
        : null;
    const parsedMaxKm =
      maxKm.trim() !== '' && Number(maxKm) >= 0
        ? Math.round(Number(maxKm))
        : null;

    applyFilters({
      budget:
        parsedMinPrice !== null || parsedMaxPrice !== null
          ? ''
          : initialFilters.budget,
      minPrice:
        parsedMinPrice !== null || parsedMaxPrice !== null
          ? parsedMinPrice
          : initialFilters.minPrice,
      maxPrice:
        parsedMinPrice !== null || parsedMaxPrice !== null
          ? parsedMaxPrice
          : initialFilters.maxPrice,
      minYear: parsedMinYear,
      maxYear: parsedMaxYear,
      minKm: parsedMinKm,
      maxKm: parsedMaxKm,
    });

    if (closeAfter) {
      setFiltersOpen(false);
    }
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadErrorState(null);

    try {
      const qs = buildBrowseQueryString(initialFilters);
      const url = `/api/inventory?${qs ? `${qs}&` : ''}offset=${items.length}&limit=12`;
      const res = await fetch(url);
      if (!res.ok) {
        setLoadErrorState({
          forKey: filterKey,
          message: 'Could not load more cars. Please try again.',
        });
        return;
      }
      const data = (await res.json()) as {
        items: BrowseCarCardItem[];
        hasMore: boolean;
      };
      setLoadedMoreState((prev) => {
        const currentExtra = prev?.forKey === filterKey ? prev.extraItems : [];
        const seen = new Set([
          ...initialItems.map((c) => c.id),
          ...currentExtra.map((c) => c.id),
        ]);
        const nextExtra = [...currentExtra];
        for (const row of data.items) {
          if (!seen.has(row.id)) nextExtra.push(row);
        }
        return {
          forKey: filterKey,
          extraItems: nextExtra,
          hasMore: data.hasMore,
        };
      });
    } catch {
      setLoadErrorState({
        forKey: filterKey,
        message: 'Network error while loading more cars.',
      });
    } finally {
      setLoadingMore(false);
    }
  }

  // Build removable active filter badges (non-search)
  const activeChips: { key: string; label: string; onRemove: () => void }[] =
    [];
  if (initialFilters.budget) {
    const preset = BUDGET_PRESETS.find((p) => p.id === initialFilters.budget);
    activeChips.push({
      key: 'budget',
      label: `Budget: ${preset?.label ?? initialFilters.budget}`,
      onRemove: () =>
        applyFilters({ budget: '', minPrice: null, maxPrice: null }),
    });
  } else if (
    initialFilters.minPrice != null ||
    initialFilters.maxPrice != null
  ) {
    const minL =
      initialFilters.minPrice != null
        ? `${initialFilters.minPrice / 100_000}L`
        : '0';
    const maxL =
      initialFilters.maxPrice != null
        ? `${initialFilters.maxPrice / 100_000}L`
        : 'Any';
    activeChips.push({
      key: 'price',
      label: `Price: ${minL} – ${maxL}`,
      onRemove: () => applyFilters({ minPrice: null, maxPrice: null }),
    });
  }
  if (initialFilters.body) {
    const bodyLabel =
      CAR_BODY_TYPES.find((b) => b.value === initialFilters.body)?.label ??
      initialFilters.body;
    activeChips.push({
      key: 'body',
      label: `Body: ${bodyLabel}`,
      onRemove: () => applyFilters({ body: '' }),
    });
  }
  if (initialFilters.make) {
    activeChips.push({
      key: 'make',
      label: `Make: ${initialFilters.make}`,
      onRemove: () => applyFilters({ make: '', model: '' }),
    });
  }
  if (initialFilters.model) {
    activeChips.push({
      key: 'model',
      label: `Model: ${initialFilters.model}`,
      onRemove: () => applyFilters({ model: '' }),
    });
  }
  if (initialFilters.fuel) {
    activeChips.push({
      key: 'fuel',
      label: `Fuel: ${initialFilters.fuel}`,
      onRemove: () => applyFilters({ fuel: '' }),
    });
  }
  if (initialFilters.transmission) {
    activeChips.push({
      key: 'transmission',
      label: initialFilters.transmission,
      onRemove: () => applyFilters({ transmission: '' }),
    });
  }
  if (initialFilters.owners) {
    activeChips.push({
      key: 'owners',
      label: `${initialFilters.owners === '1' ? '1st' : initialFilters.owners === '2' ? '2nd' : '3+'} owner`,
      onRemove: () => applyFilters({ owners: '' }),
    });
  }
  if (initialFilters.minYear != null || initialFilters.maxYear != null) {
    activeChips.push({
      key: 'year',
      label: `Year: ${initialFilters.minYear ?? 'Any'} – ${initialFilters.maxYear ?? 'Any'}`,
      onRemove: () => applyFilters({ minYear: null, maxYear: null }),
    });
  }
  if (initialFilters.minKm != null || initialFilters.maxKm != null) {
    activeChips.push({
      key: 'km',
      label: `KM: ${initialFilters.minKm?.toLocaleString('en-IN') ?? '0'} – ${initialFilters.maxKm?.toLocaleString('en-IN') ?? 'Any'}`,
      onRemove: () => applyFilters({ minKm: null, maxKm: null }),
    });
  }
  if (initialFilters.dealer) {
    const dealerName =
      facets.dealers.find((d) => d.slug === initialFilters.dealer)?.name ??
      initialFilters.dealer;
    activeChips.push({
      key: 'dealer',
      label: `Dealer: ${dealerName}`,
      onRemove: () => applyFilters({ dealer: '' }),
    });
  }
  if (initialFilters.area) {
    activeChips.push({
      key: 'area',
      label: `Area: ${initialFilters.area}`,
      onRemove: () => applyFilters({ area: '' }),
    });
  }

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Cars in Pune
        </h1>
        <p
          data-testid="browse-result-count"
          className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 tabular-nums"
        >
          {initialTotalCount} {initialTotalCount === 1 ? 'car' : 'cars'}{' '}
          available
          {initialFilters.q ? ` matching "${initialFilters.q}"` : ''}
        </p>
      </div>

      {/* Search bar + Add filter + Sort toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="Search cars in Pune"
          className="flex-1 flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) =>
                setSearchDraftState({
                  forKey: filterKey,
                  value: e.target.value,
                })
              }
              placeholder="Search make, model, fuel, or Pune area…"
              aria-label="Search cars in Pune"
              data-testid="cars-search-input"
              className="h-11 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-10 pr-9 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-zinc-950 dark:focus:border-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-950/10 dark:focus:ring-zinc-100/10"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                data-testid="cars-search-clear"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            data-testid="cars-search-submit"
            className="h-11 px-4 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.99] transition whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="cars-filter-panel"
            data-testid="add-filter-toggle"
            className={`h-11 px-3.5 inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition whitespace-nowrap shrink-0 ${
              filtersOpen || nonSearchFilterCount > 0
                ? 'border-zinc-950 bg-zinc-950 text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200'
                : 'border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {filtersOpen ? (
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : nonSearchFilterCount > 0 ? (
              <SlidersHorizontal
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {filtersOpen
                ? 'Hide filters'
                : nonSearchFilterCount > 0
                  ? `Add filter (${nonSearchFilterCount})`
                  : 'Add filter'}
            </span>
          </button>

          <div className="flex-1 sm:flex-initial">
            <label htmlFor="browse-sort" className="sr-only">
              Sort cars
            </label>
            <select
              id="browse-sort"
              value={initialFilters.sort}
              onChange={(e) =>
                applyFilters({ sort: e.target.value as BrowseSort })
              }
              className="h-11 w-full sm:w-auto rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-sm font-medium text-zinc-950 dark:text-zinc-100"
            >
              {BROWSE_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active filter summary chips */}
      {activeChips.length > 0 && (
        <div
          data-testid="active-filter-chips"
          className="flex flex-wrap items-center gap-2"
        >
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="min-h-[34px] pl-3 pr-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
            >
              <span>{chip.label}</span>
              <X
                className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
                aria-hidden="true"
              />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300 px-1.5 py-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Collapsible Filter Panel (hidden until user clicks Add filter) */}
      {filtersOpen && (
        <section
          id="cars-filter-panel"
          data-testid="cars-filter-panel"
          aria-label="Filter cars"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Filter cars
            </h2>
            <div className="flex items-center gap-3">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300"
                >
                  Clear all ({activeFilterCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Budget row */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Budget
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {BUDGET_PRESETS.map((preset) => {
                const active = initialFilters.budget === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      applyFilters({
                        budget: active ? '' : preset.id,
                        minPrice: null,
                        maxPrice: null,
                      })
                    }
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:ml-auto">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.5"
                  aria-label="Minimum budget in Lakh"
                  placeholder="Min (L)"
                  value={minPriceLakh}
                  onChange={(e) =>
                    updateRangeDraft('minPriceLakh', e.target.value)
                  }
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 sm:w-28 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.5"
                  aria-label="Maximum budget in Lakh"
                  placeholder="Max (L)"
                  value={maxPriceLakh}
                  onChange={(e) =>
                    updateRangeDraft('maxPriceLakh', e.target.value)
                  }
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 sm:w-28 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
              </div>
            </div>
          </div>

          {/* Multi-column filters grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Body type */}
            <div className="space-y-1.5">
              <label
                htmlFor="filter-body"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Body type
              </label>
              <select
                id="filter-body"
                value={initialFilters.body}
                onChange={(e) =>
                  applyFilters({ body: e.target.value as CarBodyType | '' })
                }
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All body types</option>
                {CAR_BODY_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Make */}
            <div className="space-y-1.5">
              <label
                htmlFor="filter-make"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Make
              </label>
              <select
                id="filter-make"
                value={initialFilters.make}
                onChange={(e) =>
                  applyFilters({ make: e.target.value, model: '' })
                }
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All makes</option>
                {facets.makes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Model */}
            <div className="space-y-1.5">
              <label
                htmlFor="filter-model"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Model
              </label>
              <select
                id="filter-model"
                value={initialFilters.model}
                onChange={(e) => applyFilters({ model: e.target.value })}
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All models</option>
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>

            {/* Fuel */}
            <div className="space-y-1.5">
              <label
                htmlFor="filter-fuel"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Fuel
              </label>
              <select
                id="filter-fuel"
                value={initialFilters.fuel}
                onChange={(e) => applyFilters({ fuel: e.target.value })}
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All fuels</option>
                {facets.fuels.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            {/* Transmission */}
            <div className="space-y-1.5">
              <label
                htmlFor="filter-transmission"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Transmission
              </label>
              <select
                id="filter-transmission"
                value={initialFilters.transmission}
                onChange={(e) =>
                  applyFilters({ transmission: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All transmissions</option>
                {facets.transmissions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Owners */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Owners
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {OWNERS_OPTIONS.map((opt) => {
                  const active = initialFilters.owners === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        applyFilters({ owners: active ? '' : opt.value })
                      }
                      className={`h-10 rounded-lg border text-xs font-semibold transition ${
                        active
                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Year range */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Year
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="Minimum year"
                  placeholder="From"
                  value={minYear}
                  onChange={(e) => updateRangeDraft('minYear', e.target.value)}
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="Maximum year"
                  placeholder="To"
                  value={maxYear}
                  onChange={(e) => updateRangeDraft('maxYear', e.target.value)}
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* KM range */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                KM driven
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="Minimum kilometres"
                  placeholder="Min km"
                  value={minKm}
                  onChange={(e) => updateRangeDraft('minKm', e.target.value)}
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="Maximum kilometres"
                  placeholder="Max km"
                  value={maxKm}
                  onChange={(e) => updateRangeDraft('maxKm', e.target.value)}
                  onBlur={() => applyRangeInputs(false)}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Dealer */}
            <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
              <label
                htmlFor="filter-dealer"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Dealer
              </label>
              <select
                id="filter-dealer"
                value={initialFilters.dealer}
                onChange={(e) => applyFilters({ dealer: e.target.value })}
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All dealers</option>
                {facets.dealers.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name} ({d.area})
                  </option>
                ))}
              </select>
            </div>

            {/* Area */}
            <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
              <label
                htmlFor="filter-area"
                className="block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
              >
                Pune area
              </label>
              <select
                id="filter-area"
                value={initialFilters.area}
                onChange={(e) => applyFilters({ area: e.target.value })}
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-950 dark:text-zinc-50"
              >
                <option value="">All areas</option>
                {facets.areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => applyRangeInputs(true)}
              data-testid="apply-filters-btn"
              className="h-10 px-5 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-xs sm:text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
            >
              Apply filters
            </button>
          </div>
        </section>
      )}

      {initialModelPriceRange && (
        <div
          data-testid="model-price-range"
          className="rounded-2xl border border-blue-200 dark:border-sky-800/70 bg-blue-50/70 dark:bg-sky-950/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
        >
          <p className="font-semibold text-zinc-950 dark:text-zinc-50">
            {initialModelPriceRange.modelLabel} across{' '}
            <span className="tabular-nums">
              {initialModelPriceRange.dealerCount}{' '}
              {initialModelPriceRange.dealerCount === 1 ? 'dealer' : 'dealers'}
            </span>
          </p>
          <p className="font-bold text-blue-900 dark:text-sky-300 tabular-nums">
            {initialModelPriceRange.minPrice === initialModelPriceRange.maxPrice
              ? formatPriceInr(initialModelPriceRange.minPrice)
              : `${formatPriceInr(initialModelPriceRange.minPrice)} – ${formatPriceInr(initialModelPriceRange.maxPrice)}`}{' '}
            <span className="font-normal text-zinc-600 dark:text-zinc-400">
              ({initialModelPriceRange.carCount}{' '}
              {initialModelPriceRange.carCount === 1 ? 'listing' : 'listings'})
            </span>
          </p>
        </div>
      )}

      {/* Full-width Cars Grid */}
      <div
        aria-busy={isFiltering}
        data-testid="browse-results-region"
        className={`min-w-0 transition-opacity duration-150 ${
          isFiltering ? 'opacity-60' : 'opacity-100'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={filterKey || 'all'}
            initial={{
              opacity: 0,
              y: prefersReducedMotion ? 0 : 6,
            }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="space-y-6"
          >
            {items.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-12 text-center space-y-3">
                <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  No cars match these filters
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Try adjusting your search or clearing a filter.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  data-testid="browse-cars-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {items.map((car, index) => {
                    const isAppended = index >= initialItems.length;
                    return (
                      <motion.div
                        key={car.id}
                        initial={
                          isAppended
                            ? {
                                opacity: 0,
                                y: prefersReducedMotion ? 0 : 6,
                              }
                            : false
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.01 : 0.18,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <CarSilhouetteCard car={car} />
                      </motion.div>
                    );
                  })}
                </div>

                {loadError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-800 dark:text-red-300"
                  >
                    {loadError}
                  </p>
                )}

                {hasMore && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      data-testid="browse-load-more"
                      className="h-12 px-8 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-950 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition disabled:opacity-50"
                    >
                      {loadingMore ? 'Loading…' : 'Load more cars'}
                    </button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
