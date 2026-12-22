export interface CatalogueLicense {
  name: string;
  url: string;
  attribution?: string;
}

export interface CatalogueAttribution {
  creditLine: string;
  link: string;
  html: string;
  markdown: string;
}

export interface CatalogueMarket {
  code: string;
  name: string;
  currency: string;
  priceStyle: string;
  priceBasis?: string;
}

export interface CatalogueCounts {
  brands: number;
  models: number;
  variants: number;
}

export interface Engine {
  id: string;
  name: string;
  fuel: string;
  displacementCc?: number;
  turbo?: boolean;
  powerPs?: number;
  torqueNm?: number;
  driveType?: string;
  officialEfficiency?: number;
  officialEfficiencyBasis?: string;
  officialEfficiencyByTransmission?: Record<string, number>;
  mileageKmpl?: number;
  character?: string;
  e20Compliant?: boolean;
  torqueNote?: string;
  batteryKwh?: number;
  rangeKmClaimed?: number;
  acChargingKw?: number;
  dcChargingKw?: number;
  fastChargeMinutes?: number;
  mildHybrid?: boolean;
  cngTwinCylinder?: boolean;
  bootLitres?: number;
  [key: string]: unknown;
}

export interface TrimFeatures {
  airbags?: number;
  adas?: string;
  sunroof?: string;
  touchscreenIn?: number;
  esc?: boolean;
  allDiscBrakes?: boolean;
  isofix?: boolean;
  tpms?: boolean;
  rearCamera?: boolean;
  camera360?: boolean;
  cruiseControl?: boolean;
  autoClimate?: boolean;
  wirelessCharger?: boolean;
  ventilatedFrontSeats?: boolean;
  [key: string]: unknown;
}

export interface Trim {
  id: string;
  name: string;
  level?: number;
  positioning?: string;
  edition?: string | boolean;
  launch?: string;
  editionPaints?: string[];
  editionPaintsPending?: boolean;
  features?: TrimFeatures;
  [key: string]: unknown;
}

export interface Variant {
  id: string;
  trimId: string;
  engineId: string;
  transmission?: string;
  price?: number;
  url: string;
  launch?: string;
  [key: string]: unknown;
}

export interface ModelDimensions {
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  wheelbaseMm?: number;
  groundClearanceMm?: number;
  bootLitres?: number;
  bootLitresSeatsDown?: number;
  frunkLitres?: number;
  fuelTankL?: number;
  turningRadiusM?: number;
  kerbWeightKg?: number;
}

export interface Model {
  id: string;
  market: string;
  brand: string;
  name: string;
  bodyType?: string;
  bodyStyle?: string;
  seats?: number;
  seatingRows?: number;
  dimensions?: ModelDimensions;
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  wheelbaseMm?: number;
  groundClearanceMm?: number;
  bootLitres?: number;
  bootLitresSeatsDown?: number;
  frunkLitres?: number;
  fuelTankL?: number;
  turningRadiusM?: number;
  kerbWeightKg?: number;
  frontSuspension?: string;
  rearSuspension?: string;
  assembly?: string;
  warrantyYears?: number;
  warrantyKm?: number;
  launch?: string;
  priorityNotes?: string[];
  engines: Engine[];
  trims: Trim[];
  variants: Variant[];
  [key: string]: unknown;
}

export interface Catalogue {
  name: string;
  description?: string;
  homepage?: string;
  contact?: string;
  license: CatalogueLicense;
  attribution: CatalogueAttribution;
  dataAsOf: string;
  markets: CatalogueMarket[];
  counts: CatalogueCounts;
  notes?: string[];
  models: Model[];
}

export interface ModelSummary {
  id: string;
  brand: string;
  name: string;
  bodyType?: string;
  bodyStyle?: string;
  seats?: number;
  fuels: string[];
  priceFromLakh?: number;
  priceToLakh?: number;
  variantCount: number;
}

export interface FlattenedVariant {
  modelId: string;
  variantId: string;
  brand: string;
  modelName: string;
  bodyType?: string;
  bodyStyle?: string;
  seats?: number;
  fuel?: string;
  transmission?: string;
  price?: number;
  url: string;
  launch?: string;
  engine: {
    id: string;
    name: string;
    fuel: string;
    powerPs?: number;
    torqueNm?: number;
    driveType?: string;
    officialEfficiency?: number;
    batteryKwh?: number;
    rangeKmClaimed?: number;
  } | null;
  trim: {
    id: string;
    name: string;
    level?: number;
    positioning?: string;
    features?: TrimFeatures;
  } | null;
}

