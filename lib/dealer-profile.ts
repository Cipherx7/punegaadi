export type DealerDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DealerDayHours {
  open: boolean;
  from: string; // HH:mm
  to: string; // HH:mm
}

export type DealerWeeklyHours = Record<DealerDayKey, DealerDayHours>;

export interface DealerViewingSlot {
  days: string; // e.g. 'Mon–Sat' or 'Daily' or custom
  from: string; // HH:mm
  to: string; // HH:mm
}

export interface DealerSpecialities {
  brands: string[];
  bodyTypes: string[];
  priceBands: string[];
}

export interface DealerNotificationPrefs {
  whatsappEnquiryAlerts: boolean;
  emailEnquiryAlerts: boolean;
  weeklyInsightsSummary: boolean;
}

export type DealerShareLanguage = 'en' | 'hi' | 'mr';

export type DealerVerificationStatus =
  | 'not_submitted'
  | 'pending'
  | 'verified'
  | 'needs_changes'
  | 'rejected';

export type DealerVerificationAction =
  | 'submitted'
  | 'resubmitted'
  | 'approved'
  | 'needs_changes'
  | 'rejected';

export interface DealerVerificationLogEntry {
  id: string;
  action: DealerVerificationAction;
  fromStatus: DealerVerificationStatus;
  toStatus: DealerVerificationStatus;
  note: string | null;
  actorIdentifier: string;
  createdAt: string;
}

export type DealerProfileSectionId =
  | 'business'
  | 'contact'
  | 'location'
  | 'hours'
  | 'specialities'
  | 'verification'
  | 'account';

export interface DealerFullProfile {
  id: string;
  name: string;
  slug: string;
  contactName: string;
  phone: string;
  whatsappNumber: string;
  email: string | null;
  showPhonePublicly: boolean;
  address: string;
  area: string;
  pincode: string | null;
  landmark: string | null;
  mapUrl: string | null;
  about: string;
  logoUrl: string | null;
  coverUrl: string | null;
  establishedYear: number | null;
  hours: DealerWeeklyHours;
  viewingSlot: DealerViewingSlot;
  appointmentOnly: boolean;
  specialities: DealerSpecialities;
  services: string[];
  languages: string[];
  shareLanguage: DealerShareLanguage;
  notificationPrefs: DealerNotificationPrefs;
  gstin: string | null;
  tradeCertNo: string | null;
  verificationDocUrl: string | null;
  verificationStatus: DealerVerificationStatus;
  verificationNote: string | null;
  loginIdentifier: string;
}

export const DEALER_DAY_META: readonly {
  key: DealerDayKey;
  label: string;
  shortLabel: string;
}[] = [
  { key: 'mon', label: 'Monday', shortLabel: 'Mon' },
  { key: 'tue', label: 'Tuesday', shortLabel: 'Tue' },
  { key: 'wed', label: 'Wednesday', shortLabel: 'Wed' },
  { key: 'thu', label: 'Thursday', shortLabel: 'Thu' },
  { key: 'fri', label: 'Friday', shortLabel: 'Fri' },
  { key: 'sat', label: 'Saturday', shortLabel: 'Sat' },
  { key: 'sun', label: 'Sunday', shortLabel: 'Sun' },
] as const;

export const DEALER_BODY_TYPE_OPTIONS = [
  'Hatchback',
  'Sedan',
  'SUV',
  'MUV',
  'Coupe',
  'Pickup',
] as const;

export const DEALER_PRICE_BAND_OPTIONS: readonly {
  value: string;
  label: string;
}[] = [
  { value: 'under-3', label: 'Under ₹3L' },
  { value: '3-6', label: '₹3L – ₹6L' },
  { value: '6-10', label: '₹6L – ₹10L' },
  { value: '10-20', label: '₹10L – ₹20L' },
  { value: '20-plus', label: '₹20L+' },
] as const;

export const DEALER_SERVICE_OPTIONS = [
  'Finance help',
  'Exchange accepted',
  'RC transfer help',
  'Insurance help',
  'Warranty offered',
  'Inspection report',
  'Test drive',
  'Doorstep delivery',
] as const;

export const DEALER_CORE_LANGUAGES = ['English', 'Hindi', 'Marathi'] as const;

