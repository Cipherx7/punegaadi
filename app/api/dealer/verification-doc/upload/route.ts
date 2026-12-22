import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { dealerVerificationDocs } from '@/src/db/schema.ts';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

type SupportedDocMime =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'application/pdf';

function detectDocMime(buffer: Buffer): SupportedDocMime | null {
  if (buffer.length < 12) return null;

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (cleaned || 'verification-document').slice(0, 100);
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
        { error: 'No document file provided.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_DOC_BYTES) {
      return NextResponse.json(
        { error: 'Document must be 5 MB or smaller.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectDocMime(buffer);
    if (!detectedMime) {
      return NextResponse.json(
        { error: 'Upload a PDF, PNG, JPG, or WebP document.' },
        { status: 400 }
      );
    }

    const originalName =
      'name' in file && typeof file.name === 'string'
        ? file.name
        : 'verification-doc';
    const fileName = sanitizeFileName(originalName);

    const [stored] = await db
      .insert(dealerVerificationDocs)
      .values({
        dealerId: dealer.id,
        fileName,
        mimeType: detectedMime,
        sizeBytes: buffer.length,
        dataBase64: buffer.toString('base64'),
      })
      .returning({
        id: dealerVerificationDocs.id,
        fileName: dealerVerificationDocs.fileName,
        sizeBytes: dealerVerificationDocs.sizeBytes,
      });

    return NextResponse.json(
      {
        ok: true,
        id: stored.id,
        url: `/api/dealer/verification-doc/${stored.id}`,
        fileName: stored.fileName,
        sizeBytes: stored.sizeBytes,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Verification document upload failed:', error);
    return NextResponse.json(
      { error: 'Could not upload document. Please try again.' },
      { status: 500 }
    );
  }
}
