'use client';

import { formatPriceInr } from '@/lib/currency';
import {
  SERVICE_HISTORY_OPTIONS,
  TRANSMISSION_OPTIONS,
  type ServiceHistory,
} from '@/lib/car-validation';
import { isValidOptionalGoogleMapsUrl } from '@/lib/dealer-profile';
import { PUNE_AREAS } from '@/lib/dealer-utils';
import type { CarFormDraftState } from './types';

interface StepDetailsProps {
  form: CarFormDraftState;
  dealerArea?: string;
  dealerAddress?: string;
  onChange: (patch: Partial<CarFormDraftState>) => void;
  onBack: () => void;
  onNext: () => void;
}

const KEY_OPTIONS = [
  { value: 1, label: '1 key' },
  { value: 2, label: '2 keys' },
  { value: 3, label: '3+' },
] as const;

export function StepDetails({
  form,
  dealerArea,
  dealerAddress,
  onChange,
  onBack,
  onNext,
}: StepDetailsProps) {
  const isSameLocation = form.locationSameAsDealer !== false;
  const mapUrlValue = form.locationMapUrl ?? '';
  const mapUrlInvalid =
    mapUrlValue.trim().length > 0 && !isValidOptionalGoogleMapsUrl(mapUrlValue);
  const dealerLocationSummary = [dealerArea, dealerAddress]
    .filter(Boolean)
    .join(' · ');
  const numericPrice = Number(form.priceInr);
  const pricePreview =
    form.priceInr.trim() && Number.isFinite(numericPrice) && numericPrice > 0
      ? formatPriceInr(numericPrice)
      : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="car-price-inr"
            className="block text-sm font-semibold text-slate-900"
          >
            Price (₹)
          </label>
          <input
            id="car-price-inr"
            type="number"
            inputMode="numeric"
            min={0}
            step={5000}
            placeholder="1280000"
            value={form.priceInr}
            onChange={(e) => onChange({ priceInr: e.target.value })}
            className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          <div className="mt-1 min-h-[20px] text-xs" aria-live="polite">
            {pricePreview ? (
              <span className="font-semibold text-slate-800 tabular-nums">
                Shown to buyers as {pricePreview}
              </span>
            ) : (
              <span className="text-slate-500">
                Enter full amount in rupees, e.g. 1280000
              </span>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="car-km-driven"
            className="block text-sm font-semibold text-slate-900"
          >
            KM driven
          </label>
          <input
            id="car-km-driven"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            placeholder="34500"
            value={form.kmDriven}
            onChange={(e) => onChange({ kmDriven: e.target.value })}
            className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <span className="block text-sm font-semibold text-slate-900">
            Transmission
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {TRANSMISSION_OPTIONS.map((opt) => {
              const selected =
                form.transmission.toLowerCase() === opt.toLowerCase();
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange({ transmission: opt })}
                  className={`h-11 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-900">
            Number of keys
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {KEY_OPTIONS.map((opt) => {
              const selected = form.keysCount === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange({ keysCount: opt.value })}
                  className={`h-11 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <span className="block text-sm font-semibold text-slate-900">
            Service history
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {SERVICE_HISTORY_OPTIONS.map((opt) => {
              const selected = form.serviceHistory === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChange({ serviceHistory: opt.value as ServiceHistory })
                  }
                  className={`h-11 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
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

        <div>
          <span className="block text-sm font-semibold text-slate-900">
            Accident free
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {[
              { value: true, label: 'Yes' },
              { value: false, label: 'No' },
              { value: null, label: 'Not sure' },
            ].map((opt) => {
              const selected = form.accidentFree === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange({ accidentFree: opt.value })}
                  className={`h-11 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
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
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="car-pending-work"
            className="block text-sm font-semibold text-slate-900"
          >
            Pending work (optional)
          </label>
          <textarea
            id="car-pending-work"
            rows={2}
            maxLength={500}
            placeholder="e.g. Rear bumper touch-up, 2 front tyres due in 5,000 km"
            value={form.pendingWork}
            onChange={(e) => onChange({ pendingWork: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
        </div>

        {form.pendingWork.trim().length > 0 && (
          <div>
            <span className="block text-sm font-medium text-slate-900">
              Is pending work included in the price?
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { value: true, label: 'Yes, included' },
                { value: false, label: 'No, as-is' },
              ].map((opt) => {
                const selected = form.pendingWorkIncludedInPrice === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onChange({ pendingWorkIncludedInPrice: opt.value })
                    }
                    className={`h-12 rounded-xl border text-sm font-semibold transition-colors ${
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
        )}
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-5">
        <div>
          <span className="block text-sm font-semibold text-slate-900">
            Car viewing location
          </span>
          <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="edit-location-same-btn"
              aria-pressed={isSameLocation}
              onClick={() =>
                onChange({
                  locationSameAsDealer: true,
                  locationArea: '',
                  locationAddress: '',
                  locationMapUrl: '',
                })
              }
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors text-left ${
                isSameLocation
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              Same as dealership
            </button>
            <button
              type="button"
              data-testid="edit-location-different-btn"
              aria-pressed={!isSameLocation}
              onClick={() => onChange({ locationSameAsDealer: false })}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors text-left ${
                !isSameLocation
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              Different location
            </button>
          </div>
        </div>

        {isSameLocation ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-700">
            {dealerLocationSummary || 'Showroom address on file'}
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div>
              <label
                htmlFor="car-location-area"
                className="block text-sm font-semibold text-slate-900"
              >
                Area or locality
              </label>
              <input
                id="car-location-area"
                data-testid="edit-car-location-area"
                type="text"
                list="edit-car-pune-areas"
                placeholder="e.g. Baner, Kothrud, Wakad"
                value={form.locationArea ?? ''}
                onChange={(e) => onChange({ locationArea: e.target.value })}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
              <datalist id="edit-car-pune-areas">
                {PUNE_AREAS.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="car-location-address"
                className="block text-sm font-semibold text-slate-900"
              >
                Street address / landmark
              </label>
              <textarea
                id="car-location-address"
                data-testid="edit-car-location-address"
                rows={2}
                maxLength={300}
                placeholder="Plot / shop number, street name, landmark"
                value={form.locationAddress ?? ''}
                onChange={(e) => onChange({ locationAddress: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>

            <div>
              <label
                htmlFor="car-location-map-url"
                className="block text-sm font-semibold text-slate-900"
              >
                Google Maps link (optional)
              </label>
              <input
                id="car-location-map-url"
                data-testid="edit-car-location-map-url"
                type="url"
                placeholder="https://maps.google.com/..."
                value={mapUrlValue}
                onChange={(e) => onChange({ locationMapUrl: e.target.value })}
                aria-invalid={mapUrlInvalid}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
              {mapUrlInvalid && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  Enter a valid HTTPS Google Maps link.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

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
          Next: Photos
        </button>
      </div>
    </div>
  );
}
