import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-session';
import { getAdminDealersQueue } from '@/lib/admin-queries';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const queue = await getAdminDealersQueue();
    return NextResponse.json(
      {
        ok: true,
        admin: {
          channel: session.channel,
          identifier: session.identifier,
        },
        counts: queue.counts,
        dealers: queue.dealers,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to load admin dealer verification queue:', error);
    return NextResponse.json(
      { error: 'Could not load dealer verification queue right now.' },
      { status: 500 }
    );
  }
}
