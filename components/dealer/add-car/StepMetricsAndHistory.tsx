'use client';

import { useState } from 'react';
import {
  formatIndianDigits,
  sanitizeNumericString,
  type AddCarStepId,
} from '@/lib/add-car-flow';
import { formatPriceInr } from '@/lib/currency';
import type { ServiceHistory } from '@/lib/car-validation';
import type { CarFormDraftState } from '../car-form/types';

interface StepMetricsAndHistoryProps {
  step: 'km' | 'price' | 'keys' | 'service' | 'accidents' | 'pending_work';
  form: CarFormDraftState;
  accidentsAnswered: boolean;
  pendingWorkAnswered: boolean;
  serviceHistoryConfirmed: boolean;
  onPatch: (patch: Partial<CarFormDraftState>) => void;
  onCommitAndAdvance: (
    patch: Partial<CarFormDraftState>,
    stepId: AddCarStepId,
    flags?: {
      accidentsAnswered?: boolean;
      pendingWorkAnswered?: boolean;
      serviceHistoryConfirmed?: boolean;
    }
  ) => void;
}

export function StepMetricsAndHistory({
  step,
  form,
  accidentsAnswered,
  pendingWorkAnswered,
  serviceHistoryConfirmed,
  onPatch,
  onCommitAndAdvance,
}: StepMetricsAndHistoryProps) {
  const [showPendingDetails, setShowPendingDetails] = useState(
    Boolean(form.pendingWork.trim())
  );

  if (step === 'km') {
    const validKm =
      form.kmDriven.trim() !== '' &&
      Number.isFinite(Number(form.kmDriven)) &&
      Number(form.kmDriven) >= 0;

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (validKm) {
            onCommitAndAdvance({ kmDriven: form.kmDriven }, 'km');
          }
        }}
        className="flex-1 flex flex-col justify-between gap-6"
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
              How many kilometres has it driven?
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              Enter the current odometer reading.
            </p>
          </div>

          <div>
            <label
              htmlFor="add-car-km-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Kilometres driven
            </label>
            <div className="mt-2 flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
              <input
                id="add-car-km-input"
                data-testid="add-car-km-input"
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="45,000"
                value={formatIndianDigits(form.kmDriven)}
                onChange={(e) =>
                  onPatch({
                    kmDriven: sanitizeNumericString(e.target.value, 7),
                  })
                }
                className="min-h-[56px] flex-1 min-w-0 bg-transparent text-2xl font-bold tabular-nums text-slate-950 placeholder:text-slate-300 focus:outline-none"
              />
              <span className="ml-3 text-base font-semibold text-slate-500 select-none shrink-0">
                km
              </span>
            </div>
          </div>
        </div>

        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <div className="max-w-[560px] mx-auto">
            <button
              type="submit"
              disabled={!validKm}
              data-testid="km-continue-btn"
              className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Continue
            </button>
          </div>
        </div>
      </form>
    );
  }

  if (step === 'price') {
    const numericPrice = Number(form.priceInr);
    const validPrice = Number.isFinite(numericPrice) && numericPrice > 0;

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (validPrice) {
            onCommitAndAdvance({ priceInr: form.priceInr }, 'price');
          }
        }}
        className="flex-1 flex flex-col justify-between gap-6"
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
              What&apos;s the asking price?
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              You can change it any time after publishing.
            </p>
          </div>

          <div>
            <label
              htmlFor="add-car-price-input"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Asking price in rupees
            </label>
            <div className="mt-2 flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
              <span className="mr-2.5 text-2xl font-bold text-slate-500 select-none shrink-0">
                ₹
              </span>
              <input
                id="add-car-price-input"
                data-testid="add-car-price-input"
                type="text"
                inputMode="numeric"
                autoFocus
                placeholder="12,50,000"
                value={formatIndianDigits(form.priceInr)}
                onChange={(e) =>
                  onPatch({
                    priceInr: sanitizeNumericString(e.target.value, 9),
                  })
                }
                className="min-h-[56px] flex-1 min-w-0 bg-transparent text-2xl font-bold tabular-nums text-slate-950 placeholder:text-slate-300 focus:outline-none"
              />
            </div>

            <div className="mt-2 min-h-[24px]" aria-live="polite">
              {validPrice && (
                <p
                  data-testid="price-lakh-readout"
                  className="text-base font-semibold text-slate-800 tabular-nums"
                >
                  {formatPriceInr(numericPrice)}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <div className="max-w-[560px] mx-auto">
            <button
              type="submit"
              disabled={!validPrice}
              data-testid="price-continue-btn"
              className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Continue
            </button>
          </div>
        </div>
      </form>
    );
  }

  if (step === 'keys') {
    const options = [
      { value: 2, label: '2 keys' },
      { value: 1, label: '1 key' },
    ] as const;

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            How many keys come with it?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Buyers ask about spare keys during inspection.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {options.map((opt) => {
            const selected = form.keysCount === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onCommitAndAdvance({ keysCount: opt.value }, 'keys')
                }
                className={`min-h-[56px] rounded-xl border px-4 text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (step === 'service') {
    const options: { value: ServiceHistory; label: string }[] = [
      { value: 'full', label: 'Full records' },
      { value: 'partial', label: 'Partial records' },
      { value: 'none', label: 'No records' },
    ];

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            What&apos;s the service history like?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Select what paperwork or service log is available.
          </p>
        </div>

        <div className="space-y-2.5">
          {options.map((opt) => {
            const selected =
              serviceHistoryConfirmed && form.serviceHistory === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onCommitAndAdvance({ serviceHistory: opt.value }, 'service', {
                    serviceHistoryConfirmed: true,
                  })
                }
                className={`min-h-[56px] w-full rounded-xl border px-4 text-left text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (step === 'accidents') {
    const options = [
      { value: true, label: 'No accidents' },
      { value: false, label: 'Had an accident' },
      { value: null, label: 'Not sure' },
    ] as const;

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Has it ever had an accident?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Share what you know to build buyer trust.
          </p>
        </div>

        <div className="space-y-2.5">
          {options.map((opt) => {
            const selected =
              accidentsAnswered && form.accidentFree === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onCommitAndAdvance(
                    { accidentFree: opt.value },
                    'accidents',
                    { accidentsAnswered: true }
                  )
                }
                className={`min-h-[56px] w-full rounded-xl border px-4 text-left text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // step === 'pending_work'
  const readySelected =
    pendingWorkAnswered && !showPendingDetails && !form.pendingWork.trim();
  const hasDetails = Boolean(form.pendingWork.trim());

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (showPendingDetails && hasDetails) {
          onCommitAndAdvance(
            {
              pendingWork: form.pendingWork.trim(),
              pendingWorkIncludedInPrice:
                form.pendingWorkIncludedInPrice ?? true,
            },
            'pending_work',
            { pendingWorkAnswered: true }
          );
        }
      }}
      className="flex-1 flex flex-col justify-between gap-6"
    >
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Does it need any work?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Mention tyres, denting, service, or anything that needs attention.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            aria-pressed={readySelected}
            data-testid="pending-work-none-btn"
            onClick={() => {
              setShowPendingDetails(false);
              onCommitAndAdvance(
                { pendingWork: '', pendingWorkIncludedInPrice: null },
                'pending_work',
                { pendingWorkAnswered: true }
              );
            }}
            className={`min-h-[56px] w-full rounded-xl border px-4 text-left text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
              readySelected
                ? 'border-slate-950 bg-slate-950 text-white'
                : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            No, it&apos;s ready to drive
          </button>

          <button
            type="button"
            aria-pressed={showPendingDetails}
            data-testid="pending-work-yes-btn"
            onClick={() => setShowPendingDetails(true)}
            className={`min-h-[56px] w-full rounded-xl border px-4 text-left text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
              showPendingDetails
                ? 'border-slate-950 bg-slate-950 text-white'
                : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            Yes, some work is pending
          </button>
        </div>

        {showPendingDetails && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
            <div>
              <label
                htmlFor="pending-work-description"
                className="block text-sm font-semibold text-slate-900"
              >
                What needs fixing?
              </label>
              <input
                id="pending-work-description"
                data-testid="pending-work-description"
                type="text"
                autoFocus
                placeholder="e.g. Rear bumper touch-up, 2 front tyres"
                value={form.pendingWork}
                onChange={(e) => onPatch({ pendingWork: e.target.value })}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-slate-900">
                Who pays for it?
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { value: true, label: 'Included in price' },
                  { value: false, label: 'Buyer pays' },
                ].map((payer) => {
                  const selected =
                    (form.pendingWorkIncludedInPrice ?? true) === payer.value;
                  return (
                    <button
                      key={payer.label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onPatch({ pendingWorkIncludedInPrice: payer.value })
                      }
                      className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                        selected
                          ? 'border-slate-950 bg-slate-950 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {payer.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {showPendingDetails && (
        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <div className="max-w-[560px] mx-auto">
            <button
              type="submit"
              disabled={!hasDetails}
              data-testid="pending-work-continue-btn"
              className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