export const DEALER_SHARE_LANGUAGE_OPTIONS: readonly {
  value: DealerShareLanguage;
  label: string;
}[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'mr', label: 'Marathi' },
] as const;

export const DEALER_PROFILE_SECTIONS: readonly {
  id: DealerProfileSectionId;
  label: string;
}[] = [
  { id: 'business', label: 'Business' },
  { id: 'contact', label: 'Contact' },
  { id: 'location', label: 'Location' },
  { id: 'hours', label: 'Hours and viewing' },
  { id: 'specialities', label: 'Specialities and services' },
  { id: 'verification', label: 'Verification' },
  { id: 'account', label: 'Account' },
] as const;

export const GSTIN_FORMAT_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function createDefaultWeeklyHours(): DealerWeeklyHours {
  return {
    mon: { open: true, from: '10:00', to: '19:30' },
    tue: { open: true, from: '10:00', to: '19:30' },
    wed: { open: true, from: '10:00', to: '19:30' },
    thu: { open: true, from: '10:00', to: '19:30' },
    fri: { open: true, from: '10:00', to: '19:30' },
    sat: { open: true, from: '10:00', to: '19:30' },
    sun: { open: false, from: '10:30', to: '18:00' },
  };
}

export function createDefaultViewingSlot(): DealerViewingSlot {
  return {
    days: 'Mon–Sat',
    from: '10:30',
    to: '19:00',
  };
}

export function createDefaultNotificationPrefs(): DealerNotificationPrefs {
  return {
    whatsappEnquiryAlerts: true,
    emailEnquiryAlerts: false,
    weeklyInsightsSummary: true,
  };
}

const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeWeeklyHours(raw: unknown): DealerWeeklyHours {
  const fallback = createDefaultWeeklyHours();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const result = { ...fallback };
  for (const { key } of DEALER_DAY_META) {
    const entry = obj[key];
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const open = typeof e.open === 'boolean' ? e.open : fallback[key].open;
    const from =
      typeof e.from === 'string' && TIME_HHMM_RE.test(e.from.trim())
        ? e.from.trim()
        : fallback[key].from;
    const to =
      typeof e.to === 'string' && TIME_HHMM_RE.test(e.to.trim())
        ? e.to.trim()
        : fallback[key].to;
    result[key] = { open, from, to };
  }
  return result;
}

export function copyMondayHoursToAllDays(
  hours: DealerWeeklyHours
): DealerWeeklyHours {
  const monday = hours.mon;
  const next = { ...hours };
  for (const { key } of DEALER_DAY_META) {
    next[key] = { ...monday };
  }
  return next;
}

export function normalizeViewingSlot(raw: unknown): DealerViewingSlot {
  const fallback = createDefaultViewingSlot();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const days =
    typeof obj.days === 'string' && obj.days.trim()
      ? obj.days.trim().slice(0, 60)
      : fallback.days;
  const from =
    typeof obj.from === 'string' && TIME_HHMM_RE.test(obj.from.trim())
      ? obj.from.trim()
      : fallback.from;
  const to =
    typeof obj.to === 'string' && TIME_HHMM_RE.test(obj.to.trim())
      ? obj.to.trim()
      : fallback.to;
  return { days, from, to };
}

export function normalizeSpecialities(raw: unknown): DealerSpecialities {
  if (!raw || typeof raw !== 'object') {
    return { brands: [], bodyTypes: [], priceBands: [] };
  }
  const obj = raw as Record<string, unknown>;
  const bodySet = new Set<string>(DEALER_BODY_TYPE_OPTIONS);
  const priceSet = new Set<string>(
    DEALER_PRICE_BAND_OPTIONS.map((p) => p.value)
  );
  const cleanArr = (val: unknown, max: number) =>
    Array.isArray(val)
      ? Array.from(
          new Set(
            val
              .filter((x): x is string => typeof x === 'string')
              .map((x) => x.trim())
              .filter(Boolean)
          )
        ).slice(0, max)
      : [];

  return {
    brands: cleanArr(obj.brands, 30),
    bodyTypes: cleanArr(obj.bodyTypes, 10).filter((b) => bodySet.has(b)),
    priceBands: cleanArr(obj.priceBands, 10).filter((p) => priceSet.has(p)),
  };
}

