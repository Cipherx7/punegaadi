'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import {
  reorderPhotos,
  type CarPhotoKind,
} from '@/lib/car-validation';
import {
  compressCarPhoto,
  uploadCarPhotoWithRetry,
} from '@/lib/image-compress';
import { isValidIndianRegistrationNumber } from '@/lib/registration';
import { CarLivePreviewRail } from './CarLivePreviewRail';
import { StepRegistration } from './StepRegistration';
import { StepDetails } from './StepDetails';
import { StepPhotos } from './StepPhotos';
import { StepReviewPublish } from './StepReviewPublish';
import type {
  CarFormDraftState,
  WizardDealerContext,
  WizardPhotoItem,
} from './types';

const STEPS = [
  { id: 1 as const, shortLabel: 'Plate', fullLabel: 'Plate & specs' },
  { id: 2 as const, shortLabel: 'Details', fullLabel: 'Price & details' },
  { id: 3 as const, shortLabel: 'Photos', fullLabel: 'Photos' },
  { id: 4 as const, shortLabel: 'Publish', fullLabel: 'Review & publish' },
];

interface CarListingWizardProps {
  mode: 'create' | 'edit';
  dealer: WizardDealerContext;
  initialForm: CarFormDraftState;
  initialPhotos: WizardPhotoItem[];
}

