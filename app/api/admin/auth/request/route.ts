import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { hashChallengeSecret, isTestOtpBypassAllowed } from '@/lib/session';
import {
  isAdminAuthConfigured,
  isAllowlistedAdminIdentifier,
} from '@/lib/admin-verification';
import { parseSafeWebhookUrl, postOtpToSmsWebhook } from '@/lib/sms-webhook';
import {
  getClientIp,
  getLoginRequestIdentifierLimiter,
  getLoginRequestIpLimiter,
} from '@/lib/rate-limit';

const CHALLENGE_TTL_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          error:
            'Admin sign-in is not configured yet. Set ADMIN_EMAILS or ADMIN_PHONES in environment variables.',
        },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const body = (await request.json()) as {
      channel?: unknown;
      phone?: unknown;
      email?: unknown;
    };

    const channel = body.channel;
    if (channel !== 'phone' && channel !== 'email') {
      return NextResponse.json(
        { error: 'Choose phone OTP or email sign-in link.' },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request);
    const ipLimit = getLoginRequestIpLimiter().check(
      `admin:${clientIp}:${channel}`
    );
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many admin sign-in requests from this network. Wait a few minutes and try again.',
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
      const allowCheck = isAllowlistedAdminIdentifier('phone', rawPhone);
      if (!allowCheck.normalized) {
        return NextResponse.json(
          { error: 'Enter a valid 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }

      if (!allowCheck.allowed) {
        return NextResponse.json(
          {
            error:
              'This mobile number is not authorized for admin console access.',
          },
          { status: 403, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const identifier = allowCheck.normalized;
      const idLimit = getLoginRequestIdentifierLimiter().check(
        `admin_phone:${identifier}`
      );
      if (!idLimit.allowed) {
        return NextResponse.json(
          {
            error:
              'Too many OTP requests for this number. Wait a few minutes and try again.',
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
          channel: 'admin_phone',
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
    const allowCheck = isAllowlistedAdminIdentifier('email', rawEmail);
    if (!allowCheck.normalized) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!allowCheck.allowed) {
      return NextResponse.json(
        {
          error: 'This email address is not authorized for admin console access.',
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const identifier = allowCheck.normalized;
    const idLimit = getLoginRequestIdentifierLimiter().check(
      `admin_email:${identifier}`
    );
    if (!idLimit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many sign-in link requests for this email. Wait a few minutes and try again.',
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
        channel: 'admin_email',
        identifier,
        codeHash,
        expiresAt,
      })
      .returning({ id: authChallenges.id });

    const magicPath = `/api/admin/auth/magic?id=${encodeURIComponent(
      challenge.id
    )}&token=${encodeURIComponent(magicToken)}`;

    const emailWebhookUrl = parseSafeWebhookUrl(process.env.EMAIL_WEBHOOK_URL);
    const hasExternalEmail = Boolean(emailWebhookUrl);
    const allowTestOtp = isTestOtpBypassAllowed();

    if (emailWebhookUrl) {
      const origin = process.env.APP_URL?.trim() || request.nextUrl.origin;
      const fullLink = `${origin.replace(/\/+$/, '')}${magicPath}`;
      try {
        await fetch(emailWebhookUrl.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'admin.magic_link',
            email: identifier,
            link: fullLink,
            expires_in_seconds: Math.round(CHALLENGE_TTL_MS / 1000),
          }),
          signal: AbortSignal.timeout(6000),
        });
      } catch (err) {
        console.error('Admin email webhook POST failed:', err);
      }
    }

    if (!hasExternalEmail && !allowTestOtp) {
      return NextResponse.json(
        { error: 'Email sign-in link delivery is not configured yet.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        challengeId: challenge.id,
        channel: 'email',
        identifier,
        previewMagicPath:
          allowTestOtp && !hasExternalEmail ? magicPath : undefined,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to create admin auth challenge:', error);
    return NextResponse.json(
      { error: 'Could not start admin sign-in right now. Please try again.' },
      { status: 500 }
    );
  }
}
