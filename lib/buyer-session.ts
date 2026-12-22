import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, signPayload } from './session';
import {
  formatBuyerPhoneDisplay,
  getBuyerInitials,
  sanitizeBuyerName,
} from './favorites';

export { formatBuyerPhoneDisplay, getBuyerInitials, sanitizeBuyerName };

export const BUYER_SESSION_COOKIE = 'pg_buyer_session';
export const BUYER_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface BuyerSession {
  scope: 'buyer';
  userId: string;
  phone: string;
  name: string;
  exp: number;
}

export function createBuyerSessionToken(input: {
  phone: string;
  name?: string;
}): string {
  const name = sanitizeBuyerName(input.name ?? '');
  const payload: BuyerSession = {
    scope: 'buyer',
    userId: `buyer:${input.phone}`,
    phone: input.phone,
    name,
    exp: Math.floor(Date.now() / 1000) + BUYER_SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = signPayload(`buyer:${encoded}`);
  return `${encoded}.${signature}`;
}

export function parseBuyerSessionToken(
  token: string | undefined | null
): BuyerSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signPayload(`buyer:${encoded}`);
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
    ) as Partial<BuyerSession>;

    if (
      parsed.scope !== 'buyer' ||
      typeof parsed.userId !== 'string' ||
      typeof parsed.phone !== 'string' ||
      typeof parsed.name !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed as BuyerSession;
  } catch {
    return null;
  }
}

export async function getBuyerSession(): Promise<BuyerSession | null> {
  const headerStore = await headers();
  const authHeader = headerStore.get('authorization');
  if (authHeader !== null) {
    const bearer = extractBearerToken(authHeader);
    return parseBuyerSessionToken(bearer);
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(BUYER_SESSION_COOKIE)?.value;
  return parseBuyerSessionToken(raw);
}

export function isHttpsRequest(request?: NextRequest): boolean {
  if (!request) return true;
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === 'https';
  }
  return request.nextUrl.protocol === 'https:';
}

function getCookieSecurityFlags(request?: NextRequest): string {
  return isHttpsRequest(request)
    ? 'HttpOnly; Secure; SameSite=None; Partitioned'
    : 'HttpOnly; SameSite=Lax';
}

export function setBuyerSessionCookie(
  response: NextResponse,
  input: { phone: string; name?: string },
  request?: NextRequest
): string {
  const token = createBuyerSessionToken(input);
  response.headers.append(
    'Set-Cookie',
    `${BUYER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${BUYER_SESSION_MAX_AGE_SECONDS}; ${getCookieSecurityFlags(request)}`
  );
  return token;
}

export function clearBuyerSessionCookie(
  response: NextResponse,
  request?: NextRequest
): void {
  response.headers.append(
    'Set-Cookie',
    `${BUYER_SESSION_COOKIE}=; Path=/; Max-Age=0; ${getCookieSecurityFlags(request)}`
  );
}
