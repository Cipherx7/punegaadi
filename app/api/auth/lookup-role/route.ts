import { NextRequest, NextResponse } from 'next/server';
import { normalizeIndianPhone } from '@/lib/dealer-utils';
import { lookupPhoneRole } from '@/lib/phone-account-queries';
import { getClientIp, getRoleLookupIpLimiter } from '@/lib/rate-limit';
import { verifyMutationOrigin } from '@/lib/session';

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
    const limit = await getRoleLookupIpLimiter().check(`role_lookup:${clientIp}`);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            'Too many lookup requests. Please wait a few minutes and try again.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(limit.retryAfterSeconds),
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const body = (await request.json()) as { phone?: unknown };
    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const phone = normalizeIndianPhone(rawPhone);
    if (!phone) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const lookup = await lookupPhoneRole(phone);

    return NextResponse.json(
      {
        ok: true,
        phone: lookup.phone,
        role: lookup.role,
        exists: lookup.exists,
        hasDealerProfile: lookup.hasDealerProfile,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to look up phone account role:', error);
    return NextResponse.json(
      { error: 'Could not check account role right now. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
