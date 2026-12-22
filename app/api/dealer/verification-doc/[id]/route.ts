import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { dealerVerificationDocs } from '@/src/db/schema.ts';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rows = await db
    .select({
      fileName: dealerVerificationDocs.fileName,
      mimeType: dealerVerificationDocs.mimeType,
      dataBase64: dealerVerificationDocs.dataBase64,
    })
    .from(dealerVerificationDocs)
    .where(
      and(
        eq(dealerVerificationDocs.id, id),
        eq(dealerVerificationDocs.dealerId, dealer.id)
      )
    )
    .limit(1);

  const doc = rows[0];
  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const buffer = Buffer.from(doc.dataBase64, 'base64');
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Length': String(buffer.length),
      'Content-Disposition': `inline; filename="${doc.fileName}"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
