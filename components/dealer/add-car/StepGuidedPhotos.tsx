'use client';

import { useRef, useState } from 'react';
import { Camera, Check, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { PHOTO_ANGLE_STEPS } from '@/lib/add-car-flow';
import type { CarPhotoKind } from '@/lib/car-validation';
import type { WizardPhotoItem } from '../car-form/types';

interface StepGuidedPhotosProps {
  photos: WizardPhotoItem[];
  onAddFiles: (kind: CarPhotoKind, files: FileList) => void;
  onRetryPhoto: (clientId: string) => void;
  onDeletePhoto: (clientId: string) => void;
  onContinue: () => void;
}

export function StepGuidedPhotos({
  photos,
  onAddFiles,
  onRetryPhoto,
  onDeletePhoto,
  onContinue,
}: StepGuidedPhotosProps) {
  const firstEmptyIndex = PHOTO_ANGLE_STEPS.findIndex(
    (slot) => !photos.some((p) => p.kind === slot.kind)
  );
  const [angleIndex, setAngleIndex] = useState(
    firstEmptyIndex >= 0 ? firstEmptyIndex : 0
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const captureKindRef = useRef<CarPhotoKind>(
    PHOTO_ANGLE_STEPS[firstEmptyIndex >= 0 ? firstEmptyIndex : 0].kind
  );

  const activeAngle = PHOTO_ANGLE_STEPS[angleIndex] ?? PHOTO_ANGLE_STEPS[0];
  const activePhoto = photos.find((p) => p.kind === activeAngle.kind) ?? null;

  const uploadedCount = photos.filter(
    (p) => p.status === 'uploaded' && p.remoteUrl
  ).length;
  const inProgressCount = photos.filter(
    (p) =>
      p.status === 'compressing' ||
      p.status === 'uploading' ||
      p.status === 'retrying'
  ).length;

  function openPicker(kind: CarPhotoKind) {
    captureKindRef.current = kind;
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const capturedKind = captureKindRef.current;
      onAddFiles(capturedKind, e.target.files);
      const currentIdx = PHOTO_ANGLE_STEPS.findIndex(
        (s) => s.kind === capturedKind
      );
      if (currentIdx >= 0 && currentIdx < PHOTO_ANGLE_STEPS.length - 1) {
        setAngleIndex(currentIdx + 1);
      }
    }
    e.target.value = '';
  }

  return (
    <div className="flex-1 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Add car photos
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            One photo is enough to publish. You can add more later.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          data-testid="guided-photo-file-input"
          className="sr-only"
          aria-label={`Upload photo for ${activeAngle.title}`}
        />

        <div
          data-testid="active-photo-angle-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Angle {angleIndex + 1} of {PHOTO_ANGLE_STEPS.length}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-950">
                {activeAngle.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {activeAngle.instruction}
              </p>
            </div>
            {activePhoto?.status === 'uploaded' && (
              <span className="h-7 w-7 rounded-full bg-emerald-100 text-emerald-700 inline-flex items-center justify-center shrink-0">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openPicker(activeAngle.kind)}
              data-testid="take-photo-btn"
              className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-slate-50 active:scale-[0.99] transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{activePhoto ? 'Retake photo' : 'Take photo'}</span>
            </button>

            {angleIndex < PHOTO_ANGLE_STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => setAngleIndex((i) => Math.min(7, i + 1))}
                className="min-h-[48px] px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                Next angle
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PHOTO_ANGLE_STEPS.map((slot, idx) => {
            const photo = photos.find((p) => p.kind === slot.kind) ?? null;
            const previewSrc =
              photo?.localPreviewUrl ?? photo?.remoteUrl ?? null;
            const isSelected = idx === angleIndex;

            return (
              <div key={slot.kind} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAngleIndex(idx);
                    if (!photo) {
                      openPicker(slot.kind);
                    }
                  }}
                  aria-label={`${slot.shortLabel} photo`}
                  className={`relative aspect-square w-full min-h-[68px] rounded-xl border overflow-hidden text-left transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                    isSelected
                      ? 'border-slate-950 ring-2 ring-slate-950/15'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  {previewSrc ? (
                    <>
                      <img
                        src={previewSrc}
                        alt={slot.shortLabel}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                      <div className="relative z-10 h-full p-1.5 flex flex-col justify-between">
                        <span className="self-end h-5 w-5 rounded-full bg-white/95 text-emerald-700 inline-flex items-center justify-center">
                          {photo?.status === 'uploaded' ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : photo?.status === 'error' ? (
                            <RotateCcw
                              className="h-3 w-3 text-red-700"
                              aria-hidden="true"
                            />
                          ) : (
                            <Loader2
                              className="h-3 w-3 animate-spin motion-reduce:animate-none text-slate-700"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="text-[11px] font-semibold text-white leading-tight truncate">
                          {slot.shortLabel}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="h-full p-1.5 flex flex-col items-center justify-center gap-1 text-center">
                      <Camera
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium text-slate-700 leading-tight">
                        {slot.shortLabel}
                      </span>
                    </div>
                  )}
                </button>

                {photo && photo.status === 'error' && (
                  <button
                    type="button"
                    onClick={() => onRetryPhoto(photo.clientId)}
                    aria-label={`Retry ${slot.shortLabel} upload`}
                    className="mt-1 min-h-[32px] w-full rounded-lg border border-red-200 bg-red-50 text-[11px] font-semibold text-red-800"
                  >
                    Retry
                  </button>
                )}

                {photo && photo.status === 'uploaded' && (
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(photo.clientId)}
                    aria-label={`Remove ${slot.shortLabel} photo`}
                    className="mt-1 min-h-[32px] w-full inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="max-w-[560px] mx-auto">
          <button
            type="button"
            disabled={uploadedCount < 1 || inProgressCount > 0}
            onClick={onContinue}
            data-testid="photos-continue-btn"
            className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            {inProgressCount > 0 ? 'Uploading photo…' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