export function normalizeServicesList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(DEALER_SERVICE_OPTIONS);
  return Array.from(
    new Set(
      raw
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim())
        .filter((x) => allowed.has(x))
    )
  );
}

export function normalizeLanguagesList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return ['English', 'Hindi', 'Marathi'];
  const cleaned = Array.from(
    new Set(
      raw
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim().slice(0, 40))
        .filter(Boolean)
    )
  ).slice(0, 12);
  return cleaned;
}

export function normalizeNotificationPrefs(
  raw: unknown
): DealerNotificationPrefs {
  const fallback = createDefaultNotificationPrefs();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  return {
    whatsappEnquiryAlerts:
      typeof obj.whatsappEnquiryAlerts === 'boolean'
        ? obj.whatsappEnquiryAlerts
        : fallback.whatsappEnquiryAlerts,
    emailEnquiryAlerts:
      typeof obj.emailEnquiryAlerts === 'boolean'
        ? obj.emailEnquiryAlerts
        : fallback.emailEnquiryAlerts,
    weeklyInsightsSummary:
      typeof obj.weeklyInsightsSummary === 'boolean'
        ? obj.weeklyInsightsSummary
        : fallback.weeklyInsightsSummary,
  };
}

export function normalizeShareLanguage(raw: unknown): DealerShareLanguage {
  if (raw === 'hi' || raw === 'mr') return raw;
  return 'en';
}

export function normalizeVerificationStatus(
  raw: unknown
): DealerVerificationStatus {
  if (
    raw === 'pending' ||
    raw === 'verified' ||
    raw === 'needs_changes' ||
    raw === 'rejected' ||
    raw === 'not_submitted'
  ) {
    return raw;
  }
  return 'not_submitted';
}

export function isValidGstinFormat(raw: string): boolean {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '');
  return GSTIN_FORMAT_REGEX.test(normalized);
}

export function isValidTradeCertNumber(raw: string): boolean {
  const normalized = raw.trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9/ -]{3,39}$/.test(normalized);
}

export function isValidOptionalGoogleMapsUrl(
  raw: string | null | undefined
): boolean {
  if (!raw || !raw.trim()) return true;
  const trimmed = raw.trim();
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

export function formatTime12h(hhmm: string): string {
  const match = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!match) return hhmm;
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return minute === '00' ? `${hour12} ${suffix}` : `${hour12}:${minute} ${suffix}`;
}

export function formatViewingSlotLabel(
  slot: DealerViewingSlot | null | undefined
): string {
  if (!slot || !slot.days.trim()) return '';
  return `${slot.days.trim()}, ${formatTime12h(slot.from)}–${formatTime12h(slot.to)}`;
}

export function formatWeeklyHoursSummary(
  hours: DealerWeeklyHours | null | undefined
): string {
  if (!hours) return '0 of 7 days set';
  const openDays = DEALER_DAY_META.filter((d) => hours[d.key]?.open);
  if (openDays.length === 0) return 'Closed all week';
  if (openDays.length === 7) {
    const mon = hours.mon;
    return `Daily · ${formatTime12h(mon.from)}–${formatTime12h(mon.to)}`;
  }
  return `${openDays.length} days open · ${openDays[0].shortLabel}–${openDays[openDays.length - 1].shortLabel}`;
}

export interface ProfileMissingItem {
  key:
    | 'name'
    | 'slug'
    | 'contactName'
    | 'phone'
    | 'whatsappNumber'
    | 'address'
    | 'area';
  label: string;
  section: DealerProfileSectionId;
  fieldId: string;
}

export interface DealerCompletenessResult {
  percent: number;
  filledCount: number;
  totalRequired: number;
  missingItems: ProfileMissingItem[];
  nextMissing: ProfileMissingItem | null;
  canPublishCars: boolean;
}

