import { CAR_BODY_TYPES, type CarBodyType } from './car-validation';

export interface BudgetPreset {
  id: 'under-3' | '3-6' | '6-10' | '10-20' | '20-plus';
  label: string;
  minPrice?: number;
  maxPrice?: number;
}

export const BUDGET_PRESETS: readonly BudgetPreset[] = [
  { id: 'under-3', label: 'Under 3L', maxPrice: 300_000 },
  { id: '3-6', label: '3 to 6L', minPrice: 300_000, maxPrice: 600_000 },
  { id: '6-10', label: '6 to 10L', minPrice: 600_000, maxPrice: 1_000_000 },
  { id: '10-20', label: '10 to 20L', minPrice: 1_000_000, maxPrice: 2_000_000 },
  { id: '20-plus', label: '20L+', minPrice: 2_000_000 },
] as const;

export const BROWSE_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest listed' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'km_asc', label: 'Lowest km' },
] as const;

export type BrowseSort = (typeof BROWSE_SORT_OPTIONS)[number]['value'];
export type OwnersFilter = '' | '1' | '2' | '3+';

export interface BrowseFilters {
  q: string;
  budget: BudgetPreset['id'] | '';
  minPrice: number | null;
  maxPrice: number | null;
  body: CarBodyType | '';
  make: string;
  model: string;
  fuel: string;
  transmission: string;
  owners: OwnersFilter;
  minYear: number | null;
  maxYear: number | null;
  minKm: number | null;
  maxKm: number | null;
  dealer: string;
  area: string;
  sort: BrowseSort;
}

const VALID_BODY_SET = new Set<string>(CAR_BODY_TYPES.map((b) => b.value));
const VALID_SORT_SET = new Set<string>(BROWSE_SORT_OPTIONS.map((s) => s.value));
const PRESET_MAP = new Map<string, BudgetPreset>(
  BUDGET_PRESETS.map((p) => [p.id, p])
);

function firstParam(
  raw: string | string[] | undefined | null
): string {
  if (Array.isArray(raw)) return (raw[0] ?? '').trim();
  return (raw ?? '').trim();
}

function parseOptionalInt(raw: string): number | null {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

export function parseBrowseFilters(
  params: Record<string, string | string[] | undefined>
): BrowseFilters {
  const budgetRaw = firstParam(params.budget);
  const preset = PRESET_MAP.get(budgetRaw);

  let minPrice = parseOptionalInt(firstParam(params.minPrice));
  let maxPrice = parseOptionalInt(firstParam(params.maxPrice));

  if (preset) {
    if (minPrice === null && preset.minPrice !== undefined) {
      minPrice = preset.minPrice;
    }
    if (maxPrice === null && preset.maxPrice !== undefined) {
      maxPrice = preset.maxPrice;
    }
  }

  const bodyRaw = firstParam(params.body).toLowerCase();
  const body = (VALID_BODY_SET.has(bodyRaw) ? bodyRaw : '') as CarBodyType | '';

  const ownersRaw = firstParam(params.owners);
  const owners: OwnersFilter =
    ownersRaw === '1' || ownersRaw === '2' || ownersRaw === '3+'
      ? ownersRaw
      : '';

  const sortRaw = firstParam(params.sort);
  const sort = (VALID_SORT_SET.has(sortRaw) ? sortRaw : 'newest') as BrowseSort;

  return {
    q: firstParam(params.q).slice(0, 80),
    budget: preset ? preset.id : '',
    minPrice,
    maxPrice,
    body,
    make: firstParam(params.make).slice(0, 60),
    model: firstParam(params.model).slice(0, 80),
    fuel: firstParam(params.fuel).slice(0, 30),
    transmission: firstParam(params.transmission).slice(0, 30),
    owners,
    minYear: parseOptionalInt(firstParam(params.minYear)),
    maxYear: parseOptionalInt(firstParam(params.maxYear)),
    minKm: parseOptionalInt(firstParam(params.minKm)),
    maxKm: parseOptionalInt(firstParam(params.maxKm)),
    dealer: firstParam(params.dealer).slice(0, 60),
    area: firstParam(params.area).slice(0, 60),
    sort,
  };
}

export function buildBrowseQueryString(
  filters: Partial<BrowseFilters>
): string {
  const sp = new URLSearchParams();

  if (filters.q) sp.set('q', filters.q);
  if (filters.budget) {
    sp.set('budget', filters.budget);
  }
  const preset = filters.budget ? PRESET_MAP.get(filters.budget) : undefined;
  if (filters.minPrice != null && filters.minPrice !== preset?.minPrice) {
    sp.set('minPrice', String(filters.minPrice));
  }
  if (filters.maxPrice != null && filters.maxPrice !== preset?.maxPrice) {
    sp.set('maxPrice', String(filters.maxPrice));
  }
  if (filters.body) sp.set('body', filters.body);
  if (filters.make) sp.set('make', filters.make);
  if (filters.model) sp.set('model', filters.model);
  if (filters.fuel) sp.set('fuel', filters.fuel);
  if (filters.transmission) sp.set('transmission', filters.transmission);
  if (filters.owners) sp.set('owners', filters.owners);
  if (filters.minYear != null) sp.set('minYear', String(filters.minYear));
  if (filters.maxYear != null) sp.set('maxYear', String(filters.maxYear));
  if (filters.minKm != null) sp.set('minKm', String(filters.minKm));
  if (filters.maxKm != null) sp.set('maxKm', String(filters.maxKm));
  if (filters.dealer) sp.set('dealer', filters.dealer);
  if (filters.area) sp.set('area', filters.area);
  if (filters.sort && filters.sort !== 'newest') sp.set('sort', filters.sort);

  return sp.toString();
}

export function buildBrowseHref(filters: Partial<BrowseFilters>): string {
  const qs = buildBrowseQueryString(filters);
  return qs ? `/cars?${qs}` : '/cars';
}

export function countActiveBrowseFilters(filters: BrowseFilters): number {
  let count = 0;
  if (filters.q) count += 1;
  if (filters.budget || filters.minPrice != null || filters.maxPrice != null)
    count += 1;
  if (filters.body) count += 1;
  if (filters.make) count += 1;
  if (filters.model) count += 1;
  if (filters.fuel) count += 1;
  if (filters.transmission) count += 1;
  if (filters.owners) count += 1;
  if (filters.minYear != null || filters.maxYear != null) count += 1;
  if (filters.minKm != null || filters.maxKm != null) count += 1;
  if (filters.dealer) count += 1;
  if (filters.area) count += 1;
  return count;
}
