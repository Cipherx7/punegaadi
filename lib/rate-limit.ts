import { isIP } from 'node:net';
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

// Lazy import keeps the pure in-memory helper usable by unit tests.
function sharedLimiter(namespace: string, windowMs: number, maxRequests: number) {
  return {
    async check(key: string): Promise<RateLimitResult> {
      const { databaseRateLimiter } = await import('./rate-limit-store');
      return databaseRateLimiter(namespace, windowMs, maxRequests).check(key);
    },
  };
}

export const getLoginRequestIpLimiter = () => sharedLimiter('login-ip', 600_000, 8);
export const getLoginRequestIdentifierLimiter = () => sharedLimiter('login-id', 600_000, 5);
export const getLoginVerifyLimiter = () => sharedLimiter('login-verify', 600_000, 15);
export const getRoleLookupIpLimiter = () => sharedLimiter('role-lookup', 600_000, 20);
export const getVehicleLookupLimiter = () => sharedLimiter('vehicle-lookup', 300_000, 25);
export const getPlateScanLimiter = () => sharedLimiter('plate-scan', 3_600_000, 20);
export const getTrackVisitorLimiter = () => sharedLimiter('track-visitor', 60_000, 60);
export const getTrackIpLimiter = () => sharedLimiter('track-ip', 60_000, 120);

export function getClientIp(request: Pick<NextRequest, 'headers'>): string {
  // Enable only when the trusted ingress overwrites this header and direct access is blocked.
  const header = process.env.TRUSTED_CLIENT_IP_HEADER?.trim();
  const value = header ? request.headers.get(header)?.trim() : undefined;
  return value && isIP(value) ? value : 'unknown';
}
