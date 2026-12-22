'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { appendWhatsappSourceParam } from '@/lib/analytics';

export function BuyerShareButton({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : url;
    const shareUrl = appendWhatsappSourceParam(baseUrl);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // User dismissed or share unavailable; fall back to copy
      }
    }

    try {
      const payload = text.trim() ? `${text.trim()}\n${shareUrl}` : shareUrl;
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      data-testid="buyer-share-btn"
      className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition whitespace-nowrap shrink-0"
    >
      {copied ? (
        <>
          <Check
            className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span>Link copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
