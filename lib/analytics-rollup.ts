import { sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { ANALYTICS_RETENTION_DAYS } from './analytics';

export interface RollupResult {
  upsertedRows: number;
  prunedEvents: number;
  prunedSearches: number;
  refreshedAt: string;
}

const globalForRollup = globalThis as typeof globalThis & {
  __pgLastRollupAt?: number;
  __pgColdStartRolledUp?: boolean;
  __pgRollupInFlight?: Promise<RollupResult | null> | null;
};

/**
 * Aggregates raw `events` into `daily_car_stats` (grouped by IST calendar day,
 * dealer_id, car_id, source) and optionally prunes raw events & search_events
 * older than 90 days.
 */
export async function refreshDailyCarStatsRollup(options?: {
  sinceDays?: number;
  pruneOld?: boolean;
}): Promise<RollupResult> {
  const sinceDays = Math.max(1, Math.min(365, Math.round(options?.sinceDays ?? 2)));
  const pruneOld = options?.pruneOld ?? false;

  const upsertResult = await db.execute(sql`
    INSERT INTO daily_car_stats (
      day,
      dealer_id,
      car_id,
      source,
      views,
      unique_visitors,
      wa_taps,
      call_taps,
      shares
    )
    SELECT
      (created_at AT TIME ZONE 'Asia/Kolkata')::date AS day,
      dealer_id,
      car_id,
      source,
      COUNT(*) FILTER (WHERE type = 'view')::int AS views,
      COUNT(DISTINCT visitor_id) FILTER (WHERE type = 'view')::int AS unique_visitors,
      COUNT(*) FILTER (WHERE type = 'wa_tap')::int AS wa_taps,
      COUNT(*) FILTER (WHERE type = 'call_tap')::int AS call_taps,
      COUNT(*) FILTER (WHERE type = 'share')::int AS shares
    FROM events
    WHERE created_at >= NOW() - (${sinceDays}::int * INTERVAL '1 day')
    GROUP BY 1, 2, 3, 4
    ON CONFLICT (day, dealer_id, car_id, source)
    DO UPDATE SET
      views = EXCLUDED.views,
      unique_visitors = EXCLUDED.unique_visitors,
      wa_taps = EXCLUDED.wa_taps,
      call_taps = EXCLUDED.call_taps,
      shares = EXCLUDED.shares
  `);

  let prunedEvents = 0;
  let prunedSearches = 0;

  if (pruneOld) {
    const evDelete = await db.execute(sql`
      DELETE FROM events
      WHERE created_at < NOW() - (${ANALYTICS_RETENTION_DAYS}::int * INTERVAL '1 day')
    `);
    const searchDelete = await db.execute(sql`
      DELETE FROM search_events
      WHERE created_at < NOW() - (${ANALYTICS_RETENTION_DAYS}::int * INTERVAL '1 day')
    `);
    prunedEvents = Number(evDelete.rowCount ?? 0);
    prunedSearches = Number(searchDelete.rowCount ?? 0);
  }

  globalForRollup.__pgLastRollupAt = Date.now();
  if (sinceDays >= 90) {
    globalForRollup.__pgColdStartRolledUp = true;
  }

  return {
    upsertedRows: Number(upsertResult.rowCount ?? 0),
    prunedEvents,
    prunedSearches,
    refreshedAt: new Date().toISOString(),
  };
}

/**
 * Keeps `daily_car_stats` up to date on read paths with a short throttle window
 * so dealer insights and dashboard counters stay fresh between hourly cron runs.
 */
export async function ensureFreshRollups(options?: {
  force?: boolean;
}): Promise<void> {
  const now = Date.now();
  const last = globalForRollup.__pgLastRollupAt ?? 0;
  const needsColdRollup = !globalForRollup.__pgColdStartRolledUp;

  if (!options?.force && !needsColdRollup && now - last < 10_000) {
    return;
  }

  if (globalForRollup.__pgRollupInFlight) {
    await globalForRollup.__pgRollupInFlight;
    return;
  }

  const run = refreshDailyCarStatsRollup({
    sinceDays: needsColdRollup ? 90 : 2,
    pruneOld: false,
  })
    .catch((err) => {
      console.error('Background analytics rollup failed:', err);
      return null;
    })
    .finally(() => {
      globalForRollup.__pgRollupInFlight = null;
    });

  globalForRollup.__pgRollupInFlight = run;
  await run;
}
