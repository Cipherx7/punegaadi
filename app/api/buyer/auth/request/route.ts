import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { normalizeIndianPhone } from '@/lib/dealer-utils';
import {
  hashChallengeSecret,
  isTestOtpBypassAllowed,
  verifyMutationOrigin,
} from '@/lib/session';
import { postOtpToSmsWebhook } from '@/lib/sms-webhook';
import {
  getClientIp,
  getLoginRequestIdentifierLimiter,
  getLoginRequestIpLimiter,
} from '@/lib/rate-limit';

const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  try {
    if (!verifyMutationOrigin(request)) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      phone?: unknown;
    };

    const clientIp = getClientIp(request);
    const ipLimit = await getLoginRequestIpLimiter().check(`${clientIp}:buyer_phone`);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many OTP requests from this network. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const identifier = normalizeIndianPhone(rawPhone);
    if (!identifier) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    const idLimit = await getLoginRequestIdentifierLimiter().check(
      `buyer_phone:${identifier}`
    );
    if (!idLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many OTP requests for this number. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(idLimit.retryAfterSeconds) },
        }
      );
    }

    const otpCode = String(crypto.randomInt(100_000, 1_000_000));
    const codeHash = hashChallengeSecret(otpCode);
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

    const [challenge] = await db
      .insert(authChallenges)
      .values({
        channel: 'buyer_phone',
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
        deliveredViaWebhook,
        previewCode: allowTestOtp && !deliveredViaWebhook ? otpCode : undefined,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to create buyer OTP challenge:', error);
    return NextResponse.json(
      { error: 'Could not send OTP right now. Please try again.' },
      { status: 500 }
    );
  }
}
