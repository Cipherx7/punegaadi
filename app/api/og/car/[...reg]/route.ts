import { readPhoto } from '@/lib/photo-storage';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { db } from '@/src/db/index.ts';
import { photoBlobs } from '@/src/db/schema.ts';
import { parseCarUrlIdentifier } from '@/lib/registration';
import { getPublicCarBySlug } from '@/lib/public-car-queries';
import { formatPriceInr } from '@/lib/currency';

export const runtime = 'nodejs';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const MAX_OG_BYTES = 300_000;
const JPEG_QUALITIES = [82, 72, 62, 52, 42];
const LOCAL_PHOTO_RE = /^\/api\/photos\/([0-9a-f-]{36})$/i;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function encodeOgJpegUnderLimit(inputBuffer: Buffer): Promise<Buffer> {
  const base = sharp(inputBuffer)
    .rotate()
    .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover', position: 'centre' });

  let best: Buffer | null = null;
  for (const quality of JPEG_QUALITIES) {
    const out = await base
      .clone()
      .jpeg({ quality, progressive: true, mozjpeg: true })
      .toBuffer();
    best = out;
    if (out.length <= MAX_OG_BYTES) {
      return out;
    }
  }
  return best!;
}

async function renderFallbackCardJpeg(input: {
  title: string;
  subtitle: string;
  price: string;
}): Promise<Buffer> {
  const svg = `<svg width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#0F172A"/>
    <text x="80" y="140" font-family="sans-serif" font-size="34" font-weight="600" fill="#94A3B8">PuneGaadi · Pune</text>
    <text x="80" y="290" font-family="sans-serif" font-size="64" font-weight="700" fill="#FFFFFF">${escapeXml(input.title)}</text>
    <text x="80" y="375" font-family="sans-serif" font-size="48" font-weight="700" fill="#38BDF8">${escapeXml(input.price)}</text>
    <text x="80" y="470" font-family="sans-serif" font-size="30" fill="#CBD5E1">${escapeXml(input.subtitle)}</text>
  </svg>`;

  return sharp(Buffer.from(svg))
    .jpeg({ quality: 80, progressive: true })
    .toBuffer();
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reg: string[] }> }
) {
  const { reg } = await context.params;
  let decoded: string;
  try {
    decoded = reg.map((part) => decodeURIComponent(part)).join('/');
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
  const parsed = parseCarUrlIdentifier(decoded);
  if (!parsed.valid) {
    return new NextResponse('Not found', { status: 404 });
  }

  const car = await getPublicCarBySlug(parsed.normalized);
  if (!car) {
    return new NextResponse('Not found', { status: 404 });
  }

  try {
    const coverUrl = car.photos[0]?.url ?? null;
    let sourceBuffer: Buffer | null = null;

    if (coverUrl) {
      const localMatch = coverUrl.match(LOCAL_PHOTO_RE);
      if (localMatch) {
        const [blob] = await db
          .select({ dataBase64: photoBlobs.dataBase64 })
          .from(photoBlobs)
          .where(eq(photoBlobs.id, localMatch[1]))
          .limit(1);
        if (blob) {
          sourceBuffer = await readPhoto(localMatch[1], blob.dataBase64).catch(() => null);
        }
      }
    }

    let jpegBuffer: Buffer | null = null;
    if (sourceBuffer) {
      try {
        jpegBuffer = await encodeOgJpegUnderLimit(sourceBuffer);
      } catch (decodeError) {
        console.warn(
          'Cover photo decode failed for OG image, using fallback card:',
          decodeError
        );
      }
    }

    if (!jpegBuffer) {
      jpegBuffer = await renderFallbackCardJpeg({
        title: `${car.year} ${car.make} ${car.model}`,
        price: formatPriceInr(car.priceInr),
        subtitle: `${car.fuel} · ${car.transmission} · ${car.dealer.area}, Pune`,
      });
    }

    return new NextResponse(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': String(jpegBuffer.length),
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to generate car OG image:', error);
    return new NextResponse('Could not generate preview image', {
      status: 500,
    });
  }
}
