import { NextRequest, NextResponse } from 'next/server';
import { verifyMutationOrigin } from '@/lib/session';
import { clearAdminSessionCookie } from '@/lib/admin-session';

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ ok: true });
  clearAdminSessionCookie(response, request);
  return response;
}