export function CarListingWizard({
  mode,
  dealer,
  initialForm,
  initialPhotos,
}: CarListingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [form, setForm] = useState<CarFormDraftState>(initialForm);
  const [photos, setPhotos] = useState<WizardPhotoItem[]>(initialPhotos);
  const [duplicateInfo, setDuplicateInfo] = useState<{
    regNumber: string;
    isOwnListing: boolean;
    existingCarId: string | null;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [publishedCarId, setPublishedCarId] = useState<string | null>(null);

  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        if (p.localPreviewUrl && p.localPreviewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(p.localPreviewUrl);
        }
      }
    };
  }, []);

  const updateForm = useCallback((patch: Partial<CarFormDraftState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError(null);
    setSaveFeedback(null);
  }, []);

  const runBackgroundUpload = useCallback(
    async (clientId: string, file: File) => {
      setPhotos((prev) =>
        prev.map((item) =>
          item.clientId === clientId
            ? {
                ...item,
                status: 'compressing',
                progress: 0,
                errorMessage: null,
                retryAttempt: 0,
              }
            : item
        )
      );

      try {
        const compressed = await compressCarPhoto(file);

        setPhotos((prev) =>
          prev.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'uploading', progress: 10 }
              : item
          )
        );

        const uploaded = await uploadCarPhotoWithRetry(
          compressed.blob,
          compressed.mimeType,
          {
            maxAttempts: 3,
            onProgress: (percent) => {
              setPhotos((prev) =>
                prev.map((item) =>
                  item.clientId === clientId
                    ? { ...item, status: 'uploading', progress: percent }
                    : item
                )
              );
            },
            onRetrying: (attempt) => {
              setPhotos((prev) =>
                prev.map((item) =>
                  item.clientId === clientId
                    ? { ...item, status: 'retrying', retryAttempt: attempt }
                    : item
                )
              );
            },
          }
        );

        setPhotos((prev) =>
          prev.map((item) =>
            item.clientId === clientId
              ? {
                  ...item,
                  status: 'uploaded',
                  progress: 100,
                  remoteUrl: uploaded.url,
                  errorMessage: null,
                }
              : item
          )
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Upload failed. Tap retry.';
        setPhotos((prev) =>
          prev.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'error', errorMessage: message }
              : item
          )
        );
      }
    },
    []
  );

  const handleAddFiles = useCallback(
    (kind: CarPhotoKind, fileList: FileList) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const newItems: WizardPhotoItem[] = files.map((file, idx) => ({
        clientId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        status: 'compressing',
        progress: 0,
        localPreviewUrl: URL.createObjectURL(file),
        remoteUrl: null,
        errorMessage: null,
        retryAttempt: 0,
        file,
      }));

      setPhotos((prev) => {
        if (kind !== 'extra' && newItems.length === 1) {
          const existingIdx = prev.findIndex((p) => p.kind === kind);
          if (existingIdx >= 0) {
            const old = prev[existingIdx];
            if (old.localPreviewUrl?.startsWith('blob:')) {
              URL.revokeObjectURL(old.localPreviewUrl);
            }
            const next = [...prev];
            next[existingIdx] = newItems[0];
            return next;
          }
        }
        return [...prev, ...newItems];
      });

      for (const item of newItems) {
        if (item.file) {
          void runBackgroundUpload(item.clientId, item.file);
        }
      }
    },
    [runBackgroundUpload]
  );

  const handleRetryPhoto = useCallback(
    (clientId: string) => {
      const target = photosRef.current.find((p) => p.clientId === clientId);
      if (target?.file) {
        void runBackgroundUpload(clientId, target.file);
      }
    },
    [runBackgroundUpload]
  );

  const handleMovePhoto = useCallback((fromIndex: number, toIndex: number) => {
    setPhotos((prev) => reorderPhotos(prev, fromIndex, toIndex));
  }, []);

  const handleDeletePhoto = useCallback((clientId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.clientId === clientId);
      if (target?.localPreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.localPreviewUrl);
      }
      return prev.filter((p) => p.clientId !== clientId);
    });
  }, []);

  async function persistCar(targetStatus: 'draft' | 'active') {
    if (saving) return;
    setError(null);
    setSaveFeedback(null);

    if (!isValidIndianRegistrationNumber(form.regNumber)) {
      setError('Enter a valid registration number before saving.');
      setStep(1);
      return;
    }

    if (duplicateInfo) {
      setError(
        'An active listing with this registration number already exists.'
      );
      setStep(1);
      return;
    }

    setSaving(true);

    const readyPhotos = photos
      .filter((p) => p.status === 'uploaded' && p.remoteUrl)
      .map((p, index) => ({
        url: p.remoteUrl!,
        kind: p.kind,
        position: index,
      }));

    const payload = {
      fullUpdate: true,
      regNumber: form.regNumber,
      showRegNumber: form.showRegNumber,
      make: form.make,
      model: form.model,
      variant: form.variant || null,
      bodyType: form.bodyType,
      year: form.year ? Number(form.year) : new Date().getFullYear(),
      fuel: form.fuel,
      transmission: form.transmission,
      kmDriven: form.kmDriven ? Number(form.kmDriven) : 0,
      ownerCount: form.ownerCount,
      priceInr: form.priceInr ? Number(form.priceInr) : 0,
      insuranceValidTill: form.insuranceValidTill || null,
      fitnessValidTill: form.fitnessValidTill || null,
      pucValidTill: form.pucValidTill || null,
      taxValidTill: form.taxValidTill || null,
      insuranceCompany: form.insuranceCompany || null,
      registeredAt: form.registeredAt || null,
      registeredPlace: form.registeredPlace || null,
      rtoCode: form.rtoCode || null,
      manufacturingMonthYr: form.manufacturingMonthYr || null,
      rcStatus: form.rcStatus || null,
      rcNorms: form.rcNorms || null,
      vehicleClassDesc: form.vehicleClassDesc || null,
      seatCapacity: form.seatCapacity ? Number(form.seatCapacity) : null,
      hypothecation: form.hypothecation,
      financier: form.financier || null,
      rtoNocIssued: form.rtoNocIssued,
      ownerNameMasked: form.ownerNameMasked || null,
      color: form.color || null,
      keysCount: form.keysCount,
      serviceHistory: form.serviceHistory,
      accidentFree: form.accidentFree,
      pendingWork: form.pendingWork || null,
      pendingWorkIncludedInPrice: form.pendingWork.trim()
        ? form.pendingWorkIncludedInPrice
        : null,
      reasonForSelling: null,
      locationSameAsDealer: form.locationSameAsDealer !== false,
      locationArea:
        form.locationSameAsDealer === false
          ? form.locationArea?.trim() || null
          : null,
      locationAddress:
        form.locationSameAsDealer === false
          ? form.locationAddress?.trim() || null
          : null,
      locationMapUrl:
        form.locationSameAsDealer === false
          ? form.locationMapUrl?.trim() || null
          : null,
      status: targetStatus,
      visibility: form.visibility,
      photos: readyPhotos,
    };

    try {
      const isUpdating = Boolean(form.carId);
      const endpoint = isUpdating
        ? `/api/dealer/cars/${form.carId}`
        : '/api/dealer/cars';
      const method = isUpdating ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        car?: {
          id: string;
          status: 'draft' | 'active' | 'sold';
          publicSlug?: string;
          showRegNumber?: boolean;
        };
        error?: string;
      };

      if (!res.ok || !data.car) {
        setError(data.error ?? 'Could not save car right now.');
        return;
      }

      setForm((prev) => ({
        ...prev,
        carId: data.car!.id,
        status: data.car!.status,
        publicSlug: data.car!.publicSlug ?? prev.publicSlug,
        showRegNumber: data.car!.showRegNumber ?? prev.showRegNumber,
      }));

      if (targetStatus === 'active') {
        setPublishedCarId(data.car.id);
      } else {
        setSaveFeedback('Draft saved. You can finish and publish anytime.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const canJumpSteps =
    mode === 'edit' ||
    (isValidIndianRegistrationNumber(form.regNumber) && !duplicateInfo);

  const stepComplete: Record<1 | 2 | 3 | 4, boolean> = {
    1:
      isValidIndianRegistrationNumber(form.regNumber) &&
      Boolean(form.make.trim()) &&
      Boolean(form.model.trim()) &&
      Boolean(form.year.trim()),
    2:
      Number(form.priceInr) > 0 &&
      form.kmDriven.trim() !== '' &&
      Boolean(form.transmission.trim()),
    3: photos.some((p) => p.status === 'uploaded' && p.remoteUrl),
    4: Boolean(publishedCarId),
  };

  return (
    <div data-testid="car-listing-workspace" className="w-full space-y-6">
      {/* Top header bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href="/dealer"
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inventory</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-medium">
              {mode === 'edit' ? 'Edit car' : 'Add car'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            {mode === 'edit' ? 'Edit vehicle listing' : 'Add a car to inventory'}
          </h1>
          <p className="text-sm text-slate-600">
            Start with the plate number to autofill specs, or pick the brand and
            model manually.
          </p>
        </div>

        {!publishedCarId && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={
                saving ||
                !isValidIndianRegistrationNumber(form.regNumber) ||
                Boolean(duplicateInfo)
              }
              onClick={() => persistCar('draft')}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving…' : 'Save draft'}
            </button>
          </div>
        )}
      </div>

      {/* Main 2-column workspace utilizing full desktop width */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-5 min-w-0">
          {!publishedCarId && (
            <nav
              aria-label="Add car steps"
              className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-200/75 p-1"
            >
              {STEPS.map((item) => {
                const active = step === item.id;
                const done = stepComplete[item.id] && !active;
                const disabled = item.id > 1 && !canJumpSteps;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => setStep(item.id)}
                    className={`min-h-[44px] rounded-lg px-2 sm:px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                      active
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {done ? (
                      <Check
                        className="h-3.5 w-3.5 text-emerald-700 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className={`tabular-nums ${
                          active ? 'text-slate-950' : 'text-slate-400'
                        }`}
                      >
                        {item.id}.
                      </span>
                    )}
                    <span className="sm:hidden">{item.shortLabel}</span>
                    <span className="hidden sm:inline truncate">
                      {item.fullLabel}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          {saveFeedback && (
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {saveFeedback}
            </p>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            {step === 1 && !publishedCarId && (
              <StepRegistration
                form={form}
                mode={mode}
                duplicateInfo={duplicateInfo}
                onDuplicateChange={setDuplicateInfo}
                onChange={updateForm}
                onNext={() => setStep(2)}
              />
            )}

            {step === 2 && !publishedCarId && (
              <StepDetails
                form={form}
                dealerArea={dealer.area}
                dealerAddress={dealer.address}
                onChange={updateForm}
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
              />
            )}

            {step === 3 && !publishedCarId && (
              <StepPhotos
                photos={photos}
                onAddFiles={handleAddFiles}
                onRetryPhoto={handleRetryPhoto}
                onMovePhoto={handleMovePhoto}
                onDeletePhoto={handleDeletePhoto}
                onBack={() => setStep(2)}
                onNext={() => setStep(4)}
              />
            )}

            {(step === 4 || Boolean(publishedCarId)) && (
              <StepReviewPublish
                form={form}
                dealer={dealer}
                photos={photos}
                saving={saving}
                publishedCarId={publishedCarId}
                onJumpToStep={(target) => setStep(target)}
                onSaveDraft={() => persistCar('draft')}
                onPublish={() => persistCar('active')}
                onBack={() => setStep(3)}
                onAddAnotherCar={() => {
                  if (mode === 'edit') {
                    window.location.assign('/dealer/cars/new');
                    return;
                  }
                  for (const p of photosRef.current) {
                    if (p.localPreviewUrl?.startsWith('blob:')) {
                      URL.revokeObjectURL(p.localPreviewUrl);
                    }
                  }
                  setPublishedCarId(null);
                  setDuplicateInfo(null);
                  setError(null);
                  setSaveFeedback(null);
                  setPhotos([]);
                  setForm(initialForm);
                  setStep(1);
                }}
              />
            )}
          </div>
        </div>

        {/* Sticky side preview & readiness rail */}
        <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 min-w-0">
          <CarLivePreviewRail
            form={form}
            dealer={dealer}
            photos={photos}
            currentStep={step}
            canJumpSteps={canJumpSteps}
            publishedCarId={publishedCarId}
            onJumpToStep={(target) => setStep(target)}
          />
        </div>
      </div>
    </div>
  );
}
