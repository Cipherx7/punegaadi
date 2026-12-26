import { readPhoto } from '@/lib/photo-storage';
import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { photoBlobs, carPhotos, cars, dealers } from '@/src/db/schema.ts';

import { getDealerSession } from '@/lib/session';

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
        dealerId: photoBlobs.dealerId,
        userId: dealers.userId,
        coverUrl: dealers.coverUrl,
        logoUrl: dealers.logoUrl,
        mimeType: photoBlobs.mimeType,
        dataBase64: photoBlobs.dataBase64,
      })
      .from(photoBlobs)
      .innerJoin(dealers, eq(dealers.id, photoBlobs.dealerId))
      .where(eq(photoBlobs.id, id))
      .limit(1);

    if (!blob) {
      return new NextResponse('Not found', { status: 404 });
    }

    const [published] = await db.select({ id: cars.id }).from(carPhotos)
      .innerJoin(cars, eq(cars.id, carPhotos.carId))
      .where(and(eq(carPhotos.url, `/api/photos/${id}`), eq(cars.status, 'active'), eq(cars.dealerId, blob.dealerId)))
      .limit(1);
    const profilePhoto = [blob.coverUrl, blob.logoUrl].includes(`/api/photos/${id}`);
    if (!published && !profilePhoto) {
      const session = await getDealerSession();
      if (session?.userId !== blob.userId) return new NextResponse('Not found', { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
    }

    const bytes = await readPhoto(id, blob.dataBase64);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': blob.mimeType,
        'Content-Length': String(bytes.length),
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to serve photo blob:', error);
    return new NextResponse('Error loading photo', { status: 500 });
  }
}
