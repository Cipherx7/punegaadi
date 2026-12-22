import { normalizeRegistrationNumber } from './registration';

export const PUNE_AREAS = [
  'Baner',
  'Balewadi',
  'Wakad',
  'Hinjewadi',
  'Aundh',
  'Kothrud',
  'Viman Nagar',
  'Kharadi',
  'Hadapsar',
  'Shivajinagar',
  'Pimpri',
  'Chinchwad',
  'Koregaon Park',
  'Kalyani Nagar',
  'Magarpatta',
  'Kondhwa',
  'Sinhagad Road',
  'Warje',
  'Katraj',
  'Swargate',
  'Camp',
  'Pashan',
  'Bavdhan',
] as const;

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function slugifyDealerName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 48 && SLUG_REGEX.test(slug);
}

/**
 * Normalises an Indian 10-digit mobile number to E.164 (+91XXXXXXXXXX).
 * Returns null if the input is not a valid Indian mobile number.
 */
export function normalizeIndianPhone(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (!INDIAN_MOBILE_REGEX.test(digits)) {
    return null;
  }

  return `+91${digits}`;
}

export function stripIndianCountryCode(e164OrRaw: string): string {
  const normalized = normalizeIndianPhone(e164OrRaw);
  return normalized ? normalized.slice(3) : e164OrRaw.replace(/[^\d]/g, '').slice(-10);
}

