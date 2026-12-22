import { NextResponse } from 'next/server';
import { getBuyerSession } from '@/lib/buyer-session';

export async function GET() {
  const session = await getBuyerSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        phone: session.phone,
        name: session.name,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
