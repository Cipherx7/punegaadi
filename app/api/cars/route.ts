import { NextRequest } from 'next/server';
import { searchModels } from '@/lib/catalogue';
import {
  catalogueErrorResponse,
  catalogueOptionsResponse,
  catalogueSuccessResponse,
  checkCatalogueRateLimit,
} from '@/lib/catalogue-api';
import { parseCarsQueryParams } from '@/lib/catalogue-core';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return catalogueOptionsResponse();
}

export async function GET(request: NextRequest) {
  const limited = checkCatalogueRateLimit(request);
  if (limited) return limited;

  const parsed = parseCarsQueryParams(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return catalogueErrorResponse(parsed.error, 400);
  }

  const { items, total } = searchModels(parsed.value);
  return catalogueSuccessResponse(items, { total });
}
