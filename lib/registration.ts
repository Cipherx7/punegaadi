export const STANDARD_INDIAN_PLATE_REGEX = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$/;
export const BH_SERIES_PLATE_REGEX = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;
export const OPAQUE_CAR_SLUG_REGEX = /^car-[a-z0-9]{6,16}$/;
export const PUBLIC_CAR_ID_REGEX = /^[a-z0-9]{8}$/;
export const HIDDEN_CAR_PATH_REGEX = /^c\/([a-z0-9]{8})$/;

export type RegistrationFormat = 'standard' | 'bh';
export type PlateVisibility = 'shown' | 'hidden';

export interface ParsedRegistration {
  normalized: string;
  valid: boolean;
  format: RegistrationFormat | null;
}

export interface ParsedCarUrlIdentifier {
  normalized: string;
  valid: boolean;
  kind: 'reg' | 'opaque' | null;
}

/**
 * Normalises Indian registration numbers to uppercase with all whitespace
 * and hyphens removed.
 */
export function normalizeRegistrationNumber(raw: string): string {
  return raw.replace(/[\s-]+/g, '').trim().toUpperCase();
}

/**
 * Validates standard Indian plates (e.g. MH12AB1234) and BH-series plates
 * (e.g. 22BH1234AA).
 */
export function parseRegistrationNumber(raw: string): ParsedRegistration {
  const normalized = normalizeRegistrationNumber(raw);

  if (BH_SERIES_PLATE_REGEX.test(normalized)) {
    return { normalized, valid: true, format: 'bh' };
  }

  if (STANDARD_INDIAN_PLATE_REGEX.test(normalized)) {
    return { normalized, valid: true, format: 'standard' };
  }

  return { normalized, valid: false, format: null };
}

export function isValidIndianRegistrationNumber(raw: string): boolean {
  return parseRegistrationNumber(raw).valid;
}

export function isValidOpaqueCarSlug(raw: string): boolean {
  return OPAQUE_CAR_SLUG_REGEX.test(raw.trim().toLowerCase());
}

export function isValidPublicCarId(raw: string): boolean {
  return PUBLIC_CAR_ID_REGEX.test(raw.trim().toLowerCase());
}

/**
 * Parses a public car URL segment:
 * - hidden plate path (`c/k7m2p9x4` or 8-char `k7m2p9x4` when not a valid plate)
 * - legacy opaque slug (`car-8f3k2p9m`)
 * - standard/BH-series Indian registration plate (`MH12AB1234`)
 */
export function parseCarUrlIdentifier(raw: string): ParsedCarUrlIdentifier {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  const hiddenMatch = lower.match(HIDDEN_CAR_PATH_REGEX);
  if (hiddenMatch) {
    return { normalized: `c/${hiddenMatch[1]}`, valid: true, kind: 'opaque' };
  }

  if (OPAQUE_CAR_SLUG_REGEX.test(lower)) {
    return { normalized: lower, valid: true, kind: 'opaque' };
  }

  const reg = parseRegistrationNumber(trimmed);
  if (reg.valid) {
    return { normalized: reg.normalized, valid: true, kind: 'reg' };
  }

  if (PUBLIC_CAR_ID_REGEX.test(lower)) {
    return { normalized: `c/${lower}`, valid: true, kind: 'opaque' };
  }

  return { normalized: '', valid: false, kind: null };
}

/**
 * Formats a normalised registration number with clean visual grouping for display.
 */
export function formatRegistrationDisplay(raw: string): string {
  const { normalized, valid, format } = parseRegistrationNumber(raw);
  if (!valid) return normalized;

  if (format === 'bh') {
    const match = normalized.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
    return match ? `${match[1]} ${match[2]} ${match[3]} ${match[4]}` : normalized;
  }

  const match = normalized.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/);
  if (!match) return normalized;
  return [match[1], match[2], match[3], match[4]].filter(Boolean).join(' ');
}

/**
 * Masks an Indian RC plate so only the state + RTO district (or BH year prefix)
 * remains visible publicly (e.g. "MH12AB1234" -> "MH 12 •• ••••").
 */
