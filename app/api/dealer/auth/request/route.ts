import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { normalizeEmail, normalizeIndianPhone } from '@/lib/dealer-utils';
import { hashChallengeSecret, isTestOtpBypassAllowed } from '@/lib/session';
import { postMagicLinkEmail, postOtpToSmsWebhook } from '@/lib/sms-webhook';
import {
  getClientIp,
  getLoginRequestIdentifierLimiter,
  getLoginRequestIpLimiter,
} from '@/lib/rate-limit';

const CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      channel?: unknown;
      phone?: unknown;
      email?: unknown;
    };

    const channel = body.channel;
    if (channel !== 'phone' && channel !== 'email') {
      return NextResponse.json(
        { error: 'Choose phone OTP or email magic link.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request);
    const ipLimit = await getLoginRequestIpLimiter().check(`${clientIp}:${channel}`);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many sign-in requests from this network. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);

    if (channel === 'phone') {
      const rawPhone = typeof body.phone === 'string' ? body.phone : '';
      const identifier = normalizeIndianPhone(rawPhone);
      if (!identifier) {
        return NextResponse.json(
          { error: 'Enter a valid 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }

      const idLimit = await getLoginRequestIdentifierLimiter().check(
        `phone:${identifier}`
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

      const [challenge] = await db
        .insert(authChallenges)
        .values({
          channel: 'phone',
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
          channel: 'phone',
          identifier,
          deliveredViaWebhook,
          previewCode:
            allowTestOtp && !deliveredViaWebhook ? otpCode : undefined,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const identifier = normalizeEmail(rawEmail);
    if (!identifier) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    const idLimit = await getLoginRequestIdentifierLimiter().check(
      `email:${identifier}`
    );
    if (!idLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many sign-in link requests for this email. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(idLimit.retryAfterSeconds) },
        }
      );
    }

    const magicToken = crypto.randomBytes(32).toString('base64url');
    const codeHash = hashChallengeSecret(magicToken);

    const [challenge] = await db
      .insert(authChallenges)
      .values({
        channel: 'email',
        identifier,
        codeHash,
        expiresAt,
      })
      .returning({ id: authChallenges.id });

    const magicPath = `/api/dealer/auth/magic?id=${encodeURIComponent(
      challenge.id
    )}&token=${encodeURIComponent(magicToken)}`;

    const delivery = await postMagicLinkEmail({
      role: 'dealer', email: identifier, magicPath,
      expiresInSeconds: Math.round(CHALLENGE_TTL_MS / 1000),
    });
    const allowTestOtp = isTestOtpBypassAllowed();
    if (!delivery.ok && (delivery.configured || !allowTestOtp)) {
      return NextResponse.json(
        { error: delivery.configured ? 'Could not deliver sign-in email. Please try again.' : 'Email sign-in delivery is not configured.' },
        { status: delivery.configured ? 502 : 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        challengeId: challenge.id,
        channel: 'email',
        identifier,
        previewMagicPath:
          allowTestOtp && !delivery.configured ? magicPath : undefined,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to create dealer auth challenge:', error);
    return NextResponse.json(
      { error: 'Could not start sign-in right now. Please try again.' },
      { status: 500 }
    );
  }
}
