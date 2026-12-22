import { NextRequest, NextResponse } from 'next/server';
import { getPublicDealersDirectory } from '@/lib/public-car-queries';

export async function GET(request: NextRequest) {
  const rawArea = request.nextUrl.searchParams.get('area');
  const area = rawArea ? rawArea.trim().slice(0, 60) : undefined;

  const directory = await getPublicDealersDirectory(area);
  return NextResponse.json(directory, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
