'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Loader2 } from 'lucide-react';
import {
  formatRegistrationDisplay,
  normalizeRegistrationNumber,
  parseRegistrationNumber,
} from '@/lib/registration';
import { scanPlateFromFile } from '@/lib/plate-scan-client';
import { SCAN_FAILURE_MESSAGE } from '@/lib/plate-scan-utils';
import type { VehicleDetails } from '@/lib/vehicle-provider';

export interface DuplicatePlateInfo {
  regNumber: string;
  isOwnListing: boolean;
  existingCarId: string | null;
}

interface StepPlateLookupProps {
  regNumber: string;
  carId: string | null;
  duplicateInfo: DuplicatePlateInfo | null;
  onDuplicateChange: (info: DuplicatePlateInfo | null) => void;
  onPlateChange: (normalizedPlate: string) => void;
  onRcFound: (normalizedPlate: string, details: VehicleDetails) => void;
  onFallbackToManual: (normalizedPlate: string, notice: string | null) => void;
}

export function StepPlateLookup({
  regNumber,
  carId,
  duplicateInfo,
  onDuplicateChange,
  onPlateChange,
  onRcFound,
  onFallbackToManual,
}: StepPlateLookupProps) {
  const [lookingUp, setLookingUp] = useState(false);
  const [checkingManual, setCheckingManual] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);

  const normalized = normalizeRegistrationNumber(regNumber);
  const parsed = parseRegistrationNumber(normalized);

  function handleChange(raw: string) {
    const clean = normalizeRegistrationNumber(raw).slice(0, 12);
    onPlateChange(clean);
    if (duplicateInfo && duplicateInfo.regNumber !== clean) {
      onDuplicateChange(null);
    }
    setStatusError(null);
    setScanError(null);
  }

  async function runLookup(overrideReg?: string) {
    const target = overrideReg ? parseRegistrationNumber(overrideReg) : parsed;
    if (!target.valid || lookingUp || checkingManual) return;

    setLookingUp(true);
    setStatusError(null);
    setScanError(null);
    onDuplicateChange(null);

    try {
      const res = await fetch('/api/dealer/vehicle-lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          regNumber: target.normalized,
          excludeCarId: carId,
        }),
      });

      const data = (await res.json()) as {
        normalizedReg?: string;
        duplicateActive?: boolean;
        isOwnListing?: boolean;
        existingCarId?: string | null;
        found?: boolean;
        details?: VehicleDetails | null;
        error?: string;
      };

      if (data.duplicateActive) {
        onDuplicateChange({
          regNumber: data.normalizedReg ?? target.normalized,
          isOwnListing: Boolean(data.isOwnListing),
          existingCarId: data.existingCarId ?? null,
        });
        return;
      }

      if (res.ok && data.found && data.details) {
        onRcFound(data.normalizedReg ?? target.normalized, data.details);
        return;
      }

      const fallbackMsg =
        data.error ??
        'RC details were not found for this plate. Fill them in manually below.';
      onFallbackToManual(target.normalized, fallbackMsg);
    } catch {
      onFallbackToManual(
        target.normalized,
        'Could not reach the RC lookup service. Fill the details in manually below.'
      );
    } finally {
      setLookingUp(false);
    }
  }

  async function handleManualFallback() {
    if (!parsed.valid || lookingUp || checkingManual) return;
    setCheckingManual(true);
    setStatusError(null);
    onDuplicateChange(null);

    try {
      const res = await fetch('/api/dealer/vehicle-lookup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          regNumber: parsed.normalized,
          excludeCarId: carId,
          checkDuplicateOnly: true,
        }),
      });

      const data = (await res.json()) as {
        normalizedReg?: string;
        duplicateActive?: boolean;
        isOwnListing?: boolean;
        existingCarId?: string | null;
      };

      if (res.ok && data.duplicateActive) {
        onDuplicateChange({
          regNumber: data.normalizedReg ?? parsed.normalized,
          isOwnListing: Boolean(data.isOwnListing),
          existingCarId: data.existingCarId ?? null,
        });
        return;
      }

      onFallbackToManual(parsed.normalized, null);
    } catch {
      onFallbackToManual(parsed.normalized, null);
    } finally {
      setCheckingManual(false);
    }
  }

  async function handleScanPlateFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanning(true);
    setScanError(null);
    setStatusError(null);

    try {
      const scannedPlate = await scanPlateFromFile(file);
      handleChange(scannedPlate);
    } catch {
      setScanError(SCAN_FAILURE_MESSAGE);
    } finally {
      setScanning(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void runLookup();
      }}
      className="flex-1 flex flex-col justify-between gap-6"
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950 [text-wrap:balance]">
            What&apos;s the registration number?
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            We&apos;ll fetch the car&apos;s details from its RC, so you only
            answer what we can&apos;t know.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="add-car-plate-input"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Registration number
          </label>

          <div className="flex items-stretch rounded-xl border border-slate-300 bg-white shadow-xs overflow-hidden focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
            <div
              aria-hidden="true"
              className="w-12 sm:w-14 bg-[#0B1120] text-white flex flex-col items-center justify-center shrink-0 select-none border-r border-slate-200"
            >
              <span className="h-2.5 w-2.5 rounded-full border border-sky-300/80 mb-1" />
              <span className="font-mono text-[11px] font-bold tracking-widest">
                IND
              </span>
            </div>

            <input
              id="add-car-plate-input"
              data-testid="add-car-plate-input"
              type="text"
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={14}
              placeholder="MH12AB1234"
              value={normalized}
              onChange={(e) => handleChange(e.target.value)}
              className="min-h-[60px] flex-1 min-w-0 bg-transparent px-4 font-mono text-2xl sm:text-3xl font-bold tracking-wider uppercase text-slate-950 placeholder:text-slate-300 focus:outline-none"
            />
          </div>

          <div className="min-h-[22px] text-sm" aria-live="polite">
            {scanError ? (
              <p
                role="status"
                data-testid="plate-scan-error"
                className="font-medium text-red-700"
              >
                {scanError}
              </p>
            ) : parsed.valid ? (
              <p
                data-testid="plate-valid-status"
                className="font-medium text-emerald-700"
              >
                Valid plate ·{' '}
                <span className="font-mono">
                  {formatRegistrationDisplay(parsed.normalized)}
                </span>
              </p>
            ) : normalized.length > 0 ? (
              <p className="text-slate-600">
                Enter e.g. <span className="font-mono">MH12AB1234</span> or{' '}
                <span className="font-mono">22BH1234AA</span>
              </p>
            ) : (
              <p className="text-slate-500">
                Supports standard Indian plates and BH-series plates.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={scanning || lookingUp}
            aria-busy={scanning}
            onClick={() => scanInputRef.current?.click()}
            data-testid="scan-plate-btn"
            className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 disabled:opacity-50"
          >
            {scanning ? (
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {scanning ? 'Reading plate…' : 'Scan the plate with camera'}
            </span>
          </button>

          <input
            ref={scanInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleScanPlateFile}
            className="sr-only"
            aria-label="Scan the plate with camera"
          />

          <div className="text-center">
            <button
              type="button"
              disabled={!parsed.valid || lookingUp || checkingManual}
              onClick={() => void handleManualFallback()}
              data-testid="manual-fallback-link"
              className="min-h-[44px] px-3 inline-flex items-center justify-center text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-950 disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-lg"
            >
              {checkingManual
                ? 'Checking plate…'
                : 'Fetch failed? Fill the details in myself'}
            </button>
          </div>
        </div>

        {statusError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {statusError}
          </p>
        )}

        {duplicateInfo && (
          <div
            role="alert"
            data-testid="duplicate-plate-alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2"
          >
            <p className="text-sm font-semibold text-red-900">
              A live listing with plate{' '}
              <span className="font-mono">
                {formatRegistrationDisplay(duplicateInfo.regNumber)}
              </span>{' '}
              already exists.
            </p>
            <p className="text-sm text-red-800">
              You cannot create a second live listing for the same registration
              number.
            </p>
            {duplicateInfo.isOwnListing && duplicateInfo.existingCarId && (
              <Link
                href={`/dealer/cars/${duplicateInfo.existingCarId}/edit`}
                className="min-h-[44px] inline-flex items-center text-sm font-semibold text-red-900 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900 rounded-sm"
              >
                Open your existing listing →
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="max-w-[560px] mx-auto">
          <button
            type="submit"
            disabled={!parsed.valid || lookingUp || checkingManual}
            data-testid="fetch-details-btn"
            className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            {lookingUp ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>Fetching details…</span>
              </>
            ) : (
              <span>Fetch details</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