export interface BrandSummary {
  brand: string;
  modelCount: number;
  variantCount: number;
}

export interface CatalogueIndex {
  catalogue: Catalogue;
  modelsById: Map<string, Model>;
  modelSummaries: ModelSummary[];
  variants: FlattenedVariant[];
  brands: BrandSummary[];
}

export type CarsSortOption = 'price_asc' | 'price_desc' | 'name';

export interface CarsQueryFilters {
  brand?: string;
  bodyStyle?: string;
  fuel?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  seats?: number;
  sort?: CarsSortOption;
  limit: number;
  offset: number;
}

export interface VariantsQueryFilters {
  brand?: string;
  model?: string;
  transmission?: string;
  fuel?: string;
  minPrice?: number;
  maxPrice?: number;
  adas?: boolean;
  sunroof?: boolean;
  minAirbags?: number;
  limit: number;
  offset: number;
}

export type QueryParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const MAX_TEXT_FILTER_LENGTH = 100;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates the core shape of catalogue.json before storing it in memory.
 */
export function isValidCatalogue(raw: unknown): raw is Catalogue {
  if (!isRecord(raw)) return false;
  if (typeof raw.name !== 'string' || typeof raw.dataAsOf !== 'string') {
    return false;
  }
  if (!isRecord(raw.license) || typeof raw.license.name !== 'string') {
    return false;
  }
  if (
    !isRecord(raw.attribution) ||
    typeof raw.attribution.creditLine !== 'string' ||
    typeof raw.attribution.link !== 'string'
  ) {
    return false;
  }
  if (!Array.isArray(raw.models) || raw.models.length === 0) {
    return false;
  }
  const first = raw.models[0];
  if (
    !isRecord(first) ||
    typeof first.id !== 'string' ||
    typeof first.brand !== 'string' ||
    typeof first.name !== 'string' ||
    !Array.isArray(first.variants)
  ) {
    return false;
  }
  return true;
}

export function formatPriceLakh(
  price: number | null | undefined,
): string | null {
  if (typeof price !== 'number' || !Number.isFinite(price)) return null;
  const formatted = Number.isInteger(price)
    ? String(price)
    : price.toFixed(2).replace(/\.?0+$/, '');
  return `Rs ${formatted} lakh`;
}

export function hasAdas(features?: TrimFeatures | null): boolean {
  if (!features || typeof features.adas !== 'string') return false;
  const normalized = features.adas.trim().toLowerCase();
  return normalized !== '' && normalized !== 'none';
}

export function hasSunroof(features?: TrimFeatures | null): boolean {
  if (!features || typeof features.sunroof !== 'string') return false;
  const normalized = features.sunroof.trim().toLowerCase();
  return normalized !== '' && normalized !== 'none';
}

export function matchesTransmission(
  variantTransmission: string | undefined,
  filterValue: string,
): boolean {
  if (!variantTransmission) return false;
  const actual = variantTransmission.trim().toUpperCase();
  const query = filterValue.trim().toUpperCase();
  if (!query) return true;
  if (actual === query) return true;

  if (query === 'MT') {
    // Pure manual transmissions (e.g. 5MT, 6MT) — excludes AMT and iMT
    return /^\d*MT$/.test(actual);
  }
  if (query === 'AT') {
    // Broad automatic match: torque-converter AT, AMT, CVT, eCVT, DCA, MCT, EV, DHT
    return (
      /^\d*AT$/.test(actual) ||
      /^\d*AMT$/.test(actual) ||
      /^\d*DCA$/.test(actual) ||
      /^\d*MCT$/.test(actual) ||
      /^\d*EV$/.test(actual) ||
      actual === 'CVT' ||
      actual === 'ECVT' ||
      actual === 'DHT'
    );
  }
  if (query === 'AMT') {
    return /^\d*AMT$/.test(actual);
  }
  if (query === 'IMT') {
    return /^\d*IMT$/.test(actual);
  }
  if (query === 'DCA' || query === 'DCT') {
    return /^\d*DCA$/.test(actual) || /^\d*DCT$/.test(actual);
  }
  if (query === 'EV') {
    return /^\d*EV$/.test(actual);
  }
  return false;
}

