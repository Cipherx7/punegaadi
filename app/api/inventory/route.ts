import { NextRequest, NextResponse } from 'next/server';
import { parseBrowseFilters } from '@/lib/browse-filters';
import { queryBrowseCars } from '@/lib/browse-queries';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawParams: Record<string, string> = {};
  sp.forEach((value, key) => {
    rawParams[key] = value;
  });

  const filters = parseBrowseFilters(rawParams);
  const offset = Math.max(0, Number(sp.get('offset') ?? 0) || 0);
  const limit = Math.min(24, Math.max(1, Number(sp.get('limit') ?? 12) || 12));

  const result = await queryBrowseCars(filters, { offset, limit });
  return NextResponse.json(result);
}