export function evaluateDealerProfileCompleteness(input: {
  name?: string | null;
  slug?: string | null;
  contactName?: string | null;
  phone?: string | null;
  whatsappNumber?: string | null;
  address?: string | null;
  area?: string | null;
}): DealerCompletenessResult {
  const checks: { ok: boolean; item: ProfileMissingItem }[] = [
    {
      ok: Boolean(input.name && input.name.trim().length >= 2),
      item: {
        key: 'name',
        label: 'Business name',
        section: 'business',
        fieldId: 'profile-name',
      },
    },
    {
      ok: Boolean(input.slug && input.slug.trim().length >= 2),
      item: {
        key: 'slug',
        label: 'Page link (slug)',
        section: 'business',
        fieldId: 'profile-slug',
      },
    },
    {
      ok: Boolean(input.contactName && input.contactName.trim().length >= 2),
      item: {
        key: 'contactName',
        label: 'Contact person name',
        section: 'contact',
        fieldId: 'profile-contact-name',
      },
    },
    {
      ok: Boolean(input.phone && input.phone.trim().length >= 10),
      item: {
        key: 'phone',
        label: 'Phone number',
        section: 'contact',
        fieldId: 'profile-phone',
      },
    },
    {
      ok: Boolean(input.whatsappNumber && input.whatsappNumber.trim().length >= 10),
      item: {
        key: 'whatsappNumber',
        label: 'WhatsApp number',
        section: 'contact',
        fieldId: 'profile-whatsapp',
      },
    },
    {
      ok: Boolean(input.address && input.address.trim().length >= 5),
      item: {
        key: 'address',
        label: 'Address',
        section: 'location',
        fieldId: 'profile-address',
      },
    },
    {
      ok: Boolean(input.area && input.area.trim().length >= 2),
      item: {
        key: 'area',
        label: 'Area or locality',
        section: 'location',
        fieldId: 'profile-area',
      },
    },
  ];

  const missingItems = checks.filter((c) => !c.ok).map((c) => c.item);
  const totalRequired = checks.length;
  const filledCount = totalRequired - missingItems.length;
  const percent =
    missingItems.length === 0
      ? 100
      : Math.round((filledCount / totalRequired) * 100);

  return {
    percent,
    filledCount,
    totalRequired,
    missingItems,
    nextMissing: missingItems[0] ?? null,
    canPublishCars: missingItems.length === 0,
  };
}

export interface DealerPostingReadiness {
  isVerified: boolean;
  verificationStatus: DealerVerificationStatus;
  profileComplete: boolean;
  canPostCars: boolean;
  title: string;
  detail: string;
}

export function isDealerVerified(
  input: { verificationStatus?: string | null } | string | null | undefined
): boolean {
  if (!input) return false;
  const raw = typeof input === 'string' ? input : input.verificationStatus;
  return normalizeVerificationStatus(raw) === 'verified';
}

export function getDealerPostingReadiness(input: {
  verificationStatus?: string | null;
  verificationNote?: string | null;
  name?: string | null;
  slug?: string | null;
  contactName?: string | null;
  phone?: string | null;
  whatsappNumber?: string | null;
  address?: string | null;
  area?: string | null;
}): DealerPostingReadiness {
  const verificationStatus = normalizeVerificationStatus(input.verificationStatus);
  const verified = verificationStatus === 'verified';
  const completeness = evaluateDealerProfileCompleteness(input);
  const profileComplete = completeness.canPublishCars;

  if (!verified) {
    if (verificationStatus === 'pending') {
      return {
        isVerified: false,
        verificationStatus,
        profileComplete,
        canPostCars: false,
        title: 'Verification pending review',
        detail:
          'You can save car drafts now. Publishing live unlocks once your dealership is approved.',
      };
    }
    if (verificationStatus === 'needs_changes') {
      return {
        isVerified: false,
        verificationStatus,
        profileComplete,
        canPostCars: false,
        title: 'Verification needs updates',
        detail: input.verificationNote?.trim()
          ? `Review note: ${input.verificationNote.trim()}`
          : 'You can save drafts now. Update your verification documents in Profile to publish cars.',
      };
    }
    if (verificationStatus === 'rejected') {
      return {
        isVerified: false,
        verificationStatus,
        profileComplete,
        canPostCars: false,
        title: 'Verification rejected — appeal available',
        detail: input.verificationNote?.trim()
          ? `Rejection reason: ${input.verificationNote.trim()}`
          : 'You can save car drafts, but publishing is blocked until you update docs and submit an appeal.',
      };
    }
    return {
      isVerified: false,
      verificationStatus,
      profileComplete,
      canPostCars: false,
      title: 'Verify your dealership to publish cars',
      detail:
        'You can save car drafts now. Submit your GSTIN, trade certificate, or business document in Profile to publish live.',
    };
  }

  if (!profileComplete) {
    return {
      isVerified: true,
      verificationStatus,
      profileComplete: false,
      canPostCars: false,
      title: `Complete your profile to publish cars (${completeness.percent}%)`,
      detail: `Missing required details: ${completeness.missingItems
        .map((i) => i.label)
        .join(', ')}.`,
    };
  }

  return {
    isVerified: true,
    verificationStatus,
    profileComplete: true,
    canPostCars: true,
    title: 'Ready to post cars',
    detail: 'Your dealership is verified and ready to list vehicles.',
  };
}