export function buildCatalogueIndex(catalogue: Catalogue): CatalogueIndex {
  const modelsById = new Map<string, Model>();
  const modelSummaries: ModelSummary[] = [];
  const variants: FlattenedVariant[] = [];
  const brandStats = new Map<
    string,
    { brand: string; modelCount: number; variantCount: number }
  >();

  for (const model of catalogue.models) {
    modelsById.set(model.id.toLowerCase(), model);

    const engines = Array.isArray(model.engines) ? model.engines : [];
    const trims = Array.isArray(model.trims) ? model.trims : [];
    const modelVariants = Array.isArray(model.variants) ? model.variants : [];

    const enginesById = new Map<string, Engine>();
    const fuelSet = new Set<string>();
    for (const engine of engines) {
      enginesById.set(engine.id, engine);
      if (typeof engine.fuel === 'string' && engine.fuel.trim()) {
        fuelSet.add(engine.fuel.trim().toLowerCase());
      }
    }

    const trimsById = new Map<string, Trim>();
    for (const trim of trims) {
      trimsById.set(trim.id, trim);
    }

    let minPrice: number | undefined;
    let maxPrice: number | undefined;

    for (const variant of modelVariants) {
      const engine = enginesById.get(variant.engineId) ?? null;
      const trim = trimsById.get(variant.trimId) ?? null;

      const validPrice =
        typeof variant.price === 'number' && Number.isFinite(variant.price)
          ? variant.price
          : undefined;

      if (validPrice !== undefined) {
        if (minPrice === undefined || validPrice < minPrice) {
          minPrice = validPrice;
        }
        if (maxPrice === undefined || validPrice > maxPrice) {
          maxPrice = validPrice;
        }
      }

      const flattened: FlattenedVariant = {
        modelId: model.id,
        variantId: variant.id,
        brand: model.brand,
        modelName: model.name,
        ...(model.bodyType !== undefined ? { bodyType: model.bodyType } : {}),
        ...(model.bodyStyle !== undefined
          ? { bodyStyle: model.bodyStyle }
          : {}),
        ...(typeof model.seats === 'number' ? { seats: model.seats } : {}),
        ...(engine?.fuel ? { fuel: engine.fuel } : {}),
        ...(variant.transmission !== undefined
          ? { transmission: variant.transmission }
          : {}),
        ...(validPrice !== undefined ? { price: validPrice } : {}),
        url: variant.url,
        ...(variant.launch !== undefined ? { launch: variant.launch } : {}),
        engine: engine
          ? {
              id: engine.id,
              name: engine.name,
              fuel: engine.fuel,
              ...(engine.powerPs !== undefined
                ? { powerPs: engine.powerPs }
                : {}),
              ...(engine.torqueNm !== undefined
                ? { torqueNm: engine.torqueNm }
                : {}),
              ...(engine.driveType !== undefined
                ? { driveType: engine.driveType }
                : {}),
              ...(engine.officialEfficiency !== undefined
                ? { officialEfficiency: engine.officialEfficiency }
                : {}),
              ...(engine.batteryKwh !== undefined
                ? { batteryKwh: engine.batteryKwh }
                : {}),
              ...(engine.rangeKmClaimed !== undefined
                ? { rangeKmClaimed: engine.rangeKmClaimed }
                : {}),
            }
          : null,
        trim: trim
          ? {
              id: trim.id,
              name: trim.name,
              ...(trim.level !== undefined ? { level: trim.level } : {}),
              ...(trim.positioning !== undefined
                ? { positioning: trim.positioning }
                : {}),
              ...(trim.features !== undefined
                ? { features: trim.features }
                : {}),
            }
          : null,
      };

      variants.push(flattened);
    }

    const summary: ModelSummary = {
      id: model.id,
      brand: model.brand,
      name: model.name,
      ...(model.bodyType !== undefined ? { bodyType: model.bodyType } : {}),
      ...(model.bodyStyle !== undefined ? { bodyStyle: model.bodyStyle } : {}),
      ...(typeof model.seats === 'number' ? { seats: model.seats } : {}),
      fuels: [...fuelSet].sort(),
      ...(minPrice !== undefined ? { priceFromLakh: minPrice } : {}),
      ...(maxPrice !== undefined ? { priceToLakh: maxPrice } : {}),
      variantCount: modelVariants.length,
    };
    modelSummaries.push(summary);

    const brandKey = model.brand.toLowerCase();
    const existingBrand = brandStats.get(brandKey);
    if (existingBrand) {
      existingBrand.modelCount += 1;
      existingBrand.variantCount += modelVariants.length;
    } else {
      brandStats.set(brandKey, {
        brand: model.brand,
        modelCount: 1,
        variantCount: modelVariants.length,
      });
    }
  }

  const brands = [...brandStats.values()].sort((a, b) =>
    a.brand.localeCompare(b.brand),
  );

  return {
    catalogue,
    modelsById,
    modelSummaries,
    variants,
    brands,
  };
}

