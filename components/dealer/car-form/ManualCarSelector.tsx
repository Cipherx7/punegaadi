'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Search } from 'lucide-react';
import {
  CAR_BRANDS,
  CAR_COLOR_OPTIONS,
  filterCarBrands,
  findBrandByName,
  getManufacturingYears,
  getModelsForBrandAndYear,
  getVariantsForModel,
  type CarBrandItem,
  type CarModelOption,
  type CarVariantOption,
} from '@/lib/car-catalog';
import type { CarFormDraftState } from './types';

export type ManualPickerStage = 'brand' | 'year' | 'model' | 'variant' | 'color';

const STAGES: readonly { id: ManualPickerStage; label: string }[] = [
  { id: 'brand', label: 'Brand' },
  { id: 'year', label: 'Year' },
  { id: 'model', label: 'Model' },
  { id: 'variant', label: 'Variant' },
  { id: 'color', label: 'Color' },
];

export function ManualCarSelector({
  form,
  initialStage = 'brand',
  onChange,
  onComplete,
}: {
  form: CarFormDraftState;
  initialStage?: ManualPickerStage;
  onChange: (patch: Partial<CarFormDraftState>) => void;
  onComplete: () => void;
}) {
  const [stage, setStage] = useState<ManualPickerStage>(initialStage);
  const [brandQuery, setBrandQuery] = useState('');
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [customYear, setCustomYear] = useState(form.year);
  const [showAllModelsForBrand, setShowAllModelsForBrand] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [customVariant, setCustomVariant] = useState(form.variant);
  const [customColor, setCustomColor] = useState(form.color);

  const selectedYearNum = form.year ? Number(form.year) : null;
  const visibleBrands = useMemo(
    () => filterCarBrands(brandQuery, showAllBrands),
    [brandQuery, showAllBrands]
  );

  const years = useMemo(() => getManufacturingYears(1995, 2026), []);

  const modelLookup = useMemo(
    () =>
      getModelsForBrandAndYear(
        form.make,
        selectedYearNum,
        showAllModelsForBrand
      ),
    [form.make, selectedYearNum, showAllModelsForBrand]
  );

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return modelLookup.models;
    return modelLookup.models.filter((m) => m.name.toLowerCase().includes(q));
  }, [modelLookup.models, modelQuery]);

  const variantOptions = useMemo(
    () => getVariantsForModel(form.make, form.model),
    [form.make, form.model]
  );

  const stageIndex = STAGES.findIndex((s) => s.id === stage);

  function selectBrand(brand: CarBrandItem) {
    const changed = brand.name.toLowerCase() !== form.make.trim().toLowerCase();
    onChange({
      make: brand.name,
      ...(changed ? { model: '', variant: '' } : {}),
    });
    setShowAllModelsForBrand(false);
    setModelQuery('');
    setCustomModel('');
    setStage('year');
  }

  function selectYear(yearVal: string) {
    const clean = yearVal.trim();
    const num = Number(clean);
    if (!Number.isFinite(num) || num < 1990 || num > new Date().getFullYear() + 1) return;
    onChange({ year: String(Math.round(num)) });
    setCustomYear(String(Math.round(num)));
    setShowAllModelsForBrand(false);
    setStage('model');
  }

  function selectModel(modelOpt: CarModelOption) {
    onChange({
      model: modelOpt.name,
      bodyType: modelOpt.bodyType,
      variant: '',
      ...(modelOpt.defaultFuel ? { fuel: modelOpt.defaultFuel } : {}),
    });
    setCustomVariant('');
    setStage('variant');
  }

  function submitCustomModel(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = customModel.trim();
    if (!cleaned) return;
    onChange({ model: cleaned, variant: '' });
    setCustomVariant('');
    setStage('variant');
  }

  function selectVariant(variantOpt: CarVariantOption) {
    onChange({
      variant: variantOpt.name,
      ...(variantOpt.fuel ? { fuel: variantOpt.fuel } : {}),
      ...(variantOpt.transmission
        ? { transmission: variantOpt.transmission }
        : {}),
    });
    setCustomVariant(variantOpt.name);
    setStage('color');
  }

  function submitCustomVariant(e: React.FormEvent) {
    e.preventDefault();
    onChange({ variant: customVariant.trim() });
    setStage('color');
  }

  function selectColor(colorName: string) {
    onChange({ color: colorName });
    setCustomColor(colorName);
    onComplete();
  }

  function submitCustomColor(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = customColor.trim();
    if (!cleaned) return;
    onChange({ color: cleaned });
    onComplete();
  }

  function goBackStage() {
    if (stageIndex > 0) {
      setStage(STAGES[stageIndex - 1].id);
    }
  }

  function canJumpToStage(target: ManualPickerStage): boolean {
    if (target === 'brand') return true;
    if (target === 'year') return Boolean(form.make.trim());
    if (target === 'model') return Boolean(form.make.trim() && form.year.trim());
    if (target === 'variant')
      return Boolean(form.make.trim() && form.year.trim() && form.model.trim());
    if (target === 'color')
      return Boolean(form.make.trim() && form.year.trim() && form.model.trim());
    return false;
  }

  const selectedBrand = findBrandByName(form.make);

  return (
    <div
      data-testid="manual-car-selector"
      className="space-y-5 border-t border-slate-200 pt-6"
    >
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {STAGES.map((item, idx) => {
          const active = item.id === stage;
          const unlocked = canJumpToStage(item.id);
          const summaryValue =
            item.id === 'brand'
              ? form.make
              : item.id === 'year'
                ? form.year
                : item.id === 'model'
                  ? form.model
                  : item.id === 'variant'
                    ? form.variant
                    : form.color;

          return (
            <div key={item.id} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 text-slate-300 shrink-0"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => setStage(item.id)}
                data-testid={`manual-crumb-${item.id}`}
                className={`min-h-[32px] px-2.5 rounded-lg border font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
                  active
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : summaryValue
                      ? 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                      : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                {summaryValue ? `${item.label}: ${summaryValue}` : `${idx + 1}. ${item.label}`}
              </button>
            </div>
          );
        })}
      </div>

      {stage === 'brand' && (
        <div data-testid="manual-step-brand" className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Select car brand
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick a brand below or search across all {CAR_BRANDS.length}{' '}
                brands
              </p>
            </div>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="manual-brand-search" className="sr-only">
              Search car brand
            </label>
            <input
              id="manual-brand-search"
              type="search"
              placeholder="Search brand (e.g. Maruti Suzuki, Hyundai, BMW, Zeekr)"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
            />
          </div>

          {visibleBrands.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center space-y-2.5">
              <p className="text-sm text-slate-600">
                No matching brand for &ldquo;{brandQuery.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  const customName = brandQuery.trim();
                  if (!customName) return;
                  onChange({ make: customName, model: '', variant: '' });
                  setStage('year');
                }}
                className="min-h-[40px] px-4 rounded-xl bg-slate-950 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Use &ldquo;{brandQuery.trim()}&rdquo;
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[360px] overflow-y-auto pr-0.5">
              {visibleBrands.map((brand) => {
                const isSelected =
                  form.make.trim().toLowerCase() === brand.name.toLowerCase();
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => selectBrand(brand)}
                    data-testid={`brand-option-${brand.id}`}
                    className={`min-h-[60px] p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                      isSelected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-9 w-9 rounded-lg ${brand.bgClass} ${brand.textClass} text-[11px] font-bold tracking-tight inline-flex items-center justify-center shrink-0 shadow-2xs`}
                    >
                      {brand.monogram}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2">
                      {brand.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!brandQuery.trim() && (
            <button
              type="button"
              onClick={() => setShowAllBrands((v) => !v)}
              data-testid="toggle-all-brands-btn"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
            >
              {showAllBrands
                ? 'Show popular brands only'
                : `View all ${CAR_BRANDS.length} car brands`}
            </button>
          )}
        </div>
      )}

      {stage === 'year' && (
        <div data-testid="manual-step-year" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {selectedBrand && (
                <span
                  aria-hidden="true"
                  className={`h-8 w-8 rounded-lg ${selectedBrand.bgClass} ${selectedBrand.textClass} text-[10px] font-bold inline-flex items-center justify-center shrink-0`}
                >
                  {selectedBrand.monogram}
                </span>
              )}
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  Select manufacturing year
                </h2>
                <p className="text-xs text-slate-500">
                  Models for {form.make} will match the selected year
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={goBackStage}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Brand</span>
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {years.map((year) => {
              const selected = form.year === String(year);
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => selectYear(String(year))}
                  data-testid={`year-option-${year}`}
                  className={`h-11 rounded-xl border text-sm font-semibold tabular-nums transition-colors ${
                    selected
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {year}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              selectYear(customYear);
            }}
            className="flex items-center gap-2 pt-1"
          >
            <label htmlFor="manual-custom-year" className="sr-only">
              Enter older manufacturing year
            </label>
            <input
              id="manual-custom-year"
              type="number"
              inputMode="numeric"
              min={1990}
              max={new Date().getFullYear() + 1}
              placeholder="Earlier year (e.g. 1988)"
              value={customYear}
              onChange={(e) => setCustomYear(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customYear.trim()}
              className="h-11 px-4 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
            >
              Continue
            </button>
          </form>
        </div>
      )}

      {stage === 'model' && (
        <div data-testid="manual-step-model" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Select {form.make} model ({form.year})
              </h2>
              <p className="text-xs text-slate-500">
                Showing cars manufactured in {form.year}
              </p>
            </div>

            <button
              type="button"
              onClick={goBackStage}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Year</span>
            </button>
          </div>

          {modelLookup.models.length > 5 && (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="manual-model-search" className="sr-only">
                Search model
              </label>
              <input
                id="manual-model-search"
                type="search"
                placeholder={`Search ${form.make} models`}
                value={modelQuery}
                onChange={(e) => setModelQuery(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
              />
            </div>
          )}

          {filteredModels.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredModels.map((item) => {
                const selected =
                  form.model.trim().toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => selectModel(item)}
                    data-testid={`model-option-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    className={`min-h-[56px] px-3 py-2.5 rounded-xl border text-left flex flex-col justify-center transition-colors ${
                      selected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-sm font-semibold leading-snug">
                      {item.name}
                    </span>
                    <span
                      className={`text-[11px] capitalize ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.bodyType}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {modelLookup.totalBrandModels > 0 && !showAllModelsForBrand
                ? `No standard ${form.make} models listed for ${form.year}. Show all ${form.make} models or type the car name below.`
                : `Type the ${form.make} car name below to continue.`}
            </p>
          )}

          {modelLookup.filteredByYear &&
            modelLookup.totalBrandModels > modelLookup.models.length && (
              <button
                type="button"
                onClick={() => setShowAllModelsForBrand(true)}
                className="text-xs font-semibold text-slate-700 hover:text-slate-950 underline underline-offset-4"
              >
                Show all {modelLookup.totalBrandModels} {form.make} models
              </button>
            )}

          <form
            onSubmit={submitCustomModel}
            className="flex items-center gap-2 pt-2 border-t border-slate-100"
          >
            <label htmlFor="manual-custom-model" className="sr-only">
              Type another car model name
            </label>
            <input
              id="manual-custom-model"
              type="text"
              placeholder={`Or type ${form.make} model name`}
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customModel.trim()}
              className="h-11 px-4 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
            >
              Use model
            </button>
          </form>
        </div>
      )}

      {stage === 'variant' && (
        <div data-testid="manual-step-variant" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Select {form.model} variant
              </h2>
              <p className="text-xs text-slate-500">
                {form.year} {form.make} {form.model}
              </p>
            </div>

            <button
              type="button"
              onClick={goBackStage}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Model</span>
            </button>
          </div>

          {variantOptions.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {variantOptions.map((item) => {
                const selected =
                  form.variant.trim().toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => selectVariant(item)}
                    data-testid={`variant-option-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-sm font-semibold">{item.name}</span>
                    {(item.fuel || item.transmission) && (
                      <span
                        className={`text-xs whitespace-nowrap ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {[item.fuel, item.transmission]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={submitCustomVariant}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100"
          >
            <label htmlFor="manual-custom-variant" className="sr-only">
              Type custom variant
            </label>
            <input
              id="manual-custom-variant"
              type="text"
              placeholder="Or type variant (e.g. SX 1.5 Petrol)"
              value={customVariant}
              onChange={(e) => setCustomVariant(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!customVariant.trim()}
                className="h-11 flex-1 sm:flex-none px-4 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setStage('color')}
                className="h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
              >
                Skip
              </button>
            </div>
          </form>
        </div>
      )}

      {stage === 'color' && (
        <div data-testid="manual-step-color" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Select exterior color
              </h2>
              <p className="text-xs text-slate-500">
                {form.year} {form.make} {form.model}
                {form.variant ? ` ${form.variant}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={goBackStage}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Variant</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {CAR_COLOR_OPTIONS.map((item) => {
              const selected =
                form.color.trim().toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => selectColor(item.name)}
                  data-testid={`color-option-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`h-5 w-5 rounded-full shrink-0 ${item.swatchClass} ${
                        item.lightSwatch
                          ? 'border border-slate-300'
                          : 'border border-black/10'
                      }`}
                    />
                    <span className="text-sm font-medium truncate">
                      {item.name}
                    </span>
                  </span>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={submitCustomColor}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100"
          >
            <label htmlFor="manual-custom-color" className="sr-only">
              Type custom exterior color
            </label>
            <input
              id="manual-custom-color"
              type="text"
              placeholder="Or type exact color (e.g. Pearl Midnight Black)"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!customColor.trim()}
                className="h-11 flex-1 sm:flex-none px-4 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
              >
                Confirm color
              </button>
              <button
                type="button"
                onClick={onComplete}
                className="h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
              >
                Skip
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
