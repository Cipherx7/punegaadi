import type { Metadata } from 'next';
import {
  buildBrowseQueryString,
  parseBrowseFilters,
} from '@/lib/browse-filters';
import {
  getBrowseFilterFacets,
  queryBrowseCars,
} from '@/lib/browse-queries';
import { BrowseInventoryClient } from '@/components/buyer/BrowseInventoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cars in Pune · PuneGaadi',
  description:
    'Browse verified used cars across Pune dealers by budget, body type, make, model, fuel, transmission, and locality.',
};

export default async function BrowseCarsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const filters = parseBrowseFilters(resolvedParams);

  const [result, facets] = await Promise.all([
    queryBrowseCars(filters, { offset: 0, limit: 12 }),
    getBrowseFilterFacets(),
  ]);

  const filterKey = buildBrowseQueryString(filters);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <BrowseInventoryClient
        filterKey={filterKey}
        initialFilters={filters}
        initialItems={result.items}
        initialTotalCount={result.totalCount}
        initialHasMore={result.hasMore}
        initialModelPriceRange={result.modelPriceRange}
        facets={facets}
      />
    </div>
  );
}
