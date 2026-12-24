import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';

export const DEALER_SESSION_COOKIE = 'pg_dealer_session';
export const DEALER_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface DealerSession {
  userId: string;
  channel: 'phone' | 'email';
  identifier: string;
  exp: number;
}

declare global {
  var __pgSessionSecret: string | undefined;
}

export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured in production (at least 16 characters).');
  }
  if (!globalThis.__pgSessionSecret) {
    globalThis.__pgSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__pgSessionSecret;
}

export function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function hashChallengeSecret(secret: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(secret)
    .digest('hex');
}

export function verifyChallengeSecret(
  providedSecret: string,
  expectedHashHex: string
): boolean {
  const actualHex = hashChallengeSecret(providedSecret);
  const actualBuf = Buffer.from(actualHex, 'hex');
  const expectedBuf = Buffer.from(expectedHashHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

const TEST_OTP_BYPASS_CODE = '000000';

export function isTestOtpBypassAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_TEST_OTP?.trim().toLowerCase() === 'true';
}

export function verifyOtpChallengeCode(
  providedCode: string,
  expectedHashHex: string
): boolean {
  if (isTestOtpBypassAllowed() && providedCode === TEST_OTP_BYPASS_CODE) {
    return true;
  }
  return verifyChallengeSecret(providedCode, expectedHashHex);
}

export function extractBearerToken(
  authorizationHeader: string | null | undefined
): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.trim().match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 && token.length <= 4096 ? token : null;
}

export function createSessionToken(input: {
  userId: string;
  channel: 'phone' | 'email';
  identifier: string;
}): string {
  const payload: DealerSession = {
    userId: input.userId,
    channel: input.channel,
    identifier: input.identifier,
    exp: Math.floor(Date.now() / 1000) + DEALER_SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function parseSessionToken(
  token: string | undefined | null
): DealerSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<DealerSession>;

    if (
      typeof parsed.userId !== 'string' ||
      (parsed.channel !== 'phone' && parsed.channel !== 'email') ||
      typeof parsed.identifier !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed as DealerSession;
  } catch {
    return null;
  }
}

export async function getDealerSession(): Promise<DealerSession | null> {
  const headerStore = await headers();
  const authHeader = headerStore.get('authorization');
  if (authHeader !== null) {
    const bearer = extractBearerToken(authHeader);
    return parseSessionToken(bearer);
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(DEALER_SESSION_COOKIE)?.value;
  return parseSessionToken(raw);
}

export function setDealerSessionCookie(
  response: NextResponse,
  input: { userId: string; channel: 'phone' | 'email'; identifier: string }
): string {
  const token = createSessionToken(input);
  response.headers.append(
    'Set-Cookie',
    `${DEALER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${DEALER_SESSION_MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
  return token;
}

export function clearDealerSessionCookie(response: NextResponse): void {
  // Phone sign-in over HTTP uses a separate, unpartitioned cookie.
  response.headers.append(
    'Set-Cookie',
    `${DEALER_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
  );
  response.headers.append(
    'Set-Cookie',
    `${DEALER_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

/**
 * Verifies same-origin or explicit non-ambient credentials on mutations.
 * - Browser cookie mutations require matching Origin or X-Requested-With: fetch.
 * - Native mobile clients using Authorization: Bearer or cookieless pre-auth requests
 *   are permitted while cross-origin browser requests are strictly rejected.
 */
export function verifyMutationOrigin(
  request: Pick<NextRequest, 'headers'>
): boolean {
  const origin = request.headers.get('origin');
  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');

  if (origin) {
    if (!host) return false;
    try {
      const originUrl = new URL(origin);
      return originUrl.host === host;
    } catch {
      return false;
    }
  }

  if (extractBearerToken(request.headers.get('authorization'))) {
    return true;
  }

  const requestedWith = request.headers.get('x-requested-with');
  if (requestedWith === 'fetch') {
    return true;
  }

  const hasCookie = Boolean(request.headers.get('cookie')?.trim());
  return !hasCookie;
}
