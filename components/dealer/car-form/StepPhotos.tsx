'use client';

import { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  GUIDED_PHOTO_KINDS,
  type CarPhotoKind,
} from '@/lib/car-validation';
import type { WizardPhotoItem } from './types';

interface StepPhotosProps {
  photos: WizardPhotoItem[];
  onAddFiles: (kind: CarPhotoKind, files: FileList) => void;
  onRetryPhoto: (clientId: string) => void;
  onMovePhoto: (fromIndex: number, toIndex: number) => void;
  onDeletePhoto: (clientId: string) => void;
  onBack: () => void;
  onNext: () => void;
}

const KIND_LABELS: Record<CarPhotoKind, string> = {
  front: 'Front',
  rear: 'Rear',
  left: 'Left side',
  right: 'Right side',
  interior: 'Interior',
  dashboard: 'Dashboard',
  odometer: 'Odometer',
  engine: 'Engine bay',
  extra: 'Extra',
};

export function StepPhotos({
  photos,
  onAddFiles,
  onRetryPhoto,
  onMovePhoto,
  onDeletePhoto,
  onBack,
  onNext,
}: StepPhotosProps) {
  const activeKindRef = useRef<CarPhotoKind>('front');
  const fileInputRef = useRef<HTMLInputElement>(null);

  function triggerCapture(kind: CarPhotoKind) {
    activeKindRef.current = kind;
    if (fileInputRef.current) {
      fileInputRef.current.multiple = kind === 'extra';
      fileInputRef.current.click();
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(activeKindRef.current, e.target.files);
    }
    e.target.value = '';
  }

  const uploadedCount = photos.filter((p) => p.status === 'uploaded').length;
  const inProgressCount = photos.filter(
    (p) =>
      p.status === 'compressing' ||
      p.status === 'uploading' ||
      p.status === 'retrying'
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-950">
          Guided photo checklist
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Tap any angle to use your camera or gallery. Photos compress
          automatically and upload in the background.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose car photo"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {GUIDED_PHOTO_KINDS.map((slot) => {
          const existing = photos.find((p) => p.kind === slot.kind);
          const previewSrc =
            existing?.localPreviewUrl ?? existing?.remoteUrl ?? null;

          return (
            <button
              key={slot.kind}
              type="button"
              onClick={() => triggerCapture(slot.kind)}
              className="relative min-h-[104px] rounded-xl border border-slate-300 bg-white overflow-hidden text-left hover:border-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 transition"
            >
              {previewSrc ? (
                <>
                  <img
                    src={previewSrc}
                    alt={slot.label}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <div className="relative z-10 h-full p-2.5 flex flex-col justify-between">
                    <span className="self-end h-6 w-6 rounded-full bg-white/95 text-emerald-700 inline-flex items-center justify-center">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {slot.label}
                    </span>
                  </div>
                </>
              ) : (
                <div className="h-full p-3 flex flex-col items-center justify-center gap-1.5 text-center">
                  <Camera
                    className="h-5 w-5 text-slate-500"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-slate-900">
                    {slot.label}
                  </span>
                </div>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => triggerCapture('extra')}
          className="min-h-[104px] rounded-xl border border-dashed border-slate-400 bg-slate-50 p-3 flex flex-col items-center justify-center gap-1.5 text-center hover:border-slate-950 hover:bg-white transition col-span-2 sm:col-span-4"
        >
          <Plus className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-900">
            Add extra photos
          </span>
        </button>
      </div>

      {photos.length > 0 && (
        <div className="space-y-3 border-t border-slate-200 pt-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-950">
              Photo order ({uploadedCount} uploaded
              {inProgressCount > 0 ? ` · ${inProgressCount} uploading` : ''})
            </h3>
            <span className="text-xs text-slate-600">
              First photo is the cover
            </span>
          </div>

          <ul
            data-testid="uploaded-photo-list"
            className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
            {photos.map((photo, index) => {
              const previewSrc = photo.localPreviewUrl ?? photo.remoteUrl;
              const isCover = index === 0;

              return (
                <li
                  key={photo.clientId}
                  className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-20 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                      {previewSrc && (
                        <img
                          src={previewSrc}
                          alt={`${KIND_LABELS[photo.kind]} photo`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-950 whitespace-nowrap">
                        <span>{KIND_LABELS[photo.kind]}</span>
                        {isCover && (
                          <>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-xs font-semibold text-blue-700">
                              Cover
                            </span>
                          </>
                        )}
                      </div>

                      <div className="mt-1 text-xs">
                        {photo.status === 'compressing' && (
                          <span className="text-slate-600">Compressing…</span>
                        )}
                        {photo.status === 'uploading' && (
                          <div className="space-y-1">
                            <span className="text-slate-700 tabular-nums">
                              Uploading {photo.progress}%
                            </span>
                            <div className="h-1.5 w-full max-w-[160px] rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full bg-slate-950 transition-all"
                                style={{ width: `${photo.progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                        {photo.status === 'retrying' && (
                          <span className="text-amber-700">
                            Weak connection — retrying ({photo.retryAttempt}/3)…
                          </span>
                        )}
                        {photo.status === 'uploaded' && (
                          <span className="text-emerald-700">Ready</span>
                        )}
                        {photo.status === 'error' && (
                          <span className="text-red-700">
                            {photo.errorMessage ?? 'Upload failed'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    {photo.status === 'error' && (
                      <button
                        type="button"
                        onClick={() => onRetryPhoto(photo.clientId)}
                        aria-label={`Retry uploading ${KIND_LABELS[photo.kind]} photo`}
                        className="h-11 px-3 inline-flex items-center gap-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMovePhoto(index, index - 1)}
                      aria-label={`Move ${KIND_LABELS[photo.kind]} photo earlier`}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={index === photos.length - 1}
                      onClick={() => onMovePhoto(index, index + 1)}
                      aria-label={`Move ${KIND_LABELS[photo.kind]} photo later`}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-35"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeletePhoto(photo.clientId)}
                      aria-label={`Delete ${KIND_LABELS[photo.kind]} photo`}
                      className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="h-12 rounded-xl border border-slate-300 bg-white text-base font-semibold text-slate-900 hover:bg-slate-50"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="h-12 rounded-xl bg-slate-950 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition"
        >
          Next: Review
        </button>
      </div>
    </div>
  );
}
