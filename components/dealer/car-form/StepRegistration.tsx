'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Eye, EyeOff, Loader2, Lock, Search } from 'lucide-react';
import {
  formatRegistrationDisplay,
  maskRegistrationNumber,
  normalizeRegistrationNumber,
  parseRegistrationNumber,
} from '@/lib/registration';
import {
  CAR_BODY_TYPES,
  FUEL_OPTIONS,
  type CarBodyType,
} from '@/lib/car-validation';
import { findBrandByName } from '@/lib/car-catalog';
import { scanPlateFromFile } from '@/lib/plate-scan-client';
import { SCAN_FAILURE_MESSAGE } from '@/lib/plate-scan-utils';
import type { VehicleDetails } from '@/lib/vehicle-provider';
import {
  ManualCarSelector,
  type ManualPickerStage,
} from './ManualCarSelector';
import type { CarFormDraftState } from './types';

const OWNER_COUNTS = [
  { value: 1, label: '1st' },
  { value: 2, label: '2nd' },
  { value: 3, label: '3rd' },
  { value: 4, label: '4+' },
] as const;

interface StepRegistrationProps {
  form: CarFormDraftState;
  mode: 'create' | 'edit';
  duplicateInfo: {
    regNumber: string;
    isOwnListing: boolean;
    existingCarId: string | null;
  } | null;
  onDuplicateChange: (
    info: {
      regNumber: string;
      isOwnListing: boolean;
      existingCarId: string | null;
    } | null
  ) => void;
  onChange: (patch: Partial<CarFormDraftState>) => void;
  onNext: () => void;
}

