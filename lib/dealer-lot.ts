import {
  BROWSE_SORT_OPTIONS,
  BUDGET_PRESETS,
  type BrowseSort,
  type BudgetPreset,
} from './browse-filters';
import { CAR_BODY_TYPES, type CarBodyType } from './car-validation';

export interface DealerLotFilters {
  budget: BudgetPreset['id'] | '';
  body: CarBodyType | '';
  sort: BrowseSort;
}

export interface DealerLotSortableCar {
  id: string;
  bodyType: string;
  priceInr: number;
  kmDriven: number;
  createdAt?: string;
}

export interface CollageTileRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const VALID_BODY_SET = new Set<string>(CAR_BODY_TYPES.map((b) => b.value));
const VALID_SORT_SET = new Set<string>(BROWSE_SORT_OPTIONS.map((s) => s.value));
const PRESET_MAP = new Map<string, BudgetPreset>(
  BUDGET_PRESETS.map((p) => [p.id, p])
);

function firstParam(raw: string | string[] | undefined | null): string {
  if (Array.isArray(raw)) return (raw[0] ?? '').trim();
  return (raw ?? '').trim();
}

export function buildDealerLotOgTitle(
  dealerName: string,
  carCount: number,
  area: string
): string {
  const unit = carCount === 1 ? 'car' : 'cars';
  return `${dealerName} · ${carCount} ${unit} in ${area}`;
}

export function buildDealerCatalogueShareMessage(input: {
  dealerName: string;
  area: string;
  carCount: number;
  lotUrl: string;
}): string {
  const title = buildDealerLotOgTitle(
    input.dealerName,
    input.carCount,
    input.area
  );
  return `${title}, Pune. ${input.lotUrl}`;
}

export function buildDealerCatalogueWhatsappUrl(input: {
  dealerName: string;
  area: string;
  carCount: number;
  lotUrl: string;
}): string {
  const text = buildDealerCatalogueShareMessage(input);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function parseDealerLotFilters(
  params: Record<string, string | string[] | undefined>
): DealerLotFilters {
  const budgetRaw = firstParam(params.budget);
  const preset = PRESET_MAP.get(budgetRaw);

  const bodyRaw = firstParam(params.body).toLowerCase();
  const body = (VALID_BODY_SET.has(bodyRaw) ? bodyRaw : '') as CarBodyType | '';

  const sortRaw = firstParam(params.sort);
  const sort = (VALID_SORT_SET.has(sortRaw) ? sortRaw : 'newest') as BrowseSort;

  return {
    budget: preset ? preset.id : '',
    body,
    sort,
  };
}

export function buildDealerLotQueryString(filters: DealerLotFilters): string {
  const sp = new URLSearchParams();
  if (filters.budget) sp.set('budget', filters.budget);
  if (filters.body) sp.set('body', filters.body);
  if (filters.sort && filters.sort !== 'newest') sp.set('sort', filters.sort);
  return sp.toString();
}

export function filterAndSortDealerLotCars<T extends DealerLotSortableCar>(
  cars: readonly T[],
  filters: DealerLotFilters
): T[] {
  const preset = filters.budget ? PRESET_MAP.get(filters.budget) : undefined;

  const filtered = cars.filter((car) => {
    if (preset) {
      if (preset.minPrice !== undefined && car.priceInr < preset.minPrice) {
        return false;
      }
      if (preset.maxPrice !== undefined && car.priceInr > preset.maxPrice) {
        return false;
      }
    }

    if (filters.body && car.bodyType.toLowerCase() !== filters.body) {
      return false;
    }

    return true;
  });

  if (filters.sort === 'price_asc') {
    return [...filtered].sort((a, b) => a.priceInr - b.priceInr);
  }
  if (filters.sort === 'price_desc') {
    return [...filtered].sort((a, b) => b.priceInr - a.priceInr);
  }
  if (filters.sort === 'km_asc') {
    return [...filtered].sort((a, b) => a.kmDriven - b.kmDriven);
  }

  // 'newest' preserves server-provided newest-first order
  return filtered;
}

/**
 * Computes crisp tile rectangles on a 1200x630 canvas with a 4px divider gap
 * for 1 to 4 cover photos.
 */
export function computeCollageTileLayout(
  count: number,
  width = 1200,
  height = 630,
  gap = 4
): CollageTileRect[] {
  const clamped = Math.max(0, Math.min(4, Math.floor(count)));
  if (clamped === 0) return [];
  if (clamped === 1) {
    return [{ left: 0, top: 0, width, height }];
  }

  const halfW = Math.floor((width - gap) / 2);
  const rightW = width - halfW - gap;
  const halfH = Math.floor((height - gap) / 2);
  const bottomH = height - halfH - gap;

  if (clamped === 2) {
    return [
      { left: 0, top: 0, width: halfW, height },
      { left: halfW + gap, top: 0, width: rightW, height },
    ];
  }

  if (clamped === 3) {
    return [
      { left: 0, top: 0, width: halfW, height },
      { left: halfW + gap, top: 0, width: rightW, height: halfH },
      { left: halfW + gap, top: halfH + gap, width: rightW, height: bottomH },
    ];
  }

  return [
    { left: 0, top: 0, width: halfW, height: halfH },
    { left: halfW + gap, top: 0, width: rightW, height: halfH },
    { left: 0, top: halfH + gap, width: halfW, height: bottomH },
    { left: halfW + gap, top: halfH + gap, width: rightW, height: bottomH },
  ];
}
