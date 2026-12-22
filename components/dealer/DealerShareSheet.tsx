'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import { formatPublicRegistrationLabel } from '@/lib/registration';
import { buildDealerShareWhatsappUrl, formatIndianKm } from '@/lib/share';
import { appendWhatsappSourceParam } from '@/lib/analytics';
import { trackCarEvent } from '@/lib/client-tracker';

export interface DealerShareCar {
  id?: string;
  regNumber: string;
  publicSlug?: string;
  showRegNumber?: boolean;
  make: string;
  model: string;
  variant?: string | null;
  year: number;
  priceInr: number;
  kmDriven: number;
  fuel?: string | null;
  transmission?: string | null;
  ownerCount?: number | null;
  color?: string | null;
  keysCount?: number | null;
  accidentFree?: boolean | null;
  pendingWork?: string | null;
  pendingWorkIncludedInPrice?: boolean | null;
}

export interface DealerShareProfileContext {
  contactName?: string;
  phone?: string;
  showPhonePublicly?: boolean;
  viewingSlotLabel?: string;
  shareLanguage?: 'en' | 'hi' | 'mr';
}

export function DealerShareSheet({
  car,
  dealerSlug,
  shareProfile,
  onClose,
}: {
  car: DealerShareCar;
  dealerSlug: string;
  shareProfile?: DealerShareProfileContext;
  onClose: () => void;
}) {
  const [copiedTarget, setCopiedTarget] = useState<'car' | 'catalogue' | null>(
    null
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const carPath = `/${car.publicSlug || car.regNumber}`;
  const carUrl = origin ? `${origin}${carPath}` : carPath;
  const trackedCarUrl = appendWhatsappSourceParam(carUrl);
  const cataloguePath = `/d/${dealerSlug}`;
  const catalogueUrl = origin ? `${origin}${cataloguePath}` : cataloguePath;

  const whatsappCarHref = buildDealerShareWhatsappUrl({
    year: car.year,
    make: car.make,
    model: car.model,
    variant: car.variant,
    priceInr: car.priceInr,
    kmDriven: car.kmDriven,
    fuel: car.fuel,
    transmission: car.transmission,
    ownerCount: car.ownerCount,
    color: car.color,
    keysCount: car.keysCount,
    accidentFree: car.accidentFree,
    pendingWork: car.pendingWork,
    pendingWorkIncludedInPrice: car.pendingWorkIncludedInPrice,
    carUrl: trackedCarUrl,
    contactName: shareProfile?.contactName,
    phone: shareProfile?.phone,
    showPhonePublicly: shareProfile?.showPhonePublicly,
    viewingSlotLabel: shareProfile?.viewingSlotLabel,
    shareLanguage: shareProfile?.shareLanguage,
  });

  const whatsappCatalogueHref = `https://wa.me/?text=${encodeURIComponent(
    `See all available cars here: ${catalogueUrl}`
  )}`;

  function recordDealerShare(source: 'wa' | 'direct') {
    if (!car.id) return;
    trackCarEvent({
      carId: car.id,
      type: 'share',
      source,
    });
  }

  async function copyText(target: 'car' | 'catalogue', text: string) {
    if (target === 'car') {
      recordDealerShare('wa');
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    } catch {
      setCopiedTarget(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dealer-share-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="dealer-share-title"
              className="text-lg font-bold text-slate-950"
            >
              Share car
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 truncate">
              {car.year} {car.make} {car.model} · {formatPriceInr(car.priceInr)}{' '}
              · {formatIndianKm(car.kmDriven)} km
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              {formatPublicRegistrationLabel(
                car.regNumber,
                car.showRegNumber ?? true
              )}
              {car.showRegNumber === false && (
                <span className="ml-1.5 font-sans text-[11px] text-slate-500">
                  (RC masked publicly)
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="h-11 w-11 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-950 shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5">
          <a
            href={whatsappCarHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="share-sheet-whatsapp"
            onClick={() => recordDealerShare('wa')}
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-base font-semibold hover:bg-emerald-800 active:scale-[0.99] transition"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </a>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <span className="font-mono text-xs text-slate-800 truncate pl-1">
              {trackedCarUrl}
            </span>
            <button
              type="button"
              onClick={() => copyText('car', trackedCarUrl)}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copiedTarget === 'car' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>

          <Link
            href={carPath}
            target="_blank"
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open public car page</span>
          </Link>
        </div>

        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Full dealer catalogue
          </p>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <span
              data-testid="share-sheet-catalogue-url"
              className="font-mono text-xs text-slate-800 truncate pl-1"
            >
              {catalogueUrl}
            </span>
            <button
              type="button"
              onClick={() => copyText('catalogue', catalogueUrl)}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copiedTarget === 'catalogue' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={whatsappCatalogueHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Share catalogue</span>
            </a>
            <Link
              href={cataloguePath}
              target="_blank"
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View lot</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
