import { and, eq, gte } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index';
import { cars, events, searchEvents } from '@/src/db/schema';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  VIEW_DEDUP_WINDOW_MS,
  isLikelyBotUserAgent,
  isValidPriceBand,
  isValidVisitorId,
  resolvePriceBand,
  type AnalyticsEventSource,
  type AnalyticsEventType,
} from '@/lib/analytics';
import {
  getClientIp,
  getTrackIpLimiter,
  getTrackVisitorLimiter,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_TYPES: ReadonlySet<string> = new Set<AnalyticsEventType>([
  'view',
  'wa_tap',
  'call_tap',
  'share',
]);

const ALLOWED_SOURCES: ReadonlySet<string> = new Set<AnalyticsEventSource>([
  'wa',
  'site',
  'direct',
]);

function cleanOptionalText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export async function POST(request: NextRequest) {
  try {
    // 1. Drop crawlers / link-preview bots (WhatsApp, Facebook, Googlebot, etc.)
    const userAgent = request.headers.get('user-agent');
    if (isLikelyBotUserAgent(userAgent)) {
      return NextResponse.json(
        { ok: true, ignored: 'bot' },
        { status: 202 }
      );
    }

    // 2. Per-IP in-memory rate limit (IP is never persisted anywhere)
    const ipLimit = await getTrackIpLimiter().check(getClientIp(request));
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many events' },
        { status: 429 }
      );
    }

    // 3. Parse body (supports sendBeacon text/plain or application/json)
    const rawText = await request.text();
    if (!rawText || rawText.length > 4096) {
      return NextResponse.json(
        { ok: false, error: 'Invalid payload' },
        { status: 400 }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawText) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json(
          { ok: false, error: 'Invalid payload' },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Malformed JSON' },
        { status: 400 }
      );
    }

    const visitorId = body.visitorId;
    if (!isValidVisitorId(visitorId)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid visitor ID' },
        { status: 400 }
      );
    }

    // 4. Per-visitor rate limit
    const visitorLimit = await getTrackVisitorLimiter().check(visitorId);
    if (!visitorLimit.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many events' },
        { status: 429 }
      );
    }

    const kind = body.kind === 'search_event' ? 'search_event' : 'car_event';
    const session = await getDealerSession();

    if (kind === 'search_event') {
      // Do not count searches performed by a logged-in dealer
      if (session) {
        return NextResponse.json(
          { ok: true, ignored: 'dealer_session' },
          { status: 202 }
        );
      }

      const bodyType = cleanOptionalText(body.bodyType, 32)?.toLowerCase() ?? null;
      const make = cleanOptionalText(body.make, 60);
      const model = cleanOptionalText(body.model, 60);
      const rawBudget = cleanOptionalText(body.budgetBand, 20);
      const budgetBand = rawBudget && isValidPriceBand(rawBudget) ? rawBudget : null;
      const rawCount = Number(body.resultCount);
      const resultCount =
        Number.isFinite(rawCount) && rawCount >= 0
          ? Math.min(100_000, Math.round(rawCount))
          : 0;

      // Only record meaningful search/filter intents
      if (!bodyType && !make && !model && !budgetBand) {
        return NextResponse.json(
          { ok: true, ignored: 'empty_search' },
          { status: 202 }
        );
      }

      await db.insert(searchEvents).values({
        visitorId,
        bodyType,
        make,
        model,
        budgetBand,
        resultCount,
      });

      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // kind === 'car_event'
    const carId = typeof body.carId === 'string' ? body.carId.trim() : '';
    const type = typeof body.type === 'string' ? body.type : '';
    const source: AnalyticsEventSource =
      typeof body.source === 'string' && ALLOWED_SOURCES.has(body.source)
        ? (body.source as AnalyticsEventSource)
        : 'direct';

    if (!UUID_REGEX.test(carId) || !ALLOWED_TYPES.has(type)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid car event' },
        { status: 400 }
      );
    }

    const eventType = type as AnalyticsEventType;

    // Dealer share events require authenticated ownership of the car
    if (eventType === 'share') {
      if (!session) {
        return NextResponse.json(
          { ok: true, ignored: 'unauthenticated_share' },
          { status: 202 }
        );
      }

      const dealer = await getDealerByUserId(session.userId);
      if (!dealer) {
        return NextResponse.json(
          { ok: true, ignored: 'no_dealer_profile' },
          { status: 202 }
        );
      }

      const ownedCarRows = await db
        .select({
          id: cars.id,
          dealerId: cars.dealerId,
          bodyType: cars.bodyType,
          make: cars.make,
          model: cars.model,
          priceInr: cars.priceInr,
        })
        .from(cars)
        .where(and(eq(cars.id, carId), eq(cars.dealerId, dealer.id)))
        .limit(1);

      const ownedCar = ownedCarRows[0];
      if (!ownedCar) {
        return NextResponse.json(
          { ok: false, error: 'Forbidden' },
          { status: 403 }
        );
      }

      await db.insert(events).values({
        dealerId: ownedCar.dealerId,
        carId: ownedCar.id,
        type: 'share',
        source,
        visitorId,
        bodyType: ownedCar.bodyType,
        make: ownedCar.make,
        model: ownedCar.model,
        priceBand: resolvePriceBand(ownedCar.priceInr),
        priceInr: ownedCar.priceInr,
      });

      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // For view, wa_tap, call_tap: NEVER count events from any logged-in dealer
    if (session) {
      return NextResponse.json(
        { ok: true, ignored: 'dealer_session' },
        { status: 202 }
      );
    }

    // Verify car exists and is active
    const carRows = await db
      .select({
        id: cars.id,
        dealerId: cars.dealerId,
        status: cars.status,
        bodyType: cars.bodyType,
        make: cars.make,
        model: cars.model,
        priceInr: cars.priceInr,
      })
      .from(cars)
      .where(eq(cars.id, carId))
      .limit(1);

    const car = carRows[0];
    if (!car || car.status !== 'active') {
      return NextResponse.json(
        { ok: true, ignored: 'inactive_or_missing' },
        { status: 202 }
      );
    }

    // 30-minute deduplication for views per (visitor_id, car_id)
    if (eventType === 'view') {
      const cutoff = new Date(Date.now() - VIEW_DEDUP_WINDOW_MS);
      const recentView = await db
        .select({ id: events.id })
        .from(events)
        .where(
          and(
            eq(events.carId, car.id),
            eq(events.visitorId, visitorId),
            eq(events.type, 'view'),
            gte(events.createdAt, cutoff)
          )
        )
        .limit(1);

      if (recentView.length > 0) {
        return NextResponse.json(
          { ok: true, ignored: 'dedup_30m' },
          { status: 202 }
        );
      }
    }

    await db.insert(events).values({
      dealerId: car.dealerId,
      carId: car.id,
      type: eventType,
      source,
      visitorId,
      bodyType: car.bodyType,
      make: car.make,
      model: car.model,
      priceBand: resolvePriceBand(car.priceInr),
      priceInr: car.priceInr,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Analytics track error:', error);
    return NextResponse.json(
      { ok: false, error: 'Could not record event' },
      { status: 500 }
    );
  }
}
