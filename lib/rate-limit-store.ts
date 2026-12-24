import { createHash } from 'node:crypto';
import { createPool } from '../src/db/index';
import type { RateLimitResult } from './rate-limit';

export function databaseRateLimiter(namespace: string, windowMs: number, maxRequests: number) {
  return {
    async check(identifier: string): Promise<RateLimitResult> {
      const pool = createPool();
      const key = `${namespace}:${createHash('sha256').update(identifier).digest('hex')}`;
      await pool.query('DELETE FROM rate_limit_buckets WHERE expires_at <= now()');
      // ponytail: fixed windows allow a boundary burst up to 2x the limit; use a sliding window if needed.
      const { rows } = await pool.query<{ count: number; retry: number }>(`
        INSERT INTO rate_limit_buckets (key, count, expires_at)
        VALUES ($1, 1, now() + $2 * interval '1 millisecond')
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN rate_limit_buckets.expires_at <= now() THEN 1
            ELSE LEAST(rate_limit_buckets.count + 1, $3 + 1) END,
          expires_at = CASE WHEN rate_limit_buckets.expires_at <= now()
            THEN now() + $2 * interval '1 millisecond' ELSE rate_limit_buckets.expires_at END
        RETURNING count, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (expires_at - now()))))::int AS retry
      `, [key, windowMs, maxRequests]);
      return {
        allowed: rows[0].count <= maxRequests,
        remaining: Math.max(0, maxRequests - rows[0].count),
        retryAfterSeconds: rows[0].count > maxRequests ? rows[0].retry : 0,
      };
    },
  };
}
