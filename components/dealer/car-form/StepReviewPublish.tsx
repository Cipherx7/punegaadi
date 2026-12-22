'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Car, Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import {
  formatPublicRegistrationLabel,
  formatRegistrationDisplay,
  normalizeRegistrationNumber,
} from '@/lib/registration';
import { getPublishBlockers } from '@/lib/car-validation';
import { isDealerVerified } from '@/lib/dealer-profile';
import { buildDealerShareWhatsappUrl } from '@/lib/share';
import type {
  CarFormDraftState,
  WizardDealerContext,
  WizardPhotoItem,
} from './types';

interface StepReviewPublishProps {
  form: CarFormDraftState;
  dealer: WizardDealerContext;
  photos: WizardPhotoItem[];
  saving: boolean;
  publishedCarId: string | null;
  onJumpToStep: (step: 1 | 2 | 3) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onBack: () => void;
  onAddAnotherCar: () => void;
}

function ownerOrdinal(count: number): string {
  if (count === 1) return '1st owner';
  if (count === 2) return '2nd owner';
  if (count === 3) return '3rd owner';
  return `${count}th owner`;
}

export function StepReviewPublish({
  form,
  dealer,
  photos,
  saving,
  publishedCarId,
  onJumpToStep,
  onSaveDraft,
  onPublish,
  onBack,
  onAddAnotherCar,
}: StepReviewPublishProps) {
  const [copiedTarget, setCopiedTarget] = useState<'car' | 'catalogue' | null>(
    null
  );

  const uploadedPhotos = photos.filter(
    (p) => p.status === 'uploaded' && p.remoteUrl
  );
  const pendingUploads = photos.filter(
    (p) =>
      p.status === 'compressing' ||
      p.status === 'uploading' ||
      p.status === 'retrying'
  ).length;

  const blockers = getPublishBlockers({
    regNumber: form.regNumber,
    make: form.make,
    model: form.model,
    year: Number(form.year),
    fuel: form.fuel,
    transmission: form.transmission,
    kmDriven: form.kmDriven.trim() === '' ? -1 : Number(form.kmDriven),
    priceInr: Number(form.priceInr),
    photosCount: uploadedPhotos.length,
    locationSameAsDealer: form.locationSameAsDealer,
    locationArea: form.locationArea,
    locationAddress: form.locationAddress,
  });

  const isVerified = isDealerVerified(dealer.verificationStatus);

  if (publishedCarId) {
    const shareSlug =
      form.publicSlug || normalizeRegistrationNumber(form.regNumber);
    const relativeCarUrl = `/${shareSlug}`;
    const relativeCatalogueUrl = `/d/${dealer.slug}`;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const fullCarUrl = origin ? `${origin}${relativeCarUrl}` : relativeCarUrl;
    const fullCatalogueUrl = origin
      ? `${origin}${relativeCatalogueUrl}`
      : relativeCatalogueUrl;

    const whatsappHref = buildDealerShareWhatsappUrl({
      year: Number(form.year) || new Date().getFullYear(),
      make: form.make,
      model: form.model,
      variant: form.variant,
      priceInr: Number(form.priceInr) || 0,
      kmDriven: Number(form.kmDriven) || 0,
      fuel: form.fuel,
      transmission: form.transmission,
      ownerCount: form.ownerCount,
      color: form.color,
      keysCount: form.keysCount,
      accidentFree: form.accidentFree,
      pendingWork: form.pendingWork,
      pendingWorkIncludedInPrice: form.pendingWorkIncludedInPrice,
      carUrl: fullCarUrl,
      contactName: dealer.contactName,
      phone: dealer.phone,
      showPhonePublicly: dealer.showPhonePublicly,
      viewingSlotLabel: dealer.viewingSlotLabel,
      shareLanguage: dealer.shareLanguage,
    });

    async function handleCopy(target: 'car' | 'catalogue', text: string) {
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
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <span className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center justify-center shrink-0">
            <Check className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-slate-950">
              Car is now live
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {form.year} {form.make} {form.model} ·{' '}
              <span className="font-mono whitespace-nowrap">
                {formatPublicRegistrationLabel(
                  form.regNumber,
                  form.showRegNumber
                )}
              </span>
              {!form.showRegNumber && (
                <span className="ml-1.5 text-xs text-slate-500">
                  (RC masked publicly)
                </span>
              )}
            </p>
          </div>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-base font-semibold hover:bg-emerald-800 active:scale-[0.99] transition"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span>Share on WhatsApp</span>
        </a>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
          <span
            data-testid="published-car-link"
            className="font-mono text-xs sm:text-sm text-slate-800 truncate"
          >
            {fullCarUrl}
          </span>
          <button
            type="button"
            onClick={() => handleCopy('car', fullCarUrl)}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copiedTarget === 'car' ? 'Copied' : 'Copy link'}</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">
              Your full catalogue
            </p>
            <Link
              href={relativeCatalogueUrl}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              <span>Open lot</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-slate-700 truncate">
              {fullCatalogueUrl}
            </span>
            <button
              type="button"
              onClick={() => handleCopy('catalogue', fullCatalogueUrl)}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedTarget === 'catalogue' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
          <Link
            href="/dealer"
            className="h-12 inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            Back to inventory
          </Link>
          <button
            type="button"
            onClick={onAddAnotherCar}
            className="h-12 inline-flex items-center justify-center rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Add another car
          </button>
        </div>
      </div>
    );
  }

  const coverPhoto =
    uploadedPhotos[0]?.localPreviewUrl ??
    uploadedPhotos[0]?.remoteUrl ??
    photos[0]?.localPreviewUrl ??
    null;

  const formattedPrice =
    Number(form.priceInr) > 0
      ? formatPriceInr(Number(form.priceInr))
      : 'Price not set';
  const formattedKm =
    form.kmDriven.trim() !== '' && Number.isFinite(Number(form.kmDriven))
      ? `${Number(form.kmDriven).toLocaleString('en-IN')} km`
      : 'KM not set';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            Review &amp; publish
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Verify all listing specifications before going live.
          </p>
        </div>
        <span className="text-lg font-bold text-slate-950 tabular-nums whitespace-nowrap">
          {formattedPrice}
        </span>
      </div>

      {/* Compact cover thumbnail only on smaller viewports where side rail sits below */}
      <div className="lg:hidden aspect-[16/10] w-full rounded-xl bg-slate-100 relative flex items-center justify-center overflow-hidden">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={`${form.year} ${form.make} ${form.model}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="text-center text-slate-500 space-y-1.5">
            <Car className="h-8 w-8 mx-auto" aria-hidden="true" />
            <p className="text-xs font-medium">No cover photo yet</p>
          </div>
        )}
        {uploadedPhotos.length > 0 && (
          <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
            {uploadedPhotos.length}{' '}
            {uploadedPhotos.length === 1 ? 'photo' : 'photos'}
          </span>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-950">
            {form.year || '—'} {form.make || 'Make'} {form.model || 'Model'}
            {form.variant ? ` · ${form.variant}` : ''}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {form.fuel || 'Fuel'} · {form.transmission || 'Transmission'} ·{' '}
            {formattedKm} · {ownerOrdinal(form.ownerCount)}
          </p>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 border-t border-slate-200 pt-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Registration</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-950">
              {formatRegistrationDisplay(form.regNumber)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Public RC display</dt>
            <dd className="mt-0.5 text-slate-900">
              {form.showRegNumber
                ? 'Shown publicly'
                : `Masked (${formatPublicRegistrationLabel(form.regNumber, false)})`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Body type</dt>
            <dd className="mt-0.5 capitalize text-slate-900">
              {form.bodyType}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Color</dt>
            <dd className="mt-0.5 text-slate-900">{form.color || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Keys</dt>
            <dd className="mt-0.5 text-slate-900 tabular-nums">
              {form.keysCount ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Service history</dt>
            <dd className="mt-0.5 capitalize text-slate-900">
              {form.serviceHistory}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Accident free</dt>
            <dd className="mt-0.5 text-slate-900">
              {form.accidentFree === true
                ? 'Yes'
                : form.accidentFree === false
                  ? 'No'
                  : 'Not sure'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Viewing location</dt>
            <dd className="mt-0.5 text-slate-900">
              {form.locationSameAsDealer === false
                ? [form.locationArea?.trim(), form.locationAddress?.trim()]
                    .filter(Boolean)
                    .join(' · ') || 'Different location'
                : `Same as dealership (${dealer.area})`}
            </dd>
          </div>
          {form.insuranceValidTill && (
            <div>
              <dt className="text-xs text-slate-500">Insurance valid till</dt>
              <dd className="mt-0.5 text-slate-900 tabular-nums">
                {form.insuranceValidTill}
              </dd>
            </div>
          )}
          {form.fitnessValidTill && (
            <div>
              <dt className="text-xs text-slate-500">Fitness valid till</dt>
              <dd className="mt-0.5 text-slate-900 tabular-nums">
                {form.fitnessValidTill}
              </dd>
            </div>
          )}
        </dl>

        {form.pendingWork.trim() && (
          <div className="border-t border-slate-200 pt-3.5 text-sm">
            <p className="text-xs text-slate-500">Pending work</p>
            <p className="mt-0.5 text-slate-900">{form.pendingWork}</p>
            {form.pendingWorkIncludedInPrice !== null && (
              <p className="mt-0.5 text-xs text-slate-600">
                {form.pendingWorkIncludedInPrice
                  ? 'Included in price'
                  : 'Sold as-is (not included in price)'}
              </p>
            )}
          </div>
        )}

      </div>

      {pendingUploads > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          Waiting for {pendingUploads}{' '}
          {pendingUploads === 1 ? 'photo' : 'photos'} to finish uploading…
        </p>
      )}

      {blockers.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2"
        >
          <p className="text-sm font-semibold text-amber-950">
            Required before publishing:
          </p>
          <ul className="list-disc pl-5 text-sm text-amber-900 space-y-1">
            {blockers.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onJumpToStep(1)}
              className="min-h-[44px] text-xs font-semibold text-amber-950 underline underline-offset-4"
            >
              Edit plate & specs
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(2)}
              className="min-h-[44px] text-xs font-semibold text-amber-950 underline underline-offset-4"
            >
              Edit price & details
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(3)}
              className="min-h-[44px] text-xs font-semibold text-amber-950 underline underline-offset-4"
            >
              Add photos
            </button>
          </div>
        </div>
      )}

      {!isVerified && (
        <div
          role="alert"
          data-testid="publish-verification-blocker-banner"
          className={`rounded-xl border p-4 space-y-2.5 ${
            dealer.verificationStatus === 'rejected'
              ? 'border-red-300 bg-red-50'
              : 'border-amber-300 bg-amber-50'
          }`}
        >
          <p
            className={`text-sm font-bold ${
              dealer.verificationStatus === 'rejected'
                ? 'text-red-950'
                : 'text-amber-950'
            }`}
          >
            {dealer.verificationStatus === 'rejected'
              ? 'Verification rejected — drafts only'
              : dealer.verificationStatus === 'needs_changes'
                ? 'Verification needs updates — drafts only'
                : dealer.verificationStatus === 'pending'
                  ? 'Verification under review — drafts only'
                  : 'Verify your dealership before publishing'}
          </p>
          <p
            className={`text-xs sm:text-sm ${
              dealer.verificationStatus === 'rejected'
                ? 'text-red-900'
                : 'text-amber-900'
            }`}
          >
            {dealer.verificationStatus === 'rejected'
              ? dealer.verificationNote
                ? `Rejection reason: ${dealer.verificationNote} Save as draft now and appeal in Profile.`
                : 'Save as draft now, then update your verification documents and submit an appeal in Profile.'
              : dealer.verificationStatus === 'needs_changes'
                ? dealer.verificationNote
                  ? `Review note: ${dealer.verificationNote} You can save drafts now.`
                  : 'Update your verification documents in Profile to unlock publishing. You can save drafts now.'
                : dealer.verificationStatus === 'pending'
                  ? 'Your business verification is under review. Save as draft now; publishing unlocks once approved.'
                  : 'You can save drafts now. Complete business verification in Profile before publishing cars live.'}
          </p>
          <div>
            <Link
              href="/dealer/profile?section=verification"
              className="min-h-[44px] px-3.5 inline-flex items-center rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
            >
              {dealer.verificationStatus === 'rejected'
                ? 'Appeal verification'
                : dealer.verificationStatus === 'needs_changes'
                  ? 'Update verification'
                  : dealer.verificationStatus === 'pending'
                    ? 'View verification'
                    : 'Complete verification'}
            </Link>
          </div>
        </div>
      )}

      {dealer.profileCompleteness && !dealer.profileCompleteness.canPublishCars && (
        <div
          role="alert"
          data-testid="publish-profile-blocker-banner"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5"
        >
          <p className="text-sm font-bold text-amber-950">
            Complete your dealer profile before publishing
          </p>
          <p className="text-xs sm:text-sm text-amber-900">
            Missing required fields:{' '}
            {dealer.profileCompleteness.missingItems
              .map((i) => i.label)
              .join(', ')}
            .
          </p>
          <div className="flex flex-wrap gap-2">
            {dealer.profileCompleteness.missingItems.map((item) => (
              <Link
                key={item.key}
                href={`/dealer/profile?section=${item.section}&focus=${item.fieldId}`}
                className="min-h-[44px] px-3.5 inline-flex items-center rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Add {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <button
          type="button"
          disabled={
            saving ||
            blockers.length > 0 ||
            pendingUploads > 0 ||
            !isVerified ||
            dealer.profileCompleteness?.canPublishCars === false
          }
          onClick={onPublish}
          className="h-12 w-full rounded-xl bg-slate-950 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50"
        >
          {saving ? 'Publishing…' : 'Publish car'}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-12 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            Back
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            className="h-12 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-50"
          >
            Save as draft
          </button>
        </div>
      </div>
    </div>
  );
}
