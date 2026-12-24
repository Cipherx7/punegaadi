import { stripIndianCountryCode } from './dealer-utils';

export interface OtpWebhookPayload {
  event: 'dealer.otp';
  phone: string;
  phone_national: string;
  otp: string;
  message: string;
  expires_in_seconds: number;
  challenge_id: string;
}

const BLOCKED_METADATA_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
]);

export function parseSafeWebhookUrl(rawUrl: string | undefined): URL | null {
  if (!rawUrl?.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (BLOCKED_METADATA_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildOtpWebhookPayload(input: {
  phone: string;
  otp: string;
  challengeId: string;
  expiresInSeconds?: number;
}): OtpWebhookPayload {
  const ttl = input.expiresInSeconds ?? 600;
  return {
    event: 'dealer.otp',
    phone: input.phone,
    phone_national: stripIndianCountryCode(input.phone),
    otp: input.otp,
    message: `Your PuneGaadi sign-in OTP is ${input.otp}. Valid for ${Math.round(ttl / 60)} minutes.`,
    expires_in_seconds: ttl,
    challenge_id: input.challengeId,
  };
}

/**
 * Posts the generated OTP to SMS_WEBHOOK_URL when configured.
 * Returns { sent: false } when no webhook URL is configured (preview mode).
 */
export async function postOtpToSmsWebhook(input: {
  phone: string;
  otp: string;
  challengeId: string;
  expiresInSeconds?: number;
}): Promise<{ configured: boolean; ok: boolean; status?: number }> {
  const webhookUrl = parseSafeWebhookUrl(process.env.SMS_WEBHOOK_URL);
  if (!webhookUrl) {
    return { configured: false, ok: false };
  }

  const payload = buildOtpWebhookPayload(input);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const secret = process.env.SMS_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers.Authorization = `Bearer ${secret}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(webhookUrl.toString(), {
      method: 'POST',
      redirect: 'error',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    return {
      configured: true,
      ok: res.ok,
      status: res.status,
    };
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      console.error('SMS webhook POST failed:', error);
    }
    return { configured: true, ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function postMagicLinkEmail(input: {
  role: 'dealer' | 'admin';
  email: string;
  magicPath: string;
  expiresInSeconds: number;
}): Promise<{ configured: boolean; ok: boolean }> {
  const webhook = parseSafeWebhookUrl(process.env.EMAIL_WEBHOOK_URL);
  if (!webhook) return { configured: false, ok: false };
  const origin = parseSafeWebhookUrl(process.env.APP_URL);
  if (!origin || (process.env.NODE_ENV === 'production' && origin.protocol !== 'https:')) {
    return { configured: true, ok: false };
  }
  try {
    const secret = process.env.EMAIL_WEBHOOK_SECRET?.trim();
    const response = await fetch(webhook, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
      },
      body: JSON.stringify({
        event: `${input.role}.magic_link`, email: input.email,
        link: new URL(input.magicPath, origin.origin).href,
        expires_in_seconds: input.expiresInSeconds,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    return { configured: true, ok: response.ok };
  } catch {
    return { configured: true, ok: false };
  }
}
