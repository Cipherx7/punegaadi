import { NextRequest } from 'next/server';
import { getModel } from '@/lib/catalogue';
import {
  catalogueErrorResponse,
  catalogueOptionsResponse,
  catalogueSuccessResponse,
  checkCatalogueRateLimit,
} from '@/lib/catalogue-api';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return catalogueOptionsResponse();
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const limited = checkCatalogueRateLimit(request);
  if (limited) return limited;

  const { id } = await context.params;
  const trimmedId = id.trim();
  if (!trimmedId || trimmedId.length > 100) {
    return catalogueErrorResponse('Invalid car model id.', 400);
  }

  const model = getModel(trimmedId);
  if (!model) {
    return catalogueErrorResponse(`Model "${trimmedId}" not found.`, 404);
  }

  return catalogueSuccessResponse(model);
}
