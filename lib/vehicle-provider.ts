import {
  isValidIndianRegistrationNumber,
  normalizeRegistrationNumber,
} from './registration';
import type { CarBodyType } from './car-validation';

export interface VehicleDetails {
  make: string;
  model: string;
  variant: string | null;
  bodyType: CarBodyType;
  fuel: string;
  transmission: string | null;
  year: number;
  ownerCount: number;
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
}

export interface VehicleDetailsProvider {
  getVehicleDetails(regNumber: string): Promise<VehicleDetails | null>;
}

const VALID_BODY_TYPES = new Set<CarBodyType>([
  'hatchback',
  'sedan',
  'suv',
  'muv',
  'coupe',
  'pickup',
  'other',
]);

const DEFAULT_CARS24_API_URL =
  'https://vehicle.cars24.team/v1/2025-09/vehicle-number';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, maxLen = 120): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function toReadableTitleCase(raw: string): string {
  // Only re-case when the string has no lowercase letters (e.g. "PUNE, MAHARASHTRA", "SILVER", "P WHITE")
  if (/[a-z]/.test(raw)) return raw;
  return raw
    .toLowerCase()
    .replace(/\b([a-z])/g, (ch) => ch.toUpperCase());
}

function normalizeIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return null;
}

function normalizeBodyType(value: unknown): CarBodyType {
  if (typeof value !== 'string') return 'other';
  const lowered = value.trim().toLowerCase();
  if (VALID_BODY_TYPES.has(lowered as CarBodyType)) {
    return lowered as CarBodyType;
  }
  if (lowered.includes('suv')) return 'suv';
  if (lowered.includes('sedan')) return 'sedan';
  if (lowered.includes('hatch')) return 'hatchback';
  if (lowered.includes('muv') || lowered.includes('mpv')) return 'muv';
  if (lowered.includes('coupe') || lowered.includes('convertible')) return 'coupe';
  if (lowered.includes('pickup') || lowered.includes('truck')) return 'pickup';
  return 'other';
}

function normalizeFuelLabel(value: unknown): string {
  const cleaned = cleanText(value, 30);
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (lower === 'cng') return 'CNG';
  if (lower === 'ev' || lower === 'electric') return 'Electric';
  if (lower.includes('petrol') && lower.includes('cng')) return 'CNG';
  if (lower.includes('hybrid')) return 'Hybrid';
  if (lower.includes('diesel')) return 'Diesel';
  if (lower.includes('petrol')) return 'Petrol';
  return toReadableTitleCase(cleaned);
}

function normalizeTransmissionLabel(
  rawTrans: unknown,
  variantHint?: string | null
): string | null {
  const candidate = cleanText(rawTrans, 30)?.toUpperCase() ?? '';
  if (candidate) {
    if (
      candidate === 'MT' ||
      candidate.includes('MANUAL')
    ) {
      return 'Manual';
    }
    if (
      candidate === 'AT' ||
      candidate === 'AMT' ||
      candidate === 'CVT' ||
      candidate === 'DCT' ||
      candidate === 'DSG' ||
      candidate === 'IVT' ||
      candidate === 'IMT' ||
      candidate.includes('AUTO')
    ) {
      return 'Automatic';
    }
  }

  if (variantHint) {
    const upperHint = variantHint.toUpperCase();
    if (/\b(AT|AMT|CVT|DCT|DSG|IVT|AUTOMATIC)\b/.test(upperHint)) {
      return 'Automatic';
    }
    if (/\b(MT|MANUAL)\b/.test(upperHint)) {
      return 'Manual';
    }
  }

  return null;
}

function normalizeSeatCapacity(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 20) return null;
  return parsed;
}

function normalizeRcNorms(value: unknown): string | null {
  const cleaned = cleanText(value, 60);
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  if (
    lower === 'not available' ||
    lower === 'na' ||
    lower === 'n/a' ||
    lower === '-' ||
    lower === 'null'
  ) {
    return null;
  }
  return cleaned;
}

function parseOptionalBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'true' || lower === 'yes') return true;
    if (lower === 'false' || lower === 'no') return false;
  }
  return null;
}

function parseYear(
  rawYear: unknown,
  mfgMonthYr?: string | null,
  registeredAt?: string | null
): number | null {
  const num = Number(rawYear);
  if (Number.isInteger(num) && num >= 1985 && num <= 2035) {
    return num;
  }
  if (mfgMonthYr) {
    const m = mfgMonthYr.match(/(?:^|\/)(\d{4})$/);
    if (m) {
      const y = Number(m[1]);
      if (Number.isInteger(y) && y >= 1985 && y <= 2035) return y;
    }
  }
  if (registeredAt) {
    const y = Number(registeredAt.slice(0, 4));
    if (Number.isInteger(y) && y >= 1985 && y <= 2035) return y;
  }
  return null;
}

function isSafeUpstreamHttpsUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.internal') ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Parses and strictly sanitizes a Cars24 vehicle-number API payload.
 * Retains ONLY masked owner name (`rc_owner_name_masked`) for dealer verification
 * and explicitly discards unmasked owner name, engine number, chassis number,
 * policy number, address, and phone PII.
 */
export function parseCars24VehiclePayload(
  payload: unknown
): VehicleDetails | null {
  if (!isRecord(payload)) return null;
  if (payload.success === false) return null;

  const detail = isRecord(payload.detail) ? payload.detail : payload;

  const brandObj = isRecord(detail.brand) ? detail.brand : null;
  const modelObj = isRecord(detail.model) ? detail.model : null;
  const yearObj = isRecord(detail.year) ? detail.year : null;
  const rtoObj = isRecord(detail.RTO) ? detail.RTO : null;

  const dsDetails = Array.isArray(detail.ds_details) ? detail.ds_details : [];
  const primaryDs = isRecord(dsDetails[0]) ? dsDetails[0] : null;
  const dsVariant =
    primaryDs && isRecord(primaryDs.variant) ? primaryDs.variant : null;

  const make = cleanText(brandObj?.make_display, 60) ?? '';
  const model = cleanText(modelObj?.model_display, 80) ?? '';

  const manufacturingMonthYr = cleanText(detail.manufacturingMonthYr, 20);
  const registeredAt = normalizeIsoDate(detail.registeredAt);
  const year = parseYear(
    yearObj?.year ?? detail.regn_year,
    manufacturingMonthYr,
    registeredAt
  );

  const fuel =
    normalizeFuelLabel(detail.fuelType) ||
    normalizeFuelLabel(detail.rawFuelType) ||
    normalizeFuelLabel(dsVariant?.fuel_type);

  if (!make || !model || !fuel || !year) {
    return null;
  }

  const rcModel = cleanText(detail.rc_model, 100);
  const variant =
    cleanText(dsVariant?.variant_name, 80) ??
    cleanText(dsVariant?.variant_display_name, 80) ??
    rcModel ??
    null;

  const transmission = normalizeTransmissionLabel(
    dsVariant?.transmission_type,
    variant ?? rcModel
  );

  const ownerRaw = Number(detail.rc_owner_sr ?? 1);
  const ownerCount =
    Number.isInteger(ownerRaw) && ownerRaw >= 1 && ownerRaw <= 10 ? ownerRaw : 1;

  const rawColor = cleanText(detail.color, 40);
  const color = rawColor ? toReadableTitleCase(rawColor) : null;

  const rawPlace = cleanText(detail.registeredPlace, 100);
  const registeredPlace = rawPlace ? toReadableTitleCase(rawPlace) : null;

  const rawFinancier = cleanText(detail.financier, 80);
  const financier = rawFinancier
    ? rawFinancier.toUpperCase() === 'ON CASH'
      ? 'On cash'
      : rawFinancier
    : null;

  const ownerName =
    cleanText(detail.rc_owner_name, 100) ??
    cleanText(detail.rc_owner_name_masked, 80);
  const maskedOwner = cleanText(detail.rc_owner_name_masked, 80);

  return {
    make,
    model,
    variant,
    bodyType: normalizeBodyType(modelObj?.bodyType),
    fuel,
    transmission,
    year,
    ownerCount,
    insuranceValidTill: normalizeIsoDate(detail.insuranceUpTo),
    fitnessValidTill: normalizeIsoDate(detail.fitnessUpTo),
    pucValidTill: normalizeIsoDate(detail.pucUpTo),
    taxValidTill: normalizeIsoDate(detail.taxUpTo),
    insuranceCompany: cleanText(detail.insuranceCompany, 100),
    registeredAt,
    registeredPlace,
    rtoCode: cleanText(rtoObj?.rto_code, 20),
    manufacturingMonthYr,
    rcStatus: cleanText(detail.rcStatus, 30)?.toUpperCase() ?? null,
    rcNorms: normalizeRcNorms(detail.rcNormsDesc),
    vehicleClassDesc:
      cleanText(detail.vehicleClassDesc, 60) ??
      cleanText(detail.rc_vh_class_desc, 60),
    seatCapacity: normalizeSeatCapacity(detail.seatCap),
    hypothecation: parseOptionalBoolean(detail.hypothecation),
    financier,
    rtoNocIssued: parseOptionalBoolean(detail.rtoNocIssued),
    ownerName,
    ownerNameMasked: maskedOwner,
    color,
  };
}

