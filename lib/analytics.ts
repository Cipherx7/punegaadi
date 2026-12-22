import { CAR_BODY_TYPES, type CarBodyType } from './car-validation';

export type AnalyticsEventType = 'view' | 'wa_tap' | 'call_tap' | 'share';
export type AnalyticsEventSource = 'wa' | 'site' | 'direct';
export type PriceBandId = 'under-3' | '3-6' | '6-10' | '10-20' | '20-plus';

export const PRICE_BAND_ORDER: readonly PriceBandId[] = [
  'under-3',
  '3-6',
  '6-10',
  '10-20',
  '20-plus',
] as const;

export const PRICE_BAND_LABELS: Record<PriceBandId, string> = {
  'under-3': 'Under ₹3L',
  '3-6': '₹3–6L',
  '6-10': '₹6–10L',
  '10-20': '₹10–20L',
  '20-plus': '₹20L+',
};

export const EVENT_SOURCE_LABELS: Record<AnalyticsEventSource, string> = {
  wa: 'WhatsApp links',
  site: 'Website browsing',
  direct: 'Direct',
};

export const BODY_TYPE_LABELS: Record<CarBodyType, string> = Object.fromEntries(
  CAR_BODY_TYPES.map((item) => [item.value, item.label])
) as Record<CarBodyType, string>;

export const MIN_SEARCH_EVENTS_FOR_GAPS = 30;
export const VIEW_DEDUP_WINDOW_MS = 30 * 60 * 1000;
export const ANALYTICS_RETENTION_DAYS = 90;

const VISITOR_ID_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;

const BOT_UA_PATTERN =
  /(whatsapp|facebookexternalhit|facebot|googlebot|google-inspectiontool|adsbot-google|mediapartners-google|bingbot|msnbot|slurp|duckduckbot|baiduspider|yandex|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|applebot|pinterest|embedly|quora link preview|outbrain|vkshare|w3c_validator|crawler|spider|scrapy|curl\/|wget\/|python-requests|go-http-client|axios\/|node-fetch|undici|lighthouse|chrome-lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot)/i;

export function resolvePriceBand(priceInr: number): PriceBandId {
  if (!Number.isFinite(priceInr) || priceInr < 300_000) return 'under-3';
  if (priceInr < 600_000) return '3-6';
  if (priceInr < 1_000_000) return '6-10';
  if (priceInr < 2_000_000) return '10-20';
  return '20-plus';
}

export function isValidPriceBand(value: unknown): value is PriceBandId {
  return (
    typeof value === 'string' &&
    (PRICE_BAND_ORDER as readonly string[]).includes(value)
  );
}

export function isValidVisitorId(value: unknown): value is string {
  return typeof value === 'string' && VISITOR_ID_REGEX.test(value);
}

export function isLikelyBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_UA_PATTERN.test(userAgent);
}

export function detectEventSource(
  search: string,
  referrer: string,
  currentOrigin: string
): AnalyticsEventSource {
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    if (params.get('s') === 'w') {
      return 'wa';
    }
  } catch {
    // Ignore malformed query string
  }

  if (referrer && currentOrigin) {
    try {
      const refUrl = new URL(referrer);
      const currUrl = new URL(currentOrigin);
      if (refUrl.origin === currUrl.origin) {
        const refPath = refUrl.pathname.replace(/\/+$/, '') || '/';
        if (refPath === '/' || refPath === '/cars') {
          return 'site';
        }
      }
    } catch {
      // Ignore malformed referrer
    }
  }

  return 'direct';
}

