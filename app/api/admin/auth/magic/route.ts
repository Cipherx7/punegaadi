import { and, eq, isNull } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { verifyChallengeSecret } from '@/lib/session';
import { setAdminSessionCookie } from '@/lib/admin-session';
import { isAllowlistedAdminIdentifier } from '@/lib/admin-verification';
import { getClientIp, getLoginVerifyLimiter } from '@/lib/rate-limit';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const verifyLimit = await getLoginVerifyLimiter().check(`admin_magic:${clientIp}`);
  if (!verifyLimit.allowed) {
    return NextResponse.redirect(
      new URL('/admin/login?error=rate_limited', request.url)
    );
  }

  const id = request.nextUrl.searchParams.get('id')?.trim() ?? '';
  const token = request.nextUrl.searchParams.get('token')?.trim() ?? '';
  const loginErrorUrl = new URL('/admin/login?error=invalid_link', request.url);

  if (!UUID_REGEX.test(id) || token.length < 16) {
    return NextResponse.redirect(loginErrorUrl);
  }

  try {
    const [challenge] = await db
      .select()
      .from(authChallenges)
      .where(eq(authChallenges.id, id))
      .limit(1);

    if (
      !challenge ||
      challenge.channel !== 'admin_email' ||
      challenge.consumedAt ||
      challenge.expiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.redirect(loginErrorUrl);
    }

    if (!verifyChallengeSecret(token, challenge.codeHash)) {
      return NextResponse.redirect(loginErrorUrl);
    }

    const allowCheck = isAllowlistedAdminIdentifier(
      'email',
      challenge.identifier
    );
    if (!allowCheck.allowed || !allowCheck.normalized) {
      return NextResponse.redirect(
        new URL('/admin/login?error=not_authorized', request.url)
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
      return NextResponse.redirect(loginErrorUrl);
    }

    const response = NextResponse.redirect(new URL('/admin', request.url));
    setAdminSessionCookie(
      response,
      {
        channel: 'email',
        identifier: allowCheck.normalized,
      },
      request
    );
    return response;
  } catch (error) {
    console.error('Failed to verify admin email magic link:', error);
    return NextResponse.redirect(loginErrorUrl);
  }
}
