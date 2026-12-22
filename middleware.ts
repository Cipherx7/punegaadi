import { NextRequest, NextResponse } from 'next/server';

export const config = {
  matcher: ['/c/:id*', '/d/:slug*'],
};

const HIDDEN_PATH_RE = /^\/c\/([a-z0-9]{8})\/?$/i;
const DEALER_PATH_RE = /^\/d\/([a-z0-9-]+)\/?$/i;

export async function middleware(request: NextRequest) {
  const port = process.env.PORT || '3000';
  const pathname = request.nextUrl.pathname;

  const hiddenMatch = pathname.match(HIDDEN_PATH_RE);
  if (hiddenMatch) {
    const publicId = hiddenMatch[1].toLowerCase();
    try {
      const res = await fetch(
        `http://127.0.0.1:${port}/api/public/resolve-hidden/${publicId}`,
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(1500),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          action?: string;
          location?: string;
        };
        if (data.action === 'redirect' && data.location) {
          return NextResponse.redirect(new URL(data.location, request.url), {
            status: 301,
          });
        }
      }
    } catch {
      // Allow page handler to process normally if quick check fails
    }
    return NextResponse.next();
  }

  const dealerMatch = pathname.match(DEALER_PATH_RE);
  if (dealerMatch) {
    const slug = dealerMatch[1].toLowerCase();
    try {
      const res = await fetch(
        `http://127.0.0.1:${port}/api/public/resolve-dealer-slug/${slug}`,
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(1500),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          action?: string;
          location?: string;
        };
        if (data.action === 'redirect' && data.location) {
          return NextResponse.redirect(new URL(data.location, request.url), {
            status: 301,
          });
        }
      }
    } catch {
      // Allow page handler to process normally if quick check fails
    }
  }

  return NextResponse.next();
}
