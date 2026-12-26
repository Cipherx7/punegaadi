import { savePhoto } from '@/lib/photo-storage';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { photoBlobs } from '@/src/db/schema.ts';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';

const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB hard ceiling after browser compression

function detectImageMime(buffer: Buffer): 'image/webp' | 'image/jpeg' | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WebP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer profile not found.' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'No photo file provided.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Photo must be under 1.5 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectImageMime(buffer);
    if (!detectedMime) {
      return NextResponse.json(
        { error: 'Only WebP and JPEG car photos are supported.' },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    await savePhoto(id, buffer, detectedMime, async dataBase64 => {
      await db.insert(photoBlobs).values({
        id,
        dealerId: dealer.id,
        mimeType: detectedMime,
        dataBase64,
        sizeBytes: buffer.length,
      });
    });

    return NextResponse.json(
      {
        ok: true,
        id,
        url: `/api/photos/${id}`,
        sizeBytes: buffer.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Photo upload failed:', error);
    return NextResponse.json(
      { error: 'Could not upload photo. Please try again.' },
      { status: 500 }
    );
  }
}
