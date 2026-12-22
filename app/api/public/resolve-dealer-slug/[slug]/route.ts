import { NextRequest, NextResponse } from 'next/server';
import { isValidSlug } from '@/lib/dealer-utils';
import { resolveDealerSlugRedirect } from '@/lib/dealer-queries';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  let normalized: string;
  try {
    normalized = decodeURIComponent(slug).trim().toLowerCase();
  } catch {
    return NextResponse.json({ action: 'none' }, { status: 200 });
  }

  if (!isValidSlug(normalized)) {
    return NextResponse.json({ action: 'none' }, { status: 200 });
  }

  const currentSlug = await resolveDealerSlugRedirect(normalized);
  if (!currentSlug) {
    return NextResponse.json({ action: 'none' }, { status: 200 });
  }

  return NextResponse.json(
    {
      action: 'redirect',
      location: `/d/${currentSlug}`,
    },
    { status: 200 }
  );
}