function parseOptionalText(
  searchParams: URLSearchParams,
  key: string,
): QueryParseResult<string | undefined> {
  const raw = searchParams.get(key);
  if (raw === null) return { ok: true, value: undefined };
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, value: undefined };
  if (trimmed.length > MAX_TEXT_FILTER_LENGTH) {
    return {
      ok: false,
      error: `Parameter "${key}" must be at most ${MAX_TEXT_FILTER_LENGTH} characters.`,
    };
  }
  return { ok: true, value: trimmed };
}

function parseOptionalNonNegativeNumber(
  searchParams: URLSearchParams,
  key: string,
): QueryParseResult<number | undefined> {
  const raw = searchParams.get(key);
  if (raw === null || raw.trim() === '') return { ok: true, value: undefined };
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return {
      ok: false,
      error: `Parameter "${key}" must be a non-negative number.`,
    };
  }
  return { ok: true, value: parsed };
}

function parseOptionalInteger(
  searchParams: URLSearchParams,
  key: string,
  min: number,
  max: number,
): QueryParseResult<number | undefined> {
  const raw = searchParams.get(key);
  if (raw === null || raw.trim() === '') return { ok: true, value: undefined };
  if (!/^-?\d+$/.test(raw.trim())) {
    return { ok: false, error: `Parameter "${key}" must be an integer.` };
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return {
      ok: false,
      error: `Parameter "${key}" must be an integer between ${min} and ${max}.`,
    };
  }
  return { ok: true, value: parsed };
}

function parseOptionalBoolean(
  searchParams: URLSearchParams,
  key: string,
): QueryParseResult<boolean | undefined> {
  const raw = searchParams.get(key);
  if (raw === null || raw.trim() === '') return { ok: true, value: undefined };
  const lower = raw.trim().toLowerCase();
  if (lower === 'true') return { ok: true, value: true };
  if (lower === 'false') return { ok: true, value: false };
  return {
    ok: false,
    error: `Parameter "${key}" must be "true" or "false".`,
  };
}

function parsePagination(
  searchParams: URLSearchParams,
): QueryParseResult<{ limit: number; offset: number }> {
  const rawLimit = searchParams.get('limit');
  let limit = DEFAULT_LIMIT;
  if (rawLimit !== null && rawLimit.trim() !== '') {
    if (!/^-?\d+$/.test(rawLimit.trim())) {
      return {
        ok: false,
        error: 'Parameter "limit" must be a positive integer.',
      };
    }
    const parsedLimit = Number.parseInt(rawLimit.trim(), 10);
    if (!Number.isSafeInteger(parsedLimit) || parsedLimit < 1) {
      return {
        ok: false,
        error: 'Parameter "limit" must be at least 1.',
      };
    }
    limit = Math.min(MAX_LIMIT, parsedLimit);
  }

  const rawOffset = searchParams.get('offset');
  let offset = 0;
  if (rawOffset !== null && rawOffset.trim() !== '') {
    if (!/^-?\d+$/.test(rawOffset.trim())) {
      return {
        ok: false,
        error: 'Parameter "offset" must be a non-negative integer.',
      };
    }
    const parsedOffset = Number.parseInt(rawOffset.trim(), 10);
    if (!Number.isSafeInteger(parsedOffset) || parsedOffset < 0) {
      return {
        ok: false,
        error: 'Parameter "offset" must be 0 or greater.',
      };
    }
    offset = parsedOffset;
  }

  return { ok: true, value: { limit, offset } };
}

