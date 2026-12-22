'use client';

import { useState } from 'react';
import { Check, MapPin } from 'lucide-react';
import type { AddCarStepId } from '@/lib/add-car-flow';
import { isValidOptionalGoogleMapsUrl } from '@/lib/dealer-profile';
import { PUNE_AREAS } from '@/lib/dealer-utils';
import type { CarFormDraftState } from '../car-form/types';

interface StepCarLocationProps {
  dealerArea: string;
  dealerAddress?: string;
  locationSameAsDealer: boolean;
  locationArea: string;
  locationAddress: string;
  locationMapUrl: string;
  onPatch: (patch: Partial<CarFormDraftState>) => void;
  onCommitAndAdvance: (
    patch: Partial<CarFormDraftState>,
    stepId: AddCarStepId,
    flags?: { locationAnswered?: boolean }
  ) => void;
}

export function StepCarLocation({
  dealerArea,
  dealerAddress,
  locationSameAsDealer,
  locationArea,
  locationAddress,
  locationMapUrl,
  onPatch,
  onCommitAndAdvance,
}: StepCarLocationProps) {
  const [selectingDifferent, setSelectingDifferent] = useState(
    locationSameAsDealer === false
  );
  const [touched, setTouched] = useState(false);

  const areaClean = locationArea.trim();
  const addressClean = locationAddress.trim();
  const mapClean = locationMapUrl.trim();

  const areaInvalid = touched && areaClean.length < 2;
  const addressInvalid = touched && addressClean.length < 5;
  const mapInvalid =
    mapClean.length > 0 && !isValidOptionalGoogleMapsUrl(mapClean);

  const canContinueDifferent =
    areaClean.length >= 2 &&
    addressClean.length >= 5 &&
    isValidOptionalGoogleMapsUrl(mapClean);

  const showroomSummary = [dealerArea, dealerAddress].filter(Boolean).join(' · ');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!selectingDifferent) {
          onCommitAndAdvance(
            {
              locationSameAsDealer: true,
              locationArea: '',
              locationAddress: '',
              locationMapUrl: '',
            },
            'location',
            { locationAnswered: true }
          );
          return;
        }
        setTouched(true);
        if (!canContinueDifferent) return;
        onCommitAndAdvance(
          {
            locationSameAsDealer: false,
            locationArea: areaClean,
            locationAddress: addressClean,
            locationMapUrl: mapClean,
          },
          'location',
          { locationAnswered: true }
        );
      }}
      className="flex-1 flex flex-col justify-between gap-6"
    >
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Where is this car right now?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Let buyers know if this car is parked at your dealership or another Pune address.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            data-testid="location-same-dealer-btn"
            aria-pressed={!selectingDifferent}
            onClick={() => {
              setSelectingDifferent(false);
              onCommitAndAdvance(
                {
                  locationSameAsDealer: true,
                  locationArea: '',
                  locationAddress: '',
                  locationMapUrl: '',
                },
                'location',
                { locationAnswered: true }
              );
            }}
            className={`min-h-[64px] w-full rounded-xl border px-4 py-3.5 text-left transition-colors motion-reduce:transition-none flex items-start justify-between gap-3 ${
              !selectingDifferent
                ? 'border-slate-950 bg-slate-950 text-white'
                : 'border-slate-300 bg-white text-slate-950 hover:bg-slate-50'
            }`}
          >
            <div className="min-w-0">
              <p className="text-base font-semibold">Same as dealership address</p>
              <p
                className={`mt-0.5 text-xs sm:text-sm truncate ${
                  !selectingDifferent ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {showroomSummary || 'Main dealership lot'}
              </p>
            </div>
            {!selectingDifferent && (
              <Check className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="location-different-btn"
            aria-pressed={selectingDifferent}
            onClick={() => {
              setSelectingDifferent(true);
              onPatch({ locationSameAsDealer: false });
            }}
            className={`min-h-[64px] w-full rounded-xl border px-4 py-3.5 text-left transition-colors motion-reduce:transition-none flex items-start justify-between gap-3 ${
              selectingDifferent
                ? 'border-slate-950 bg-slate-950 text-white'
                : 'border-slate-300 bg-white text-slate-950 hover:bg-slate-50'
            }`}
          >
            <div className="min-w-0">
              <p className="text-base font-semibold">At a different location</p>
              <p
                className={`mt-0.5 text-xs sm:text-sm ${
                  selectingDifferent ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Another yard, branch, or viewing spot
              </p>
            </div>
            <MapPin className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          </button>
        </div>

        {selectingDifferent && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
            <div>
              <label
                htmlFor="add-car-location-area"
                className="block text-sm font-semibold text-slate-900"
              >
                Area or locality
              </label>
              <input
                id="add-car-location-area"
                data-testid="add-car-location-area"
                type="text"
                list="add-car-pune-areas"
                placeholder="e.g. Baner, Kothrud, Wakad"
                value={locationArea}
                onChange={(e) =>
                  onPatch({
                    locationSameAsDealer: false,
                    locationArea: e.target.value,
                  })
                }
                aria-invalid={areaInvalid}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
              <datalist id="add-car-pune-areas">
                {PUNE_AREAS.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
              {areaInvalid && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  Enter the locality where buyers can view this car.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="add-car-location-address"
                className="block text-sm font-semibold text-slate-900"
              >
                Street address / landmark
              </label>
              <textarea
                id="add-car-location-address"
                data-testid="add-car-location-address"
                rows={2}
                maxLength={300}
                placeholder="Plot / shop number, street name, landmark"
                value={locationAddress}
                onChange={(e) =>
                  onPatch({
                    locationSameAsDealer: false,
                    locationAddress: e.target.value,
                  })
                }
                aria-invalid={addressInvalid}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
              {addressInvalid && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  Enter at least 5 characters for the viewing address.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="add-car-location-map-url"
                className="block text-sm font-semibold text-slate-900"
              >
                Google Maps link (optional)
              </label>
              <input
                id="add-car-location-map-url"
                data-testid="add-car-location-map-url"
                type="url"
                placeholder="https://maps.google.com/..."
                value={locationMapUrl}
                onChange={(e) =>
                  onPatch({
                    locationSameAsDealer: false,
                    locationMapUrl: e.target.value,
                  })
                }
                aria-invalid={mapInvalid}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
              {mapInvalid && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  Enter a valid HTTPS Google Maps link.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {selectingDifferent && (
        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <div className="max-w-[560px] mx-auto">
            <button
              type="submit"
              disabled={!canContinueDifferent}
              data-testid="location-continue-btn"
              className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
