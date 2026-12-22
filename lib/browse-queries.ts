import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { carPhotos, cars, dailyCarStats, dealers } from '../src/db/schema.ts';
import { publicBrowseCarsWhere } from '../src/db/policies.ts';
import { ensureFreshRollups } from './analytics-rollup';
import { rankMostViewedCars, rankTopDealers } from './analytics';
import type { BrowseFilters } from './browse-filters';
import type { CarBodyType } from './car-validation';
import {
  formatPublicRegistrationLabel,
  resolveCarPublicPathSegment,
} from './registration';

export interface BrowseCarCardItem {
  id: string;
  publicSlug: string;
  showRegNumber: boolean;
  regNumber: string | null;
  regNumberDisplay: string;
  make: string;
  model: string;
  variant: string | null;
  bodyType: CarBodyType;
  year: number;
  fuel: string;
  transmission: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  color: string | null;
  dealerName: string;
  dealerSlug: string;
  area: string;
  coverUrl: string | null;
}

async function attachBrowseCoverUrls<T extends { id: string }>(
  items: T[]
): Promise<(T & { coverUrl: string | null })[]> {
  if (items.length === 0) return [];
  const ids = items.map((i) => i.id);
  const photoRows = await db
    .select({
      carId: carPhotos.carId,
      url: carPhotos.url,
      position: carPhotos.position,
    })
    .from(carPhotos)
    .where(inArray(carPhotos.carId, ids))
    .orderBy(asc(carPhotos.position));

  const coverMap = new Map<string, string>();
  for (const p of photoRows) {
    if (!coverMap.has(p.carId)) {
      coverMap.set(p.carId, p.url);
    }
  }

  return items.map((item) => ({
    ...item,
    coverUrl: coverMap.get(item.id) ?? null,
  }));
}

export interface ModelPriceRange {
  modelLabel: string;
  minPrice: number;
  maxPrice: number;
  carCount: number;
  dealerCount: number;
}

export interface BrowseFacets {
  makes: string[];
  modelsByMake: Record<string, string[]>;
  allModels: string[];
  fuels: string[];
  transmissions: string[];
  areas: string[];
  dealers: { slug: string; name: string; area: string }[];
}

export interface HomeInventorySuggestion {
  make: string;
  model: string;
  label: string;
  count: number;
}

export interface HomeMostViewedCarItem extends BrowseCarCardItem {
  views: number;
}

export interface HomeTopDealerRow {
  id: string;
  name: string;
  slug: string;
  area: string;
  sellerType: 'dealer' | 'individual';
  activeCarCount: number;
  totalViews: number;
  score: number;
}

const effectiveAreaSql = sql<string>`CASE WHEN ${cars.locationSameAsDealer} THEN ${dealers.area} ELSE COALESCE(NULLIF(${cars.locationArea}, ''), ${dealers.area}) END`;

