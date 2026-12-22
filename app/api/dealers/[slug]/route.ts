import { NextRequest, NextResponse } from 'next/server';
import { isValidSlug } from '@/lib/dealer-utils';
import { resolveDealerSlugRedirect } from '@/lib/dealer-queries';
import { getPublicDealerLot } from '@/lib/public-car-queries';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  let normalizedSlug: string;
  try {
    normalizedSlug = decodeURIComponent(slug).trim().toLowerCase();
  } catch {
    return NextResponse.json(
      { error: 'Invalid dealer slug.' },
      { status: 400 }
    );
  }

  if (!isValidSlug(normalizedSlug)) {
    return NextResponse.json(
      { error: 'Invalid dealer slug.' },
      { status: 400 }
    );
  }

  const lot = await getPublicDealerLot(normalizedSlug);
  if (!lot) {
    const redirectedSlug = await resolveDealerSlugRedirect(normalizedSlug);
    if (redirectedSlug) {
      return NextResponse.redirect(
        new URL(`/api/dealers/${redirectedSlug}`, request.url),
        { status: 301 }
      );
    }
    return NextResponse.json({ error: 'Dealer not found.' }, { status: 404 });
  }

  return NextResponse.json(lot, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
