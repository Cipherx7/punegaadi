import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { authChallenges } from '@/src/db/schema.ts';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  setDealerSessionCookie,
  verifyChallengeSecret,
} from '@/lib/session';
import { getClientIp, getLoginVerifyLimiter } from '@/lib/rate-limit';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const verifyLimit = await getLoginVerifyLimiter().check(`magic:${clientIp}`);
  if (!verifyLimit.allowed) {
    return NextResponse.redirect(
      new URL('/dealer/login?error=rate_limited', request.url)
    );
  }

  const id = request.nextUrl.searchParams.get('id')?.trim() ?? '';
  const token = request.nextUrl.searchParams.get('token')?.trim() ?? '';

  const loginErrorUrl = new URL('/dealer/login?error=invalid_link', request.url);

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
      challenge.channel !== 'email' ||
      challenge.consumedAt ||
      challenge.expiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.redirect(loginErrorUrl);
    }

    if (!verifyChallengeSecret(token, challenge.codeHash)) {
      return NextResponse.redirect(loginErrorUrl);
    }

    await db
      .update(authChallenges)
      .set({ consumedAt: new Date() })
      .where(eq(authChallenges.id, challenge.id));

    const userId = `email:${challenge.identifier}`;
    const existingDealer = await getDealerByUserId(userId);
    const targetPath = existingDealer ? '/dealer' : '/dealer/onboarding';

    const response = NextResponse.redirect(new URL(targetPath, request.url));
    setDealerSessionCookie(response, {
      userId,
      channel: 'email',
      identifier: challenge.identifier,
    });
    return response;
  } catch (error) {
    console.error('Failed to verify email magic link:', error);
    return NextResponse.redirect(loginErrorUrl);
  }
}
