import { NextRequest, NextResponse } from 'next/server';
import { verifyMutationOrigin } from '@/lib/session';
import { clearBuyerSessionCookie } from '@/lib/buyer-session';

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  clearBuyerSessionCookie(response, request);
  return response;
}
