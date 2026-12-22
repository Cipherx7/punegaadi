import type { NextRequest } from 'next/server';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string, nowMs?: number): RateLimitResult;
  reset(): void;
}

/**
 * Minimal sliding-window in-memory rate limiter with automatic bucket pruning.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxKeys?: number;
}): RateLimiter {
  const { windowMs, maxRequests, maxKeys = 5000 } = options;
  const buckets = new Map<string, number[]>();

  function pruneIfNeeded(nowMs: number) {
    if (buckets.size <= maxKeys) return;
    const cutoff = nowMs - windowMs;
    for (const [k, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, fresh);
      }
    }
  }

  return {
    check(key: string, nowMs: number = Date.now()): RateLimitResult {
      pruneIfNeeded(nowMs);
      const cutoff = nowMs - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= maxRequests) {
        const oldestActive = active[0];
        const retryAfterMs = Math.max(1000, oldestActive + windowMs - nowMs);
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(nowMs);
      buckets.set(key, active);
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - active.length),
        retryAfterSeconds: 0,
      };
    },
    reset() {
      buckets.clear();
    },
  };
}

const globalForRateLimits = globalThis as typeof globalThis & {
  __pgLoginRequestIpLimiter?: RateLimiter;
  __pgLoginRequestIdLimiter?: RateLimiter;
  __pgLoginVerifyLimiter?: RateLimiter;
  __pgRoleLookupIpLimiter?: RateLimiter;
  __pgVehicleLookupLimiter?: RateLimiter;
  __pgPlateScanLimiter?: RateLimiter;
  __pgTrackVisitorLimiter?: RateLimiter;
  __pgTrackIpLimiter?: RateLimiter;
};

export function getLoginRequestIpLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgLoginRequestIpLimiter) {
    globalForRateLimits.__pgLoginRequestIpLimiter = createRateLimiter({
      windowMs: 10 * 60 * 1000,
      maxRequests: 8,
    });
  }
  return globalForRateLimits.__pgLoginRequestIpLimiter;
}

export function getLoginRequestIdentifierLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgLoginRequestIdLimiter) {
    globalForRateLimits.__pgLoginRequestIdLimiter = createRateLimiter({
      windowMs: 10 * 60 * 1000,
      maxRequests: 5,
    });
  }
  return globalForRateLimits.__pgLoginRequestIdLimiter;
}

export function getLoginVerifyLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgLoginVerifyLimiter) {
    globalForRateLimits.__pgLoginVerifyLimiter = createRateLimiter({
      windowMs: 10 * 60 * 1000,
      maxRequests: 15,
    });
  }
  return globalForRateLimits.__pgLoginVerifyLimiter;
}

export function getRoleLookupIpLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgRoleLookupIpLimiter) {
    globalForRateLimits.__pgRoleLookupIpLimiter = createRateLimiter({
      windowMs: 10 * 60 * 1000,
      maxRequests: 20,
    });
  }
  return globalForRateLimits.__pgRoleLookupIpLimiter;
}

export function getVehicleLookupLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgVehicleLookupLimiter) {
    globalForRateLimits.__pgVehicleLookupLimiter = createRateLimiter({
      windowMs: 5 * 60 * 1000,
      maxRequests: 25,
    });
  }
  return globalForRateLimits.__pgVehicleLookupLimiter;
}

export function getPlateScanLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgPlateScanLimiter) {
    globalForRateLimits.__pgPlateScanLimiter = createRateLimiter({
      windowMs: 60 * 60 * 1000,
      maxRequests: 20,
    });
  }
  return globalForRateLimits.__pgPlateScanLimiter;
}

export function getTrackVisitorLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgTrackVisitorLimiter) {
    globalForRateLimits.__pgTrackVisitorLimiter = createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 60,
    });
  }
  return globalForRateLimits.__pgTrackVisitorLimiter;
}

export function getTrackIpLimiter(): RateLimiter {
  if (!globalForRateLimits.__pgTrackIpLimiter) {
    globalForRateLimits.__pgTrackIpLimiter = createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 120,
    });
  }
  return globalForRateLimits.__pgTrackIpLimiter;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}
