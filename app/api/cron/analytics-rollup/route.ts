import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { refreshDailyCarStatsRollup } from '@/lib/analytics-rollup';

export const dynamic = 'force-dynamic';

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) return false;

  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : request.headers.get('x-cron-secret')?.trim() ?? '';

  if (!token) return false;

  const expected = Buffer.from(configuredSecret, 'utf8');
  const provided = Buffer.from(token, 'utf8');
  if (expected.length !== provided.length) return false;

  return crypto.timingSafeEqual(expected, provided);
}

async function handleRollup(request: NextRequest) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json(
      { error: 'CRON_SECRET is not configured' },
      { status: 503 }
    );
  }

  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await refreshDailyCarStatsRollup({
      sinceDays: 90,
      pruneOld: true,
    });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (error) {
    console.error('Scheduled analytics rollup failed:', error);
    return NextResponse.json(
      { ok: false, error: 'Rollup failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return handleRollup(request);
}

export async function GET(request: NextRequest) {
  return handleRollup(request);
}