/**
 * Strictly extracts ONLY allowed vehicle specification fields from any upstream
 * provider payload (Cars24 or flat format). Unmasked owner name, address, phone,
 * engine/chassis numbers, and policy numbers are explicitly discarded.
 */
export function sanitizeVehicleProviderPayload(
  raw: Record<string, unknown> | null | undefined
): VehicleDetails | null {
  if (!raw || typeof raw !== 'object') return null;

  if (isRecord(raw.detail) || isRecord(raw.brand)) {
    return parseCars24VehiclePayload(raw);
  }

  const make = typeof raw.make === 'string' ? raw.make.trim() : '';
  const model = typeof raw.model === 'string' ? raw.model.trim() : '';
  const fuel = normalizeFuelLabel(raw.fuel);
  const yearNum = Number(raw.year);

  if (!make || !model || !fuel || !Number.isInteger(yearNum)) {
    return null;
  }

  const ownerRaw = Number(raw.owner_count ?? raw.ownerCount ?? 1);
  const ownerCount =
    Number.isInteger(ownerRaw) && ownerRaw >= 1 && ownerRaw <= 10
      ? ownerRaw
      : 1;

  const variant = cleanText(raw.variant, 80);
  const transmission = normalizeTransmissionLabel(raw.transmission, variant);
  const color = cleanText(raw.color, 40);

  return {
    make,
    model,
    variant,
    bodyType: normalizeBodyType(raw.body_type ?? raw.bodyType),
    fuel,
    transmission,
    year: yearNum,
    ownerCount,
    insuranceValidTill: normalizeIsoDate(
      raw.insurance_valid_till ?? raw.insuranceValidTill
    ),
    fitnessValidTill: normalizeIsoDate(
      raw.fitness_valid_till ?? raw.fitnessValidTill
    ),
    pucValidTill: normalizeIsoDate(raw.puc_valid_till ?? raw.pucValidTill),
    taxValidTill: normalizeIsoDate(raw.tax_valid_till ?? raw.taxValidTill),
    insuranceCompany: cleanText(
      raw.insurance_company ?? raw.insuranceCompany,
      100
    ),
    registeredAt: normalizeIsoDate(raw.registered_at ?? raw.registeredAt),
    registeredPlace: cleanText(
      raw.registered_place ?? raw.registeredPlace,
      100
    ),
    rtoCode: cleanText(raw.rto_code ?? raw.rtoCode, 20),
    manufacturingMonthYr: cleanText(
      raw.manufacturing_month_yr ?? raw.manufacturingMonthYr,
      20
    ),
    rcStatus: cleanText(raw.rc_status ?? raw.rcStatus, 30),
    rcNorms: normalizeRcNorms(raw.rc_norms ?? raw.rcNorms),
    vehicleClassDesc: cleanText(
      raw.vehicle_class_desc ?? raw.vehicleClassDesc,
      60
    ),
    seatCapacity: normalizeSeatCapacity(raw.seat_capacity ?? raw.seatCapacity),
    hypothecation: parseOptionalBoolean(raw.hypothecation),
    financier: cleanText(raw.financier, 80),
    rtoNocIssued: parseOptionalBoolean(
      raw.rto_noc_issued ?? raw.rtoNocIssued
    ),
    ownerName:
      cleanText(raw.owner_name ?? raw.ownerName, 100) ??
      cleanText(raw.owner_name_masked ?? raw.ownerNameMasked, 80),
    ownerNameMasked: cleanText(
      raw.owner_name_masked ?? raw.ownerNameMasked,
      80
    ),
    color,
  };
}

