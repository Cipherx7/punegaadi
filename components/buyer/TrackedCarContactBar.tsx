'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { trackCarEvent } from '@/lib/client-tracker';
import { getRecordedCarSource } from './CarAnalyticsTracker';

export function TrackedCarContactBar({
  carId,
  isActive,
  carTitle,
  priceDisplay,
  area,
  callHref,
  whatsappUrl,
}: {
  carId: string;
  isActive: boolean;
  carTitle: string;
  priceDisplay: string;
  area: string;
  callHref: string | null;
  whatsappUrl: string;
}) {
  function handleTap(type: 'wa_tap' | 'call_tap') {
    if (!isActive) return;
    trackCarEvent({
      carId,
      type,
      source: getRecordedCarSource(carId),
    });
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 h-16 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="hidden sm:block min-w-0">
          <p className="text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate">
            {carTitle}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
            {priceDisplay} · {area}, Pune
          </p>
        </div>

        <div
          className={`grid gap-2.5 w-full sm:w-auto sm:min-w-[320px] ${
            callHref ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {callHref && (
            <a
              href={callHref}
              data-testid="buyer-call-cta"
              onClick={() => handleTap('call_tap')}
              className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition whitespace-nowrap"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="buyer-whatsapp-cta"
            onClick={() => handleTap('wa_tap')}
            className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-sm sm:text-base font-semibold hover:bg-emerald-800 active:scale-[0.99] transition whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