export function parseCarsQueryParams(
  searchParams: URLSearchParams,
): QueryParseResult<CarsQueryFilters> {
  const brand = parseOptionalText(searchParams, 'brand');
  if (!brand.ok) return brand;

  const bodyStyle = parseOptionalText(searchParams, 'bodyStyle');
  if (!bodyStyle.ok) return bodyStyle;

  const fuel = parseOptionalText(searchParams, 'fuel');
  if (!fuel.ok) return fuel;

  const q = parseOptionalText(searchParams, 'q');
  if (!q.ok) return q;

  const minPrice = parseOptionalNonNegativeNumber(searchParams, 'minPrice');
  if (!minPrice.ok) return minPrice;

  const maxPrice = parseOptionalNonNegativeNumber(searchParams, 'maxPrice');
  if (!maxPrice.ok) return maxPrice;

  if (
    minPrice.value !== undefined &&
    maxPrice.value !== undefined &&
    minPrice.value > maxPrice.value
  ) {
    return {
      ok: false,
      error: 'Parameter "minPrice" cannot be greater than "maxPrice".',
    };
  }

  const seats = parseOptionalInteger(searchParams, 'seats', 1, 20);
  if (!seats.ok) return seats;

  const rawSort = searchParams.get('sort')?.trim();
  let sort: CarsSortOption | undefined;
  if (rawSort) {
    if (
      rawSort !== 'price_asc' &&
      rawSort !== 'price_desc' &&
      rawSort !== 'name'
    ) {
      return {
        ok: false,
        error:
          'Parameter "sort" must be one of "price_asc", "price_desc", or "name".',
      };
    }
    sort = rawSort;
  }

  const pagination = parsePagination(searchParams);
  if (!pagination.ok) return pagination;

  return {
    ok: true,
    value: {
      brand: brand.value,
      bodyStyle: bodyStyle.value,
      fuel: fuel.value,
      q: q.value,
      minPrice: minPrice.value,
      maxPrice: maxPrice.value,
      seats: seats.value,
      sort,
      limit: pagination.value.limit,
      offset: pagination.value.offset,
    },
  };
}

export function parseVariantsQueryParams(
  searchParams: URLSearchParams,
): QueryParseResult<VariantsQueryFilters> {
  const brand = parseOptionalText(searchParams, 'brand');
  if (!brand.ok) return brand;

  const model = parseOptionalText(searchParams, 'model');
  if (!model.ok) return model;

  const transmission = parseOptionalText(searchParams, 'transmission');
  if (!transmission.ok) return transmission;

  const fuel = parseOptionalText(searchParams, 'fuel');
  if (!fuel.ok) return fuel;

  const minPrice = parseOptionalNonNegativeNumber(searchParams, 'minPrice');
  if (!minPrice.ok) return minPrice;

  const maxPrice = parseOptionalNonNegativeNumber(searchParams, 'maxPrice');
  if (!maxPrice.ok) return maxPrice;

  if (
    minPrice.value !== undefined &&
    maxPrice.value !== undefined &&
    minPrice.value > maxPrice.value
  ) {
    return {
      ok: false,
      error: 'Parameter "minPrice" cannot be greater than "maxPrice".',
    };
  }

  const adas = parseOptionalBoolean(searchParams, 'adas');
  if (!adas.ok) return adas;

  const sunroof = parseOptionalBoolean(searchParams, 'sunroof');
  if (!sunroof.ok) return sunroof;

  const minAirbags = parseOptionalInteger(searchParams, 'minAirbags', 0, 20);
  if (!minAirbags.ok) return minAirbags;

  const pagination = parsePagination(searchParams);
  if (!pagination.ok) return pagination;

  return {
    ok: true,
    value: {
      brand: brand.value,
      model: model.value,
      transmission: transmission.value,
      fuel: fuel.value,
      minPrice: minPrice.value,
      maxPrice: maxPrice.value,
      adas: adas.value,
      sunroof: sunroof.value,
      minAirbags: minAirbags.value,
      limit: pagination.value.limit,
      offset: pagination.value.offset,
    },
  };
}

