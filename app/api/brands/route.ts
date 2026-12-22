import { NextRequest } from 'next/server';
import { getBrands } from '@/lib/catalogue';
import {
  catalogueOptionsResponse,
  catalogueSuccessResponse,
  checkCatalogueRateLimit,
} from '@/lib/catalogue-api';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return catalogueOptionsResponse();
}

export async function GET(request: NextRequest) {
  const limited = checkCatalogueRateLimit(request);
  if (limited) return limited;

  const brands = getBrands();
  return catalogueSuccessResponse(brands, { total: brands.length });
}
