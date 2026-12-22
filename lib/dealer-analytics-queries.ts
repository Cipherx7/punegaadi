import { and, asc, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import {
  carPhotos,
  cars,
  dailyCarStats,
  searchEvents,
} from '../src/db/schema.ts';
import { ownedDailyStatsWhere } from '../src/db/policies.ts';
import type { CarBodyType } from './car-validation';
import {
  BODY_TYPE_LABELS,
  EVENT_SOURCE_LABELS,
  PRICE_BAND_LABELS,
  PRICE_BAND_ORDER,
  computeCarHintBadges,
  computeEnquiryRate,
  computePeriodChange,
  computeRatePointChange,
  computeStockGaps,
  resolvePriceBand,
  type AnalyticsEventSource,
  type CarPerformanceHint,
  type PeriodDelta,
  type PriceBandId,
  type StockGapsResult,
} from './analytics';
import { ensureFreshRollups } from './analytics-rollup';

export type InsightsRangeDays = 7 | 30 | 90;

export function parseInsightsRangeDays(
  raw: string | null | undefined
): InsightsRangeDays {
  if (raw === '7') return 7;
  if (raw === '90') return 90;
  return 30;
}

function getIstDateKey(date: Date): string {
  // Format YYYY-MM-DD in Asia/Kolkata (+05:30)
  const istMs = date.getTime() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function addDaysToIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function formatShortDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export interface DealerCar7dStats {
  views7d: number;
  waTaps7d: number;
}

export async function getDealerLast7DaysCarStats(
  dealerId: string
): Promise<Map<string, DealerCar7dStats>> {
  const map = new Map<string, DealerCar7dStats>();
  try {
    await ensureFreshRollups();

    const todayKey = getIstDateKey(new Date());
    const startKey = addDaysToIsoDate(todayKey, -6);

    const rows = await db
      .select({
        carId: dailyCarStats.carId,
        views: sql<number>`COALESCE(SUM(${dailyCarStats.views}), 0)::int`,
        waTaps: sql<number>`COALESCE(SUM(${dailyCarStats.waTaps}), 0)::int`,
      })
      .from(dailyCarStats)
      .where(
        and(
          ownedDailyStatsWhere(dealerId),
          gte(dailyCarStats.day, startKey),
          lte(dailyCarStats.day, todayKey)
        )
      )
      .groupBy(dailyCarStats.carId);

    for (const row of rows) {
      map.set(row.carId, {
        views7d: Number(row.views ?? 0),
        waTaps7d: Number(row.waTaps ?? 0),
      });
    }
  } catch (error) {
    console.error('Could not load 7-day car stats:', error);
  }
  return map;
}

export interface InsightsSummaryMetric {
  value: number;
  previous: number;
  change: PeriodDelta;
}

export interface InsightsTimeSeriesPoint {
  day: string;
  label: string;
  views: number;
  waTaps: number;
}

export interface InsightsTopCarRow {
  carId: string;
  regNumber: string;
  year: number;
  make: string;
  model: string;
  variant: string | null;
  priceInr: number;
  status: 'draft' | 'active' | 'sold';
  thumbnailUrl: string | null;
  views: number;
  uniqueVisitors: number;
  waTaps: number;
  callTaps: number;
  enquiryRate: number;
  shares: number;
  daysListed: number;
  hint: CarPerformanceHint;
}

export interface BodyTypeDemandRow {
  bodyType: CarBodyType;
  label: string;
  views: number;
  viewsSharePct: number;
  stockCount: number;
  stockSharePct: number;
}

export interface BrandDemandRow {
  make: string;
  views: number;
  dealerActiveCount: number;
}

export interface PriceBandDemandRow {
  band: PriceBandId;
  label: string;
  views: number;
  dealerActiveCount: number;
}

export interface SourceBreakdownRow {
  source: AnalyticsEventSource;
  label: string;
  views: number;
  sharePct: number;
  waTaps: number;
  callTaps: number;
}

export interface DealerInsightsPayload {
  rangeDays: InsightsRangeDays;
  periodStart: string;
  periodEnd: string;
  hasAnyData: boolean;
  activeStockCount: number;
  shareableCar: {
    id: string;
    regNumber: string;
    publicSlug: string;
    showRegNumber: boolean;
    make: string;
    model: string;
    variant: string | null;
    year: number;
    priceInr: number;
    kmDriven: number;
    fuel: string;
    transmission: string;
    ownerCount: number;
    color: string | null;
    keysCount: number | null;
    accidentFree: boolean | null;
    pendingWork: string | null;
    pendingWorkIncludedInPrice: boolean | null;
  } | null;
  summary: {
    views: InsightsSummaryMetric;
    uniqueVisitors: InsightsSummaryMetric;
    waTaps: InsightsSummaryMetric;
    callTaps: InsightsSummaryMetric;
    enquiryRate: InsightsSummaryMetric;
  };
  timeSeries: InsightsTimeSeriesPoint[];
  topCars: InsightsTopCarRow[];
  bodyTypeDemand: BodyTypeDemandRow[];
  brandDemand: BrandDemandRow[];
  priceBandDemand: PriceBandDemandRow[];
  sourceBreakdown: SourceBreakdownRow[];
  stockGaps: StockGapsResult;
}

export async function getDealerInsightsData(
  dealerId: string,
  rangeDays: InsightsRangeDays
): Promise<DealerInsightsPayload> {
  await ensureFreshRollups();

  const now = new Date();
  const todayKey = getIstDateKey(now);
  const currentStartKey = addDaysToIsoDate(todayKey, -(rangeDays - 1));
  const previousEndKey = addDaysToIsoDate(currentStartKey, -1);
  const previousStartKey = addDaysToIsoDate(previousEndKey, -(rangeDays - 1));

  // Query 1: Dealer's own cars (for stock comparison, thumbnails, and 0-view rows)
  const dealerCarRows = await db
    .select({
      id: cars.id,
      regNumber: cars.regNumber,
      publicSlug: cars.publicSlug,
      showRegNumber: cars.showRegNumber,
      year: cars.year,
      make: cars.make,
      model: cars.model,
      variant: cars.variant,
      bodyType: cars.bodyType,
      fuel: cars.fuel,
      transmission: cars.transmission,
      ownerCount: cars.ownerCount,
      color: cars.color,
      keysCount: cars.keysCount,
      accidentFree: cars.accidentFree,
      pendingWork: cars.pendingWork,
      pendingWorkIncludedInPrice: cars.pendingWorkIncludedInPrice,
      kmDriven: cars.kmDriven,
      priceInr: cars.priceInr,
      status: cars.status,
      createdAt: cars.createdAt,
      updatedAt: cars.updatedAt,
    })
    .from(cars)
    .where(eq(cars.dealerId, dealerId))
    .orderBy(desc(cars.updatedAt));

  const carById = new Map(dealerCarRows.map((c) => [c.id, c]));
  const activeCars = dealerCarRows.filter((c) => c.status === 'active');

  // Thumbnails for dealer's cars
  const thumbByCarId = new Map<string, string>();
  if (dealerCarRows.length > 0) {
    const photoRows = await db
      .select({
        carId: carPhotos.carId,
        url: carPhotos.url,
        position: carPhotos.position,
      })
      .from(carPhotos)
      .where(
        inArray(
          carPhotos.carId,
          dealerCarRows.map((c) => c.id)
        )
      )
      .orderBy(asc(carPhotos.position));

    for (const p of photoRows) {
      if (!thumbByCarId.has(p.carId)) {
        thumbByCarId.set(p.carId, p.url);
      }
    }
  }

  // Query 2: Daily rollups strictly scoped to this dealer for [previousStartKey .. todayKey]
  const statRows = await db
    .select({
      day: dailyCarStats.day,
      carId: dailyCarStats.carId,
      source: dailyCarStats.source,
      views: dailyCarStats.views,
      uniqueVisitors: dailyCarStats.uniqueVisitors,
      waTaps: dailyCarStats.waTaps,
      callTaps: dailyCarStats.callTaps,
      shares: dailyCarStats.shares,
    })
    .from(dailyCarStats)
    .where(
      and(
        ownedDailyStatsWhere(dealerId),
        gte(dailyCarStats.day, previousStartKey),
        lte(dailyCarStats.day, todayKey)
      )
    );

  // Query 3: Aggregate Pune search events in current period (no private dealer info)
  const searchWindowStart = new Date(
    now.getTime() - rangeDays * 24 * 60 * 60 * 1000
  );
  const recentSearches = await db
    .select({
      bodyType: searchEvents.bodyType,
      make: searchEvents.make,
      model: searchEvents.model,
      budgetBand: searchEvents.budgetBand,
    })
    .from(searchEvents)
    .where(gte(searchEvents.createdAt, searchWindowStart));

  // Accumulators for current & previous periods
  const curTotals = { views: 0, uniqueVisitors: 0, waTaps: 0, callTaps: 0, shares: 0 };
  const prevTotals = { views: 0, uniqueVisitors: 0, waTaps: 0, callTaps: 0, shares: 0 };

  const seriesByDay = new Map<string, { views: number; waTaps: number }>();
  for (let i = 0; i < rangeDays; i += 1) {
    const dayKey = addDaysToIsoDate(currentStartKey, i);
    seriesByDay.set(dayKey, { views: 0, waTaps: 0 });
  }

  const perCar = new Map<
    string,
    {
      views: number;
      uniqueVisitors: number;
      waTaps: number;
      callTaps: number;
      shares: number;
    }
  >();

  const sourceTotals: Record<
    AnalyticsEventSource,
    { views: number; waTaps: number; callTaps: number }
  > = {
    wa: { views: 0, waTaps: 0, callTaps: 0 },
    site: { views: 0, waTaps: 0, callTaps: 0 },
    direct: { views: 0, waTaps: 0, callTaps: 0 },
  };

  const viewsByBodyType = new Map<CarBodyType, number>();
  const viewsByMake = new Map<string, number>();
  const viewsByPriceBand = new Map<PriceBandId, number>();

  for (const row of statRows) {
    const dayKey = typeof row.day === 'string' ? row.day.slice(0, 10) : getIstDateKey(new Date(row.day));
    const isCurrent = dayKey >= currentStartKey && dayKey <= todayKey;

    if (!isCurrent) {
      prevTotals.views += row.views;
      prevTotals.uniqueVisitors += row.uniqueVisitors;
      prevTotals.waTaps += row.waTaps;
      prevTotals.callTaps += row.callTaps;
      prevTotals.shares += row.shares;
      continue;
    }

    curTotals.views += row.views;
    curTotals.uniqueVisitors += row.uniqueVisitors;
    curTotals.waTaps += row.waTaps;
    curTotals.callTaps += row.callTaps;
    curTotals.shares += row.shares;

    const dayBucket = seriesByDay.get(dayKey);
    if (dayBucket) {
      dayBucket.views += row.views;
      dayBucket.waTaps += row.waTaps;
    }

    const src = sourceTotals[row.source];
    if (src) {
      src.views += row.views;
      src.waTaps += row.waTaps;
      src.callTaps += row.callTaps;
    }

    const existingCarAgg = perCar.get(row.carId) ?? {
      views: 0,
      uniqueVisitors: 0,
      waTaps: 0,
      callTaps: 0,
      shares: 0,
    };
    existingCarAgg.views += row.views;
    existingCarAgg.uniqueVisitors += row.uniqueVisitors;
    existingCarAgg.waTaps += row.waTaps;
    existingCarAgg.callTaps += row.callTaps;
    existingCarAgg.shares += row.shares;
    perCar.set(row.carId, existingCarAgg);

    const carMeta = carById.get(row.carId);
    if (carMeta && row.views > 0) {
      viewsByBodyType.set(
        carMeta.bodyType,
        (viewsByBodyType.get(carMeta.bodyType) ?? 0) + row.views
      );
      viewsByMake.set(
        carMeta.make,
        (viewsByMake.get(carMeta.make) ?? 0) + row.views
      );
      const band = resolvePriceBand(carMeta.priceInr);
      viewsByPriceBand.set(band, (viewsByPriceBand.get(band) ?? 0) + row.views);
    }
  }

  const currentEnquiryRate = computeEnquiryRate(
    curTotals.waTaps,
    curTotals.callTaps,
    curTotals.uniqueVisitors
  );
  const previousEnquiryRate = computeEnquiryRate(
    prevTotals.waTaps,
    prevTotals.callTaps,
    prevTotals.uniqueVisitors
  );

  // Build Top Cars rows (all active cars + any sold/draft car that got activity in the period)
  const rawTopCars = dealerCarRows
    .filter((car) => car.status === 'active' || perCar.has(car.id))
    .map((car) => {
      const agg = perCar.get(car.id) ?? {
        views: 0,
        uniqueVisitors: 0,
        waTaps: 0,
        callTaps: 0,
        shares: 0,
      };
      const enquiryRate = computeEnquiryRate(
        agg.waTaps,
        agg.callTaps,
        agg.uniqueVisitors
      );
      const daysListed = Math.max(
        1,
        Math.floor((now.getTime() - car.createdAt.getTime()) / (24 * 60 * 60 * 1000)) + 1
      );
      return {
        carId: car.id,
        id: car.id,
        regNumber: car.regNumber,
        year: car.year,
        make: car.make,
        model: car.model,
        variant: car.variant,
        priceInr: car.priceInr,
        status: car.status,
        thumbnailUrl: thumbByCarId.get(car.id) ?? null,
        views: agg.views,
        uniqueVisitors: agg.uniqueVisitors,
        waTaps: agg.waTaps,
        callTaps: agg.callTaps,
        enquiryRate,
        shares: agg.shares,
        daysListed,
      };
    });

  const hintMap = computeCarHintBadges(rawTopCars);
  const topCars: InsightsTopCarRow[] = rawTopCars
    .map((row) => ({
      carId: row.carId,
      regNumber: row.regNumber,
      year: row.year,
      make: row.make,
      model: row.model,
      variant: row.variant,
      priceInr: row.priceInr,
      status: row.status,
      thumbnailUrl: row.thumbnailUrl,
      views: row.views,
      uniqueVisitors: row.uniqueVisitors,
      waTaps: row.waTaps,
      callTaps: row.callTaps,
      enquiryRate: row.enquiryRate,
      shares: row.shares,
      daysListed: row.daysListed,
      hint: hintMap.get(row.carId) ?? null,
    }))
    .sort((a, b) => {
      if (b.views !== a.views) return b.views - a.views;
      return b.waTaps - a.waTaps;
    });

  // Active stock counts by body type, brand, and price band
  const stockByBodyType = new Map<CarBodyType, number>();
  const stockByMake = new Map<string, number>();
  const stockByPriceBand = new Map<PriceBandId, number>();

  for (const car of activeCars) {
    stockByBodyType.set(
      car.bodyType,
      (stockByBodyType.get(car.bodyType) ?? 0) + 1
    );
    stockByMake.set(car.make, (stockByMake.get(car.make) ?? 0) + 1);
    const band = resolvePriceBand(car.priceInr);
    stockByPriceBand.set(band, (stockByPriceBand.get(band) ?? 0) + 1);
  }

  // 4. Demand by car type
  const bodyTypeKeys = new Set<CarBodyType>([
    ...viewsByBodyType.keys(),
    ...stockByBodyType.keys(),
  ]);
  const totalBodyViews = Array.from(viewsByBodyType.values()).reduce(
    (sum, v) => sum + v,
    0
  );
  const totalActiveStock = activeCars.length;

  const bodyTypeDemand: BodyTypeDemandRow[] = Array.from(bodyTypeKeys)
    .map((bodyType) => {
      const views = viewsByBodyType.get(bodyType) ?? 0;
      const stockCount = stockByBodyType.get(bodyType) ?? 0;
      return {
        bodyType,
        label: BODY_TYPE_LABELS[bodyType] ?? bodyType,
        views,
        viewsSharePct:
          totalBodyViews > 0 ? Math.round((views / totalBodyViews) * 100) : 0,
        stockCount,
        stockSharePct:
          totalActiveStock > 0
            ? Math.round((stockCount / totalActiveStock) * 100)
            : 0,
      };
    })
    .sort((a, b) => b.viewsSharePct - a.viewsSharePct || b.stockSharePct - a.stockSharePct);

  // 5. Demand by brand (top 10 makes by views)
  const brandDemand: BrandDemandRow[] = Array.from(viewsByMake.entries())
    .map(([make, views]) => ({
      make,
      views,
      dealerActiveCount: stockByMake.get(make) ?? 0,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  // 6. Demand by price range (all 5 bands)
  const priceBandDemand: PriceBandDemandRow[] = PRICE_BAND_ORDER.map((band) => ({
    band,
    label: PRICE_BAND_LABELS[band],
    views: viewsByPriceBand.get(band) ?? 0,
    dealerActiveCount: stockByPriceBand.get(band) ?? 0,
  }));

  // 7. Where views come from
  const totalSourceViews =
    sourceTotals.wa.views + sourceTotals.site.views + sourceTotals.direct.views;
  const sourceOrder: readonly AnalyticsEventSource[] = ['wa', 'site', 'direct'];
  const sourceBreakdown: SourceBreakdownRow[] = sourceOrder.map((source) => {
    const entry = sourceTotals[source];
    return {
      source,
      label: EVENT_SOURCE_LABELS[source],
      views: entry.views,
      sharePct:
        totalSourceViews > 0
          ? Math.round((entry.views / totalSourceViews) * 100)
          : 0,
      waTaps: entry.waTaps,
      callTaps: entry.callTaps,
    };
  });

  // 8. Stock gaps (from Pune-wide anonymous search_events)
  const stockGaps = computeStockGaps(
    recentSearches,
    activeCars.map((c) => ({
      bodyType: c.bodyType,
      make: c.make,
      model: c.model,
      priceInr: c.priceInr,
    }))
  );

  const timeSeries: InsightsTimeSeriesPoint[] = Array.from(
    seriesByDay.entries()
  ).map(([day, values]) => ({
    day,
    label: formatShortDayLabel(day),
    views: values.views,
    waTaps: values.waTaps,
  }));

  const hasAnyData =
    curTotals.views > 0 ||
    curTotals.waTaps > 0 ||
    curTotals.callTaps > 0 ||
    curTotals.shares > 0;

  const firstShareable = activeCars[0] ?? dealerCarRows[0] ?? null;

  return {
    rangeDays,
    periodStart: currentStartKey,
    periodEnd: todayKey,
    hasAnyData,
    activeStockCount: totalActiveStock,
    shareableCar: firstShareable
      ? {
          id: firstShareable.id,
          regNumber: firstShareable.regNumber,
          publicSlug: firstShareable.publicSlug ?? firstShareable.regNumber,
          showRegNumber: firstShareable.showRegNumber,
          make: firstShareable.make,
          model: firstShareable.model,
          variant: firstShareable.variant,
          year: firstShareable.year,
          priceInr: firstShareable.priceInr,
          kmDriven: firstShareable.kmDriven,
          fuel: firstShareable.fuel,
          transmission: firstShareable.transmission,
          ownerCount: firstShareable.ownerCount,
          color: firstShareable.color,
          keysCount: firstShareable.keysCount,
          accidentFree: firstShareable.accidentFree,
          pendingWork: firstShareable.pendingWork,
          pendingWorkIncludedInPrice: firstShareable.pendingWorkIncludedInPrice,
        }
      : null,
    summary: {
      views: {
        value: curTotals.views,
        previous: prevTotals.views,
        change: computePeriodChange(curTotals.views, prevTotals.views),
      },
      uniqueVisitors: {
        value: curTotals.uniqueVisitors,
        previous: prevTotals.uniqueVisitors,
        change: computePeriodChange(
          curTotals.uniqueVisitors,
          prevTotals.uniqueVisitors
        ),
      },
      waTaps: {
        value: curTotals.waTaps,
        previous: prevTotals.waTaps,
        change: computePeriodChange(curTotals.waTaps, prevTotals.waTaps),
      },
      callTaps: {
        value: curTotals.callTaps,
        previous: prevTotals.callTaps,
        change: computePeriodChange(curTotals.callTaps, prevTotals.callTaps),
      },
      enquiryRate: {
        value: currentEnquiryRate,
        previous: previousEnquiryRate,
        change: computeRatePointChange(currentEnquiryRate, previousEnquiryRate),
      },
    },
    timeSeries,
    topCars,
    bodyTypeDemand,
    brandDemand,
    priceBandDemand,
    sourceBreakdown,
    stockGaps,
  };
}
