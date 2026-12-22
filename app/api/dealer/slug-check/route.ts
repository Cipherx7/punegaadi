import { NextRequest, NextResponse } from 'next/server';
import { getDealerSession } from '@/lib/session';
import { isValidSlug, slugifyDealerName } from '@/lib/dealer-utils';
import { getDealerByUserId, isSlugAvailable } from '@/lib/dealer-queries';

export async function GET(request: NextRequest) {
  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawSlug = request.nextUrl.searchParams.get('slug') ?? '';
  const slug = slugifyDealerName(rawSlug);

  if (!isValidSlug(slug)) {
    return NextResponse.json({
      slug,
      valid: false,
      available: false,
    });
  }

  try {
    const currentDealer = await getDealerByUserId(session.userId);
    const available = await isSlugAvailable(slug, currentDealer?.id);
    return NextResponse.json({
      slug,
      valid: true,
      available,
    });
  } catch (error) {
    console.error('Slug availability check failed:', error);
    return NextResponse.json(
      { error: 'Could not check slug availability.' },
      { status: 500 }
    );
  }
}
