'use client';

import { Camera, Car, Check, Circle, Lock } from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import {
  formatPublicRegistrationLabel,
  isValidIndianRegistrationNumber,
} from '@/lib/registration';
import { findBrandByName } from '@/lib/car-catalog';
import type {
  CarFormDraftState,
  WizardDealerContext,
  WizardPhotoItem,
} from './types';

function ownerOrdinal(count: number): string {
  if (count === 1) return '1st owner';
  if (count === 2) return '2nd owner';
  if (count === 3) return '3rd owner';
  return `${count}th owner`;
}

interface CarLivePreviewRailProps {
  form: CarFormDraftState;
  dealer: WizardDealerContext;
  photos: WizardPhotoItem[];
  currentStep: 1 | 2 | 3 | 4;
  canJumpSteps: boolean;
  publishedCarId: string | null;
  onJumpToStep: (step: 1 | 2 | 3 | 4) => void;
}

export function CarLivePreviewRail({
  form,
  dealer,
  photos,
  currentStep,
  canJumpSteps,
  publishedCarId,
  onJumpToStep,
}: CarLivePreviewRailProps) {
  const uploadedPhotos = photos.filter(
    (p) => p.status === 'uploaded' && p.remoteUrl
  );
  const coverPhoto =
    uploadedPhotos[0]?.localPreviewUrl ??
    uploadedPhotos[0]?.remoteUrl ??
    photos[0]?.localPreviewUrl ??
    null;

  const hasValidPlate = isValidIndianRegistrationNumber(form.regNumber);
  const hasSpecs =
    hasValidPlate &&
    Boolean(form.make.trim()) &&
    Boolean(form.model.trim()) &&
    Boolean(form.year.trim()) &&
    Boolean(form.fuel.trim());

  const numericPrice = Number(form.priceInr);
  const hasPrice =
    form.priceInr.trim() !== '' &&
    Number.isFinite(numericPrice) &&
    numericPrice > 0;
  const hasKm =
    form.kmDriven.trim() !== '' &&
    Number.isFinite(Number(form.kmDriven)) &&
    Number(form.kmDriven) >= 0;
  const hasPricingAndUsage = hasPrice && hasKm && Boolean(form.transmission.trim());
  const hasCoverPhoto = uploadedPhotos.length > 0;

  const checklist = [
    {
      step: 1 as const,
      label: 'Plate & vehicle specs',
      detail: hasSpecs
        ? `${form.year} ${form.make} ${form.model}`
        : hasValidPlate
          ? 'Select brand, year & model'
          : 'Enter registration number',
      done: hasSpecs,
    },
    {
      step: 2 as const,
      label: 'Price, KM & transmission',
      detail: hasPricingAndUsage
        ? `${formatPriceInr(numericPrice)} · ${Number(form.kmDriven).toLocaleString('en-IN')} km`
        : 'Add asking price & odometer',
      done: hasPricingAndUsage,
    },
    {
      step: 3 as const,
      label: 'Cover & angle photos',
      detail: hasCoverPhoto
        ? `${uploadedPhotos.length} ${uploadedPhotos.length === 1 ? 'photo' : 'photos'} ready`
        : 'Upload at least 1 cover photo',
      done: hasCoverPhoto,
    },
  ];

  const completedCount = checklist.filter((item) => item.done).length;
  const matchedBrand = findBrandByName(form.make);

  const titleText =
    form.make || form.model
      ? [form.year, form.make, form.model].filter(Boolean).join(' ')
      : 'Your car listing';

  const metaParts = [
    form.fuel || null,
    form.transmission || null,
    hasKm ? `${Number(form.kmDriven).toLocaleString('en-IN')} km` : null,
    ownerOrdinal(form.ownerCount),
  ].filter(Boolean);

  return (
    <aside
      aria-label="Live listing preview"
      data-testid="live-listing-preview-rail"
      className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
    >
      {/* Top quiet header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-700">
          Live buyer card
        </span>
        <span className="text-xs text-slate-500 tabular-nums">
          {publishedCarId ? 'Published' : `${completedCount}/3 ready`}
        </span>
      </div>

      {/* Media slot */}
      <div className="aspect-[16/10] w-full bg-slate-100 relative flex items-center justify-center overflow-hidden">
        {coverPhoto ? (
          <>
            <img
              src={coverPhoto}
              alt={titleText}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-400 px-4 text-center">
            <Car className="h-9 w-9 text-slate-400" aria-hidden="true" />
            <p className="text-xs font-medium text-slate-500">
              Cover photo appears here
            </p>
          </div>
        )}

        {hasValidPlate && (
          <span
            data-testid="preview-rc-badge"
            className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 border border-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-slate-900"
          >
            {!form.showRegNumber && (
              <Lock className="h-2.5 w-2.5 text-slate-500" aria-hidden="true" />
            )}
            <span>
              {formatPublicRegistrationLabel(form.regNumber, form.showRegNumber)}
            </span>
          </span>
        )}

        {photos.length > 0 && (
          <span className="absolute bottom-3 right-3 rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums inline-flex items-center gap-1">
            <Camera className="h-3 w-3" aria-hidden="true" />
            <span>
              {uploadedPhotos.length}/{photos.length}
            </span>
          </span>
        )}
      </div>

      {/* Primary listing summary */}
      <div className="p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {matchedBrand && (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-7 w-7 rounded-md ${matchedBrand.bgClass} ${matchedBrand.textClass} text-[10px] font-bold inline-flex items-center justify-center shrink-0`}
                >
                  {matchedBrand.monogram}
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-950 leading-snug truncate">
                  {titleText}
                </h2>
                {form.variant && (
                  <p className="text-xs text-slate-600 truncate">
                    {form.variant}
                  </p>
                )}
              </div>
            </div>

            <span
              className={`text-base font-bold tabular-nums whitespace-nowrap shrink-0 ${
                hasPrice ? 'text-slate-950' : 'text-slate-400 text-xs font-medium pt-0.5'
              }`}
            >
              {hasPrice ? formatPriceInr(numericPrice) : 'Price not set'}
            </span>
          </div>

          <p className="text-xs text-slate-600">
            {metaParts.join(' · ')}
          </p>
        </div>

        {/* Key specifications strip */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-200 pt-4 text-xs">
          <div>
            <dt className="text-slate-500">Body type</dt>
            <dd className="mt-0.5 font-medium text-slate-900 capitalize">
              {form.bodyType || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Color</dt>
            <dd className="mt-0.5 font-medium text-slate-900 truncate">
              {form.color || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Service history</dt>
            <dd className="mt-0.5 font-medium text-slate-900 capitalize">
              {form.serviceHistory}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Accident free</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {form.accidentFree === true
                ? 'Yes'
                : form.accidentFree === false
                  ? 'No'
                  : 'Not sure'}
            </dd>
          </div>
        </dl>

        {/* Dealer attribution */}
        <p className="border-t border-slate-200 pt-3.5 text-xs text-slate-500">
          Listed by{' '}
          <span className="font-semibold text-slate-800">{dealer.name}</span> ·{' '}
          {form.locationSameAsDealer === false && form.locationArea?.trim()
            ? form.locationArea.trim()
            : dealer.area}
          , Pune
        </p>

        {/* Publish readiness checklist */}
        {!publishedCarId && (
          <div className="border-t border-slate-200 pt-4 space-y-2">
            <p className="text-xs font-semibold text-slate-900">
              Publish checklist
            </p>
            <ul className="space-y-1">
              {checklist.map((item) => {
                const isCurrent = currentStep === item.step;
                const disabled = item.step > 1 && !canJumpSteps;
                return (
                  <li key={item.step}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onJumpToStep(item.step)}
                      className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg text-left flex items-start gap-2.5 transition-colors disabled:opacity-45 ${
                        isCurrent
                          ? 'bg-slate-100 text-slate-950'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-4 w-4 rounded-full inline-flex items-center justify-center shrink-0 ${
                          item.done
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300'
                        }`}
                      >
                        {item.done ? (
                          <Check className="h-2.5 w-2.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-slate-900 leading-tight">
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate mt-0.5">
                          {item.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
