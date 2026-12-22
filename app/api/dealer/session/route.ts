import { NextResponse } from 'next/server';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getDealerSession();
    if (!session) {
      return NextResponse.json(
        { isDealer: false, dealerName: null },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const dealer = await getDealerByUserId(session.userId);
    return NextResponse.json(
      {
        isDealer: true,
        dealerName: dealer?.name ?? null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { isDealer: false, dealerName: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
