import { NextResponse } from 'next/server';
import { getBuyerSession } from '@/lib/buyer-session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { getDealerSession } from '@/lib/session';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const dealerSession = await getDealerSession();
    if (dealerSession) {
      const dealer = await getDealerByUserId(dealerSession.userId);
      return NextResponse.json(
        {
          authenticated: true,
          role: 'dealer',
          phone:
            dealerSession.channel === 'phone'
              ? dealerSession.identifier
              : (dealer?.phone ?? null),
          hasDealerProfile: Boolean(dealer),
          dealer: dealer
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
            : null,
          user: null,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const buyerSession = await getBuyerSession();
    if (buyerSession) {
      return NextResponse.json(
        {
          authenticated: true,
          role: 'buyer',
          phone: buyerSession.phone,
          hasDealerProfile: false,
          dealer: null,
          user: {
            phone: buyerSession.phone,
            name: buyerSession.name,
          },
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        authenticated: false,
        role: null,
        phone: null,
        hasDealerProfile: false,
        dealer: null,
        user: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to resolve unified auth session:', error);
    return NextResponse.json(
      { error: 'Could not check sign-in status right now.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
