import { and, eq, isNull } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import {
  BUYER_SESSION_COOKIE,
  BUYER_SESSION_MAX_AGE_SECONDS,
  createBuyerSessionToken,
  isHttpsRequest,
  sanitizeBuyerName,
} from '@/lib/buyer-session';
import {
  lookupPhoneRole,
  upsertPhoneAccount,
} from '@/lib/phone-account-queries';
import {
  parseRequestedAccountRole,
  resolveEffectiveVerifyRole,
} from '@/lib/phone-role';
import { getClientIp, getLoginVerifyLimiter } from '@/lib/rate-limit';
import {
  createSessionToken,
  DEALER_SESSION_COOKIE,
  DEALER_SESSION_MAX_AGE_SECONDS,
  verifyMutationOrigin,
  verifyOtpChallengeCode,
} from '@/lib/session';

export const runtime = 'nodejs';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_OTP_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    if (!verifyMutationOrigin(request)) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const clientIp = getClientIp(request);
    const verifyLimit = await getLoginVerifyLimiter().check(
      `unified_otp:${clientIp}`
    );
    if (!verifyLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many verification attempts. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(verifyLimit.retryAfterSeconds),
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const body = (await request.json()) as {
      challengeId?: unknown;
      code?: unknown;
      role?: unknown;
      name?: unknown;
    };

    const challengeId =
      typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
    const code =
      typeof body.code === 'string' ? body.code.replace(/\s+/g, '') : '';
    const requestedRole = parseRequestedAccountRole(body.role);
    const name = sanitizeBuyerName(body.name);

    if (body.role !== undefined && body.role !== null && requestedRole === null) {
      return NextResponse.json(
        { error: 'Role must be either "buyer" or "dealer".' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!UUID_REGEX.test(challengeId) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Enter the 6-digit OTP code.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const [challenge] = await db
      .select()
      .from(authChallenges)
      .where(eq(authChallenges.id, challengeId))
      .limit(1);

    if (!challenge || challenge.channel !== 'unified_phone') {
      return NextResponse.json(
        { error: 'This code has expired. Request a new OTP.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (challenge.consumedAt || challenge.expiresAt.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: 'This code has expired. Request a new OTP.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Request a new OTP.' },
        { status: 429, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const isValid = verifyOtpChallengeCode(code, challenge.codeHash);
    if (!isValid) {
      await db
        .update(authChallenges)
        .set({ attempts: challenge.attempts + 1 })
        .where(eq(authChallenges.id, challenge.id));

      return NextResponse.json(
        { error: 'Incorrect OTP. Check the code and try again.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const [consumed] = await db
      .update(authChallenges)
      .set({ consumedAt: new Date() })
      .where(
        and(
          eq(authChallenges.id, challenge.id),
          isNull(authChallenges.consumedAt)
        )
      )
      .returning({ id: authChallenges.id });

    if (!consumed) {
      return NextResponse.json(
        { error: 'This code has already been used. Request a new OTP.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const phone = challenge.identifier;
    const detected = await lookupPhoneRole(phone);
    const effectiveRole = resolveEffectiveVerifyRole(detected, requestedRole);

    const cookieFlags = isHttpsRequest(request)
      ? 'HttpOnly; Secure; SameSite=None; Partitioned'
      : 'HttpOnly; SameSite=Lax';

    if (effectiveRole === 'dealer') {
      await upsertPhoneAccount({
        phone,
        role: 'dealer',
        name: detected.dealer?.name || name,
      });

      const userId = `phone:${phone}`;
      const token = createSessionToken({
        userId,
        channel: 'phone',
        identifier: phone,
      });

      const dealerSummary = detected.dealer
        ? {
            id: detected.dealer.id,
            name: detected.dealer.name,
            slug: detected.dealer.slug,
            area: detected.dealer.area,
            phone: detected.dealer.phone,
            whatsappNumber: detected.dealer.whatsappNumber,
            sellerType: detected.dealer.sellerType,
            logoUrl: detected.dealer.logoUrl,
          }
        : null;

      const hasDealerProfile = Boolean(dealerSummary);
      const response = NextResponse.json(
        {
          ok: true,
          role: 'dealer',
          token,
          expiresInSeconds: DEALER_SESSION_MAX_AGE_SECONDS,
          phone,
          hasDealerProfile,
          redirectTo: hasDealerProfile ? '/dealer' : '/dealer/onboarding',
          dealer: dealerSummary,
          user: null,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );

      response.headers.append(
        'Set-Cookie',
        `${DEALER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${DEALER_SESSION_MAX_AGE_SECONDS}; ${cookieFlags}`
      );

      return response;
    }

    const resolvedName = name || detected.account?.name || '';
    await upsertPhoneAccount({
      phone,
      role: 'buyer',
      name: resolvedName,
    });

    const token = createBuyerSessionToken({
      phone,
      name: resolvedName,
    });

    const response = NextResponse.json(
      {
        ok: true,
        role: 'buyer',
        token,
        expiresInSeconds: BUYER_SESSION_MAX_AGE_SECONDS,
        phone,
        hasDealerProfile: false,
        redirectTo: '/',
        dealer: null,
        user: {
          phone,
          name: resolvedName,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    response.headers.append(
      'Set-Cookie',
      `${BUYER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${BUYER_SESSION_MAX_AGE_SECONDS}; ${cookieFlags}`
    );

    return response;
  } catch (error) {
    console.error('Failed to verify unified phone OTP:', error);
    return NextResponse.json(
      { error: 'Could not verify OTP right now. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
