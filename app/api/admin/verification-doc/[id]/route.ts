import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { dealerVerificationDocs } from '@/src/db/schema.ts';
import { getAdminSession } from '@/lib/admin-session';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeDownloadFilename(name: string): string {
  const cleaned = name
    .replace(/["\\\r\n;]+/g, '')
    .replace(/[^\x20-\x7E]+/g, '_')
    .trim();
  return cleaned || 'verification-document';
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const rows = await db
    .select({
      fileName: dealerVerificationDocs.fileName,
      mimeType: dealerVerificationDocs.mimeType,
      dataBase64: dealerVerificationDocs.dataBase64,
    })
    .from(dealerVerificationDocs)
    .where(eq(dealerVerificationDocs.id, id))
    .limit(1);

  const doc = rows[0];
  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const buffer = Buffer.from(doc.dataBase64, 'base64');
  const safeName = sanitizeDownloadFilename(doc.fileName);
  const asAttachment = request.nextUrl.searchParams.get('download') === '1';

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Length': String(buffer.length),
      'Content-Disposition': `${asAttachment ? 'attachment' : 'inline'}; filename="${safeName}"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "frame-ancestors 'self'",
    },
  });
}
