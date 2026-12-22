import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, signPayload } from './session';
import { isHttpsRequest } from './buyer-session';
import { isAllowlistedAdminIdentifier } from './admin-verification';

export const ADMIN_SESSION_COOKIE = 'pg_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  scope: 'admin';
  userId: string;
  channel: 'phone' | 'email';
  identifier: string;
  exp: number;
}

export function createAdminSessionToken(input: {
  channel: 'phone' | 'email';
  identifier: string;
}): string {
  const payload: AdminSession = {
    scope: 'admin',
    userId: `admin:${input.channel}:${input.identifier}`,
    channel: input.channel,
    identifier: input.identifier,
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = signPayload(`admin:${encoded}`);
  return `${encoded}.${signature}`;
}

export function parseAdminSessionToken(
  token: string | undefined | null
): AdminSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signPayload(`admin:${encoded}`);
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
    ) as Partial<AdminSession>;

    if (
      parsed.scope !== 'admin' ||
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

    const allowCheck = isAllowlistedAdminIdentifier(
      parsed.channel,
      parsed.identifier
    );
    if (!allowCheck.allowed || !allowCheck.normalized) {
      return null;
    }

    return parsed as AdminSession;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const headerStore = await headers();
  const authHeader = headerStore.get('authorization');
  if (authHeader !== null) {
    const bearer = extractBearerToken(authHeader);
    return parseAdminSessionToken(bearer);
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return parseAdminSessionToken(raw);
}

function getAdminCookieFlags(request?: NextRequest): string {
  return isHttpsRequest(request)
    ? 'HttpOnly; Secure; SameSite=None; Partitioned'
    : 'HttpOnly; SameSite=Lax';
}

export function setAdminSessionCookie(
  response: NextResponse,
  input: { channel: 'phone' | 'email'; identifier: string },
  request?: NextRequest
): string {
  const token = createAdminSessionToken(input);
  response.headers.append(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=${token}; Path=/; Max-Age=${ADMIN_SESSION_MAX_AGE_SECONDS}; ${getAdminCookieFlags(request)}`
  );
  return token;
}

export function clearAdminSessionCookie(
  response: NextResponse,
  request?: NextRequest
): void {
  response.headers.append(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=; Path=/; Max-Age=0; ${getAdminCookieFlags(request)}`
  );
}