export function appendWhatsappSourceParam(url: string): string {
  if (!url) return url;
  try {
    const isAbsolute = /^https?:\/\//i.test(url);
    const parsed = new URL(url, 'https://punegaadi.local');
    parsed.searchParams.set('s', 'w');
    if (isAbsolute) {
      return parsed.toString();
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return url.includes('?') ? `${url}&s=w` : `${url}?s=w`;
  }
}

export function stripWhatsappSourceParam(urlOrHref: string): string {
  try {
    const isAbsolute = /^https?:\/\//i.test(urlOrHref);
    const parsed = new URL(urlOrHref, 'https://punegaadi.local');
    if (parsed.searchParams.get('s') !== 'w') {
      return urlOrHref;
    }
    parsed.searchParams.delete('s');
    if (isAbsolute) {
      return parsed.toString();
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return urlOrHref;
  }
}

export function computeEnquiryRate(
  waTaps: number,
  callTaps: number,
  uniqueVisitors: number
): number {
  if (!Number.isFinite(uniqueVisitors) || uniqueVisitors <= 0) return 0;
  const raw = ((waTaps + callTaps) / uniqueVisitors) * 100;
  return Math.round(raw * 10) / 10;
}

export interface PeriodDelta {
  deltaPct: number | null;
  direction: 'up' | 'down' | 'flat' | 'new';
  label: string;
}

export function computePeriodChange(
  current: number,
  previous: number
): PeriodDelta {
  if (previous <= 0 && current <= 0) {
    return { deltaPct: 0, direction: 'flat', label: '0%' };
  }
  if (previous <= 0 && current > 0) {
    return { deltaPct: null, direction: 'new', label: 'New' };
  }
  const deltaPct = Math.round(((current - previous) / previous) * 100);
  if (deltaPct > 0) {
    return { deltaPct, direction: 'up', label: `+${deltaPct}%` };
  }
  if (deltaPct < 0) {
    return { deltaPct, direction: 'down', label: `${deltaPct}%` };
  }
  return { deltaPct: 0, direction: 'flat', label: '0%' };
}

export function computeRatePointChange(
  currentRate: number,
  previousRate: number
): PeriodDelta {
  const diff = Math.round((currentRate - previousRate) * 10) / 10;
  if (previousRate <= 0 && currentRate <= 0) {
    return { deltaPct: 0, direction: 'flat', label: '0 pts' };
  }
  if (previousRate <= 0 && currentRate > 0) {
    return { deltaPct: diff, direction: 'new', label: `+${diff.toFixed(1)} pts` };
  }
  if (diff > 0) {
    return { deltaPct: diff, direction: 'up', label: `+${diff.toFixed(1)} pts` };
  }
  if (diff < 0) {
    return { deltaPct: diff, direction: 'down', label: `${diff.toFixed(1)} pts` };
  }
  return { deltaPct: 0, direction: 'flat', label: '0 pts' };
}

export type CarPerformanceHint =
  | 'Many views, few taps: check price and photos'
  | 'No views yet'
  | null;

export function computeCarHintBadges<
  T extends { id: string; views: number; enquiryRate: number },
>(cars: readonly T[]): Map<string, CarPerformanceHint> {
  const result = new Map<string, CarPerformanceHint>();

  const withViews = cars.filter((c) => c.views > 0);
  for (const car of cars) {
    if (car.views <= 0) {
      result.set(car.id, 'No views yet');
    } else {
      result.set(car.id, null);
    }
  }

  if (withViews.length === 0) {
    return result;
  }

  if (withViews.length < 3) {
    for (const car of withViews) {
      if (car.views >= 10 && car.enquiryRate === 0) {
        result.set(car.id, 'Many views, few taps: check price and photos');
      }
    }
    return result;
  }

  const thirdCount = Math.max(1, Math.ceil(withViews.length / 3));
  const sortedByViews = [...withViews].sort((a, b) => b.views - a.views);
  const sortedByRate = [...withViews].sort(
    (a, b) => a.enquiryRate - b.enquiryRate
  );

  const minTopThirdViews = sortedByViews[thirdCount - 1].views;
  const maxBottomThirdRate = sortedByRate[thirdCount - 1].enquiryRate;
  const highestRate = sortedByRate[sortedByRate.length - 1].enquiryRate;

  // Avoid flagging if all viewed cars share the exact same positive conversion rate
  const hasRateSpread = highestRate > maxBottomThirdRate || highestRate === 0;

  for (const car of withViews) {
    if (
      car.views >= minTopThirdViews &&
      car.enquiryRate <= maxBottomThirdRate &&
      hasRateSpread
    ) {
      result.set(car.id, 'Many views, few taps: check price and photos');
    }
  }

  return result;
}

export interface SearchDemandRow {
  bodyType: string | null;
  make: string | null;
  model: string | null;
  budgetBand: string | null;
}

export interface DealerStockCarLite {
  bodyType: CarBodyType;
  make: string;
  model: string;
  priceInr: number;
}

export interface StockGapItem {
  key: string;
  label: string;
  searchCount: number;
  dealerCarCount: number;
  summary: string;
}

export interface StockGapsResult {
  ready: boolean;
  totalSearches: number;
  minRequired: number;
  gaps: StockGapItem[];
}

function normalizeToken(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function formatBudgetPhrase(budgetBand: string): string {
  if (budgetBand === 'under-3') return 'under ₹3L';
  if (budgetBand === '3-6') return '₹3–6L';
  if (budgetBand === '6-10') return '₹6–10L';
  if (budgetBand === '10-20') return '₹10–20L';
  if (budgetBand === '20-plus') return '₹20L+';
  return budgetBand;
}

export function computeStockGaps(
  searches: readonly SearchDemandRow[],
  dealerActiveCars: readonly DealerStockCarLite[],
  minRequired: number = MIN_SEARCH_EVENTS_FOR_GAPS
): StockGapsResult {
  const totalSearches = searches.length;
  if (totalSearches < minRequired) {
    return {
      ready: false,
      totalSearches,
      minRequired,
      gaps: [],
    };
  }

  type Bucket = {
    key: string;
    label: string;
    bodyType: string | null;
    make: string | null;
    model: string | null;
    budgetBand: string | null;
    count: number;
  };

  const buckets = new Map<string, Bucket>();

  for (const row of searches) {
    const body = normalizeToken(row.bodyType).toLowerCase() || null;
    const make = normalizeToken(row.make) || null;
    const model = normalizeToken(row.model) || null;
    const budget = isValidPriceBand(row.budgetBand) ? row.budgetBand : null;

    if (!body && !make && !model && !budget) {
      continue;
    }

    let key = '';
    let label = '';

    if (make && model) {
      const budgetPart = budget ? ` ${formatBudgetPhrase(budget)}` : '';
      key = `mm:${make.toLowerCase()}|${model.toLowerCase()}|${budget ?? ''}`;
      label = `${make} ${model}${budgetPart}`;
    } else if (body && budget) {
      const bodyLabel =
        BODY_TYPE_LABELS[body as CarBodyType] ??
        body.charAt(0).toUpperCase() + body.slice(1);
      key = `bb:${body}|${budget}`;
      label = `${bodyLabel} ${formatBudgetPhrase(budget)}`;
    } else if (make && budget) {
      key = `mb:${make.toLowerCase()}|${budget}`;
      label = `${make} ${formatBudgetPhrase(budget)}`;
    } else if (body) {
      const bodyLabel =
        BODY_TYPE_LABELS[body as CarBodyType] ??
        body.charAt(0).toUpperCase() + body.slice(1);
      key = `b:${body}`;
      label = bodyLabel;
    } else if (make) {
      key = `m:${make.toLowerCase()}`;
      label = make;
    } else if (model) {
      key = `mo:${model.toLowerCase()}`;
      label = model;
    } else if (budget) {
      key = `bu:${budget}`;
      label = `Cars ${formatBudgetPhrase(budget)}`;
    }

    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      buckets.set(key, {
        key,
        label,
        bodyType: body,
        make,
        model,
        budgetBand: budget,
        count: 1,
      });
    }
  }

  const gaps: StockGapItem[] = [];
  for (const bucket of buckets.values()) {
    const matchingCars = dealerActiveCars.filter((car) => {
      if (bucket.bodyType && car.bodyType !== bucket.bodyType) return false;
      if (
        bucket.make &&
        car.make.toLowerCase() !== bucket.make.toLowerCase()
      ) {
        return false;
      }
      if (
        bucket.model &&
        car.model.toLowerCase() !== bucket.model.toLowerCase()
      ) {
        return false;
      }
      if (
        bucket.budgetBand &&
        resolvePriceBand(car.priceInr) !== bucket.budgetBand
      ) {
        return false;
      }
      return true;
    }).length;

    // Highlight segments where dealer has 0 or 1 matching active car
    if (matchingCars <= 1) {
      const carWord = matchingCars === 1 ? 'car' : 'cars';
      const searchWord = bucket.count === 1 ? 'search' : 'searches';
      gaps.push({
        key: bucket.key,
        label: bucket.label,
        searchCount: bucket.count,
        dealerCarCount: matchingCars,
        summary: `${bucket.label}: ${bucket.count} ${searchWord}, you have ${matchingCars} ${carWord}`,
      });
    }
  }

  gaps.sort((a, b) => {
    if (b.searchCount !== a.searchCount) return b.searchCount - a.searchCount;
    return a.dealerCarCount - b.dealerCarCount;
  });

  return {
    ready: true,
    totalSearches,
    minRequired,
    gaps: gaps.slice(0, 6),
  };
}

/**
 * Balanced ranking score for Pune dealers combining total views across all cars
 * with active public inventory count. Dealers with 0 active public cars score 0
 * so active lots always rank ahead.
 */
export function computeTopDealerScore(
  totalViews: number,
  activeCarCount: number
): number {
  const carsCount = Number.isFinite(activeCarCount)
    ? Math.max(0, activeCarCount)
    : 0;
  if (carsCount <= 0) return 0;

  const views = Number.isFinite(totalViews) ? Math.max(0, totalViews) : 0;
  const raw = views * (1 + Math.log10(carsCount + 1)) + carsCount * 5;
  return Math.round(raw * 10) / 10;
}

export function rankTopDealers<
  T extends {
    id: string;
    name: string;
    totalViews: number;
    activeCarCount: number;
  },
>(dealers: readonly T[], limit: number = 6): Array<T & { score: number }> {
  return dealers
    .map((dealer) => ({
      ...dealer,
      score: computeTopDealerScore(dealer.totalViews, dealer.activeCarCount),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.totalViews - a.totalViews ||
        b.activeCarCount - a.activeCarCount ||
        a.name.localeCompare(b.name)
    )
    .slice(0, Math.max(0, limit));
}

export function rankMostViewedCars<
  T extends {
    id: string;
    views: number;
    createdAt: Date | string;
  },
>(cars: readonly T[], limit: number = 6): T[] {
  return [...cars]
    .sort((a, b) => {
      if (b.views !== a.views) return b.views - a.views;
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      if (timeB !== timeA) return timeB - timeA;
      return a.id.localeCompare(b.id);
    })
    .slice(0, Math.max(0, limit));
}

