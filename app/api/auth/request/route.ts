import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { normalizeIndianPhone } from '@/lib/dealer-utils';
import { lookupPhoneRole } from '@/lib/phone-account-queries';
import {
  getClientIp,
  getLoginRequestIdentifierLimiter,
  getLoginRequestIpLimiter,
} from '@/lib/rate-limit';
import {
  hashChallengeSecret,
  isTestOtpBypassAllowed,
  verifyMutationOrigin,
} from '@/lib/session';
import { postOtpToSmsWebhook } from '@/lib/sms-webhook';

export const runtime = 'nodejs';

const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  try {
    if (!verifyMutationOrigin(request)) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const clientIp = getClientIp(request);
    const ipLimit = await getLoginRequestIpLimiter().check(
      `${clientIp}:unified_phone`
    );
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many OTP requests from this network. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(ipLimit.retryAfterSeconds),
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const body = (await request.json()) as { phone?: unknown };
    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const identifier = normalizeIndianPhone(rawPhone);
    if (!identifier) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const idLimit = await getLoginRequestIdentifierLimiter().check(
      `unified_phone:${identifier}`
    );
    if (!idLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many OTP requests for this number. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(idLimit.retryAfterSeconds),
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const lookup = await lookupPhoneRole(identifier);

    const otpCode = String(crypto.randomInt(100_000, 1_000_000));
    const codeHash = hashChallengeSecret(otpCode);
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

    const [challenge] = await db
      .insert(authChallenges)
      .values({
        channel: 'unified_phone',
        identifier,
        codeHash,
        expiresAt,
      })
      .returning({ id: authChallenges.id });

    const allowTestOtp = isTestOtpBypassAllowed();
    const webhookResult = await postOtpToSmsWebhook({
      phone: identifier,
      otp: otpCode,
      challengeId: challenge.id,
      expiresInSeconds: Math.round(CHALLENGE_TTL_MS / 1000),
    });

    const deliveredViaWebhook = webhookResult.configured && webhookResult.ok;

    if (!deliveredViaWebhook && !allowTestOtp) {
      const status = webhookResult.configured ? 502 : 503;
      const message = webhookResult.configured
        ? 'Could not deliver OTP via SMS right now. Please try again.'
        : 'SMS OTP delivery is not configured yet.';
      return NextResponse.json(
        { error: message },
        { status, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        challengeId: challenge.id,
        identifier,
        role: lookup.role,
        exists: lookup.exists,
        hasDealerProfile: lookup.hasDealerProfile,
        deliveredViaWebhook,
        previewCode: allowTestOtp && !deliveredViaWebhook ? otpCode : undefined,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to create unified phone OTP challenge:', error);
    return NextResponse.json(
      { error: 'Could not send OTP right now. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
