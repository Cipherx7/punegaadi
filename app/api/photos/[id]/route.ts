import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { photoBlobs } from '@/src/db/schema.ts';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return new NextResponse('Not found', { status: 404 });
  }

  try {
    const [blob] = await db
      .select({
        mimeType: photoBlobs.mimeType,
        dataBase64: photoBlobs.dataBase64,
      })
      .from(photoBlobs)
      .where(eq(photoBlobs.id, id))
      .limit(1);

    if (!blob) {
      return new NextResponse('Not found', { status: 404 });
    }

    const bytes = Buffer.from(blob.dataBase64, 'base64');
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': blob.mimeType,
        'Content-Length': String(bytes.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to serve photo blob:', error);
    return new NextResponse('Error loading photo', { status: 500 });
  }
}
