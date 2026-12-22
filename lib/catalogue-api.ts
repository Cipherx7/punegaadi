import 'server-only';

import { NextRequest, NextResponse } from 'next/server';
import { getCatalogue } from '@/lib/catalogue';
import {
  createRateLimiter,
  getClientIp,
  type RateLimiter,
} from '@/lib/rate-limit';

const globalForCatalogueRateLimit = globalThis as typeof globalThis & {
  __vwCatalogueApiLimiter?: RateLimiter;
};

function getCatalogueApiLimiter(): RateLimiter {
  if (!globalForCatalogueRateLimit.__vwCatalogueApiLimiter) {
    globalForCatalogueRateLimit.__vwCatalogueApiLimiter = createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 60,
    });
  }
  return globalForCatalogueRateLimit.__vwCatalogueApiLimiter;
}

export const CATALOGUE_CACHE_CONTROL =
  'public, s-maxage=3600, stale-while-revalidate=86400';

export function buildCorsHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...extra,
  };
}

export function catalogueOptionsResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders({
      'Cache-Control': 'public, max-age=86400',
    }),
  });
}

function getEnvelopeMeta() {
  const catalogue = getCatalogue();
  return {
    attribution: catalogue.attribution.creditLine,
    link: catalogue.attribution.link,
    dataAsOf: catalogue.dataAsOf,
  };
}

export function checkCatalogueRateLimit(
  request: NextRequest,
): NextResponse | null {
  const ip = getClientIp(request);
  const result = getCatalogueApiLimiter().check(ip);
  if (result.allowed) return null;

  const meta = getEnvelopeMeta();
  return NextResponse.json(
    {
      error: 'Too many requests. Please slow down and try again shortly.',
      data: null,
      ...meta,
    },
    {
      status: 429,
      headers: buildCorsHeaders({
        'Cache-Control': 'no-store',
        'Retry-After': String(result.retryAfterSeconds),
      }),
    },
  );
}

export function catalogueSuccessResponse<T>(
  data: T,
  options?: { total?: number },
): NextResponse {
  const meta = getEnvelopeMeta();
  const body =
    options?.total !== undefined
      ? { data, total: options.total, ...meta }
      : { data, ...meta };

  return NextResponse.json(body, {
    status: 200,
    headers: buildCorsHeaders({
      'Cache-Control': CATALOGUE_CACHE_CONTROL,
    }),
  });
}

export function catalogueErrorResponse(
  message: string,
  status: 400 | 404,
): NextResponse {
  const meta = getEnvelopeMeta();
  return NextResponse.json(
    {
      error: message,
      data: null,
      ...meta,
    },
    {
      status,
      headers: buildCorsHeaders({
        'Cache-Control': 'no-store',
      }),
    },
  );
}
