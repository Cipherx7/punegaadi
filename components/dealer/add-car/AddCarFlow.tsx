'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { compressCarPhoto, uploadCarPhotoWithRetry } from '@/lib/image-compress';
import type { CarPhotoKind } from '@/lib/car-validation';
import { isDealerVerified } from '@/lib/dealer-profile';
import type { VehicleDetails } from '@/lib/vehicle-provider';
import { isValidIndianRegistrationNumber } from '@/lib/registration';
import {
  buildAnswerChips,
  computeFlowProgressPercent,
  getNextStepAfter,
  getPreviousStep,
  type AddCarStepId,
} from '@/lib/add-car-flow';
import type {
  CarFormDraftState,
  WizardDealerContext,
  WizardPhotoItem,
} from '../car-form/types';
import { StepPlateLookup, type DuplicatePlateInfo } from './StepPlateLookup';
import { StepRcConfirm } from './StepRcConfirm';
import { StepManualSpecs } from './StepManualSpecs';
import { StepMetricsAndHistory } from './StepMetricsAndHistory';
import { StepCarLocation } from './StepCarLocation';
import { StepGuidedPhotos } from './StepGuidedPhotos';
import { StepReviewAndDone } from './StepReviewAndDone';

interface AddCarFlowProps {
  dealer: WizardDealerContext;
  initialForm: CarFormDraftState;
  initialPhotos: WizardPhotoItem[];
  initialStep: AddCarStepId;
  previewPublicId: string;
}

function createEmptyFormState(): CarFormDraftState {
  return {
    carId: null,
    regNumber: '',
    showRegNumber: true,
    plateVisibility: 'shown',
    publicId: null,
    publicSlug: null,
    make: '',
    model: '',
    variant: '',
    bodyType: 'other',
    year: '',
    fuel: '',
    transmission: '',
    kmDriven: '',
    ownerCount: 0,
    priceInr: '',
    insuranceValidTill: '',
    fitnessValidTill: '',
    pucValidTill: '',
    taxValidTill: '',
    insuranceCompany: '',
    registeredAt: '',
    registeredPlace: '',
    rtoCode: '',
    manufacturingMonthYr: '',
    rcStatus: '',
    rcNorms: '',
    vehicleClassDesc: '',
    seatCapacity: '',
    hypothecation: null,
    financier: '',
    rtoNocIssued: null,
    ownerName: '',
    ownerNameMasked: '',
    color: '',
    keysCount: null,
    serviceHistory: 'none',
    accidentFree: null,
    pendingWork: '',
    pendingWorkIncludedInPrice: null,
    reasonForSelling: '',
    locationSameAsDealer: true,
    locationArea: '',
    locationAddress: '',
    locationMapUrl: '',
    status: 'draft',
    visibility: 'public',
  };
}