export interface SanitizedPublicDealerProfile {
  id: string;
  name: string;
  slug: string;
  contactName: string;
  phone: string | null;
  whatsappNumber: string | null;
  whatsappHrefBase: string;
  showPhonePublicly: boolean;
  area: string;
  address: string;
  pincode: string | null;
  landmark: string | null;
  mapUrl: string | null;
  about: string;
  logoUrl: string | null;
  coverUrl: string | null;
  establishedYear: number | null;
  hours: DealerWeeklyHours;
  viewingSlot: DealerViewingSlot;
  appointmentOnly: boolean;
  specialities: DealerSpecialities;
  services: string[];
  languages: string[];
  shareLanguage: DealerShareLanguage;
  isVerified: boolean;
}

/**
 * Projects a database/full dealer record into a strictly sanitized buyer-facing payload.
 * Never exposes email, gstin, tradeCertNo, legalRegNumber, verificationDocUrl,
 * verificationStatus/Note, or notificationPrefs; and strips phone digits when
 * showPhonePublicly is false.
 */
export function toPublicDealerProfile(raw: {
  id: string;
  name: string;
  slug: string;
  contactName?: string | null;
  phone: string;
  whatsappNumber: string;
  showPhonePublicly?: boolean | null;
  area: string;
  address?: string | null;
  pincode?: string | null;
  landmark?: string | null;
  mapUrl?: string | null;
  mapsUrl?: string | null;
  about?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  establishedYear?: number | null;
  hours?: unknown;
  viewingSlot?: unknown;
  appointmentOnly?: boolean | null;
  specialities?: unknown;
  services?: unknown;
  languages?: unknown;
  shareLanguage?: unknown;
  verificationStatus?: unknown;
}): SanitizedPublicDealerProfile {
  const showPhonePublicly = raw.showPhonePublicly !== false;
  const waDigits = raw.whatsappNumber.replace(/[^\d]/g, '');
  const waIntl =
    waDigits.length === 10
      ? `91${waDigits}`
      : waDigits.length === 12 && waDigits.startsWith('91')
        ? waDigits
        : waDigits;

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.slug,
    contactName: (raw.contactName ?? '').trim(),
    phone: showPhonePublicly ? raw.phone : null,
    whatsappNumber: showPhonePublicly ? raw.whatsappNumber : null,
    whatsappHrefBase: `https://wa.me/${waIntl}`,
    showPhonePublicly,
    area: raw.area,
    address: raw.address ?? '',
    pincode: raw.pincode ?? null,
    landmark: raw.landmark ?? null,
    mapUrl: raw.mapsUrl ?? raw.mapUrl ?? null,
    about: raw.about ?? '',
    logoUrl: raw.logoUrl ?? null,
    coverUrl: raw.coverUrl ?? null,
    establishedYear: raw.establishedYear ?? null,
    hours: normalizeWeeklyHours(raw.hours),
    viewingSlot: normalizeViewingSlot(raw.viewingSlot),
    appointmentOnly: Boolean(raw.appointmentOnly),
    specialities: normalizeSpecialities(raw.specialities),
    services: normalizeServicesList(raw.services),
    languages: normalizeLanguagesList(raw.languages),
    shareLanguage: normalizeShareLanguage(raw.shareLanguage),
    isVerified: raw.verificationStatus === 'verified',
  };
}
