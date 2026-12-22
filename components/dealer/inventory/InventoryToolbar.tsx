'use client';

import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  CAR_SORT_OPTIONS,
  type CarPlateFilter,
  type CarSortOption,
  type CarStatusFilter,
  type CarVisibilityFilter,
} from '@/lib/dealer-utils';

const STATUS_TABS: readonly { value: CarStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'sold', label: 'Sold' },
];

interface InventoryToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: CarStatusFilter;
  onStatusChange: (value: CarStatusFilter) => void;
  counts: {
    all: number;
    active: number;
    draft: number;
    sold: number;
  };
  sortOption: CarSortOption;
  onSortChange: (value: CarSortOption) => void;
  visibilityFilter: CarVisibilityFilter;
  onVisibilityChange: (value: CarVisibilityFilter) => void;
  plateFilter: CarPlateFilter;
  onPlateChange: (value: CarPlateFilter) => void;
  onResetExtraFilters: () => void;
}

export function InventoryToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  counts,
  sortOption,
  onSortChange,
  visibilityFilter,
  onVisibilityChange,
  plateFilter,
  onPlateChange,
  onResetExtraFilters,
}: InventoryToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeExtraCount =
    (visibilityFilter !== 'all' ? 1 : 0) + (plateFilter !== 'all' ? 1 : 0);

  return (
    <div
      data-testid="inventory-sticky-toolbar"
      className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-slate-50/95 backdrop-blur-xs"
    >
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 space-y-2.5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Search input */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="search-reg" className="sr-only">
              Search by registration number, make, or model
            </label>
            <input
              id="search-reg"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search plate, make, or model"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-0.5 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Sort + Filters controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex-1 sm:flex-initial">
              <label htmlFor="inventory-sort" className="sr-only">
                Sort cars
              </label>
              <select
                id="inventory-sort"
                data-testid="inventory-sort-select"
                value={sortOption}
                onChange={(e) => onSortChange(e.target.value as CarSortOption)}
                className="h-11 w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
              >
                {CAR_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-expanded={filtersOpen}
              data-testid="inventory-filters-btn"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`h-11 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                activeExtraCount > 0 || filtersOpen
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Filters</span>
              {activeExtraCount > 0 && (
                <span
                  data-testid="inventory-filters-count"
                  className="ml-0.5 rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-bold tabular-nums"
                >
                  {activeExtraCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Status tabs */}
        <div
          role="tablist"
          aria-label="Filter cars by status"
          className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`status-tab-${tab.value}`}
                onClick={() => onStatusChange(tab.value)}
                className={`min-h-[44px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label} ({counts[tab.value]})
              </button>
            );
          })}
        </div>

        {/* Collapsible extra filters */}
        {filtersOpen && (
          <div
            data-testid="inventory-filters-panel"
            className="pt-2.5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-700">
                  Listing visibility
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { value: 'all', label: 'All' },
                      { value: 'public', label: 'Public' },
                      { value: 'link_only', label: 'Link only' },
                    ] as const
                  ).map((opt) => {
                    const active = visibilityFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        data-testid={`filter-visibility-${opt.value}`}
                        onClick={() => onVisibilityChange(opt.value)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                          active
                            ? 'border-slate-950 bg-slate-950 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-700">
                  Registration plate
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { value: 'all', label: 'All' },
                      { value: 'shown', label: 'Plate shown' },
                      { value: 'hidden', label: 'RC masked' },
                    ] as const
                  ).map((opt) => {
                    const active = plateFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        data-testid={`filter-plate-${opt.value}`}
                        onClick={() => onPlateChange(opt.value)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                          active
                            ? 'border-slate-950 bg-slate-950 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeExtraCount > 0 && (
              <button
                type="button"
                onClick={onResetExtraFilters}
                className="min-h-[44px] px-3 rounded-lg text-xs font-semibold text-[#C23B22] hover:bg-red-50 transition-colors whitespace-nowrap self-start sm:self-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
