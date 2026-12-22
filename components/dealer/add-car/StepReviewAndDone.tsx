'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Car,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
} from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import {
  formatPublicRegistrationLabel,
  formatRegistrationDisplay,
  normalizeRegistrationNumber,
} from '@/lib/registration';
import {
  formatAccidentsLabel,
  formatOwnerOptionLabel,
  formatServiceLabel,
  type AddCarStepId,
} from '@/lib/add-car-flow';
import { isDealerVerified } from '@/lib/dealer-profile';
import { buildDealerShareWhatsappUrl } from '@/lib/share';
import type {
  CarFormDraftState,
  WizardDealerContext,
  WizardPhotoItem,
} from '../car-form/types';

interface StepReviewAndDoneProps {
  mode: 'review' | 'done';
  form: CarFormDraftState;
  dealer: WizardDealerContext;
  photos: WizardPhotoItem[];
  previewPublicId: string;
  saving: boolean;
  wasPreviouslyActiveShown?: boolean;
  onJumpToEdit: (targetStep: AddCarStepId) => void;
  onTogglePlateVisibility: (next: 'shown' | 'hidden') => void;
  onPublish: () => void;
  onSaveDraft: () => void;
  onAddAnotherCar: () => void;
}

export function StepReviewAndDone({
  mode,
  form,
  dealer,
  photos,
  previewPublicId,
  saving,
  wasPreviouslyActiveShown = false,
  onJumpToEdit,
  onTogglePlateVisibility,
  onPublish,
  onSaveDraft,
  onAddAnotherCar,
}: StepReviewAndDoneProps) {
  const [copied, setCopied] = useState(false);

  const isPlateShown = (form.plateVisibility ?? 'shown') === 'shown';
  const normalizedReg = normalizeRegistrationNumber(form.regNumber);
  const effectivePublicId = form.publicId || previewPublicId;
  const effectiveSlug = isPlateShown
    ? normalizedReg
    : `c/${effectivePublicId}`;

  if (mode === 'done') {
    const relativeCarUrl = `/${form.publicSlug || effectiveSlug}`;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const fullCarUrl = origin ? `${origin}${relativeCarUrl}` : relativeCarUrl;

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

    async function handleCopy() {
      try {
        await navigator.clipboard.writeText(fullCarUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
    }

    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3">
          <span className="h-11 w-11 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center justify-center shrink-0">
            <Check className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
              Your car is live
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              {form.year} {form.make} {form.model} ·{' '}
              <span className="font-mono">
                {formatPublicRegistrationLabel(form.regNumber, isPlateShown)}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Public listing link
          </p>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <Link
              href={relativeCarUrl}
              data-testid="done-public-link"
              className="font-mono text-xs sm:text-sm font-semibold text-slate-950 underline underline-offset-4 truncate"
            >
              {fullCarUrl}
            </Link>
            <button
              type="button"
              onClick={handleCopy}
              data-testid="done-copy-link-btn"
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copied ? 'Copied' : 'Copy link'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="done-whatsapp-btn"
            className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-base font-semibold text-white hover:bg-emerald-800 active:scale-[0.99] transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onAddAnotherCar}
            data-testid="done-add-another-btn"
            className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Add another car
          </button>

          <Link
            href="/dealer"
            className="min-h-[48px] w-full inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm sm:text-base font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Back to inventory
          </Link>
        </div>
      </div>
    );
  }

  const uploadedPhotos = photos.filter(
    (p) => p.status === 'uploaded' && p.remoteUrl
  );
  const coverSrc =
    uploadedPhotos[0]?.localPreviewUrl ??
    uploadedPhotos[0]?.remoteUrl ??
    photos[0]?.localPreviewUrl ??
    null;

  const summaryRows: {
    label: string;
    value: string;
    step?: AddCarStepId;
    locked?: boolean;
  }[] = [
    {
      label: 'Registration number',
      value: formatRegistrationDisplay(form.regNumber),
      locked: true,
    },
    {
      label: 'Car',
      value: [form.year, form.make, form.model, form.variant]
        .filter(Boolean)
        .join(' '),
      step: 'manual_brand',
    },
    {
      label: 'Fuel & gearbox',
      value: `${form.fuel} · ${form.transmission}`,
      step: 'manual_fuel',
    },
    {
      label: 'Owner',
      value: formatOwnerOptionLabel(form.ownerCount || 1),
      step: 'manual_owner',
    },
    {
      label: 'Kilometres',
      value: `${Number(form.kmDriven || 0).toLocaleString('en-IN')} km`,
      step: 'km',
    },
    {
      label: 'Asking price',
      value:
        Number(form.priceInr) > 0
          ? formatPriceInr(Number(form.priceInr))
          : 'Not set',
      step: 'price',
    },
    {
      label: 'Keys',
      value:
        form.keysCount === 1
          ? '1 key'
          : `${form.keysCount ?? 2} keys`,
      step: 'keys',
    },
    {
      label: 'Service history',
      value: formatServiceLabel(form.serviceHistory),
      step: 'service',
    },
    {
      label: 'Accidents',
      value: formatAccidentsLabel(form.accidentFree),
      step: 'accidents',
    },
    {
      label: 'Pending work',
      value: form.pendingWork.trim()
        ? `${form.pendingWork} (${form.pendingWorkIncludedInPrice === false ? 'Buyer pays' : 'Included in price'})`
        : "No, it's ready to drive",
      step: 'pending_work',
    },
    {
      label: 'Car location',
      value:
        form.locationSameAsDealer === false
          ? [form.locationArea?.trim(), form.locationAddress?.trim()]
              .filter(Boolean)
              .join(' · ') || 'Different location'
          : `Same as showroom (${dealer.area})`,
      step: 'location',
    },
    {
      label: 'Photos',
      value: `${uploadedPhotos.length} ${uploadedPhotos.length === 1 ? 'photo' : 'photos'}`,
      step: 'photos',
    },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Ready to publish?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Tap any row to edit before your car goes live.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
          {summaryRows.map((row) =>
            row.locked ? (
              <div
                key={row.label}
                className="px-4 py-3 flex items-center justify-between gap-3 bg-slate-50/70"
              >
                <span className="text-xs font-medium text-slate-500">
                  {row.label}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900">
                  <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{row.value}</span>
                </span>
              </div>
            ) : (
              <button
                key={row.label}
                type="button"
                onClick={() => row.step && onJumpToEdit(row.step)}
                className="min-h-[48px] w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-slate-950"
              >
                <span className="text-xs font-medium text-slate-500 shrink-0">
                  {row.label}
                </span>
                <span className="text-sm font-semibold text-slate-950 text-right truncate">
                  {row.value}
                </span>
              </button>
            )
          )}
        </div>

        <div
          data-testid="plate-visibility-panel"
          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-950">
                Show the registration number
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Hide the plate if you prefer a private link without the number.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isPlateShown}
              aria-label="Show the registration number"
              data-testid="show-plate-switch"
              onClick={() =>
                onTogglePlateVisibility(isPlateShown ? 'hidden' : 'shown')
              }
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                isPlateShown
                  ? 'border-slate-950 bg-slate-950'
                  : 'border-slate-300 bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform motion-reduce:transition-none ${
                  isPlateShown ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div
            data-testid="review-buyer-preview"
            className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-3"
          >
            <div className="h-14 w-20 rounded-lg bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt={`${form.year} ${form.make} ${form.model}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Car className="h-5 w-5 text-slate-400" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs">
                {isPlateShown ? (
                  <Eye className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
                )}
                <span className="font-mono font-semibold text-slate-800">
                  {formatPublicRegistrationLabel(form.regNumber, isPlateShown)}
                </span>
              </div>
              <p className="text-sm font-bold text-slate-950 truncate">
                {form.year} {form.make} {form.model}
              </p>
              <p
                data-testid="review-link-preview"
                className="font-mono text-xs text-slate-600 truncate"
              >
                /{effectiveSlug} ·{' '}
                {form.locationSameAsDealer === false && form.locationArea?.trim()
                  ? form.locationArea.trim()
                  : dealer.area}
              </p>
            </div>
          </div>

          {!isPlateShown && (
            <p
              data-testid="photos-may-show-plate-hint"
              className="text-xs text-slate-600"
            >
              Your photos may still show the plate.
            </p>
          )}

          {wasPreviouslyActiveShown && !isPlateShown && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-950"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Links you already shared will stop working.</span>
            </p>
          )}
        </div>
      </div>

      {!isDealerVerified(dealer.verificationStatus) && (
        <div
          role="alert"
          data-testid="publish-verification-blocker-banner"
          className={`rounded-2xl border p-4 space-y-2.5 ${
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
              ? 'Verification rejected — save as draft only'
              : dealer.verificationStatus === 'needs_changes'
                ? 'Verification needs updates — save as draft only'
                : dealer.verificationStatus === 'pending'
                  ? 'Verification under review — save as draft only'
                  : 'Verify your dealership to publish live'}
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
                ? `Rejection reason: ${dealer.verificationNote} Save this listing as a draft now and submit an appeal in your profile.`
                : 'Save this listing as a draft now, then update your documents and submit an appeal in your profile.'
              : dealer.verificationStatus === 'needs_changes'
                ? dealer.verificationNote
                  ? `Review note: ${dealer.verificationNote} You can save this car as a draft now.`
                  : 'Update your verification documents in Profile to unlock live publishing. You can save as a draft now.'
                : dealer.verificationStatus === 'pending'
                  ? 'Your verification is pending review. Save this listing as a draft now and publish once approved.'
                  : 'You can save this car as a draft now. Complete business verification in Profile to publish live.'}
          </p>
          <div>
            <Link
              href="/dealer/profile?section=verification"
              data-testid="publish-go-to-verification-link"
              className="min-h-[44px] px-3.5 inline-flex items-center rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
            >
              {dealer.verificationStatus === 'rejected'
                ? 'Appeal verification'
                : dealer.verificationStatus === 'needs_changes'
                  ? 'Update verification'
                  : dealer.verificationStatus === 'pending'
                    ? 'View verification status'
                    : 'Complete verification'}
            </Link>
          </div>
        </div>
      )}

      {dealer.profileCompleteness && !dealer.profileCompleteness.canPublishCars && (
        <div
          role="alert"
          data-testid="publish-profile-blocker-banner"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5"
        >
          <p className="text-sm font-bold text-amber-950">
            Complete your dealer profile before publishing
          </p>
          <p className="text-xs sm:text-sm text-amber-900">
            Missing required fields:{' '}
            {dealer.profileCompleteness.missingItems
              .map((i) => i.label)
              .join(', ')}
            . You can save as draft and finish your profile first.
          </p>
          <div className="flex flex-wrap gap-2 pt-0.5">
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

      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="max-w-[560px] mx-auto space-y-2.5">
          <button
            type="button"
            disabled={
              saving ||
              uploadedPhotos.length < 1 ||
              !isDealerVerified(dealer.verificationStatus) ||
              dealer.profileCompleteness?.canPublishCars === false
            }
            onClick={onPublish}
            data-testid="publish-car-btn"
            className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            {saving ? 'Publishing…' : 'Publish car'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            data-testid="review-save-draft-btn"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors motion-reduce:transition-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Save draft
          </button>
        </div>
      </div>
    </div>
  );
}
