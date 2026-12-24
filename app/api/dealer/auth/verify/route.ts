import { and, eq, isNull } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { upsertPhoneAccount } from '@/lib/phone-account-queries';
import {
  createSessionToken,
  DEALER_SESSION_COOKIE,
  DEALER_SESSION_MAX_AGE_SECONDS,
  verifyMutationOrigin,
  verifyOtpChallengeCode,
} from '@/lib/session';
import { isHttpsRequest } from '@/lib/buyer-session';
import { getClientIp, getLoginVerifyLimiter } from '@/lib/rate-limit';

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
    const verifyLimit = await getLoginVerifyLimiter().check(`otp:${clientIp}`);
    if (!verifyLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many verification attempts. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(verifyLimit.retryAfterSeconds) },
        }
      );
    }

    const body = (await request.json()) as {
      challengeId?: unknown;
      code?: unknown;
    };

    const challengeId =
      typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
    const code =
      typeof body.code === 'string' ? body.code.replace(/\s+/g, '') : '';

    if (!UUID_REGEX.test(challengeId) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Enter the 6-digit OTP code.' },
        { status: 400 }
      );
    }

    const [challenge] = await db
      .select()
      .from(authChallenges)
      .where(eq(authChallenges.id, challengeId))
      .limit(1);

    if (!challenge || challenge.channel !== 'phone') {
      return NextResponse.json(
        { error: 'This code has expired. Request a new OTP.' },
        { status: 400 }
      );
    }

    if (challenge.consumedAt || challenge.expiresAt.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: 'This code has expired. Request a new OTP.' },
        { status: 400 }
      );
    }

    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Request a new OTP.' },
        { status: 429 }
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
        { status: 401 }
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
        { status: 400 }
      );
    }

    const userId = `phone:${challenge.identifier}`;
    const existingDealer = await getDealerByUserId(userId);
    await upsertPhoneAccount({
      phone: challenge.identifier,
      role: 'dealer',
      name: existingDealer?.name,
    });

    const redirectTo = existingDealer ? '/dealer' : '/dealer/onboarding';

    const token = createSessionToken({
      userId,
      channel: 'phone',
      identifier: challenge.identifier,
    });

    const response = NextResponse.json(
      {
        ok: true,
        role: 'dealer',
        redirectTo,
        token,
        expiresInSeconds: DEALER_SESSION_MAX_AGE_SECONDS,
        hasDealerProfile: Boolean(existingDealer),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    const cookieFlags = isHttpsRequest(request)
      ? 'HttpOnly; Secure; SameSite=None; Partitioned'
      : 'HttpOnly; SameSite=Lax';

    response.headers.append(
      'Set-Cookie',
      `${DEALER_SESSION_COOKIE}=${token}; Path=/; Max-Age=${DEALER_SESSION_MAX_AGE_SECONDS}; ${cookieFlags}`
    );

    return response;
  } catch (error) {
    console.error('Failed to verify phone OTP:', error);
    return NextResponse.json(
      { error: 'Could not verify OTP right now. Please try again.' },
      { status: 500 }
    );
  }
}
