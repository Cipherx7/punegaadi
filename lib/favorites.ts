import { parseCarUrlIdentifier } from './registration';

export interface FavoriteCar {
  regNumber: string;
  publicSlug?: string;
  make: string;
  model: string;
  variant: string | null;
  bodyType: string;
  year: number;
  fuel: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  color: string | null;
  dealerName: string;
  area: string;
  coverUrl?: string | null;
  savedAt: string;
}

export type FavoriteCarInput = Omit<FavoriteCar, 'savedAt'>;

const MAX_FAVORITES = 100;
const STORAGE_PREFIX = 'pg_favorites_v1:';

export function getFavoritesStorageKey(phone: string): string {
  const normalized = phone.replace(/[^\d+]/g, '');
  return `${STORAGE_PREFIX}${normalized}`;
}

export function sanitizeBuyerName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function formatBuyerPhoneDisplay(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

export function getBuyerInitials(name: string, phone: string): string {
  const clean = sanitizeBuyerName(name);
  if (clean) {
    const parts = clean.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  const digits = phone.replace(/[^\d]/g, '');
  return digits.slice(-2) || 'PG';
}

function normalizeFavoriteKey(raw: string): string {
  const parsed = parseCarUrlIdentifier(raw);
  return parsed.valid ? parsed.normalized : raw.trim();
}

function isValidFavoriteRecord(value: unknown): value is FavoriteCar {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  const rawKey =
    typeof row.publicSlug === 'string' && row.publicSlug.trim()
      ? row.publicSlug
      : typeof row.regNumber === 'string'
        ? row.regNumber
        : '';
  if (!rawKey) return false;
  const parsedKey = parseCarUrlIdentifier(rawKey);
  if (!parsedKey.valid) return false;

  return (
    typeof row.make === 'string' &&
    row.make.trim().length > 0 &&
    typeof row.model === 'string' &&
    row.model.trim().length > 0 &&
    (row.variant === null || typeof row.variant === 'string') &&
    typeof row.bodyType === 'string' &&
    typeof row.year === 'number' &&
    Number.isFinite(row.year) &&
    typeof row.fuel === 'string' &&
    typeof row.kmDriven === 'number' &&
    Number.isFinite(row.kmDriven) &&
    typeof row.ownerCount === 'number' &&
    Number.isFinite(row.ownerCount) &&
    typeof row.priceInr === 'number' &&
    Number.isFinite(row.priceInr) &&
    (row.color === null || typeof row.color === 'string') &&
    typeof row.dealerName === 'string' &&
    typeof row.area === 'string'
  );
}

export function parseFavoritesJson(raw: string | null): FavoriteCar[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: FavoriteCar[] = [];

    for (const item of parsed) {
      if (!isValidFavoriteRecord(item)) continue;
      const rawKey = item.publicSlug?.trim() || item.regNumber;
      const key = normalizeFavoriteKey(rawKey);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        ...item,
        regNumber: key,
        publicSlug: key,
        coverUrl: typeof item.coverUrl === 'string' ? item.coverUrl : null,
        savedAt:
          typeof item.savedAt === 'string'
            ? item.savedAt
            : new Date().toISOString(),
      });
      if (result.length >= MAX_FAVORITES) break;
    }

    return result;
  } catch {
    return [];
  }
}

export function isCarFavorited(
  list: readonly FavoriteCar[],
  key: string
): boolean {
  const normalized = normalizeFavoriteKey(key);
  return list.some(
    (item) => (item.publicSlug ?? item.regNumber) === normalized || item.regNumber === normalized
  );
}

export function toggleFavoriteCar(
  list: readonly FavoriteCar[],
  car: FavoriteCarInput,
  nowIso: string = new Date().toISOString()
): { next: FavoriteCar[]; saved: boolean } {
  const normalized = normalizeFavoriteKey(car.publicSlug?.trim() || car.regNumber);
  const exists = list.some(
    (item) => (item.publicSlug ?? item.regNumber) === normalized || item.regNumber === normalized
  );
  if (exists) {
    return {
      next: list.filter(
        (item) => (item.publicSlug ?? item.regNumber) !== normalized && item.regNumber !== normalized
      ),
      saved: false,
    };
  }

  const entry: FavoriteCar = {
    ...car,
    regNumber: normalized,
    publicSlug: normalized,
    savedAt: nowIso,
  };
  return {
    next: [entry, ...list].slice(0, MAX_FAVORITES),
    saved: true,
  };
}

export function addFavoriteCar(
  list: readonly FavoriteCar[],
  car: FavoriteCarInput,
  nowIso: string = new Date().toISOString()
): FavoriteCar[] {
  const normalized = normalizeFavoriteKey(car.publicSlug?.trim() || car.regNumber);
  if (
    list.some(
      (item) => (item.publicSlug ?? item.regNumber) === normalized || item.regNumber === normalized
    )
  ) {
    return [...list];
  }
  return [
    {
      ...car,
      regNumber: normalized,
      publicSlug: normalized,
      savedAt: nowIso,
    },
    ...list,
  ].slice(0, MAX_FAVORITES);
}

export function removeFavoriteCar(
  list: readonly FavoriteCar[],
  key: string
): FavoriteCar[] {
  const normalized = normalizeFavoriteKey(key);
  return list.filter(
    (item) => (item.publicSlug ?? item.regNumber) !== normalized && item.regNumber !== normalized
  );
}
