import { headers } from 'next/headers';

/**
 * Pure synchronous origin resolver for ISR-cached pages, robots.txt, and metadata
 * without triggering dynamic headers() opt-out.
 */
export function getStaticSiteOrigin(): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

/**
 * Resolves the canonical public origin for dynamic route handlers and sitemaps.
 */
export async function getSiteOrigin(): Promise<string> {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }

  const hdrs = await headers();
  const host = hdrs.get('x-forwarded-host') ?? hdrs.get('host');
  const forwardedProto = hdrs.get('x-forwarded-proto');

  if (host) {
    const isLocal =
      host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const proto = forwardedProto ?? (isLocal ? 'http' : 'https');
    return `${proto}://${host}`.replace(/\/+$/, '');
  }

  return 'http://localhost:3000';
}
