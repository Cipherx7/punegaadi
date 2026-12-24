import { NextRequest, NextResponse } from 'next/server';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { getPlateScanLimiter } from '@/lib/rate-limit';
import {
  isHttpsRequest,
  isJpegMagicBytes,
  MAX_SCAN_IMAGE_BYTES,
  SCAN_FAILURE_MESSAGE,
} from '@/lib/plate-scan-utils';
import {
  PlateScanConfigError,
  PlateScanTimeoutError,
  scanPlateWithGemini,
} from '@/lib/plate-scan-server';

export async function POST(request: NextRequest) {
  if (
    !isHttpsRequest({
      forwardedProto: request.headers.get('x-forwarded-proto'),
      host: request.headers.get('x-forwarded-host') ?? request.headers.get('host'),
      urlProtocol: request.nextUrl.protocol,
    })
  ) {
    return NextResponse.json(
      { error: 'HTTPS is required.' },
      { status: 403 }
    );
  }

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
        { error: 'Complete onboarding first.' },
        { status: 403 }
      );
    }

    const limit = await getPlateScanLimiter().check(dealer.id);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: SCAN_FAILURE_MESSAGE },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSeconds) },
        }
      );
    }

    const contentType = (request.headers.get('content-type') ?? '').toLowerCase();
    let imageBuffer: Buffer;

    if (contentType.startsWith('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof Blob)) {
        return NextResponse.json(
          { error: 'Provide a JPEG image file.' },
          { status: 400 }
        );
      }

      if (file.type && file.type.toLowerCase() !== 'image/jpeg') {
        return NextResponse.json(
          { error: 'Only JPEG images are supported.' },
          { status: 415 }
        );
      }

      if (file.size <= 0 || file.size > MAX_SCAN_IMAGE_BYTES) {
        return NextResponse.json(
          { error: 'Image must be between 1 byte and 1.5 MB.' },
          { status: 413 }
        );
      }

      imageBuffer = Buffer.from(await file.arrayBuffer());
    } else if (contentType.startsWith('image/jpeg')) {
      const contentLengthHeader = request.headers.get('content-length');
      if (contentLengthHeader) {
        const declaredLen = Number(contentLengthHeader);
        if (Number.isFinite(declaredLen) && declaredLen > MAX_SCAN_IMAGE_BYTES) {
          return NextResponse.json(
            { error: 'Image must be 1.5 MB or smaller.' },
            { status: 413 }
          );
        }
      }

      imageBuffer = Buffer.from(await request.arrayBuffer());
    } else {
      return NextResponse.json(
        { error: 'Only image/jpeg uploads are supported.' },
        { status: 415 }
      );
    }

    if (imageBuffer.length === 0 || imageBuffer.length > MAX_SCAN_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Image must be between 1 byte and 1.5 MB.' },
        { status: 413 }
      );
    }

    if (!isJpegMagicBytes(imageBuffer)) {
      return NextResponse.json(
        { error: 'Invalid JPEG image.' },
        { status: 415 }
      );
    }

    const result = await scanPlateWithGemini(imageBuffer);
    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof PlateScanTimeoutError) {
      return NextResponse.json(
        { error: SCAN_FAILURE_MESSAGE },
        { status: 504 }
      );
    }
    if (err instanceof PlateScanConfigError) {
      return NextResponse.json(
        { error: SCAN_FAILURE_MESSAGE },
        { status: 503 }
      );
    }
    console.error('Plate scan request failed.');
    return NextResponse.json(
      { error: SCAN_FAILURE_MESSAGE },
      { status: 502 }
    );
  }
}
