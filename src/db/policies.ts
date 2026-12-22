import { and, eq, inArray, or } from 'drizzle-orm';
import { cars, dailyCarStats, events } from './schema.ts';

export type CarAccessState = {
  dealerId: string;
  status: 'draft' | 'active' | 'sold';
  visibility: 'public' | 'link_only';
};

export type ReadMode = 'browse' | 'direct_link';

/**
 * Pure policy evaluation mirroring PostgreSQL Row-Level Security:
 * - Public browse: only active + public cars.
 * - Direct link: active + public, or active + link_only.
 * - Owning dealer: can always read their own cars regardless of status/visibility.
 */
export function canReadCar(
  car: CarAccessState,
  options: { mode: ReadMode; viewerDealerId?: string | null }
): boolean {
  if (options.viewerDealerId && car.dealerId === options.viewerDealerId) {
    return true;
  }

  if (car.status !== 'active') {
    return false;
  }

  if (options.mode === 'browse') {
    return car.visibility === 'public';
  }

  return car.visibility === 'public' || car.visibility === 'link_only';
}

/**
 * Pure mutation policy: only the owning dealer may create, edit, or delete
 * their own cars and associated photos.
 */
export function canMutateDealerResource(
  resourceDealerId: string,
  actorDealerId: string | null | undefined
): boolean {
  return Boolean(actorDealerId) && resourceDealerId === actorDealerId;
}

/**
 * Pure analytics read policy: a dealer may read ONLY events and daily rollups
 * belonging to their own dealer_id.
 */
export function canReadDealerAnalytics(
  resourceDealerId: string,
  actorDealerId: string | null | undefined
): boolean {
  return Boolean(actorDealerId) && resourceDealerId === actorDealerId;
}

/** Drizzle WHERE predicate for public buyer catalog listings. */
export function publicBrowseCarsWhere() {
  return and(eq(cars.status, 'active'), eq(cars.visibility, 'public'));
}

/** Drizzle WHERE predicate for direct-link car detail lookup (buyer or owning dealer). */
export function directLinkCarWhere(carId: string, viewerDealerId?: string | null) {
  const publicOrLinkOnly = and(
    eq(cars.status, 'active'),
    inArray(cars.visibility, ['public', 'link_only'])
  );

  if (!viewerDealerId) {
    return and(eq(cars.id, carId), publicOrLinkOnly);
  }

  return and(
    eq(cars.id, carId),
    or(publicOrLinkOnly, eq(cars.dealerId, viewerDealerId))
  );
}

/** Drizzle WHERE predicate scoping dealer writes/reads strictly to the authenticated dealer. */
export function ownedCarWhere(carId: string, dealerId: string) {
  return and(eq(cars.id, carId), eq(cars.dealerId, dealerId));
}

/** Drizzle WHERE predicate scoping raw event reads strictly to the authenticated dealer. */
export function ownedEventsWhere(dealerId: string) {
  return eq(events.dealerId, dealerId);
}

/** Drizzle WHERE predicate scoping daily rollup reads strictly to the authenticated dealer. */
export function ownedDailyStatsWhere(dealerId: string) {
  return eq(dailyCarStats.dealerId, dealerId);
}