function buildWhereConditions(filters: BrowseFilters): SQL {
  const conditions: SQL[] = [publicBrowseCarsWhere()!];

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const normalizedPlate = filters.q.replace(/[^a-z0-9]/gi, '').toUpperCase();
    const searchCond = or(
      ilike(cars.make, pattern),
      ilike(cars.model, pattern),
      ilike(sql`${cars.make} || ' ' || ${cars.model}`, pattern),
      ilike(sql`COALESCE(${cars.variant}, '')`, pattern),
      ilike(cars.fuel, pattern),
      ilike(dealers.area, pattern),
      ilike(sql`COALESCE(${cars.locationArea}, '')`, pattern),
      ilike(dealers.name, pattern),
      ...(normalizedPlate.length >= 2
        ? [
            and(
              eq(cars.plateVisibility, 'shown'),
              eq(cars.showRegNumber, true),
              ilike(cars.regNumber, `%${normalizedPlate}%`)
            ),
          ]
        : [])
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (filters.minPrice != null) {
    conditions.push(gte(cars.priceInr, filters.minPrice));
  }
  if (filters.maxPrice != null) {
    conditions.push(lte(cars.priceInr, filters.maxPrice));
  }
  if (filters.body) {
    conditions.push(eq(cars.bodyType, filters.body));
  }
  if (filters.make) {
    conditions.push(ilike(cars.make, filters.make));
  }
  if (filters.model) {
    conditions.push(ilike(cars.model, filters.model));
  }
  if (filters.fuel) {
    conditions.push(ilike(cars.fuel, filters.fuel));
  }
  if (filters.transmission) {
    conditions.push(ilike(cars.transmission, filters.transmission));
  }
  if (filters.owners === '1') {
    conditions.push(eq(cars.ownerCount, 1));
  } else if (filters.owners === '2') {
    conditions.push(eq(cars.ownerCount, 2));
  } else if (filters.owners === '3+') {
    conditions.push(gte(cars.ownerCount, 3));
  }
  if (filters.minYear != null) {
    conditions.push(gte(cars.year, filters.minYear));
  }
  if (filters.maxYear != null) {
    conditions.push(lte(cars.year, filters.maxYear));
  }
  if (filters.minKm != null) {
    conditions.push(gte(cars.kmDriven, filters.minKm));
  }
  if (filters.maxKm != null) {
    conditions.push(lte(cars.kmDriven, filters.maxKm));
  }
  if (filters.dealer) {
    conditions.push(eq(dealers.slug, filters.dealer));
  }
  if (filters.area) {
    conditions.push(ilike(effectiveAreaSql, filters.area));
  }

  return and(...conditions)!;
}

export async function queryBrowseCars(
  filters: BrowseFilters,
  options: { offset?: number; limit?: number } = {}
): Promise<{
  items: BrowseCarCardItem[];
  totalCount: number;
  hasMore: boolean;
  modelPriceRange: ModelPriceRange | null;
}> {
  const offset = Math.max(0, options.offset ?? 0);
  const limit = Math.min(24, Math.max(1, options.limit ?? 12));

  try {
    const whereClause = buildWhereConditions(filters);

    const orderByClause =
      filters.sort === 'price_asc'
        ? [asc(cars.priceInr), desc(cars.createdAt)]
        : filters.sort === 'price_desc'
          ? [desc(cars.priceInr), desc(cars.createdAt)]
          : filters.sort === 'km_asc'
            ? [asc(cars.kmDriven), desc(cars.createdAt)]
            : [desc(cars.createdAt)];

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(whereClause);

    const totalCount = countResult?.count ?? 0;

    const rows = await db
      .select({
        id: cars.id,
        regNumber: cars.regNumber,
        publicSlug: cars.publicSlug,
        publicId: cars.publicId,
        plateVisibility: cars.plateVisibility,
        showRegNumber: cars.showRegNumber,
        make: cars.make,
        model: cars.model,
        variant: cars.variant,
        bodyType: cars.bodyType,
        year: cars.year,
        fuel: cars.fuel,
        transmission: cars.transmission,
        kmDriven: cars.kmDriven,
        ownerCount: cars.ownerCount,
        priceInr: cars.priceInr,
        color: cars.color,
        dealerName: dealers.name,
        dealerSlug: dealers.slug,
        area: effectiveAreaSql,
      })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(whereClause)
      .orderBy(...orderByClause)
      .limit(limit)
      .offset(offset);

    let modelPriceRange: ModelPriceRange | null = null;
    if (filters.model) {
      const rangeConditions: SQL[] = [
        publicBrowseCarsWhere()!,
        ilike(cars.model, filters.model),
      ];
      if (filters.make) {
        rangeConditions.push(ilike(cars.make, filters.make));
      }

      const [rangeRow] = await db
        .select({
          minPrice: sql<number | null>`min(${cars.priceInr})::int`,
          maxPrice: sql<number | null>`max(${cars.priceInr})::int`,
          carCount: sql<number>`count(*)::int`,
          dealerCount: sql<number>`count(distinct ${cars.dealerId})::int`,
        })
        .from(cars)
        .where(and(...rangeConditions));

      if (
        rangeRow &&
        rangeRow.carCount > 0 &&
        rangeRow.minPrice !== null &&
        rangeRow.maxPrice !== null
      ) {
        modelPriceRange = {
          modelLabel: filters.make
            ? `${filters.make} ${filters.model}`
            : filters.model,
          minPrice: rangeRow.minPrice,
          maxPrice: rangeRow.maxPrice,
          carCount: rangeRow.carCount,
          dealerCount: rangeRow.dealerCount,
        };
      }
    }

    const sanitizedRows = rows.map((row) => {
      const show = row.plateVisibility === 'shown' && row.showRegNumber;
      const slug = resolveCarPublicPathSegment({
        regNumber: row.regNumber,
        plateVisibility: show ? 'shown' : 'hidden',
        publicId: row.publicId,
        publicSlug: row.publicSlug,
      });
      return {
        ...row,
        showRegNumber: show,
        publicSlug: slug || (row.publicSlug ?? ''),
        regNumber: show ? row.regNumber : null,
        regNumberDisplay: formatPublicRegistrationLabel(row.regNumber, show),
      };
    });

    const itemsWithCovers = await attachBrowseCoverUrls(sanitizedRows);

    return {
      items: itemsWithCovers,
      totalCount,
      hasMore: offset + rows.length < totalCount,
      modelPriceRange,
    };
  } catch (error) {
    console.error('Database query failed in queryBrowseCars:', error);
    return {
      items: [],
      totalCount: 0,
      hasMore: false,
      modelPriceRange: null,
    };
  }
}

export async function getBrowseFilterFacets(): Promise<BrowseFacets> {
  try {
    const rows = await db
      .select({
        make: cars.make,
        model: cars.model,
        fuel: cars.fuel,
        transmission: cars.transmission,
        area: effectiveAreaSql,
        dealerSlug: dealers.slug,
        dealerName: dealers.name,
      })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(publicBrowseCarsWhere());

    const makesSet = new Set<string>();
    const modelsMap = new Map<string, Set<string>>();
    const allModelsSet = new Set<string>();
    const fuelsSet = new Set<string>();
    const transSet = new Set<string>();
    const areasSet = new Set<string>();
    const dealerMap = new Map<string, { slug: string; name: string; area: string }>();

    for (const r of rows) {
      makesSet.add(r.make);
      allModelsSet.add(r.model);
      if (!modelsMap.has(r.make)) modelsMap.set(r.make, new Set());
      modelsMap.get(r.make)!.add(r.model);
      fuelsSet.add(r.fuel);
      transSet.add(r.transmission);
      areasSet.add(r.area);
      if (!dealerMap.has(r.dealerSlug)) {
        dealerMap.set(r.dealerSlug, {
          slug: r.dealerSlug,
          name: r.dealerName,
          area: r.area,
        });
      }
    }

    const modelsByMake: Record<string, string[]> = {};
    for (const [make, set] of modelsMap.entries()) {
      modelsByMake[make] = Array.from(set).sort((a, b) => a.localeCompare(b));
    }

    return {
      makes: Array.from(makesSet).sort((a, b) => a.localeCompare(b)),
      modelsByMake,
      allModels: Array.from(allModelsSet).sort((a, b) => a.localeCompare(b)),
      fuels: Array.from(fuelsSet).sort((a, b) => a.localeCompare(b)),
      transmissions: Array.from(transSet).sort((a, b) => a.localeCompare(b)),
      areas: Array.from(areasSet).sort((a, b) => a.localeCompare(b)),
      dealers: Array.from(dealerMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    };
  } catch (error) {
    console.error('Database query failed in getBrowseFilterFacets:', error);
    return {
      makes: [],
      modelsByMake: {},
      allModels: [],
      fuels: [],
      transmissions: [],
      areas: [],
      dealers: [],
    };
  }
}

export async function getHomePageData(): Promise<{
  totalActiveCars: number;
  totalDealerCount: number;
  suggestions: HomeInventorySuggestion[];
  mostViewedCars: HomeMostViewedCarItem[];
  topDealers: HomeTopDealerRow[];
}> {
  try {
    await ensureFreshRollups().catch(() => {});

    const [activeRows, allDealers, carViewRows, dealerViewRows] =
      await Promise.all([
        db
          .select({
            id: cars.id,
            regNumber: cars.regNumber,
            publicSlug: cars.publicSlug,
            publicId: cars.publicId,
            plateVisibility: cars.plateVisibility,
            showRegNumber: cars.showRegNumber,
            make: cars.make,
            model: cars.model,
            variant: cars.variant,
            bodyType: cars.bodyType,
            year: cars.year,
            fuel: cars.fuel,
            transmission: cars.transmission,
            kmDriven: cars.kmDriven,
            ownerCount: cars.ownerCount,
            priceInr: cars.priceInr,
            color: cars.color,
            createdAt: cars.createdAt,
            dealerId: cars.dealerId,
            dealerName: dealers.name,
            dealerSlug: dealers.slug,
            area: effectiveAreaSql,
          })
          .from(cars)
          .innerJoin(dealers, eq(cars.dealerId, dealers.id))
          .where(publicBrowseCarsWhere())
          .orderBy(desc(cars.createdAt)),
        db
          .select({
            id: dealers.id,
            name: dealers.name,
            slug: dealers.slug,
            area: dealers.area,
            sellerType: dealers.sellerType,
          })
          .from(dealers)
          .orderBy(asc(dealers.name)),
        db
          .select({
            carId: dailyCarStats.carId,
            views: sql<number>`coalesce(sum(${dailyCarStats.views}), 0)::int`,
          })
          .from(dailyCarStats)
          .groupBy(dailyCarStats.carId),
        db
          .select({
            dealerId: dailyCarStats.dealerId,
            views: sql<number>`coalesce(sum(${dailyCarStats.views}), 0)::int`,
          })
          .from(dailyCarStats)
          .groupBy(dailyCarStats.dealerId),
      ]);

    const suggestionMap = new Map<string, HomeInventorySuggestion>();
    const countByDealer = new Map<string, number>();

    for (const row of activeRows) {
      const key = `${row.make.toLowerCase()}::${row.model.toLowerCase()}`;
      const existing = suggestionMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        suggestionMap.set(key, {
          make: row.make,
          model: row.model,
          label: `${row.make} ${row.model}`,
          count: 1,
        });
      }

      countByDealer.set(
        row.dealerId,
        (countByDealer.get(row.dealerId) ?? 0) + 1
      );
    }

    const suggestions = Array.from(suggestionMap.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );

    const viewsByCar = new Map<string, number>();
    for (const row of carViewRows) {
      viewsByCar.set(row.carId, row.views);
    }

    const viewsByDealer = new Map<string, number>();
    for (const row of dealerViewRows) {
      viewsByDealer.set(row.dealerId, row.views);
    }

    const topViewedRaw = rankMostViewedCars(
      activeRows.map((row) => {
        const show = row.plateVisibility === 'shown' && row.showRegNumber;
        const slug = resolveCarPublicPathSegment({
          regNumber: row.regNumber,
          plateVisibility: show ? 'shown' : 'hidden',
          publicId: row.publicId,
          publicSlug: row.publicSlug,
        });
        return {
          ...row,
          showRegNumber: show,
          publicSlug: slug || (row.publicSlug ?? ''),
          regNumber: show ? row.regNumber : null,
          regNumberDisplay: formatPublicRegistrationLabel(row.regNumber, show),
          views: viewsByCar.get(row.id) ?? 0,
        };
      }),
      6
    ).map(({ createdAt: _createdAt, dealerId: _dealerId, ...card }) => card);

    const mostViewedCars: HomeMostViewedCarItem[] =
      await attachBrowseCoverUrls(topViewedRaw);

    const topDealers: HomeTopDealerRow[] = rankTopDealers(
      allDealers.map((d) => ({
        ...d,
        activeCarCount: countByDealer.get(d.id) ?? 0,
        totalViews: viewsByDealer.get(d.id) ?? 0,
      })),
      6
    );

    return {
      totalActiveCars: activeRows.length,
      totalDealerCount: allDealers.length,
      suggestions,
      mostViewedCars,
      topDealers,
    };
  } catch (error) {
    console.error('Database query failed in getHomePageData:', error);
    return {
      totalActiveCars: 0,
      totalDealerCount: 0,
      suggestions: [],
      mostViewedCars: [],
      topDealers: [],
    };
  }
}
