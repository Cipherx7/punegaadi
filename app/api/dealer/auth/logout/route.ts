import { NextRequest, NextResponse } from 'next/server';
import {
  clearDealerSessionCookie,
  verifyMutationOrigin,
} from '@/lib/session';

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  clearDealerSessionCookie(response);
  return response;
}
