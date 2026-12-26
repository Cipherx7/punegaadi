import { readPhoto } from '@/lib/photo-storage';
import { inArray } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import sharp, { type Sharp } from 'sharp';
import { db } from '@/src/db/index.ts';
import { photoBlobs } from '@/src/db/schema.ts';
import { getPublicDealerLot } from '@/lib/public-car-queries';
import { resolveDealerSlugRedirect } from '@/lib/dealer-queries';
import {
  buildDealerLotOgTitle,
  computeCollageTileLayout,
} from '@/lib/dealer-lot';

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

function buildOverlaySvg(title: string, subtitle: string): Buffer {
  const svg = `<svg width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#09090B" stop-opacity="0"/>
        <stop offset="55%" stop-color="#09090B" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#09090B" stop-opacity="0.92"/>
      </linearGradient>
    </defs>
    <rect x="0" y="420" width="${OG_WIDTH}" height="210" fill="url(#scrim)"/>
    <text x="48" y="544" font-family="sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">${escapeXml(title)}</text>
    <text x="48" y="592" font-family="sans-serif" font-size="24" font-weight="500" fill="#E4E4E7">${escapeXml(subtitle)}</text>
  </svg>`;
  return Buffer.from(svg);
}

async function renderFallbackCardJpeg(
  title: string,
  subtitle: string
): Promise<Buffer> {
  const svg = `<svg width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#0F172A"/>
    <text x="72" y="145" font-family="sans-serif" font-size="30" font-weight="600" fill="#94A3B8">PuneGaadi · Verified Pune Inventory</text>
    <text x="72" y="315" font-family="sans-serif" font-size="56" font-weight="700" fill="#FFFFFF">${escapeXml(title)}</text>
    <text x="72" y="390" font-family="sans-serif" font-size="30" fill="#CBD5E1">${escapeXml(subtitle)}</text>
  </svg>`;

  return sharp(Buffer.from(svg))
    .jpeg({ quality: 80, progressive: true, mozjpeg: true })
    .toBuffer();
}

async function encodeCanvasUnderLimit(canvas: Sharp): Promise<Buffer> {
  let best: Buffer | null = null;
  for (const quality of JPEG_QUALITIES) {
    const out = await canvas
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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();
  let lot = await getPublicDealerLot(decodedSlug);
  if (!lot) {
    const redirected = await resolveDealerSlugRedirect(decodedSlug);
    if (redirected) {
      lot = await getPublicDealerLot(redirected);
    }
  }

  if (!lot) {
    return new NextResponse('Not found', { status: 404 });
  }

  const { dealer, cars } = lot;
  const ogTitle = buildDealerLotOgTitle(dealer.name, cars.length, dealer.area);
  const subtitle = `Dealer · ${dealer.area}, Pune · PuneGaadi`;

  try {
    // Collect up to first 4 local cover photo blob IDs from active public cars
    const blobIds: string[] = [];
    for (const car of cars) {
      if (blobIds.length >= 4) break;
      if (!car.coverUrl) continue;
      const match = car.coverUrl.match(LOCAL_PHOTO_RE);
      if (match) {
        blobIds.push(match[1]);
      }
    }

    const decodedBuffers: Buffer[] = [];
    if (blobIds.length > 0) {
      const rows = await db
        .select({
          id: photoBlobs.id,
          dataBase64: photoBlobs.dataBase64,
        })
        .from(photoBlobs)
        .where(inArray(photoBlobs.id, blobIds));

      const mapById = new Map(rows.map((r) => [r.id, r.dataBase64]));
      for (const id of blobIds) {
        const b64 = mapById.get(id);
        if (b64 !== undefined) {
          const image = await readPhoto(id, b64).catch(() => null);
          if (image) decodedBuffers.push(image);
        }
      }
    }

    const tiles: { input: Buffer; left: number; top: number }[] = [];
    const layout = computeCollageTileLayout(decodedBuffers.length, OG_WIDTH, OG_HEIGHT, 4);

    for (let i = 0; i < layout.length; i += 1) {
      const rect = layout[i];
      try {
        const resized = await sharp(decodedBuffers[i])
          .rotate()
          .resize(rect.width, rect.height, { fit: 'cover', position: 'centre' })
          .jpeg({ quality: 86 })
          .toBuffer();

        tiles.push({ input: resized, left: rect.left, top: rect.top });
      } catch (tileError) {
        console.warn('Skipping unreadable cover photo in dealer collage:', tileError);
      }
    }

    let jpegBuffer: Buffer;
    if (tiles.length === 0) {
      jpegBuffer = await renderFallbackCardJpeg(ogTitle, subtitle);
    } else {
      // If some tiles failed decoding, re-layout only the valid tiles cleanly
      const finalTiles =
        tiles.length === decodedBuffers.length
          ? tiles
          : await Promise.all(
              tiles.map(async (t, idx) => {
                const rect = computeCollageTileLayout(
                  tiles.length,
                  OG_WIDTH,
                  OG_HEIGHT,
                  4
                )[idx];
                const buf = await sharp(t.input)
                  .resize(rect.width, rect.height, { fit: 'cover', position: 'centre' })
                  .jpeg({ quality: 86 })
                  .toBuffer();
                return { input: buf, left: rect.left, top: rect.top };
              })
            );

      const canvas = sharp({
        create: {
          width: OG_WIDTH,
          height: OG_HEIGHT,
          channels: 3,
          background: { r: 255, g: 255, b: 255 },
        },
      }).composite([
        ...finalTiles,
        {
          input: buildOverlaySvg(ogTitle, subtitle),
          left: 0,
          top: 0,
        },
      ]);

      jpegBuffer = await encodeCanvasUnderLimit(canvas);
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
    console.error('Failed to generate dealer OG collage:', error);
    const fallback = await renderFallbackCardJpeg(ogTitle, subtitle);
    return new NextResponse(new Uint8Array(fallback), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': String(fallback.length),
        'Cache-Control': 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
}