export function queryModels(
  index: CatalogueIndex,
  filters: Partial<CarsQueryFilters> = {},
): { items: ModelSummary[]; total: number } {
  const brandFilter = filters.brand?.trim().toLowerCase();
  const bodyStyleFilter = filters.bodyStyle?.trim().toLowerCase();
  const fuelFilter = filters.fuel?.trim().toLowerCase();
  const qFilter = filters.q?.trim().toLowerCase();
  const { minPrice, maxPrice, seats, sort } = filters;

  const matched = index.modelSummaries.filter((model) => {
    if (brandFilter && model.brand.toLowerCase() !== brandFilter) {
      return false;
    }
    if (
      bodyStyleFilter &&
      (model.bodyStyle?.toLowerCase() ?? '') !== bodyStyleFilter
    ) {
      return false;
    }
    if (fuelFilter && !model.fuels.includes(fuelFilter)) {
      return false;
    }
    if (qFilter) {
      const haystack = `${model.brand} ${model.name} ${model.id}`.toLowerCase();
      if (!haystack.includes(qFilter)) {
        return false;
      }
    }
    if (seats !== undefined && model.seats !== seats) {
      return false;
    }
    if (minPrice !== undefined) {
      if (model.priceToLakh === undefined || model.priceToLakh < minPrice) {
        return false;
      }
    }
    if (maxPrice !== undefined) {
      if (model.priceFromLakh === undefined || model.priceFromLakh > maxPrice) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...matched];
  if (sort === 'price_asc') {
    sorted.sort((a, b) => {
      const pa = a.priceFromLakh ?? Number.POSITIVE_INFINITY;
      const pb = b.priceFromLakh ?? Number.POSITIVE_INFINITY;
      if (pa !== pb) return pa - pb;
      return `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`);
    });
  } else if (sort === 'price_desc') {
    sorted.sort((a, b) => {
      const pa = a.priceToLakh ?? Number.NEGATIVE_INFINITY;
      const pb = b.priceToLakh ?? Number.NEGATIVE_INFINITY;
      if (pa !== pb) return pb - pa;
      return `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`);
    });
  } else if (sort === 'name') {
    sorted.sort((a, b) =>
      `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`),
    );
  }

  const limit = Math.min(MAX_LIMIT, Math.max(1, filters.limit ?? DEFAULT_LIMIT));
  const offset = Math.max(0, filters.offset ?? 0);

  return {
    items: sorted.slice(offset, offset + limit),
    total: sorted.length,
  };
}

export function queryVariants(
  index: CatalogueIndex,
  filters: Partial<VariantsQueryFilters> = {},
): { items: FlattenedVariant[]; total: number } {
  const brandFilter = filters.brand?.trim().toLowerCase();
  const modelFilter = filters.model?.trim().toLowerCase();
  const transmissionFilter = filters.transmission?.trim();
  const fuelFilter = filters.fuel?.trim().toLowerCase();
  const { minPrice, maxPrice, adas, sunroof, minAirbags } = filters;

  const matched = index.variants.filter((variant) => {
    if (brandFilter && variant.brand.toLowerCase() !== brandFilter) {
      return false;
    }
    if (modelFilter) {
      const idMatch = variant.modelId.toLowerCase() === modelFilter;
      const nameMatch = variant.modelName.toLowerCase() === modelFilter;
      if (!idMatch && !nameMatch) {
        return false;
      }
    }
    if (
      transmissionFilter &&
      !matchesTransmission(variant.transmission, transmissionFilter)
    ) {
      return false;
    }
    if (fuelFilter && (variant.fuel?.toLowerCase() ?? '') !== fuelFilter) {
      return false;
    }
    if (minPrice !== undefined) {
      if (variant.price === undefined || variant.price < minPrice) {
        return false;
      }
    }
    if (maxPrice !== undefined) {
      if (variant.price === undefined || variant.price > maxPrice) {
        return false;
      }
    }
    if (adas !== undefined) {
      if (hasAdas(variant.trim?.features) !== adas) {
        return false;
      }
    }
    if (sunroof !== undefined) {
      if (hasSunroof(variant.trim?.features) !== sunroof) {
        return false;
      }
    }
    if (minAirbags !== undefined) {
      const airbags = variant.trim?.features?.airbags;
      if (typeof airbags !== 'number' || airbags < minAirbags) {
        return false;
      }
    }
    return true;
  });

  const limit = Math.min(MAX_LIMIT, Math.max(1, filters.limit ?? DEFAULT_LIMIT));
  const offset = Math.max(0, filters.offset ?? 0);

  return {
    items: matched.slice(offset, offset + limit),
    total: matched.length,
  };
}
