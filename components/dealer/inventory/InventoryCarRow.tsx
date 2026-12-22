'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  EyeOff,
  Globe,
  Lock,
  Share2,
  Tag,
} from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import {
  formatPublicRegistrationLabel,
  formatRegistrationDisplay,
} from '@/lib/registration';
import {
  formatInventoryUpdatedLabel,
  getDraftNextHint,
  type DealerCarListItem,
} from '@/lib/dealer-utils';
import { formatIndianKm, formatOwnerCount } from '@/lib/share';
import { InventoryRowMenu } from './InventoryRowMenu';

interface InventoryCarRowProps {
  car: DealerCarListItem;
  isBusy: boolean;
  onShare: (car: DealerCarListItem) => void;
  onToggleVisibility: (car: DealerCarListItem) => void;
  onToggleRc: (car: DealerCarListItem) => void;
  onMarkSold: (car: DealerCarListItem) => void;
  onRequestDelete: (car: DealerCarListItem) => void;
}

const STATUS_BADGE: Record<
  DealerCarListItem['status'],
  { label: string; className: string }
> = {
  active: {
    label: 'Active',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  draft: {
    label: 'Draft',
    className: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  sold: {
    label: 'Sold',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
};

function StatusIcon({ status }: { status: DealerCarListItem['status'] }) {
  if (status === 'active') {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === 'draft') {
    return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

export function InventoryCarRow({
  car,
  isBusy,
  onShare,
  onToggleVisibility,
  onToggleRc,
  onMarkSold,
  onRequestDelete,
}: InventoryCarRowProps) {
  const formattedReg = formatRegistrationDisplay(car.regNumber);
  const chipPlateText = formatPublicRegistrationLabel(
    car.regNumber,
    car.showRegNumber
  );
  const carTitle = `${car.year} ${car.make} ${car.model}${car.variant ? ` ${car.variant}` : ''}`;
  const carLabel = `${car.make} ${car.model} ${car.year} (${formattedReg})`;
  const isHidden = car.visibility === 'link_only';
  const isSold = car.status === 'sold';
  const isDraft = car.status === 'draft';

  const editHref = `/dealer/cars/${car.id}/edit`;
  const continueHref = `/dealer/cars/new?draft=${car.id}`;
  const targetHref = isDraft ? continueHref : editHref;
  const draftHint = isDraft ? getDraftNextHint(car) : null;
  const updatedLabel = formatInventoryUpdatedLabel(car.updatedAt);

  const factsParts = [
    `${formatIndianKm(car.kmDriven)} km`,
    car.fuel || null,
    car.transmission || null,
    car.ownerCount ? formatOwnerCount(car.ownerCount) : null,
  ].filter(Boolean);
  const factsLine = factsParts.join(' · ');

  const statusMeta = STATUS_BADGE[car.status];

  return (
    <li
      data-testid={`car-row-${car.regNumber}`}
      className={`p-4 lg:px-5 lg:py-4 transition-colors ${
        isSold
          ? 'bg-slate-50/75 hover:bg-slate-100/70'
          : 'bg-white hover:bg-slate-50/60'
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_96px_108px_112px_104px_206px] gap-3 lg:gap-4 items-center">
        {/* 1. Car column (thumbnail + title + plate chip + facts) */}
        <div className="flex items-start gap-3.5 min-w-0">
          <Link
            href={targetHref}
            aria-label={`Edit ${carTitle}`}
            className="h-16 w-24 rounded-xl bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            {car.thumbnailUrl ? (
              <img
                src={car.thumbnailUrl}
                alt={carTitle}
                loading="lazy"
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${isSold ? 'opacity-75' : ''}`}
              />
            ) : (
              <Car className="h-5 w-5 text-slate-400" aria-hidden="true" />
            )}
          </Link>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2 lg:block">
              <Link
                href={targetHref}
                className={`text-sm sm:text-base font-semibold leading-snug line-clamp-2 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-sm ${
                  isSold ? 'text-slate-700' : 'text-slate-950'
                }`}
              >
                {carTitle}
              </Link>
              <span
                className={`lg:hidden text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  isSold ? 'text-slate-600' : 'text-slate-950'
                }`}
              >
                {car.priceInr > 0 ? formatPriceInr(car.priceInr) : 'Price not set'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                data-testid={
                  !car.showRegNumber
                    ? `rc-hidden-badge-${car.regNumber}`
                    : undefined
                }
                title={
                  car.showRegNumber
                    ? formattedReg
                    : `RC plate hidden publicly (${formattedReg})`
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 tracking-tight"
              >
                {!car.showRegNumber && (
                  <EyeOff
                    className="h-3 w-3 text-slate-500 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{chipPlateText}</span>
              </span>

              {isDraft && draftHint && (
                <span className="text-xs font-medium text-amber-800">
                  · Next: {draftHint}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{factsLine}</p>
          </div>
        </div>

        {/* 2. Price column (Desktop) */}
        <div className="hidden lg:block text-right">
          <span
            className={`text-sm font-bold tabular-nums whitespace-nowrap ${
              isSold ? 'text-slate-600' : 'text-slate-950'
            }`}
          >
            {car.priceInr > 0 ? formatPriceInr(car.priceInr) : 'Price not set'}
          </span>
        </div>

        {/* 3. Status & Visibility column */}
        <div className="flex flex-wrap lg:flex-col items-center lg:items-start gap-2 lg:gap-1">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${statusMeta.className}`}
          >
            <StatusIcon status={car.status} />
            <span>{statusMeta.label}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap">
            {isHidden ? (
              <Lock className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
            ) : (
              <Globe className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
            )}
            <span>{isHidden ? 'Link only' : 'Public'}</span>
          </span>
        </div>

        {/* 4 & 5. Last 7 days + Updated (grouped horizontally on mobile, separate columns on desktop) */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:contents">
          <div
            data-testid={`car-stats-7d-${car.regNumber}`}
            className="flex flex-wrap lg:flex-col items-center lg:items-start gap-x-2.5 gap-y-0.5 text-xs text-slate-600 tabular-nums"
          >
            <span className="whitespace-nowrap">
              <strong className="font-semibold text-slate-950">
                {car.views7d ?? 0}
              </strong>{' '}
              views
            </span>
            <span className="lg:hidden text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="whitespace-nowrap">
              <strong className="font-semibold text-emerald-700">
                {car.waTaps7d ?? 0}
              </strong>{' '}
              WA taps
            </span>
          </div>

          <div className="text-xs text-slate-600">Updated {updatedLabel}</div>
        </div>

        {/* 6. Actions column */}
        <div className="flex items-center gap-2 lg:justify-end">
          <div className="flex-1 lg:flex-initial flex items-center gap-2 [&>*:first-child]:flex-1 lg:[&>*:first-child]:flex-initial">
            {isDraft ? (
              <Link
                href={continueHref}
                aria-label={`Continue ${carLabel}${draftHint ? ` — ${draftHint}` : ''}`}
                className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-950 text-white text-sm lg:text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                aria-label={`Share ${carLabel}`}
                onClick={() => onShare(car)}
                className={`min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm lg:text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  isSold
                    ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    : 'bg-slate-950 text-white hover:bg-slate-800'
                }`}
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Share</span>
              </button>
            )}

            <Link
              href={targetHref}
              aria-label={`Edit ${carLabel}`}
              className="min-h-[44px] px-3.5 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-sm lg:text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Edit
            </Link>
          </div>

          <InventoryRowMenu
            car={car}
            carLabel={carLabel}
            isBusy={isBusy}
            onShare={() => onShare(car)}
            onToggleVisibility={() => onToggleVisibility(car)}
            onToggleRc={() => onToggleRc(car)}
            onMarkSold={() => onMarkSold(car)}
            onRequestDelete={() => onRequestDelete(car)}
          />
        </div>
      </div>
    </li>
  );
}
