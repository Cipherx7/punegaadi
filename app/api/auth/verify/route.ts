import { createClerkClient, verifyToken } from '@clerk/nextjs/server';
import { verifiedIdentifier } from '@/lib/clerk-identity';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { NextRequest, NextResponse } from 'next/server';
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
  extractBearerToken,
} from '@/lib/session';

export const runtime = 'nodejs';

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
      `clerk_login:${clientIp}`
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

    const proof = extractBearerToken(request.headers.get('authorization'));
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!proof) return NextResponse.json({ error: 'Clerk sign-in required.' }, { status: 401 });
    if (!secretKey || !process.env.APP_URL) {
      return NextResponse.json({ error: 'Sign-in unavailable.' }, { status: 503 });
    }
    const body = await request.json().catch(() => null);
    const requestedRole = parseRequestedAccountRole(body?.role);
    const channel = body?.channel;
    if (!requestedRole || (channel !== 'phone' && channel !== 'email') ||
        (channel === 'email' && requestedRole !== 'dealer')) {
      return NextResponse.json({ error: 'Invalid sign-in method.' }, { status: 400 });
    }

    const origin = new URL(process.env.APP_URL).origin;
    const claims = await verifyToken(proof, { secretKey, authorizedParties: [origin] }).catch(() => null);
    const unauthorized = () => NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
    if (!claims?.sid || !claims.sub || claims.azp !== origin) return unauthorized();
    const clerk = createClerkClient({ secretKey });
    const session = await clerk.sessions.getSession(claims.sid);
    if (session.status !== 'active' || session.userId !== claims.sub) return unauthorized();
    const user = await clerk.users.getUser(claims.sub);
    const identifier = verifiedIdentifier(user, channel);
    if (!identifier || identifier !== body.identifier || user.banned || user.locked) return unauthorized();

    const name = sanitizeBuyerName(body.name);
    const phone = channel === 'phone' ? identifier : null;
    const detected = phone ? await lookupPhoneRole(phone) : null;
    const effectiveRole = detected && body.portal !== true
      ? resolveEffectiveVerifyRole(detected, requestedRole) : requestedRole;

    const cookieFlags = isHttpsRequest(request)
      ? 'HttpOnly; Secure; SameSite=None; Partitioned'
      : 'HttpOnly; SameSite=Lax';

    if (effectiveRole === 'dealer') {
      const userId = `${channel}:${identifier}`;
      const dealer = detected ? detected.dealer : await getDealerByUserId(userId);
      if (phone) await upsertPhoneAccount({ phone, role: 'dealer', name: dealer?.name || name });
      const token = createSessionToken({ userId, channel, identifier });

      const dealerSummary = dealer
        ? {
            id: dealer.id,
            name: dealer.name,
            slug: dealer.slug,
            area: dealer.area,
            phone: dealer.phone,
            whatsappNumber: dealer.whatsappNumber,
            sellerType: dealer.sellerType,
            logoUrl: dealer.logoUrl,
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

    if (!phone) return unauthorized();
    const resolvedName = name || detected?.account?.name || '';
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
    console.error('Clerk sign-in failed:', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json(
      { error: 'Could not sign in right now. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
