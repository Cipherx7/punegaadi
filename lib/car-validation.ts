import {
  isValidIndianRegistrationNumber,
  normalizeRegistrationNumber,
} from './registration';
import { isValidOptionalGoogleMapsUrl } from './dealer-profile';

export const CAR_BODY_TYPES = [
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'muv', label: 'MUV' },
  { value: 'coupe', label: 'Coupe' },
  { value: 'pickup', label: 'Pickup' },
  { value: 'other', label: 'Other' },
] as const;

export type CarBodyType = (typeof CAR_BODY_TYPES)[number]['value'];

export const FUEL_OPTIONS = [
  'Petrol',
  'Diesel',
  'CNG',
  'Electric',
  'Hybrid',
] as const;

export const TRANSMISSION_OPTIONS = ['Manual', 'Automatic'] as const;

export const SERVICE_HISTORY_OPTIONS = [
  { value: 'full', label: 'Full' },
  { value: 'partial', label: 'Partial' },
  { value: 'none', label: 'None' },
] as const;

export type ServiceHistory = (typeof SERVICE_HISTORY_OPTIONS)[number]['value'];

export const GUIDED_PHOTO_KINDS = [
  { kind: 'front', label: 'Front' },
  { kind: 'rear', label: 'Rear' },
  { kind: 'left', label: 'Left side' },
  { kind: 'right', label: 'Right side' },
  { kind: 'interior', label: 'Interior' },
  { kind: 'dashboard', label: 'Dashboard' },
  { kind: 'odometer', label: 'Odometer' },
  { kind: 'engine', label: 'Engine bay' },
] as const;

export const ALL_PHOTO_KINDS = [
  'front',
  'rear',
  'left',
  'right',
  'interior',
  'dashboard',
  'odometer',
  'engine',
  'extra',
] as const;

export type CarPhotoKind = (typeof ALL_PHOTO_KINDS)[number];

export interface CarPhotoInput {
  id?: string;
  url: string;
  kind: CarPhotoKind;
  position: number;
}

export interface CarFormInput {
  regNumber: string;
  showRegNumber: boolean;
  plateVisibility: 'shown' | 'hidden';
  make: string;
  model: string;
  variant: string | null;
  bodyType: CarBodyType;
  year: number;
  fuel: string;
  transmission: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  insuranceValidTill: string | null;
  fitnessValidTill: string | null;
  pucValidTill: string | null;
  taxValidTill: string | null;
  insuranceCompany: string | null;
  registeredAt: string | null;
  registeredPlace: string | null;
  rtoCode: string | null;
  manufacturingMonthYr: string | null;
  rcStatus: string | null;
  rcNorms: string | null;
  vehicleClassDesc: string | null;
  seatCapacity: number | null;
  hypothecation: boolean | null;
  financier: string | null;
  rtoNocIssued: boolean | null;
  ownerName: string | null;
  ownerNameMasked: string | null;
  color: string | null;
  keysCount: number | null;
  serviceHistory: ServiceHistory;
  accidentFree: boolean | null;
  pendingWork: string | null;
  pendingWorkIncludedInPrice: boolean | null;
  reasonForSelling: string | null;
  locationSameAsDealer: boolean;
  locationArea: string | null;
  locationAddress: string | null;
  locationMapUrl: string | null;
  status: 'draft' | 'active' | 'sold';
  visibility: 'public' | 'link_only';
  photos: CarPhotoInput[];
}