export function StepRegistration({
  form,
  mode,
  duplicateInfo,
  onDuplicateChange,
  onChange,
  onNext,
}: StepRegistrationProps) {
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<
    'idle' | 'found' | 'not_found' | 'error'
  >(mode === 'edit' ? 'found' : 'idle');
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [specMode, setSpecMode] = useState<
    'hidden' | 'manual_wizard' | 'review_form'
  >(mode === 'edit' || Boolean(form.make) ? 'review_form' : 'hidden');
  const [manualInitialStage, setManualInitialStage] =
    useState<ManualPickerStage>('brand');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);

  const upperReg = normalizeRegistrationNumber(form.regNumber);
  const regSuffix = upperReg.startsWith('MH') ? upperReg.slice(2) : upperReg;
  const effectiveReg = upperReg.startsWith('MH')
    ? upperReg
    : `MH${upperReg}`;
  const parsedReg = parseRegistrationNumber(effectiveReg);
  const matchedBrand = findBrandByName(form.make);

  function handleRegChange(raw: string) {
    const cleaned = normalizeRegistrationNumber(raw);
    const suffix = cleaned.replace(/^MH(?=\d)/, '').slice(0, 10);
    const normalized = `MH${suffix}`;
    onChange({ regNumber: normalized });
    if (duplicateInfo && duplicateInfo.regNumber !== normalized) {
      onDuplicateChange(null);
    }
    setScanError(null);
  }

  async function handleFetchDetails(overrideReg?: string) {
    const targetParsed = overrideReg
      ? parseRegistrationNumber(overrideReg)
      : parsedReg;
    if (!targetParsed.valid || lookingUp) return;

    setLookingUp(true);
    setLookupMessage(null);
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
          regNumber: targetParsed.normalized,
          excludeCarId: form.carId,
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

      if (!res.ok) {
        setLookupStatus('error');
        setLookupMessage(
          data.error ??
            'Could not reach vehicle lookup. Select the brand, year, model, variant, and color below.'
        );
        setManualInitialStage('brand');
        setSpecMode('manual_wizard');
        return;
      }

      if (data.duplicateActive) {
        onDuplicateChange({
          regNumber: data.normalizedReg ?? targetParsed.normalized,
          isOwnListing: Boolean(data.isOwnListing),
          existingCarId: data.existingCarId ?? null,
        });
        setLookupStatus('idle');
        return;
      }

      if (data.found && data.details) {
        const d = data.details;
        onChange({
          regNumber: data.normalizedReg ?? targetParsed.normalized,
          make: d.make,
          model: d.model,
          variant: d.variant ?? '',
          bodyType: d.bodyType,
          year: String(d.year),
          fuel: d.fuel,
          transmission: d.transmission ?? form.transmission,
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
          ownerNameMasked: d.ownerNameMasked ?? '',
          color: d.color ?? '',
        });
        setLookupStatus('found');
        setLookupMessage(
          'Vehicle details fetched from RC database and autofilled. Review below or continue.'
        );
        setSpecMode('review_form');
      } else {
        setLookupStatus('not_found');
        setLookupMessage(
          'No record found for this plate. Continue manually by picking the brand, year, model, variant, and color.'
        );
        setManualInitialStage('brand');
        setSpecMode('manual_wizard');
      }
    } catch {
      setLookupStatus('error');
      setLookupMessage(
        'Connection failed during lookup. Select the brand, year, model, variant, and color below.'
      );
      setManualInitialStage('brand');
      setSpecMode('manual_wizard');
    } finally {
      setLookingUp(false);
    }
  }

  async function handleScanPlateFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanning(true);
    setScanError(null);

    try {
      const scannedPlate = await scanPlateFromFile(file);
      if (!scannedPlate.startsWith('MH')) {
        setScanError(SCAN_FAILURE_MESSAGE);
        return;
      }
      handleRegChange(scannedPlate);
    } catch {
      setScanError(SCAN_FAILURE_MESSAGE);
    } finally {
      setScanning(false);
    }
  }

  const canProceed =
    parsedReg.valid &&
    !duplicateInfo &&
    Boolean(form.make.trim()) &&
    Boolean(form.model.trim()) &&
    Boolean(form.year.trim()) &&
    Boolean(form.fuel.trim());

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor="car-reg-number"
            className="block text-sm font-semibold text-slate-900"
          >
            Registration number
          </label>
          {specMode === 'hidden' && !duplicateInfo && (
            <button
              type="button"
              onClick={() => {
                setManualInitialStage('brand');
                setSpecMode('manual_wizard');
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-950 underline underline-offset-4 whitespace-nowrap"
            >
              Skip lookup &amp; enter manually
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-col sm:flex-row items-stretch gap-2.5">
          <div className="flex-1 min-w-0 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10">
            <span
              data-testid="reg-mh-prefix"
              className="h-12 sm:h-13 px-3.5 inline-flex items-center justify-center border-r border-slate-200 bg-slate-100 font-mono text-lg sm:text-xl font-bold tracking-wider text-slate-700 select-none rounded-l-xl shrink-0"
            >
              MH
            </span>
            <input
              id="car-reg-number"
              name="regNumber"
              type="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              placeholder="12AB1234"
              value={regSuffix}
              onChange={(e) => handleRegChange(e.target.value)}
              className="h-12 sm:h-13 flex-1 min-w-0 bg-transparent px-3.5 font-mono text-lg sm:text-xl font-semibold tracking-wider uppercase text-slate-950 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex items-stretch gap-2 shrink-0">
            <button
              type="button"
              disabled={!parsedReg.valid || lookingUp}
              onClick={() => void handleFetchDetails()}
              className="h-12 sm:h-13 flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm sm:text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{lookingUp ? 'Fetching…' : 'Fetch details'}</span>
            </button>

            <button
              type="button"
              disabled={scanning}
              aria-busy={scanning}
              onClick={() => scanInputRef.current?.click()}
              className="h-12 sm:h-13 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition whitespace-nowrap disabled:opacity-50"
            >
              {scanning ? (
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{scanning ? 'Reading…' : 'Scan plate'}</span>
            </button>
          </div>

          <input
            ref={scanInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleScanPlateFile}
            className="sr-only"
            aria-label="Scan number plate using camera"
          />
        </div>

        <div className="mt-2 min-h-[20px] text-xs" aria-live="polite">
          {scanError ? (
            <span
              role="status"
              data-testid="plate-scan-error"
              className="font-medium text-red-700"
            >
              {scanError}
            </span>
          ) : regSuffix.length === 0 ? (
            <span className="text-slate-500">
              State prefix MH is fixed — enter the rest of the plate (e.g. 12AB1234)
            </span>
          ) : parsedReg.valid ? (
            <span className="text-emerald-700 font-medium">
              Valid Maharashtra plate ·{' '}
              <span className="font-mono">
                {formatRegistrationDisplay(parsedReg.normalized)}
              </span>
            </span>
          ) : (
            <span className="text-red-700">
              Enter a valid Maharashtra plate after MH (e.g. 12AB1234)
            </span>
          )}
        </div>

        <div
          data-testid="rc-visibility-card"
          className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                RC plate visibility for buyers
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Choose whether buyers see the full plate number or a masked RC.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="rc-visibility-show-btn"
              aria-pressed={form.showRegNumber}
              onClick={() => onChange({ showRegNumber: true })}
              className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 text-left transition-colors flex items-start gap-2.5 ${
                form.showRegNumber
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Eye className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight">
                  Show RC plate
                </span>
                <span
                  className={`block mt-0.5 text-xs font-mono ${
                    form.showRegNumber ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {parsedReg.valid
                    ? formatRegistrationDisplay(parsedReg.normalized)
                    : 'MH 12 AB 1234'}
                </span>
              </span>
            </button>

            <button
              type="button"
              data-testid="rc-visibility-hide-btn"
              aria-pressed={!form.showRegNumber}
              onClick={() => onChange({ showRegNumber: false })}
              className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 text-left transition-colors flex items-start gap-2.5 ${
                !form.showRegNumber
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <EyeOff className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight">
                  Keep RC private
                </span>
                <span
                  className={`block mt-0.5 text-xs font-mono ${
                    !form.showRegNumber ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {parsedReg.valid
                    ? maskRegistrationNumber(parsedReg.normalized)
                    : 'MH 12 •• ••••'}
                </span>
              </span>
            </button>
          </div>

          <div
            data-testid="rc-url-preview"
            className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
          >
            <Lock
              className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500"
              aria-hidden="true"
            />
            {form.publicSlug ? (
              <p className="leading-relaxed">
                Permanent link:{' '}
                <span className="font-mono font-semibold text-slate-900">
                  /{form.publicSlug}
                </span>
                . Your share link stays the same even if you change plate
                visibility later.
              </p>
            ) : form.showRegNumber ? (
              <p className="leading-relaxed">
                Share link will be{' '}
                <span className="font-mono font-semibold text-slate-900">
                  /{parsedReg.valid ? parsedReg.normalized : 'MH12AB1234'}
                </span>{' '}
                and will stay locked to this URL once created.
              </p>
            ) : (
              <p className="leading-relaxed">
                A private share link like{' '}
                <span className="font-mono font-semibold text-slate-900">
                  /car-8f3k2p9m
                </span>{' '}
                will be created without your RC number and will stay the same
                even if you show the plate later.
              </p>
            )}
          </div>
        </div>
      </div>

      {duplicateInfo && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2.5"
        >
          <p className="text-sm font-semibold text-red-900">
            Active listing already exists for{' '}
            <span className="font-mono">
              {formatRegistrationDisplay(duplicateInfo.regNumber)}
            </span>
          </p>
          <p className="text-sm text-red-800">
            Duplicate active listings are blocked to keep Pune inventory clean.
          </p>
          {duplicateInfo.isOwnListing && duplicateInfo.existingCarId && (
            <Link
              href={`/dealer/cars/${duplicateInfo.existingCarId}/edit`}
              className="min-h-[44px] inline-flex items-center font-semibold text-sm text-red-900 underline underline-offset-4"
            >
              Open existing listing to edit →
            </Link>
          )}
        </div>
      )}

      {lookupMessage && !duplicateInfo && (
        <p
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-sm ${
            lookupStatus === 'found'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
        >
          {lookupMessage}
        </p>
      )}

      {specMode === 'manual_wizard' && !duplicateInfo && (
        <ManualCarSelector
          form={form}
          initialStage={manualInitialStage}
          onChange={onChange}
          onComplete={() => setSpecMode('review_form')}
        />
      )}

      {specMode === 'review_form' && !duplicateInfo && (
        <div
          data-testid="key-facts-review-form"
          className="space-y-5 border-t border-slate-200 pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {matchedBrand && (
                <span
                  aria-hidden="true"
                  className={`h-8 w-8 rounded-lg ${matchedBrand.bgClass} ${matchedBrand.textClass} text-[10px] font-bold inline-flex items-center justify-center shrink-0`}
                >
                  {matchedBrand.monogram}
                </span>
              )}
              <div>
                <h2 className="text-sm font-bold text-slate-950">Key facts</h2>
                <p className="text-xs text-slate-500">
                  Review or edit details before setting price
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setManualInitialStage('brand');
                setSpecMode('manual_wizard');
              }}
              data-testid="reopen-manual-picker-btn"
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition-colors"
            >
              Change brand / model
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="car-make"
                className="block text-sm font-medium text-slate-900"
              >
                Make
              </label>
              <input
                id="car-make"
                type="text"
                placeholder="Hyundai"
                value={form.make}
                onChange={(e) => onChange({ make: e.target.value })}
                required
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>

            <div>
              <label
                htmlFor="car-model"
                className="block text-sm font-medium text-slate-900"
              >
                Model
              </label>
              <input
                id="car-model"
                type="text"
                placeholder="Creta"
                value={form.model}
                onChange={(e) => onChange({ model: e.target.value })}
                required
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="car-variant"
                className="block text-sm font-medium text-slate-900"
              >
                Variant (optional)
              </label>
              <input
                id="car-variant"
                type="text"
                placeholder="SX 1.5 Petrol"
                value={form.variant}
                onChange={(e) => onChange({ variant: e.target.value })}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>

            <div>
              <label
                htmlFor="car-year"
                className="block text-sm font-medium text-slate-900"
              >
                Year
              </label>
              <input
                id="car-year"
                type="number"
                inputMode="numeric"
                min={1990}
                max={new Date().getFullYear() + 1}
                placeholder="2021"
                value={form.year}
                onChange={(e) => onChange({ year: e.target.value })}
                required
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-900">
              Body type
            </span>
            <div className="mt-1.5 grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CAR_BODY_TYPES.map((item) => {
                const selected = form.bodyType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onChange({ bodyType: item.value as CarBodyType })
                    }
                    className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-900">
              Fuel
            </span>
            <div className="mt-1.5 grid grid-cols-3 sm:grid-cols-5 gap-2">
              {FUEL_OPTIONS.map((fuel) => {
                const selected = form.fuel.toLowerCase() === fuel.toLowerCase();
                return (
                  <button
                    key={fuel}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ fuel })}
                    className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {fuel}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-900">
              Ownership
            </span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {OWNER_COUNTS.map((opt) => {
                const selected = form.ownerCount === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ ownerCount: opt.value })}
                    className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                      selected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="car-color"
                className="block text-sm font-medium text-slate-900"
              >
                Color
              </label>
              <input
                id="car-color"
                type="text"
                placeholder="Polar White"
                value={form.color}
                onChange={(e) => onChange({ color: e.target.value })}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>

            <div>
              <label
                htmlFor="car-insurance"
                className="block text-sm font-medium text-slate-900"
              >
                Insurance valid till
              </label>
              <input
                id="car-insurance"
                type="date"
                value={form.insuranceValidTill}
                onChange={(e) =>
                  onChange({ insuranceValidTill: e.target.value })
                }
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>

            <div>
              <label
                htmlFor="car-fitness"
                className="block text-sm font-medium text-slate-900"
              >
                Fitness valid till
              </label>
              <input
                id="car-fitness"
                type="date"
                value={form.fitnessValidTill}
                onChange={(e) => onChange({ fitnessValidTill: e.target.value })}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>
          </div>

          {form.ownerNameMasked && (
            <div
              data-testid="dealer-only-masked-owner"
              className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700"
            >
              <Lock
                className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  RC owner (masked):{' '}
                  <span className="font-mono">{form.ownerNameMasked}</span>
                </p>
                <p className="mt-0.5 text-slate-600">
                  Kept private in your dealer record for RC verification only.
                  Never shown to buyers.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                RC &amp; compliance details
              </h3>
              <p className="text-xs text-slate-500">
                Autofilled from RC lookup when available and shown as primary vehicle facts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="car-rto-code"
                  className="block text-xs font-medium text-slate-700"
                >
                  RTO code
                </label>
                <input
                  id="car-rto-code"
                  type="text"
                  placeholder="MH-12"
                  value={form.rtoCode}
                  onChange={(e) => onChange({ rtoCode: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-registered-place"
                  className="block text-xs font-medium text-slate-700"
                >
                  Registered place
                </label>
                <input
                  id="car-registered-place"
                  type="text"
                  placeholder="Pune, Maharashtra"
                  value={form.registeredPlace}
                  onChange={(e) => onChange({ registeredPlace: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-insurance-company"
                  className="block text-xs font-medium text-slate-700"
                >
                  Insurance company
                </label>
                <input
                  id="car-insurance-company"
                  type="text"
                  placeholder="SBI General"
                  value={form.insuranceCompany}
                  onChange={(e) => onChange({ insuranceCompany: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-puc-valid"
                  className="block text-xs font-medium text-slate-700"
                >
                  PUC valid till
                </label>
                <input
                  id="car-puc-valid"
                  type="date"
                  value={form.pucValidTill}
                  onChange={(e) => onChange({ pucValidTill: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-tax-valid"
                  className="block text-xs font-medium text-slate-700"
                >
                  Road tax valid till
                </label>
                <input
                  id="car-tax-valid"
                  type="date"
                  value={form.taxValidTill}
                  onChange={(e) => onChange({ taxValidTill: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-mfg-month-yr"
                  className="block text-xs font-medium text-slate-700"
                >
                  Mfg month / year
                </label>
                <input
                  id="car-mfg-month-yr"
                  type="text"
                  placeholder="08/2016"
                  value={form.manufacturingMonthYr}
                  onChange={(e) =>
                    onChange({ manufacturingMonthYr: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-registered-at"
                  className="block text-xs font-medium text-slate-700"
                >
                  Registration date
                </label>
                <input
                  id="car-registered-at"
                  type="date"
                  value={form.registeredAt}
                  onChange={(e) => onChange({ registeredAt: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-seat-cap"
                  className="block text-xs font-medium text-slate-700"
                >
                  Seating capacity
                </label>
                <input
                  id="car-seat-cap"
                  type="number"
                  min={1}
                  max={20}
                  placeholder="5"
                  value={form.seatCapacity}
                  onChange={(e) => onChange({ seatCapacity: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>

              <div>
                <label
                  htmlFor="car-financier"
                  className="block text-xs font-medium text-slate-700"
                >
                  Financier / hypothecation
                </label>
                <input
                  id="car-financier"
                  type="text"
                  placeholder="On cash / HDFC Bank"
                  value={form.financier}
                  onChange={(e) => onChange({ financier: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canProceed}
            onClick={onNext}
            className="h-12 w-full rounded-xl bg-slate-950 text-white text-base font-semibold hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50"
          >
            Next: Price & details
          </button>
        </div>
      )}
    </div>
  );
}