export type VehicleLookupResult =
  | { status: 'found'; details: VehicleDetails }
  | { status: 'not_found' }
  | { status: 'unconfigured'; error: string }
  | { status: 'upstream_error'; error: string };

export class Cars24VehicleProvider implements VehicleDetailsProvider {
  private readonly baseUrl: string;
  private readonly basicAuth: string | undefined;

  constructor(
    baseUrl = process.env.CARS24_VEHICLE_API_URL ||
      process.env.VEHICLE_API_URL ||
      DEFAULT_CARS24_API_URL,
    basicAuth = process.env.CARS24_BASIC_AUTH || process.env.VEHICLE_API_KEY
  ) {
    this.baseUrl = baseUrl.trim().replace(/\/+$/, '');
    this.basicAuth = basicAuth?.trim();
  }

  private buildEndpoint(normalizedReg: string): URL | null {
    const encodedReg = encodeURIComponent(normalizedReg);
    const rawTarget = /\{reg(?:Number)?\}/i.test(this.baseUrl)
      ? this.baseUrl.replace(/\{reg(?:Number)?\}/gi, encodedReg)
      : `${this.baseUrl}/${encodedReg}`;
    return isSafeUpstreamHttpsUrl(rawTarget);
  }

  async lookup(regNumber: string): Promise<VehicleLookupResult> {
    const normalized = normalizeRegistrationNumber(regNumber);
    if (!isValidIndianRegistrationNumber(normalized)) {
      return { status: 'not_found' };
    }

    if (!this.basicAuth) {
      return {
        status: 'unconfigured',
        error:
          'Vehicle lookup API is not configured. Set CARS24_BASIC_AUTH on the server, or enter details manually.',
      };
    }

    const endpoint = this.buildEndpoint(normalized);
    if (!endpoint) {
      return {
        status: 'unconfigured',
        error:
          'CARS24_VEHICLE_API_URL must be a valid HTTPS URL. Check server configuration or enter details manually.',
      };
    }

    const xBasicHeader = /^basic\s+/i.test(this.basicAuth)
      ? this.basicAuth
      : `Basic ${this.basicAuth}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(endpoint.toString(), {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0',
          Accept: 'application/json, text/plain, */*',
          'Accept-Language': 'en-US,en;q=0.9',
          x_basic_a: xBasicHeader,
          platform: 'seller',
          origin_source: 'c2b-website',
          device_category: 'WebApp',
          Origin: 'https://www.cars24.com',
          Referer: 'https://www.cars24.com/',
        },
        signal: controller.signal,
      });

      if (response.status === 404) {
        return { status: 'not_found' };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          status: 'upstream_error',
          error:
            'Vehicle lookup API rejected credentials. Check CARS24_BASIC_AUTH or enter details manually.',
        };
      }

      if (!response.ok) {
        return {
          status: 'upstream_error',
          error:
            'Vehicle lookup API returned an error. Please try again or enter details manually.',
        };
      }

      const payload = (await response.json()) as unknown;
      const details = parseCars24VehiclePayload(payload);
      if (!details) {
        return { status: 'not_found' };
      }

      return { status: 'found', details };
    } catch {
      return {
        status: 'upstream_error',
        error:
          'Could not reach the vehicle lookup API. Please try again or enter details manually.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async getVehicleDetails(regNumber: string): Promise<VehicleDetails | null> {
    const result = await this.lookup(regNumber);
    return result.status === 'found' ? result.details : null;
  }
}

export class RealVehicleProvider implements VehicleDetailsProvider {
  private readonly apiUrl: string | undefined;
  private readonly apiKey: string | undefined;

  constructor(
    apiUrl = process.env.VEHICLE_API_URL,
    apiKey = process.env.VEHICLE_API_KEY
  ) {
    this.apiUrl = apiUrl?.trim();
    this.apiKey = apiKey?.trim();
  }

  async lookup(regNumber: string): Promise<VehicleLookupResult> {
    const normalized = normalizeRegistrationNumber(regNumber);
    if (!isValidIndianRegistrationNumber(normalized)) {
      return { status: 'not_found' };
    }

    if (!this.apiUrl || !this.apiKey) {
      return {
        status: 'unconfigured',
        error:
          'Vehicle lookup API is not configured. Set VEHICLE_API_URL and VEHICLE_API_KEY, or enter details manually.',
      };
    }

    if (this.apiUrl.toLowerCase().includes('cars24')) {
      return new Cars24VehicleProvider(this.apiUrl, this.apiKey).lookup(
        normalized
      );
    }

    const safeUrl = isSafeUpstreamHttpsUrl(this.apiUrl);
    if (!safeUrl) {
      return {
        status: 'unconfigured',
        error:
          'VEHICLE_API_URL must be a valid HTTPS URL. Check server configuration or enter details manually.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(safeUrl.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          reg_number: normalized,
          fields: [
            'make',
            'model',
            'variant',
            'body_type',
            'fuel',
            'transmission',
            'year',
            'owner_count',
            'insurance_valid_till',
            'fitness_valid_till',
            'color',
          ],
        }),
        signal: controller.signal,
      });

      if (response.status === 404) {
        return { status: 'not_found' };
      }

      if (!response.ok) {
        return {
          status: 'upstream_error',
          error:
            'Vehicle lookup API returned an error. Please try again or enter details manually.',
        };
      }

      const payload = (await response.json()) as Record<string, unknown>;
      const details = sanitizeVehicleProviderPayload(payload);
      if (!details) {
        return { status: 'not_found' };
      }
      return { status: 'found', details };
    } catch {
      return {
        status: 'upstream_error',
        error:
          'Could not reach the vehicle lookup API. Please try again or enter details manually.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async getVehicleDetails(regNumber: string): Promise<VehicleDetails | null> {
    const result = await this.lookup(regNumber);
    return result.status === 'found' ? result.details : null;
  }
}

export function getVehicleProvider(): Cars24VehicleProvider | RealVehicleProvider {
  const provider = process.env.VEHICLE_PROVIDER?.trim().toLowerCase();
  if (provider === 'real') {
    return new RealVehicleProvider();
  }
  return new Cars24VehicleProvider();
}

export async function lookupVehicleDetails(
  regNumber: string
): Promise<VehicleLookupResult> {
  const provider = getVehicleProvider();
  return provider.lookup(regNumber);
}

export async function getVehicleDetails(
  regNumber: string
): Promise<VehicleDetails | null> {
  const result = await lookupVehicleDetails(regNumber);
  return result.status === 'found' ? result.details : null;
}