export function maskRegistrationNumber(raw: string): string {
  const { normalized, valid, format } = parseRegistrationNumber(raw);
  if (!valid) return 'RC hidden';

  if (format === 'bh') {
    const match = normalized.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
    return match ? `${match[1]} ${match[2]} •••• ••` : '•• BH •••• ••';
  }

  const match = normalized.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/);
  if (!match) return '•• •• ••••';
  return `${match[1]} ${match[2]} •• ••••`;
}

/**
 * Returns the public display label for a car's RC number depending on whether
 * the seller chose to disclose it.
 */
export function formatPublicRegistrationLabel(
  regNumber: string | null | undefined,
  showRegNumber: boolean
): string {
  if (!regNumber) return 'RC hidden';
  return showRegNumber
    ? formatRegistrationDisplay(regNumber)
    : maskRegistrationNumber(regNumber);
}

/**
 * Resolves the canonical public path segment (`MH14FW8044` when shown,
 * `c/<publicId>` when hidden) without exposing hidden registration plates.
 */
export function resolveCarPublicPathSegment(input: {
  regNumber: string;
  plateVisibility: PlateVisibility;
  publicId: string | null | undefined;
  publicSlug: string | null | undefined;
}): string {
  if (input.plateVisibility === 'hidden') {
    if (input.publicId && isValidPublicCarId(input.publicId)) {
      return `c/${input.publicId.toLowerCase()}`;
    }
    if (input.publicSlug && input.publicSlug !== input.regNumber) {
      return input.publicSlug;
    }
    return '';
  }
  return normalizeRegistrationNumber(input.regNumber);
}

/**
 * Resolves URL state across create and Shown <-> Hidden transitions:
 * - Shown -> Hidden: creates a fresh 8-char `public_id` (`/c/{id}`), stopping `/{REG}` (404).
 * - Hidden -> Shown: switches `publicSlug` to `/{REG}` while retaining `public_id` so `/c/{id}` 301 redirects to `/{REG}`.
 */
export function resolveCarUrlTransition(input: {
  previousPlateVisibility?: PlateVisibility | null;
  previousPublicId?: string | null;
  nextPlateVisibility: PlateVisibility;
  regNumber: string;
  generateNewPublicId: () => string;
}): {
  plateVisibility: PlateVisibility;
  showRegNumber: boolean;
  publicId: string | null;
  publicSlug: string;
} {
  const normalizedReg = normalizeRegistrationNumber(input.regNumber);

  if (input.nextPlateVisibility === 'hidden') {
    const keepExistingId =
      input.previousPlateVisibility === 'hidden' &&
      input.previousPublicId &&
      isValidPublicCarId(input.previousPublicId);

    const publicId = keepExistingId
      ? input.previousPublicId!.toLowerCase()
      : input.generateNewPublicId().toLowerCase();

    return {
      plateVisibility: 'hidden',
      showRegNumber: false,
      publicId,
      publicSlug: `c/${publicId}`,
    };
  }

  const preservedPublicId =
    input.previousPublicId && isValidPublicCarId(input.previousPublicId)
      ? input.previousPublicId.toLowerCase()
      : null;

  return {
    plateVisibility: 'shown',
    showRegNumber: true,
    publicId: preservedPublicId,
    publicSlug: normalizedReg,
  };
}

/**
 * Determines the initial permanent public URL slug when a car is first created.
 */
export function resolveInitialCarPublicSlug(input: {
  regNumber: string;
  showRegNumber: boolean;
  opaqueSlug: string;
}): string {
  return input.showRegNumber
    ? normalizeRegistrationNumber(input.regNumber)
    : input.opaqueSlug.trim().toLowerCase();
}

/**
 * Legacy helper retained for compatibility tests.
 */
export function resolveImmutableCarPublicSlug(input: {
  existingPublicSlug: string | null | undefined;
  regNumber: string;
  showRegNumber: boolean;
  fallbackOpaqueSlug: string;
}): string {
  const existing = input.existingPublicSlug?.trim();
  if (existing) {
    return existing;
  }
  return resolveInitialCarPublicSlug({
    regNumber: input.regNumber,
    showRegNumber: input.showRegNumber,
    opaqueSlug: input.fallbackOpaqueSlug,
  });
}