export function isValidPhotoUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  if (/^\/api\/photos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getPublishBlockers(input: {
  regNumber: string;
  make: string;
  model: string;
  year: number;
  fuel: string;
  transmission: string;
  kmDriven: number;
  priceInr: number;
  photosCount: number;
  locationSameAsDealer?: boolean;
  locationArea?: string;
  locationAddress?: string;
}): string[] {
  const issues: string[] = [];

  if (!isValidIndianRegistrationNumber(input.regNumber)) {
    issues.push('Valid registration number');
  }
  if (!input.make.trim()) {
    issues.push('Car make');
  }
  if (!input.model.trim()) {
    issues.push('Car model');
  }
  if (!Number.isInteger(input.year) || input.year < 1990 || input.year > new Date().getFullYear() + 1) {
    issues.push('Valid manufacturing year');
  }
  if (!input.fuel.trim()) {
    issues.push('Fuel type');
  }
  if (!input.transmission.trim()) {
    issues.push('Transmission');
  }
  if (!Number.isFinite(input.kmDriven) || input.kmDriven < 0) {
    issues.push('KM driven');
  }
  if (!Number.isFinite(input.priceInr) || input.priceInr <= 0) {
    issues.push('Price in rupees');
  }
  if (input.locationSameAsDealer === false) {
    if ((input.locationArea ?? '').trim().length < 2) {
      issues.push('Car location area');
    }
    if ((input.locationAddress ?? '').trim().length < 5) {
      issues.push('Car location address');
    }
  }
  if (input.photosCount < 1) {
    issues.push('At least 1 cover photo');
  }

  return issues;
}

export function reorderPhotos<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

const VALID_BODY_SET = new Set<string>(CAR_BODY_TYPES.map((b) => b.value));
const VALID_HISTORY_SET = new Set<string>(
  SERVICE_HISTORY_OPTIONS.map((s) => s.value)
);
const VALID_KIND_SET = new Set<string>(ALL_PHOTO_KINDS);

function cleanOptionalText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function cleanOptionalDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export function parseCarMutationPayload(
  input: unknown,
  _sellerType: 'dealer' | 'individual' = 'dealer'
): { ok: true; data: CarFormInput } | { ok: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Expected a car object.' };
  }
  const raw = input as Record<string, unknown>;

  const regRaw = typeof raw.regNumber === 'string' ? raw.regNumber : '';
  const regNumber = normalizeRegistrationNumber(regRaw);
  if (!isValidIndianRegistrationNumber(regNumber)) {
    return {
      ok: false,
      error: 'Enter a valid Indian or BH-series registration number.',
    };
  }

  const plateVisibility: 'shown' | 'hidden' =
    raw.plateVisibility === 'hidden' || raw.showRegNumber === false
      ? 'hidden'
      : 'shown';
  const showRegNumber = plateVisibility === 'shown';

  const status =
    raw.status === 'active' || raw.status === 'sold' ? raw.status : 'draft';
  const visibility = raw.visibility === 'link_only' ? 'link_only' : 'public';

  const make = typeof raw.make === 'string' ? raw.make.trim().slice(0, 60) : '';
  const model =
    typeof raw.model === 'string' ? raw.model.trim().slice(0, 80) : '';
  const variant = cleanOptionalText(raw.variant, 80);

  const bodyTypeRaw =
    typeof raw.bodyType === 'string' ? raw.bodyType.toLowerCase() : 'other';
  const bodyType = (
    VALID_BODY_SET.has(bodyTypeRaw) ? bodyTypeRaw : 'other'
  ) as CarBodyType;

  const currentYear = new Date().getFullYear();
  const parsedYear = Number(raw.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 1990 && parsedYear <= currentYear + 1
      ? parsedYear
      : currentYear;

  const fuel = typeof raw.fuel === 'string' ? raw.fuel.trim().slice(0, 30) : '';
  const transmission =
    typeof raw.transmission === 'string'
      ? raw.transmission.trim().slice(0, 30)
      : '';

  const parsedKm = Number(raw.kmDriven);
  const kmDriven =
    Number.isFinite(parsedKm) && parsedKm >= 0 ? Math.round(parsedKm) : 0;

  const parsedOwners = Number(raw.ownerCount);
  const ownerCount =
    Number.isInteger(parsedOwners) && parsedOwners >= 1 && parsedOwners <= 10
      ? parsedOwners
      : 1;

  const parsedPrice = Number(raw.priceInr);
  const priceInr =
    Number.isFinite(parsedPrice) && parsedPrice >= 0
      ? Math.round(parsedPrice)
      : 0;

  const parsedKeys =
    raw.keysCount === null || raw.keysCount === undefined || raw.keysCount === ''
      ? null
      : Number(raw.keysCount);
  const keysCount =
    parsedKeys !== null && Number.isInteger(parsedKeys) && parsedKeys >= 1 && parsedKeys <= 5
      ? parsedKeys
      : null;

  const historyRaw =
    typeof raw.serviceHistory === 'string' ? raw.serviceHistory : 'none';
  const serviceHistory = (
    VALID_HISTORY_SET.has(historyRaw) ? historyRaw : 'none'
  ) as ServiceHistory;

  const accidentFree =
    typeof raw.accidentFree === 'boolean' ? raw.accidentFree : null;

  const pendingWork = cleanOptionalText(raw.pendingWork, 500);
  const pendingWorkIncludedInPrice = pendingWork
    ? typeof raw.pendingWorkIncludedInPrice === 'boolean'
      ? raw.pendingWorkIncludedInPrice
      : null
    : null;

  void _sellerType;
  const reasonForSelling = null;

  const rawPhotos = Array.isArray(raw.photos) ? raw.photos : [];
  const photos: CarPhotoInput[] = [];
  for (let i = 0; i < Math.min(rawPhotos.length, 30); i += 1) {
    const item = rawPhotos[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!isValidPhotoUrl(url)) continue;
    const kindRaw = typeof item.kind === 'string' ? item.kind : 'extra';
    const kind = (VALID_KIND_SET.has(kindRaw) ? kindRaw : 'extra') as CarPhotoKind;
    photos.push({ url, kind, position: photos.length });
  }

  const locationSameAsDealer = raw.locationSameAsDealer !== false;
  const locationArea = locationSameAsDealer
    ? null
    : cleanOptionalText(raw.locationArea, 60);
  const locationAddress = locationSameAsDealer
    ? null
    : cleanOptionalText(raw.locationAddress, 240);
  const rawLocationMapUrl = locationSameAsDealer
    ? null
    : cleanOptionalText(raw.locationMapUrl, 500);
  if (rawLocationMapUrl && !isValidOptionalGoogleMapsUrl(rawLocationMapUrl)) {
    return {
      ok: false,
      error: 'Enter a valid HTTPS Google Maps link for the car location.',
    };
  }
  const locationMapUrl = rawLocationMapUrl;

  if (status === 'active') {
    const blockers = getPublishBlockers({
      regNumber,
      make,
      model,
      year: Number.isInteger(parsedYear) ? parsedYear : 0,
      fuel,
      transmission,
      kmDriven: Number.isFinite(parsedKm) ? parsedKm : -1,
      priceInr,
      photosCount: photos.length,
      locationSameAsDealer,
      locationArea: locationArea ?? '',
      locationAddress: locationAddress ?? '',
    });
    if (blockers.length > 0) {
      return {
        ok: false,
        error: `Complete before publishing: ${blockers.join(', ')}.`,
      };
    }
  }

  const parsedSeatCap =
    raw.seatCapacity === null ||
    raw.seatCapacity === undefined ||
    raw.seatCapacity === ''
      ? null
      : Number(raw.seatCapacity);
  const seatCapacity =
    parsedSeatCap !== null &&
    Number.isInteger(parsedSeatCap) &&
    parsedSeatCap >= 1 &&
    parsedSeatCap <= 20
      ? parsedSeatCap
      : null;

  const hypothecation =
    typeof raw.hypothecation === 'boolean' ? raw.hypothecation : null;
  const rtoNocIssued =
    typeof raw.rtoNocIssued === 'boolean' ? raw.rtoNocIssued : null;

  const rawNorms = cleanOptionalText(raw.rcNorms, 60);
  const rcNorms =
    rawNorms &&
    !/^(not available|na|n\/a|-|null)$/i.test(rawNorms)
      ? rawNorms
      : null;

  return {
    ok: true,
    data: {
      regNumber,
      showRegNumber,
      plateVisibility,
      make: make || 'Pending',
      model: model || 'Draft',
      variant,
      bodyType,
      year,
      fuel: fuel || 'Petrol',
      transmission: transmission || 'Manual',
      kmDriven,
      ownerCount,
      priceInr,
      insuranceValidTill: cleanOptionalDate(raw.insuranceValidTill),
      fitnessValidTill: cleanOptionalDate(raw.fitnessValidTill),
      pucValidTill: cleanOptionalDate(raw.pucValidTill),
      taxValidTill: cleanOptionalDate(raw.taxValidTill),
      insuranceCompany: cleanOptionalText(raw.insuranceCompany, 100),
      registeredAt: cleanOptionalDate(raw.registeredAt),
      registeredPlace: cleanOptionalText(raw.registeredPlace, 100),
      rtoCode: cleanOptionalText(raw.rtoCode, 20),
      manufacturingMonthYr: cleanOptionalText(raw.manufacturingMonthYr, 20),
      rcStatus: cleanOptionalText(raw.rcStatus, 30),
      rcNorms,
      vehicleClassDesc: cleanOptionalText(raw.vehicleClassDesc, 60),
      seatCapacity,
      hypothecation,
      financier: cleanOptionalText(raw.financier, 80),
      rtoNocIssued,
      ownerName:
        cleanOptionalText(raw.ownerName, 100) ??
        cleanOptionalText(raw.ownerNameMasked, 80),
      ownerNameMasked: cleanOptionalText(raw.ownerNameMasked, 80),
      color: cleanOptionalText(raw.color, 40),
      keysCount,
      serviceHistory,
      accidentFree,
      pendingWork,
      pendingWorkIncludedInPrice,
      reasonForSelling,
      locationSameAsDealer,
      locationArea,
      locationAddress,
      locationMapUrl,
      status,
      visibility,
      photos,
    },
  };
}
