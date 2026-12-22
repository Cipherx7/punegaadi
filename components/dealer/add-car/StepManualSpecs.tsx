'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CAR_BRANDS,
  CAR_MODELS_BY_BRAND,
  getVariantsForModel,
} from '@/lib/car-catalog';
import {
  CAR_BODY_TYPES,
  FUEL_OPTIONS,
  TRANSMISSION_OPTIONS,
  type CarBodyType,
} from '@/lib/car-validation';
import {
  formatOwnerOptionLabel,
  resolveBodyTypeForModel,
  type AddCarStepId,
} from '@/lib/add-car-flow';
import type { CarFormDraftState } from '../car-form/types';

interface StepManualSpecsProps {
  step:
    | 'manual_brand'
    | 'manual_model'
    | 'manual_body'
    | 'manual_year'
    | 'manual_variant'
    | 'manual_fuel'
    | 'manual_gearbox'
    | 'manual_owner';
  form: CarFormDraftState;
  notice?: string | null;
  onSelectAndAdvance: (
    patch: Partial<CarFormDraftState>,
    stepId: AddCarStepId,
    extra?: { manualAction?: 'brand_changed' | 'model_changed' }
  ) => void;
}

const OWNER_OPTIONS = [1, 2, 3, 4] as const;

export function StepManualSpecs({
  step,
  form,
  notice,
  onSelectAndAdvance,
}: StepManualSpecsProps) {
  const [brandQuery, setBrandQuery] = useState('');
  const [modelQuery, setModelQuery] = useState('');
  const [variantQuery, setVariantQuery] = useState('');
  const [olderYearMode, setOlderYearMode] = useState(false);
  const [olderYearInput, setOlderYearInput] = useState(() => {
    const currentYear = new Date().getFullYear();
    const y = Number(form.year);
    return y && y < currentYear - 11 ? String(y) : '';
  });

  const currentYear = new Date().getFullYear();
  const latestYears = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => currentYear - idx),
    [currentYear]
  );

  const orderedBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    const popular = CAR_BRANDS.filter((b) => b.popular);
    const others = CAR_BRANDS.filter((b) => !b.popular);
    const all = [...popular, ...others];
    if (!q) return all;
    return all.filter(
      (b) =>
        b.name.toLowerCase().includes(q) || b.monogram.toLowerCase().includes(q)
    );
  }, [brandQuery]);

  const brandModels = useMemo(() => {
    const list = CAR_MODELS_BY_BRAND[form.make.trim().toLowerCase()] ?? [];
    const q = modelQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) => m.name.toLowerCase().includes(q));
  }, [form.make, modelQuery]);

  const modelVariants = useMemo(() => {
    const list = getVariantsForModel(form.make, form.model);
    const q = variantQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((v) => v.name.toLowerCase().includes(q));
  }, [form.make, form.model, variantQuery]);

  if (step === 'manual_brand') {
    const trimmedQuery = brandQuery.trim();
    const hasExact = orderedBrands.some(
      (b) => b.name.toLowerCase() === trimmedQuery.toLowerCase()
    );

    return (
      <div className="space-y-5">
        {notice && (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            {notice}
          </p>
        )}

        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Which brand is it?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Tap a brand below or search to narrow the list.
          </p>
        </div>

        <div className="relative">
          <label htmlFor="brand-search-input" className="sr-only">
            Search brand
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="brand-search-input"
            data-testid="brand-search-input"
            type="search"
            autoFocus
            value={brandQuery}
            onChange={(e) => setBrandQuery(e.target.value)}
            placeholder="Search car brand (e.g. Hyundai, Skoda)"
            className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {orderedBrands.slice(0, brandQuery.trim() ? 30 : 18).map((brand) => {
            const selected =
              form.make.trim().toLowerCase() === brand.name.toLowerCase();
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  const brandChanged =
                    form.make.trim().toLowerCase() !== brand.name.toLowerCase();
                  onSelectAndAdvance(
                    {
                      make: brand.name,
                      ...(brandChanged
                        ? { model: '', variant: '', bodyType: 'other' }
                        : {}),
                    },
                    'manual_brand',
                    brandChanged ? { manualAction: 'brand_changed' } : undefined
                  );
                }}
                className={`min-h-[44px] px-3.5 inline-flex items-center gap-2 rounded-xl border text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-6 w-6 rounded-md ${brand.bgClass} ${brand.textClass} text-[10px] font-bold inline-flex items-center justify-center shrink-0`}
                >
                  {brand.monogram}
                </span>
                <span>{brand.name}</span>
              </button>
            );
          })}

          {trimmedQuery && !hasExact && orderedBrands.length === 0 && (
            <button
              type="button"
              data-testid="use-custom-brand-chip"
              onClick={() => {
                const brandChanged =
                  form.make.trim().toLowerCase() !== trimmedQuery.toLowerCase();
                onSelectAndAdvance(
                  {
                    make: trimmedQuery,
                    ...(brandChanged
                      ? { model: '', variant: '', bodyType: 'other' }
                      : {}),
                  },
                  'manual_brand',
                  brandChanged ? { manualAction: 'brand_changed' } : undefined
                );
              }}
              className="min-h-[44px] px-4 inline-flex items-center rounded-xl border border-slate-950 bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Use &ldquo;{trimmedQuery}&rdquo;
            </button>
          )}
        </div>
      </div>
    );
  }

  if (step === 'manual_model') {
    const trimmedQuery = modelQuery.trim();
    const hasExact = brandModels.some(
      (m) => m.name.toLowerCase() === trimmedQuery.toLowerCase()
    );

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Which {form.make} model?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Pick a model below or type any model name.
          </p>
        </div>

        <div className="relative">
          <label htmlFor="model-search-input" className="sr-only">
            Search model
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="model-search-input"
            data-testid="model-search-input"
            type="search"
            autoFocus
            value={modelQuery}
            onChange={(e) => setModelQuery(e.target.value)}
            placeholder={`Search ${form.make} model`}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {brandModels.map((modelOption) => {
            const selected =
              form.model.trim().toLowerCase() ===
              modelOption.name.toLowerCase();
            return (
              <button
                key={modelOption.name}
                type="button"
                onClick={() => {
                  const changed =
                    form.model.trim().toLowerCase() !==
                    modelOption.name.toLowerCase();
                  onSelectAndAdvance(
                    {
                      model: modelOption.name,
                      bodyType: modelOption.bodyType,
                      ...(changed ? { variant: '' } : {}),
                    },
                    'manual_model',
                    changed ? { manualAction: 'model_changed' } : undefined
                  );
                }}
                className={`min-h-[44px] px-4 inline-flex items-center rounded-xl border text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {modelOption.name}
              </button>
            );
          })}

          {trimmedQuery && !hasExact && brandModels.length === 0 && (
            <button
              type="button"
              data-testid="use-custom-model-chip"
              onClick={() => {
                const bodyType = resolveBodyTypeForModel(
                  form.make,
                  trimmedQuery,
                  form.bodyType || 'other'
                );
                const changed =
                  form.model.trim().toLowerCase() !==
                  trimmedQuery.toLowerCase();
                onSelectAndAdvance(
                  {
                    model: trimmedQuery,
                    bodyType,
                    ...(changed ? { variant: '' } : {}),
                  },
                  'manual_model',
                  changed ? { manualAction: 'model_changed' } : undefined
                );
              }}
              className="min-h-[44px] px-4 inline-flex items-center rounded-xl border border-slate-950 bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Use &ldquo;{trimmedQuery}&rdquo;
            </button>
          )}
        </div>
      </div>
    );
  }

  if (step === 'manual_body') {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            What body type is it?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Choose the closest shape for {form.make} {form.model}.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CAR_BODY_TYPES.map((item) => {
            const selected = form.bodyType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onSelectAndAdvance(
                    { bodyType: item.value as CarBodyType },
                    'manual_body'
                  )
                }
                className={`min-h-[52px] rounded-xl border px-4 text-sm sm:text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (step === 'manual_year') {
    const parsedOlder = Number(olderYearInput);
    const validOlder =
      Number.isInteger(parsedOlder) &&
      parsedOlder >= 1985 &&
      parsedOlder <= currentYear + 1;

    return (
      <div className="flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
              Which year was it made?
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              Tap the manufacturing year for this {form.make} {form.model}.
            </p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {latestYears.map((y) => {
              const selected = form.year === String(y);
              return (
                <button
                  key={y}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onSelectAndAdvance({ year: String(y) }, 'manual_year')
                  }
                  className={`min-h-[48px] rounded-xl border text-base font-semibold tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                    selected
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>

          <div className="pt-1">
            {!olderYearMode ? (
              <button
                type="button"
                onClick={() => setOlderYearMode(true)}
                data-testid="older-year-toggle-btn"
                className="min-h-[44px] text-sm font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-md"
              >
                Older car? Type the year
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (validOlder) {
                    onSelectAndAdvance(
                      { year: String(parsedOlder) },
                      'manual_year'
                    );
                  }
                }}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <label
                  htmlFor="older-year-input"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Enter manufacturing year
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    id="older-year-input"
                    type="number"
                    inputMode="numeric"
                    min={1985}
                    max={currentYear + 1}
                    placeholder="2009"
                    value={olderYearInput}
                    onChange={(e) =>
                      setOlderYearInput(e.target.value.slice(0, 4))
                    }
                    className="h-12 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold tabular-nums text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                  />
                  <button
                    type="submit"
                    disabled={!validOlder}
                    className="min-h-[48px] px-5 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  >
                    Continue
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'manual_variant') {
    const trimmedQuery = variantQuery.trim();
    const hasExact = modelVariants.some(
      (v) => v.name.toLowerCase() === trimmedQuery.toLowerCase()
    );

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Which variant is it?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Pick a {form.model} variant or skip if you&apos;re unsure.
          </p>
        </div>

        <div className="relative">
          <label htmlFor="variant-search-input" className="sr-only">
            Search variant
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="variant-search-input"
            data-testid="variant-search-input"
            type="search"
            autoFocus
            value={variantQuery}
            onChange={(e) => setVariantQuery(e.target.value)}
            placeholder="Search variant (e.g. SX, ZXi+, VX CVT)"
            className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus-visible:ring-slate-950/15"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {modelVariants.map((variantOption) => {
            const selected =
              form.variant.trim().toLowerCase() ===
              variantOption.name.toLowerCase();
            return (
              <button
                key={variantOption.name}
                type="button"
                onClick={() =>
                  onSelectAndAdvance(
                    {
                      variant: variantOption.name,
                      ...(!form.fuel && variantOption.fuel
                        ? { fuel: variantOption.fuel }
                        : {}),
                      ...(!form.transmission && variantOption.transmission
                        ? { transmission: variantOption.transmission }
                        : {}),
                    },
                    'manual_variant'
                  )
                }
                className={`min-h-[44px] px-4 inline-flex items-center rounded-xl border text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {variantOption.name}
              </button>
            );
          })}

          {trimmedQuery && !hasExact && modelVariants.length === 0 && (
            <button
              type="button"
              data-testid="use-custom-variant-chip"
              onClick={() =>
                onSelectAndAdvance({ variant: trimmedQuery }, 'manual_variant')
              }
              className="min-h-[44px] px-4 inline-flex items-center rounded-xl border border-slate-950 bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              Use &ldquo;{trimmedQuery}&rdquo;
            </button>
          )}
        </div>

        <div>
          <button
            type="button"
            data-testid="skip-variant-btn"
            onClick={() => onSelectAndAdvance({ variant: '' }, 'manual_variant')}
            className="min-h-[44px] px-4 inline-flex items-center rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Skip this
          </button>
        </div>
      </div>
    );
  }

  if (step === 'manual_fuel') {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            What fuel does it use?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Tap one option to continue.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {FUEL_OPTIONS.map((fuel) => {
            const selected = form.fuel.toLowerCase() === fuel.toLowerCase();
            return (
              <button
                key={fuel}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectAndAdvance({ fuel }, 'manual_fuel')}
                className={`min-h-[52px] rounded-xl border px-4 text-sm sm:text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {fuel}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (step === 'manual_gearbox') {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            What gearbox does it have?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Choose Manual or Automatic.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {TRANSMISSION_OPTIONS.map((gearbox) => {
            const selected =
              form.transmission.toLowerCase() === gearbox.toLowerCase();
            return (
              <button
                key={gearbox}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onSelectAndAdvance(
                    { transmission: gearbox },
                    'manual_gearbox'
                  )
                }
                className={`min-h-[56px] rounded-xl border px-4 text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {gearbox}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
          Which owner number?
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          As shown on the RC book.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {OWNER_OPTIONS.map((count) => {
          const selected = form.ownerCount === count;
          return (
            <button
              key={count}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelectAndAdvance({ ownerCount: count }, 'manual_owner')
              }
              className={`min-h-[56px] rounded-xl border px-4 text-base font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                selected
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {formatOwnerOptionLabel(count)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