export function normalizeEmail(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function isSafeLogoUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (/^\/api\/photos\/[0-9a-f-]{36}$/i.test(url)) {
    return true;
  }
  if (url.length > 700_000) return false;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatRelativeUpdated(
  value: string | Date,
  now: Date = new Date()
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatInventoryUpdatedLabel(
  value: string | Date,
  now: Date = new Date()
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes === 1 ? '1 min ago' : `${minutes} mins ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export interface DealerCarListItem {
  id: string;
  regNumber: string;
  publicSlug: string;
  publicId?: string | null;
  plateVisibility?: 'shown' | 'hidden';
  showRegNumber: boolean;
  make: string;
  model: string;
  variant: string | null;
  year: number;
  kmDriven: number;
  fuel?: string;
  transmission?: string;
  ownerCount?: number;
  color?: string | null;
  keysCount?: number | null;
  accidentFree?: boolean | null;
  pendingWork?: string | null;
  pendingWorkIncludedInPrice?: boolean | null;
  photoCount?: number;
  priceInr: number;
  status: 'draft' | 'active' | 'sold';
  visibility: 'public' | 'link_only';
  updatedAt: string;
  thumbnailUrl: string | null;
  views7d?: number;
  waTaps7d?: number;
}

export type CarStatusFilter = 'all' | 'active' | 'draft' | 'sold';
export type CarVisibilityFilter = 'all' | 'public' | 'link_only';
export type CarPlateFilter = 'all' | 'shown' | 'hidden';
export type CarSortOption =
  | 'updated_desc'
  | 'price_asc'
  | 'price_desc'
  | 'views_desc';

export const CAR_SORT_OPTIONS: readonly {
  value: CarSortOption;
  label: string;
}[] = [
  { value: 'updated_desc', label: 'Recently updated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'views_desc', label: 'Most views (7d)' },
] as const;

export function getDraftNextHint(
  car: Pick<
    DealerCarListItem,
    'photoCount' | 'priceInr' | 'kmDriven' | 'make' | 'model' | 'fuel' | 'transmission'
  >
): string {
  if ((car.photoCount ?? (car.make ? 0 : 0)) < 1) {
    return 'Add photos';
  }
  if (!Number.isFinite(car.priceInr) || car.priceInr <= 0) {
    return 'Set price';
  }
  if (!Number.isFinite(car.kmDriven) || car.kmDriven < 0) {
    return 'Add KM';
  }
  if (
    !car.make.trim() ||
    !car.model.trim() ||
    (car.fuel !== undefined && !car.fuel.trim()) ||
    (car.transmission !== undefined && !car.transmission.trim())
  ) {
    return 'Finish details';
  }
  return 'Ready to publish';
}

export function filterDealerCars(
  cars: readonly DealerCarListItem[],
  filters: {
    status: CarStatusFilter;
    searchReg: string;
    visibility?: CarVisibilityFilter;
    plate?: CarPlateFilter;
    sort?: CarSortOption;
  }
): DealerCarListItem[] {
  const normalizedRegQuery = normalizeRegistrationNumber(filters.searchReg);
  const textQuery = filters.searchReg.trim().toLowerCase();
  const visibilityFilter = filters.visibility ?? 'all';
  const plateFilter = filters.plate ?? 'all';

  const matched = cars.filter((car) => {
    if (filters.status !== 'all' && car.status !== filters.status) {
      return false;
    }

    if (visibilityFilter !== 'all' && car.visibility !== visibilityFilter) {
      return false;
    }

    if (plateFilter === 'shown' && !car.showRegNumber) {
      return false;
    }
    if (plateFilter === 'hidden' && car.showRegNumber) {
      return false;
    }

    if (textQuery) {
      const regMatches =
        Boolean(normalizedRegQuery) && car.regNumber.includes(normalizedRegQuery);
      const titleText =
        `${car.year} ${car.make} ${car.model} ${car.variant ?? ''}`.toLowerCase();
      const titleMatches = titleText.includes(textQuery);
      return regMatches || titleMatches;
    }

    return true;
  });

  const sort = filters.sort ?? 'updated_desc';
  if (sort === 'updated_desc' && !filters.sort) {
    return matched;
  }

  return [...matched].sort((a, b) => {
    if (sort === 'price_asc') {
      return a.priceInr - b.priceInr;
    }
    if (sort === 'price_desc') {
      return b.priceInr - a.priceInr;
    }
    if (sort === 'views_desc') {
      const diff = (b.views7d ?? 0) - (a.views7d ?? 0);
      if (diff !== 0) return diff;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export interface DealerInventoryPortfolio {
  activeValueInr: number;
  draftValueInr: number;
  soldValueInr: number;
  totalInStockValueInr: number;
  activeCount: number;
  inStockCount: number;
}

export function computeDealerInventoryPortfolio(
  cars: readonly Pick<DealerCarListItem, 'status' | 'priceInr'>[]
): DealerInventoryPortfolio {
  let activeValueInr = 0;
  let draftValueInr = 0;
  let soldValueInr = 0;
  let activeCount = 0;
  let inStockCount = 0;

  for (const car of cars) {
    const price =
      Number.isFinite(car.priceInr) && car.priceInr > 0
        ? Math.round(car.priceInr)
        : 0;

    if (car.status === 'active') {
      activeValueInr += price;
      activeCount += 1;
      inStockCount += 1;
    } else if (car.status === 'draft') {
      draftValueInr += price;
      inStockCount += 1;
    } else if (car.status === 'sold') {
      soldValueInr += price;
    }
  }

  return {
    activeValueInr,
    draftValueInr,
    soldValueInr,
    totalInStockValueInr: activeValueInr + draftValueInr,
    activeCount,
    inStockCount,
  };
}

export type LegalRegType =
  | 'gstin'
  | 'cin'
  | 'shop_act'
  | 'udyam'
  | 'llpin'
  | 'pan'
  | 'other';

export const LEGAL_REG_TYPES: readonly {
  value: LegalRegType;
  label: string;
  placeholder: string;
  hint: string;
}[] = [
  {
    value: 'gstin',
    label: 'GSTIN',
    placeholder: '27ABCDE1234F1Z5',
    hint: '15-character GST Identification Number',
  },
  {
    value: 'shop_act',
    label: 'Shop Act / Gumasta',
    placeholder: 'MH-PUN-2023-123456',
    hint: 'Maharashtra Shops & Establishments registration number',
  },
  {
    value: 'udyam',
    label: 'Udyam / MSME',
    placeholder: 'UDYAM-MH-26-0012345',
    hint: 'Format: UDYAM-XX-00-0000000',
  },
  {
    value: 'cin',
    label: 'CIN (MCA)',
    placeholder: 'U50100MH2020PTC123456',
    hint: '21-character Corporate Identity Number',
  },
  {
    value: 'llpin',
    label: 'LLPIN',
    placeholder: 'AAA-1234',
    hint: 'Format: AAA-1234',
  },
  {
    value: 'pan',
    label: 'Business PAN',
    placeholder: 'ABCDE1234F',
    hint: '10-character PAN',
  },
  {
    value: 'other',
    label: 'Other official reg.',
    placeholder: 'Official registration number',
    hint: '4–32 letters, numbers, hyphens, or slashes',
  },
] as const;

export const LEGAL_REG_TYPE_LABELS: Record<LegalRegType, string> =
  Object.fromEntries(
    LEGAL_REG_TYPES.map((t) => [t.value, t.label])
  ) as Record<LegalRegType, string>;

export function isValidLegalRegType(value: unknown): value is LegalRegType {
  return (
    typeof value === 'string' &&
    LEGAL_REG_TYPES.some((item) => item.value === value)
  );
}

export function normalizeLegalRegNumber(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
const UDYAM_REGEX = /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/;
const LLPIN_REGEX = /^[A-Z]{3}-[0-9]{4}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GENERIC_REG_REGEX = /^[A-Z0-9][A-Z0-9/-]{3,31}$/;

export function validateLegalRegNumber(
  type: LegalRegType,
  raw: string
): { valid: boolean; normalized: string; error?: string } {
  const normalized = normalizeLegalRegNumber(raw);
  if (!normalized) {
    return { valid: false, normalized: '', error: 'Enter the registration number.' };
  }

  switch (type) {
    case 'gstin':
      return GSTIN_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Enter a valid 15-character GSTIN (e.g. 27ABCDE1234F1Z5).',
          };
    case 'cin':
      return CIN_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Enter a valid 21-character MCA CIN.',
          };
    case 'udyam':
      return UDYAM_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Enter a valid Udyam number (e.g. UDYAM-MH-26-0012345).',
          };
    case 'llpin':
      return LLPIN_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Enter a valid LLPIN (e.g. AAA-1234).',
          };
    case 'pan':
      return PAN_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Enter a valid 10-character PAN (e.g. ABCDE1234F).',
          };
    case 'shop_act':
    case 'other':
      return GENERIC_REG_REGEX.test(normalized)
        ? { valid: true, normalized }
        : {
            valid: false,
            normalized,
            error: 'Use 4–32 letters, numbers, hyphens, or slashes.',
          };
  }
}

export function normalizeIndianPincode(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (!/^[1-9]\d{5}$/.test(digits)) {
    return null;
  }
  return digits;
}

export function isSafeMapUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (url.length > 500) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidRequiredMapUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'maps.google.com' ||
      host === 'www.google.com' ||
      host === 'google.com' ||
      host === 'maps.app.goo.gl' ||
      host === 'goo.gl' ||
      host.endsWith('.google.com') ||
      host.endsWith('.google.co.in')
    );
  } catch {
    return false;
  }
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  const safeLat = Math.max(-90, Math.min(90, lat)).toFixed(6);
  const safeLng = Math.max(-180, Math.min(180, lng)).toFixed(6);
  return `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;
}

export function extractCoordsFromMapUrl(
  url: string | null | undefined
): { lat: number; lng: number } | null {
  if (!url) return null;
  const queryMatch = url.match(/[?&](?:query|q)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { lat, lng };
    }
  }
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { lat, lng };
    }
  }
  return null;
}

export function maskLegalRegNumber(regNumber: string): string {
  const cleaned = normalizeLegalRegNumber(regNumber);
  if (cleaned.length <= 6) return cleaned;
  return `${cleaned.slice(0, 4)}${'•'.repeat(Math.max(2, cleaned.length - 7))}${cleaned.slice(-3)}`;
}