export function AddCarFlow({
  dealer,
  initialForm,
  initialPhotos,
  initialStep,
  previewPublicId,
}: AddCarFlowProps) {
  const router = useRouter();
  const [form, setForm] = useState<CarFormDraftState>(initialForm);
  const [photos, setPhotos] = useState<WizardPhotoItem[]>(initialPhotos);
  const [step, setStep] = useState<AddCarStepId>(initialStep);
  const [returnToStep, setReturnToStep] = useState<AddCarStepId | null>(null);
  const [rcVerified, setRcVerified] = useState(false);
  const [manualNotice, setManualNotice] = useState<string | null>(null);
  const [duplicateInfo, setDuplicateInfo] = useState<DuplicatePlateInfo | null>(
    null
  );

  const [bodyTypeConfirmed, setBodyTypeConfirmed] = useState(
    Boolean(initialForm.carId && initialForm.bodyType !== 'other')
  );
  const [serviceHistoryConfirmed, setServiceHistoryConfirmed] = useState(
    Boolean(initialForm.carId && initialForm.keysCount !== null)
  );
  const [accidentsAnswered, setAccidentsAnswered] = useState(
    Boolean(initialForm.carId && initialForm.accidentFree !== null)
  );
  const [pendingWorkAnswered, setPendingWorkAnswered] = useState(
    Boolean(initialForm.carId && initialForm.pendingWork.trim())
  );
  const [locationAnswered, setLocationAnswered] = useState(
    Boolean(
      initialForm.carId &&
        (initialForm.locationSameAsDealer === false ||
          Boolean(initialForm.locationArea?.trim()))
    )
  );

  const [saving, setSaving] = useState(false);
  const [draftIndicator, setDraftIndicator] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const saveChainRef = useRef<Promise<string | null>>(Promise.resolve(initialForm.carId));
  const saveQueuedRef = useRef(false);
  const formRef = useRef(form);
  const photosRef = useRef(photos);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  const wasPreviouslyActiveShown =
    initialForm.status === 'active' &&
    (initialForm.plateVisibility ?? 'shown') === 'shown';

  const persistCar = useCallback(
    async (
      nextForm: CarFormDraftState,
      nextPhotos: WizardPhotoItem[],
      targetStatus: 'draft' | 'active'
    ): Promise<CarFormDraftState | null> => {
      if (!isValidIndianRegistrationNumber(nextForm.regNumber)) {
        return null;
      }

      setDraftIndicator('saving');
      setErrorBanner(null);

      const uploadedPhotos = nextPhotos
        .filter((p) => p.status === 'uploaded' && p.remoteUrl)
        .map((p, position) => ({
          url: p.remoteUrl!,
          kind: p.kind,
          position,
        }));

      const plateVisibility = nextForm.plateVisibility ?? 'shown';

      const payload = {
        regNumber: nextForm.regNumber,
        plateVisibility,
        showRegNumber: plateVisibility === 'shown',
        make: nextForm.make.trim() || 'Pending',
        model: nextForm.model.trim() || 'Draft',
        variant: nextForm.variant.trim() || null,
        bodyType: nextForm.bodyType || 'other',
        year: Number(nextForm.year) || new Date().getFullYear(),
        fuel: nextForm.fuel.trim() || 'Petrol',
        transmission: nextForm.transmission.trim() || 'Manual',
        kmDriven:
          nextForm.kmDriven.trim() === '' ? 0 : Number(nextForm.kmDriven),
        ownerCount: nextForm.ownerCount >= 1 ? nextForm.ownerCount : 1,
        priceInr:
          nextForm.priceInr.trim() === '' ? 0 : Number(nextForm.priceInr),
        insuranceValidTill: nextForm.insuranceValidTill || null,
        fitnessValidTill: nextForm.fitnessValidTill || null,
        pucValidTill: nextForm.pucValidTill || null,
        taxValidTill: nextForm.taxValidTill || null,
        insuranceCompany: nextForm.insuranceCompany || null,
        registeredAt: nextForm.registeredAt || null,
        registeredPlace: nextForm.registeredPlace || null,
        rtoCode: nextForm.rtoCode || null,
        manufacturingMonthYr: nextForm.manufacturingMonthYr || null,
        rcStatus: nextForm.rcStatus || null,
        rcNorms: nextForm.rcNorms || null,
        vehicleClassDesc: nextForm.vehicleClassDesc || null,
        seatCapacity: nextForm.seatCapacity ? Number(nextForm.seatCapacity) : null,
        hypothecation: nextForm.hypothecation,
        financier: nextForm.financier || null,
        rtoNocIssued: nextForm.rtoNocIssued,
        ownerName: nextForm.ownerName || null,
        ownerNameMasked: nextForm.ownerNameMasked || null,
        color: nextForm.color || null,
        keysCount: nextForm.keysCount,
        serviceHistory: nextForm.serviceHistory || 'none',
        accidentFree: nextForm.accidentFree,
        pendingWork: nextForm.pendingWork || null,
        pendingWorkIncludedInPrice: nextForm.pendingWorkIncludedInPrice,
        reasonForSelling: null,
        locationSameAsDealer: nextForm.locationSameAsDealer !== false,
        locationArea:
          nextForm.locationSameAsDealer === false
            ? nextForm.locationArea?.trim() || null
            : null,
        locationAddress:
          nextForm.locationSameAsDealer === false
            ? nextForm.locationAddress?.trim() || null
            : null,
        locationMapUrl:
          nextForm.locationSameAsDealer === false
            ? nextForm.locationMapUrl?.trim() || null
            : null,
        status: targetStatus,
        visibility: targetStatus === 'active' ? 'public' : nextForm.visibility,
        photos: uploadedPhotos,
        fullUpdate: true,
      };

      const isUpdate = Boolean(nextForm.carId);
      const endpoint = isUpdate
        ? `/api/dealer/cars/${nextForm.carId}`
        : '/api/dealer/cars';
      const method = isUpdate ? 'PATCH' : 'POST';

      try {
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
            visibility: 'public' | 'link_only';
            publicSlug: string;
            publicId?: string | null;
            plateVisibility?: 'shown' | 'hidden';
            showRegNumber: boolean;
          };
          error?: string;
        };

        if (!res.ok || !data.car) {
          setDraftIndicator('error');
          setErrorBanner(data.error ?? 'Could not save listing.');
          return null;
        }

        const saved = data.car;
        const mergeSavedCar = (current: CarFormDraftState): CarFormDraftState => {
          const plateUnchanged =
            (current.plateVisibility ?? 'shown') === plateVisibility;
          return {
            ...current,
            carId: saved.id,
            status: saved.status,
            visibility: saved.visibility,
            ...(plateUnchanged
              ? {
                  publicSlug: saved.publicSlug,
                  publicId: saved.publicId ?? current.publicId ?? null,
                  plateVisibility:
                    saved.plateVisibility ?? current.plateVisibility ?? plateVisibility,
                  showRegNumber: saved.showRegNumber,
                }
              : {}),
          };
        };

        const updatedSnapshot = mergeSavedCar(formRef.current);
        formRef.current = updatedSnapshot;
        setForm(mergeSavedCar);
        setDraftIndicator('saved');

        if (
          typeof window !== 'undefined' &&
          !window.location.search.includes(`draft=${saved.id}`) &&
          targetStatus === 'draft'
        ) {
          window.history.replaceState(
            null,
            '',
            `/dealer/cars/new?draft=${saved.id}`
          );
        }

        return updatedSnapshot;
      } catch {
        setDraftIndicator('error');
        setErrorBanner('Network error while saving.');
        return null;
      }
    },
    []
  );

  const enqueueDraftSave = useCallback(
    (nextForm: CarFormDraftState, nextPhotos: WizardPhotoItem[]) => {
      formRef.current = nextForm;
      photosRef.current = nextPhotos;

      if (saveQueuedRef.current) {
        return;
      }
      saveQueuedRef.current = true;

      saveChainRef.current = saveChainRef.current.then(async (knownCarId) => {
        saveQueuedRef.current = false;
        const latestForm = formRef.current;
        const latestPhotos = photosRef.current;
        const syncedForm =
          !latestForm.carId && knownCarId
            ? { ...latestForm, carId: knownCarId }
            : latestForm;
        const res = await persistCar(syncedForm, latestPhotos, 'draft');
        return res?.carId ?? knownCarId;
      });
    },
    [persistCar]
  );

  const handlePatchAndAdvance = useCallback(
    (
      patch: Partial<CarFormDraftState>,
      currentStepId: AddCarStepId,
      options?: {
        manualAction?: 'brand_changed' | 'model_changed';
        rcFound?: boolean;
        accidentsAnswered?: boolean;
        pendingWorkAnswered?: boolean;
        serviceHistoryConfirmed?: boolean;
        locationAnswered?: boolean;
      }
    ) => {
      if (currentStepId === 'manual_body') setBodyTypeConfirmed(true);
      if (options?.accidentsAnswered) setAccidentsAnswered(true);
      if (options?.pendingWorkAnswered) setPendingWorkAnswered(true);
      if (options?.serviceHistoryConfirmed) setServiceHistoryConfirmed(true);
      if (options?.locationAnswered) setLocationAnswered(true);

      const nextForm: CarFormDraftState = { ...formRef.current, ...patch };
      formRef.current = nextForm;
      setForm(nextForm);
      enqueueDraftSave(nextForm, photosRef.current);

      const transition = getNextStepAfter(currentStepId, nextForm, {
        rcFound: options?.rcFound,
        manualAction: options?.manualAction,
        returnToStep,
      });
      setStep(transition.nextStep);
      setReturnToStep(transition.nextReturnToStep);
    },
    [enqueueDraftSave, returnToStep]
  );

  const processUpload = useCallback(
    async (clientId: string, file: File) => {
      setPhotos((prev) =>
        prev.map((item) =>
          item.clientId === clientId
            ? { ...item, status: 'compressing', errorMessage: null }
            : item
        )
      );

      try {
        const compressed = await compressCarPhoto(file);
        setPhotos((prev) =>
          prev.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'uploading', progress: 8 }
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

        setPhotos((prev) => {
          const updated = prev.map((item) =>
            item.clientId === clientId
              ? {
                  ...item,
                  status: 'uploaded' as const,
                  progress: 100,
                  remoteUrl: uploaded.url,
                  errorMessage: null,
                }
              : item
          );
          enqueueDraftSave(formRef.current, updated);
          return updated;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed.';
        setPhotos((prev) =>
          prev.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'error', errorMessage: msg }
              : item
          )
        );
      }
    },
    [enqueueDraftSave]
  );

  const handleAddFiles = useCallback(
    (kind: CarPhotoKind, fileList: FileList) => {
      const incoming = Array.from(fileList).slice(0, 1);
      if (incoming.length === 0) return;

      const file = incoming[0];
      const clientId = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const localPreviewUrl = URL.createObjectURL(file);

      const newItem: WizardPhotoItem = {
        clientId,
        kind,
        status: 'compressing',
        progress: 0,
        localPreviewUrl,
        remoteUrl: null,
        errorMessage: null,
        retryAttempt: 0,
        file,
      };

      setPhotos((prev) => {
        const idx = prev.findIndex((p) => p.kind === kind);
        if (idx >= 0) {
          const old = prev[idx];
          if (old.localPreviewUrl) URL.revokeObjectURL(old.localPreviewUrl);
          const next = [...prev];
          next[idx] = newItem;
          return next;
        }
        return [...prev, newItem];
      });

      void processUpload(clientId, file);
    },
    [processUpload]
  );

  const handleDeletePhoto = useCallback(
    (clientId: string) => {
      setPhotos((prev) => {
        const target = prev.find((p) => p.clientId === clientId);
        if (target?.localPreviewUrl) {
          URL.revokeObjectURL(target.localPreviewUrl);
        }
        const updated = prev.filter((p) => p.clientId !== clientId);
        enqueueDraftSave(formRef.current, updated);
        return updated;
      });
    },
    [enqueueDraftSave]
  );

  const handleRetryPhoto = useCallback(
    (clientId: string) => {
      const target = photosRef.current.find((p) => p.clientId === clientId);
      if (target?.file) {
        void processUpload(clientId, target.file);
      }
    },
    [processUpload]
  );

  const uploadedPhotoCount = photos.filter(
    (p) => p.status === 'uploaded' && p.remoteUrl
  ).length;

  const chips = useMemo(
    () =>
      buildAnswerChips(
        step,
        {
          carId: form.carId,
          regNumber: form.regNumber,
          plateVisibility: form.plateVisibility ?? 'shown',
          publicId: form.publicId ?? null,
          previewPublicId,
          make: form.make,
          model: form.model,
          variant: form.variant,
          bodyType: form.bodyType,
          bodyTypeConfirmed,
          year: form.year,
          fuel: form.fuel,
          transmission: form.transmission,
          ownerCount: form.ownerCount,
          kmDriven: form.kmDriven,
          priceInr: form.priceInr,
          keysCount: form.keysCount,
          serviceHistory: form.serviceHistory,
          serviceHistoryConfirmed,
          accidentFree: form.accidentFree,
          accidentsAnswered,
          pendingWork: form.pendingWork,
          pendingWorkIncludedInPrice: form.pendingWorkIncludedInPrice,
          pendingWorkAnswered,
          locationSameAsDealer: form.locationSameAsDealer !== false,
          locationArea: form.locationArea ?? '',
          locationAddress: form.locationAddress ?? '',
          locationMapUrl: form.locationMapUrl ?? '',
          locationAnswered,
          color: form.color,
          ownerName: form.ownerName ?? '',
          status: form.status,
        },
        uploadedPhotoCount
      ),
    [
      step,
      form,
      previewPublicId,
      bodyTypeConfirmed,
      serviceHistoryConfirmed,
      accidentsAnswered,
      pendingWorkAnswered,
      locationAnswered,
      uploadedPhotoCount,
    ]
  );

  const progressPercent = computeFlowProgressPercent(step);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  function handleBackClick() {
    if (step === 'plate' || step === 'done') {
      router.push('/dealer');
      return;
    }
    if (returnToStep) {
      const target = returnToStep;
      setReturnToStep(null);
      setStep(target);
      return;
    }
    setStep(getPreviousStep(step, form, { rcVerified }));
  }

  async function handleTopBarSaveDraft() {
    if (!isValidIndianRegistrationNumber(form.regNumber)) {
      router.push('/dealer');
      return;
    }
    setSaving(true);
    try {
      await saveChainRef.current;
      const saved = await persistCar(formRef.current, photosRef.current, 'draft');
      if (saved) {
        router.push('/dealer');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishCar() {
    setSaving(true);
    try {
      await saveChainRef.current;
      const saved = await persistCar(formRef.current, photosRef.current, 'active');
      if (saved) {
        setStep('done');
        setReturnToStep(null);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleResetForAnotherCar() {
    for (const p of photosRef.current) {
      if (p.localPreviewUrl) URL.revokeObjectURL(p.localPreviewUrl);
    }
    const empty = createEmptyFormState();
    formRef.current = empty;
    photosRef.current = [];
    saveQueuedRef.current = false;
    setForm(empty);
    setPhotos([]);
    setStep('plate');
    setReturnToStep(null);
    setRcVerified(false);
    setManualNotice(null);
    setDuplicateInfo(null);
    setBodyTypeConfirmed(false);
    setServiceHistoryConfirmed(false);
    setAccidentsAnswered(false);
    setPendingWorkAnswered(false);
    setLocationAnswered(false);
    setDraftIndicator('idle');
    setErrorBanner(null);
    saveChainRef.current = Promise.resolve(null);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/dealer/cars/new');
    }
  }

  const isVerified = isDealerVerified(dealer.verificationStatus);
  const backLabel = step === 'plate' || step === 'done' ? 'Inventory' : 'Back';

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-30 bg-[#0B1120] text-white border-b border-white/10">
        <div className="max-w-[560px] mx-auto h-14 px-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="justify-self-start">
            <button
              type="button"
              onClick={handleBackClick}
              data-testid="focus-back-btn"
              className="min-h-[44px] -ml-2 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-100 hover:bg-white/10 hover:text-white transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
          </div>

          <p className="text-sm sm:text-base font-bold tracking-tight text-white truncate max-w-[170px] sm:max-w-[240px] text-center">
            {dealer.name}
          </p>

          <div className="justify-self-end">
            {step !== 'done' ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleTopBarSaveDraft}
                data-testid="focus-save-draft-btn"
                className="min-h-[44px] -mr-2 px-2.5 inline-flex items-center rounded-lg text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap disabled:opacity-50"
              >
                {draftIndicator === 'saving' ? 'Saving…' : 'Save draft'}
              </button>
            ) : (
              <span aria-hidden="true" />
            )}
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Listing completion progress"
          className="h-1 w-full bg-slate-800"
        >
          <div
            className="h-full bg-white transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {chips.length > 0 && (
        <div
          data-testid="answer-chip-strip"
          className="border-b border-slate-200 bg-white"
        >
          <div className="max-w-[560px] mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto">
            {chips.map((chip) =>
              chip.readOnly ? (
                <span
                  key={chip.id}
                  data-testid={`answer-chip-${chip.id}`}
                  className="min-h-[44px] px-3 inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 select-none"
                >
                  {chip.value}
                </span>
              ) : (
                <button
                  key={chip.id}
                  type="button"
                  data-testid={`answer-chip-${chip.id}`}
                  onClick={() => {
                    if (!returnToStep) {
                      setReturnToStep(step);
                    }
                    setStep(chip.targetStep);
                  }}
                  className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                >
                  <span className="text-slate-500 font-medium">{chip.label}:</span>
                  <span>{chip.value}</span>
                </button>
              )
            )}
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[560px] mx-auto px-4 pt-6 pb-28 sm:pb-12 flex flex-col">
        {!isVerified && (
          <div
            role="status"
            data-testid="drafts-only-verification-notice"
            className={`mb-4 rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              dealer.verificationStatus === 'rejected'
                ? 'border-red-300 bg-red-50'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldAlert
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  dealer.verificationStatus === 'rejected'
                    ? 'text-red-800'
                    : 'text-amber-900'
                }`}
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-xs sm:text-sm min-w-0">
                <p
                  className={`font-semibold ${
                    dealer.verificationStatus === 'rejected'
                      ? 'text-red-950'
                      : 'text-amber-950'
                  }`}
                >
                  {dealer.verificationStatus === 'rejected'
                    ? 'Verification rejected — drafts only'
                    : dealer.verificationStatus === 'needs_changes'
                      ? 'Verification needs changes — drafts only'
                      : dealer.verificationStatus === 'pending'
                        ? 'Verification under review — drafts only'
                        : 'Unverified dealership — drafts only'}
                </p>
                <p
                  className={`leading-relaxed ${
                    dealer.verificationStatus === 'rejected'
                      ? 'text-red-900'
                      : 'text-amber-900'
                  }`}
                >
                  {dealer.verificationStatus === 'rejected' &&
                  dealer.verificationNote
                    ? `Rejection reason: ${dealer.verificationNote} You can save this car as a draft now.`
                    : dealer.verificationStatus === 'needs_changes' &&
                        dealer.verificationNote
                      ? `Review note: ${dealer.verificationNote} You can save this car as a draft now.`
                      : dealer.verificationStatus === 'pending'
                        ? 'You can save drafts now. Live publishing unlocks as soon as your dealership is approved.'
                        : 'You can save car drafts now. Complete verification in Profile to publish cars live.'}
                </p>
              </div>
            </div>
            <Link
              href="/dealer/profile?section=verification"
              data-testid="go-to-verification-btn"
              className="min-h-[40px] px-3.5 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#0B1120] text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            >
              {dealer.verificationStatus === 'rejected'
                ? 'Appeal verification'
                : dealer.verificationStatus === 'pending'
                  ? 'View verification'
                  : 'Verify dealership'}
            </Link>
          </div>
        )}

        {errorBanner && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorBanner}
          </p>
        )}

        {step === 'plate' && (
          <StepPlateLookup
            regNumber={form.regNumber}
            carId={form.carId}
            duplicateInfo={duplicateInfo}
            onDuplicateChange={setDuplicateInfo}
            onPlateChange={(clean) =>
              setForm((prev) => ({ ...prev, regNumber: clean }))
            }
            onRcFound={(normalizedPlate, d: VehicleDetails) => {
              setManualNotice(null);
              setRcVerified(true);
              const nextForm: CarFormDraftState = {
                ...formRef.current,
                regNumber: normalizedPlate,
                make: d.make,
                model: d.model,
                variant: d.variant ?? '',
                bodyType: d.bodyType,
                year: String(d.year),
                fuel: d.fuel,
                transmission: d.transmission ?? '',
                ownerCount: d.ownerCount,
                insuranceValidTill: d.insuranceValidTill ?? '',
                fitnessValidTill: d.fitnessValidTill ?? '',
                pucValidTill: d.pucValidTill ?? '',
                taxValidTill: d.taxValidTill ?? '',
                insuranceCompany: d.insuranceCompany ?? '',
                registeredAt: d.registeredAt ?? '',
                registeredPlace: d.registeredPlace ?? '',
                rtoCode: d.rtoCode ?? '',
                manufacturingMonthYr: d.manufacturingMonthYr ?? '',
                rcStatus: d.rcStatus ?? '',
                rcNorms: d.rcNorms ?? '',
                vehicleClassDesc: d.vehicleClassDesc ?? '',
                seatCapacity: d.seatCapacity ? String(d.seatCapacity) : '',
                hypothecation: d.hypothecation,
                financier: d.financier ?? '',
                rtoNocIssued: d.rtoNocIssued,
                ownerName: d.ownerName ?? '',
                ownerNameMasked: d.ownerNameMasked ?? '',
                color: d.color ?? '',
              };
              formRef.current = nextForm;
              setForm(nextForm);
              enqueueDraftSave(nextForm, photosRef.current);
              setStep('rc_confirm');
            }}
            onFallbackToManual={(normalizedPlate, notice) => {
              setRcVerified(false);
              setManualNotice(notice);
              handlePatchAndAdvance(
                { regNumber: normalizedPlate },
                'plate',
                { rcFound: false }
              );
            }}
          />
        )}

        {step === 'rc_confirm' && (
          <StepRcConfirm
            form={form}
            saving={saving}
            onConfirm={() => {
              setRcVerified(true);
              handlePatchAndAdvance({}, 'rc_confirm');
            }}
            onEditManually={() => {
              setRcVerified(false);
              setManualNotice(null);
              setStep('manual_brand');
            }}
          />
        )}

        {(step === 'manual_brand' ||
          step === 'manual_model' ||
          step === 'manual_body' ||
          step === 'manual_year' ||
          step === 'manual_variant' ||
          step === 'manual_fuel' ||
          step === 'manual_gearbox' ||
          step === 'manual_owner') && (
          <StepManualSpecs
            step={step}
            form={form}
            notice={step === 'manual_brand' ? manualNotice : null}
            onSelectAndAdvance={(patch, stepId, extra) => {
              if (stepId === 'manual_brand') setManualNotice(null);
              handlePatchAndAdvance(patch, stepId, extra);
            }}
          />
        )}

        {(step === 'km' ||
          step === 'price' ||
          step === 'keys' ||
          step === 'service' ||
          step === 'accidents' ||
          step === 'pending_work') && (
          <StepMetricsAndHistory
            step={step}
            form={form}
            accidentsAnswered={accidentsAnswered}
            pendingWorkAnswered={pendingWorkAnswered}
            serviceHistoryConfirmed={serviceHistoryConfirmed}
            onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            onCommitAndAdvance={(patch, stepId, flags) =>
              handlePatchAndAdvance(patch, stepId, flags)
            }
          />
        )}

        {step === 'location' && (
          <StepCarLocation
            dealerArea={dealer.area}
            dealerAddress={dealer.address}
            locationSameAsDealer={form.locationSameAsDealer !== false}
            locationArea={form.locationArea ?? ''}
            locationAddress={form.locationAddress ?? ''}
            locationMapUrl={form.locationMapUrl ?? ''}
            onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            onCommitAndAdvance={(patch, stepId, flags) =>
              handlePatchAndAdvance(patch, stepId, flags)
            }
          />
        )}

        {step === 'photos' && (
          <StepGuidedPhotos
            photos={photos}
            onAddFiles={handleAddFiles}
            onRetryPhoto={handleRetryPhoto}
            onDeletePhoto={handleDeletePhoto}
            onContinue={() => {
              const transition = getNextStepAfter('photos', form, {
                returnToStep,
              });
              setStep(transition.nextStep);
              setReturnToStep(transition.nextReturnToStep);
            }}
          />
        )}

        {(step === 'review' || step === 'done') && (
          <StepReviewAndDone
            mode={step}
            form={form}
            dealer={dealer}
            photos={photos}
            previewPublicId={previewPublicId}
            saving={saving}
            wasPreviouslyActiveShown={wasPreviouslyActiveShown}
            onJumpToEdit={(targetStep) => {
              setReturnToStep('review');
              setStep(targetStep);
            }}
            onTogglePlateVisibility={(next) => {
              const nextForm: CarFormDraftState = {
                ...formRef.current,
                plateVisibility: next,
                showRegNumber: next === 'shown',
              };
              formRef.current = nextForm;
              setForm(nextForm);
              enqueueDraftSave(nextForm, photosRef.current);
            }}
            onPublish={handlePublishCar}
            onSaveDraft={handleTopBarSaveDraft}
            onAddAnotherCar={handleResetForAnotherCar}
          />
        )}
      </main>
    </div>
  );
}
