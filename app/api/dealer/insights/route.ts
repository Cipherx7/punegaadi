import { NextRequest, NextResponse } from 'next/server';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  getDealerInsightsData,
  parseInsightsRangeDays,
} from '@/lib/dealer-analytics-queries';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getDealerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer onboarding incomplete' },
        { status: 403 }
      );
    }

    const rangeDays = parseInsightsRangeDays(
      request.nextUrl.searchParams.get('range')
    );

    // Strictly scoped to the authenticated dealer's ID (ignores any query dealerId)
    const data = await getDealerInsightsData(dealer.id, rangeDays);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Dealer insights API failed:', error);
    return NextResponse.json(
      { error: 'Could not load insights right now.' },
      { status: 500 }
    );
  }
}
