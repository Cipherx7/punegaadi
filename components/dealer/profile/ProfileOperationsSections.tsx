'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  LogOut,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  AlertTriangle,
  X,
  XCircle,
} from 'lucide-react';
import { CAR_BRANDS } from '@/lib/car-catalog';
import {
  DEALER_BODY_TYPE_OPTIONS,
  DEALER_CORE_LANGUAGES,
  DEALER_DAY_META,
  DEALER_PRICE_BAND_OPTIONS,
  DEALER_SERVICE_OPTIONS,
  DEALER_SHARE_LANGUAGE_OPTIONS,
  copyMondayHoursToAllDays,
  formatWeeklyHoursSummary,
  isValidGstinFormat,
  isValidTradeCertNumber,
  type DealerNotificationPrefs,
  type DealerShareLanguage,
  type DealerSpecialities,
  type DealerVerificationAction,
  type DealerVerificationLogEntry,
  type DealerVerificationStatus,
  type DealerViewingSlot,
  type DealerWeeklyHours,
} from '@/lib/dealer-profile';
import { uploadVerificationDoc } from '@/lib/image-compress';
import {
  ProfileFieldHeader,
  ProfileSectionCard,
  ProfileSwitch,
  VisibilityTag,
} from './ProfileFieldPrimitives';

export interface HoursDraft {
  hours: DealerWeeklyHours;
  appointmentOnly: boolean;
  viewingSlot: DealerViewingSlot;
}

export interface SpecialitiesDraft {
  specialities: DealerSpecialities;
  services: string[];
  languages: string[];
  shareLanguage: DealerShareLanguage;
}

export interface VerificationDraft {
  gstin: string;
  tradeCertNo: string;
  verificationDocUrl: string | null;
}

export function HoursSectionCard({
  draft,
  onChange,
  isDesktopActive,
  isDirty,
  isMobileOpen,
  onToggleMobile,
  saving,
  savedNotice,
  error,
  onSave,
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
}: {
  draft: HoursDraft;
  onChange: (next: HoursDraft) => void;
  isDesktopActive?: boolean;
  isDirty: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  saving: boolean;
  savedNotice: string | null;
  error: string | null;
  onSave: () => void;
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  const summary = `Hours and viewing · ${formatWeeklyHoursSummary(draft.hours)}`;

  return (
    <ProfileSectionCard
      sectionId="hours"
      title="Hours and viewing"
      summary={summary}
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error}
      saveDisabled={!isDirty}
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ProfileFieldHeader label="Weekly showroom hours" visibility="public" />
          <button
            type="button"
            data-testid="copy-monday-hours-btn"
            onClick={() =>
              onChange({
                ...draft,
                hours: copyMondayHoursToAllDays(draft.hours),
              })
            }
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Monday to all days</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {DEALER_DAY_META.map(({ key, label }) => {
            const row = draft.hours[key];
            return (
              <div
                key={key}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-3.5 py-3"
              >
                <div className="flex items-center justify-between sm:w-44 shrink-0 gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    {label}
                  </span>
                  <button
                    type="button"
                    data-testid={`day-toggle-${key}`}
                    aria-pressed={row.open}
                    onClick={() =>
                      onChange({
                        ...draft,
                        hours: {
                          ...draft.hours,
                          [key]: { ...row, open: !row.open },
                        },
                      })
                    }
                    className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                      row.open
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {row.open ? 'Open' : 'Closed'}
                  </button>
                </div>

                {row.open ? (
                  <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor={`hours-${key}-from`}>
                      {label} opening time
                    </label>
                    <input
                      id={`hours-${key}-from`}
                      type="time"
                      value={row.from}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          hours: {
                            ...draft.hours,
                            [key]: { ...row, from: e.target.value },
                          },
                        })
                      }
                      className="h-11 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none"
                    />
                    <span className="text-xs text-slate-500">to</span>
                    <label className="sr-only" htmlFor={`hours-${key}-to`}>
                      {label} closing time
                    </label>
                    <input
                      id={`hours-${key}-to`}
                      type="time"
                      value={row.to}
                      onChange={(e) =>
                        onChange({
                          ...draft,
                          hours: {
                            ...draft.hours,
                            [key]: { ...row, to: e.target.value },
                          },
                        })
                      }
                      className="h-11 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 sm:text-right">
                    Showroom closed
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <ProfileSwitch
        id="profile-appointment-only"
        checked={draft.appointmentOnly}
        onChange={(checked) => onChange({ ...draft, appointmentOnly: checked })}
        label="Viewing by appointment only"
        helperText="Show buyers that they should confirm a time slot before visiting."
        visibility="public"
      />

      <div className="space-y-3">
        <ProfileFieldHeader
          htmlFor="profile-viewing-days"
          label="Default viewing slot"
          visibility="public"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <input
              id="profile-viewing-days"
              type="text"
              maxLength={60}
              placeholder="e.g. Mon–Sat"
              value={draft.viewingSlot.days}
              onChange={(e) =>
                onChange({
                  ...draft,
                  viewingSlot: { ...draft.viewingSlot, days: e.target.value },
                })
              }
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <label htmlFor="profile-viewing-from" className="text-xs text-slate-600">
              From
            </label>
            <input
              id="profile-viewing-from"
              type="time"
              value={draft.viewingSlot.from}
              onChange={(e) =>
                onChange({
                  ...draft,
                  viewingSlot: { ...draft.viewingSlot, from: e.target.value },
                })
              }
              className="h-12 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none"
            />
            <label htmlFor="profile-viewing-to" className="text-xs text-slate-600">
              To
            </label>
            <input
              id="profile-viewing-to"
              type="time"
              value={draft.viewingSlot.to}
              onChange={(e) =>
                onChange({
                  ...draft,
                  viewingSlot: { ...draft.viewingSlot, to: e.target.value },
                })
              }
              className="h-12 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 tabular-nums focus:border-slate-950 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['Mon–Sat', 'Daily', 'Sat–Sun'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() =>
                onChange({
                  ...draft,
                  viewingSlot: { ...draft.viewingSlot, days: preset },
                })
              }
              className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium ${
                draft.viewingSlot.days === preset
                  ? 'border-slate-950 bg-slate-950 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    </ProfileSectionCard>
  );
}

export function SpecialitiesSectionCard({
  draft,
  onChange,
  isDesktopActive,
  isDirty,
  isMobileOpen,
  onToggleMobile,
  saving,
  savedNotice,
  error,
  onSave,
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
}: {
  draft: SpecialitiesDraft;
  onChange: (next: SpecialitiesDraft) => void;
  isDesktopActive?: boolean;
  isDirty: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  saving: boolean;
  savedNotice: string | null;
  error: string | null;
  onSave: () => void;
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  const [brandSearch, setBrandSearch] = useState('');
  const [customLanguage, setCustomLanguage] = useState('');

  const visibleBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    const list = q
      ? CAR_BRANDS.filter((b) => b.name.toLowerCase().includes(q))
      : CAR_BRANDS.filter(
          (b) => b.popular || draft.specialities.brands.includes(b.name)
        );
    return list;
  }, [brandSearch, draft.specialities.brands]);

  function toggleBrand(brandName: string) {
    const exists = draft.specialities.brands.includes(brandName);
    const nextBrands = exists
      ? draft.specialities.brands.filter((b) => b !== brandName)
      : [...draft.specialities.brands, brandName];
    onChange({
      ...draft,
      specialities: { ...draft.specialities, brands: nextBrands },
    });
  }

  function toggleBodyType(bodyType: string) {
    const exists = draft.specialities.bodyTypes.includes(bodyType);
    const nextBody = exists
      ? draft.specialities.bodyTypes.filter((b) => b !== bodyType)
      : [...draft.specialities.bodyTypes, bodyType];
    onChange({
      ...draft,
      specialities: { ...draft.specialities, bodyTypes: nextBody },
    });
  }

  function togglePriceBand(band: string) {
    const exists = draft.specialities.priceBands.includes(band);
    const nextBands = exists
      ? draft.specialities.priceBands.filter((p) => p !== band)
      : [...draft.specialities.priceBands, band];
    onChange({
      ...draft,
      specialities: { ...draft.specialities, priceBands: nextBands },
    });
  }

  function toggleService(service: string) {
    const exists = draft.services.includes(service);
    onChange({
      ...draft,
      services: exists
        ? draft.services.filter((s) => s !== service)
        : [...draft.services, service],
    });
  }

  function toggleLanguage(lang: string) {
    const exists = draft.languages.includes(lang);
    onChange({
      ...draft,
      languages: exists
        ? draft.languages.filter((l) => l !== lang)
        : [...draft.languages, lang],
    });
  }

  function handleAddCustomLanguage() {
    const trimmed = customLanguage.trim();
    if (!trimmed) return;
    if (!draft.languages.includes(trimmed)) {
      onChange({ ...draft, languages: [...draft.languages, trimmed] });
    }
    setCustomLanguage('');
  }

  const totalTags =
    draft.specialities.brands.length +
    draft.specialities.bodyTypes.length +
    draft.services.length;
  const brandCount = draft.specialities.brands.length;
  const serviceCount = draft.services.length;
  const summary =
    totalTags > 0
      ? `Specialities and services · ${brandCount} ${brandCount === 1 ? 'brand' : 'brands'} · ${serviceCount} ${serviceCount === 1 ? 'service' : 'services'}`
      : 'Specialities and services · Add brands, price range & services';

  return (
    <ProfileSectionCard
      sectionId="specialities"
      title="Specialities and services"
      summary={summary}
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error}
      saveDisabled={!isDirty}
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      {/* Brands */}
      <div className="space-y-2.5">
        <ProfileFieldHeader
          htmlFor="profile-brand-search"
          label="Brands you mostly sell"
          visibility="public"
        />
        <div className="relative">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="profile-brand-search"
            type="search"
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            placeholder="Search from 80+ car brands (e.g. Maruti, Hyundai, Tata...)"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {visibleBrands.map((brand) => {
            const selected = draft.specialities.brands.includes(brand.name);
            return (
              <button
                key={brand.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleBrand(brand.name)}
                className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{brand.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body types */}
      <div className="space-y-2">
        <ProfileFieldHeader label="Body types" visibility="public" />
        <div className="flex flex-wrap gap-2">
          {DEALER_BODY_TYPE_OPTIONS.map((bodyType) => {
            const selected = draft.specialities.bodyTypes.includes(bodyType);
            return (
              <button
                key={bodyType}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleBodyType(bodyType)}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{bodyType}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price ranges */}
      <div className="space-y-2">
        <ProfileFieldHeader label="Typical price range" visibility="public" />
        <div className="flex flex-wrap gap-2">
          {DEALER_PRICE_BAND_OPTIONS.map((band) => {
            const selected = draft.specialities.priceBands.includes(band.value);
            return (
              <button
                key={band.value}
                type="button"
                aria-pressed={selected}
                onClick={() => togglePriceBand(band.value)}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{band.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Services */}
      <div className="space-y-2">
        <ProfileFieldHeader label="Services offered" visibility="public" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {DEALER_SERVICE_OPTIONS.map((service) => {
            const checked = draft.services.includes(service);
            return (
              <label
                key={service}
                className={`min-h-[44px] px-3.5 rounded-xl border flex items-center gap-2.5 text-sm cursor-pointer transition ${
                  checked
                    ? 'border-slate-950 bg-slate-50 font-medium text-slate-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleService(service)}
                  className="h-4 w-4 rounded border-slate-300 accent-slate-950"
                />
                <span>{service}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Languages */}
      <div className="space-y-2.5">
        <ProfileFieldHeader label="Languages spoken" visibility="public" />
        <div className="flex flex-wrap gap-2">
          {DEALER_CORE_LANGUAGES.map((lang) => {
            const selected = draft.languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleLanguage(lang)}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  selected
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{lang}</span>
              </button>
            );
          })}
          {draft.languages
            .filter(
              (l) =>
                !DEALER_CORE_LANGUAGES.includes(
                  l as (typeof DEALER_CORE_LANGUAGES)[number]
                )
            )
            .map((extra) => (
              <button
                key={extra}
                type="button"
                onClick={() => toggleLanguage(extra)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-950 bg-slate-950 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5"
              >
                <span>{extra}</span>
                <X className="h-3.5 w-3.5" aria-label={`Remove ${extra}`} />
              </button>
            ))}
        </div>
        <div className="flex items-center gap-2 max-w-sm">
          <label htmlFor="profile-custom-language" className="sr-only">
            Add another language
          </label>
          <input
            id="profile-custom-language"
            type="text"
            maxLength={30}
            value={customLanguage}
            onChange={(e) => setCustomLanguage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomLanguage();
              }
            }}
            placeholder="Add other language (e.g. Gujarati)"
            className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCustomLanguage}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 inline-flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Share message language */}
      <div className="space-y-2">
        <ProfileFieldHeader
          label="Preferred WhatsApp share message language"
          visibility="public"
        />
        <div className="grid grid-cols-3 gap-2">
          {DEALER_SHARE_LANGUAGE_OPTIONS.map((opt) => {
            const active = draft.shareLanguage === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                data-testid={`share-lang-${opt.value}`}
                aria-pressed={active}
                onClick={() => onChange({ ...draft, shareLanguage: opt.value })}
                className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                  active
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </ProfileSectionCard>
  );
}

export function VerificationSectionCard({
  draft,
  verificationStatus,
  verificationNote,
  verificationLogs = [],
  onChange,
  isDesktopActive,
  isDirty,
  isMobileOpen,
  onToggleMobile,
  saving,
  submittingAppeal = false,
  savedNotice,
  error,
  onSave,
  onSubmitAppeal,
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
}: {
  draft: VerificationDraft;
  verificationStatus: DealerVerificationStatus;
  verificationNote: string | null;
  verificationLogs?: DealerVerificationLogEntry[];
  onChange: (next: VerificationDraft) => void;
  isDesktopActive?: boolean;
  isDirty: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  saving: boolean;
  submittingAppeal?: boolean;
  savedNotice: string | null;
  error: string | null;
  onSave: () => void;
  onSubmitAppeal?: (appealNote: string) => void;
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  const docInputRef = useRef<HTMLInputElement>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [appealNote, setAppealNote] = useState('');

  const gstinTrimmed = draft.gstin.trim().toUpperCase().replace(/\s+/g, '');
  const gstinValid = !gstinTrimmed || isValidGstinFormat(gstinTrimmed);
  const tradeValid =
    !draft.tradeCertNo.trim() || isValidTradeCertNumber(draft.tradeCertNo);
  const hasAnyVerificationInput = Boolean(
    gstinTrimmed || draft.tradeCertNo.trim() || draft.verificationDocUrl
  );

  const statusMeta: Record<
    DealerVerificationStatus,
    {
      label: string;
      badgeClass: string;
      icon: 'verified' | 'pending' | 'warn' | 'rejected' | 'idle';
    }
  > = {
    verified: {
      label: 'Verified',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      icon: 'verified',
    },
    pending: {
      label: 'Pending review',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-900',
      icon: 'pending',
    },
    needs_changes: {
      label: 'Needs changes',
      badgeClass: 'border-red-200 bg-red-50 text-red-900',
      icon: 'warn',
    },
    rejected: {
      label: 'Rejected',
      badgeClass: 'border-red-300 bg-red-50 text-red-950',
      icon: 'rejected',
    },
    not_submitted: {
      label: 'Not submitted',
      badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
      icon: 'idle',
    },
  };

  const logActionLabel: Record<DealerVerificationAction, string> = {
    submitted: 'Submitted for review',
    resubmitted: 'Appealed & resubmitted',
    approved: 'Approved by PuneGaadi',
    needs_changes: 'Changes requested',
    rejected: 'Rejected',
  };

  const currentStatusMeta = statusMeta[verificationStatus];

  async function handleDocSelect(file: File) {
    setDocError(null);
    if (file.size > 5 * 1024 * 1024) {
      setDocError('Document must be 5 MB or smaller.');
      return;
    }
    setUploadingDoc(true);
    try {
      const uploaded = await uploadVerificationDoc(file);
      onChange({ ...draft, verificationDocUrl: uploaded.url });
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : 'Could not upload document.'
      );
    } finally {
      setUploadingDoc(false);
    }
  }

  return (
    <ProfileSectionCard
      sectionId="verification"
      title="Verification"
      summary={`Verification · ${currentStatusMeta.label} · Private (never shown to buyers)`}
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error || docError}
      saveDisabled={!isDirty || !gstinValid || !tradeValid || uploadingDoc}
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <div
        data-testid="verification-status-line"
        className={`rounded-xl border px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${currentStatusMeta.badgeClass}`}
      >
        <div className="flex items-center gap-2 font-semibold">
          {currentStatusMeta.icon === 'verified' && (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {currentStatusMeta.icon === 'pending' && (
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {currentStatusMeta.icon === 'warn' && (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {currentStatusMeta.icon === 'rejected' && (
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {currentStatusMeta.icon === 'idle' && (
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>Status: {currentStatusMeta.label}</span>
        </div>
        <VisibilityTag visibility="private" />
      </div>

      {(verificationStatus === 'needs_changes' ||
        verificationStatus === 'rejected') &&
      verificationNote ? (
        <div
          data-testid="dealer-verification-review-note"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-red-950 space-y-1"
        >
          <p className="font-semibold">
            {verificationStatus === 'rejected'
              ? 'Rejection reason'
              : 'Review note'}
          </p>
          <p className="leading-relaxed">{verificationNote}</p>
        </div>
      ) : null}

      <p className="text-xs text-slate-600 leading-relaxed">
        Business verification is required before publishing cars live and displays
        the Verified badge on your public page. Until approved, you can still save
        car drafts. Documents are stored privately and never shown to buyers.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <ProfileFieldHeader
            htmlFor="profile-gstin"
            label="GSTIN"
            visibility="private"
          />
          <input
            id="profile-gstin"
            type="text"
            maxLength={15}
            placeholder="27ABCDE1234F1Z5"
            value={draft.gstin}
            onChange={(e) =>
              onChange({
                ...draft,
                gstin: e.target.value.toUpperCase().replace(/\s+/g, ''),
              })
            }
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {!gstinValid && (
            <p className="mt-1 text-xs text-red-700">
              Enter a valid 15-character GSTIN (e.g. 27ABCDE1234F1Z5).
            </p>
          )}
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-trade-cert"
            label="Trade certificate number"
            visibility="private"
          />
          <input
            id="profile-trade-cert"
            type="text"
            maxLength={40}
            placeholder="e.g. MH-12-TC-2024-1092"
            value={draft.tradeCertNo}
            onChange={(e) =>
              onChange({ ...draft, tradeCertNo: e.target.value.toUpperCase() })
            }
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {!tradeValid && (
            <p className="mt-1 text-xs text-red-700">
              Use 4–40 letters, digits, hyphens, spaces, or slashes.
            </p>
          )}
        </div>
      </div>

      <div>
        <ProfileFieldHeader
          htmlFor="profile-verification-doc"
          label="Business document upload (image or PDF, up to 5 MB)"
          visibility="private"
        />
        <input
          ref={docInputRef}
          id="profile-verification-doc"
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleDocSelect(file);
            e.target.value = '';
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploadingDoc}
            onClick={() => docInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>
              {uploadingDoc
                ? 'Uploading…'
                : draft.verificationDocUrl
                  ? 'Replace document'
                  : 'Upload PDF or image'}
            </span>
          </button>

          {draft.verificationDocUrl && (
            <>
              <a
                href={draft.verificationDocUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-blue-700 hover:underline inline-flex items-center gap-1.5"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>View uploaded document</span>
              </a>
              <button
                type="button"
                onClick={() => onChange({ ...draft, verificationDocUrl: null })}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50 inline-flex items-center gap-1"
              >
                <Trash2 className="h-4 w-4" aria-label="Remove document" />
              </button>
            </>
          )}
        </div>
      </div>

      {(verificationStatus === 'rejected' ||
        verificationStatus === 'needs_changes') &&
        onSubmitAppeal && (
          <div
            data-testid="verification-appeal-panel"
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-950">
                {verificationStatus === 'rejected'
                  ? 'Appeal rejection & resubmit documents'
                  : 'Resubmit updated verification for review'}
              </p>
              <p className="text-xs text-slate-600">
                Update your GSTIN, trade certificate, or document above if needed,
                then send your verification back into the review queue.
              </p>
            </div>
            <div>
              <label
                htmlFor="verification-appeal-note"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Note for reviewer (optional)
              </label>
              <textarea
                id="verification-appeal-note"
                rows={2}
                maxLength={500}
                value={appealNote}
                onChange={(e) => setAppealNote(e.target.value)}
                placeholder="Explain any updated documents or corrections..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
              />
            </div>
            <button
              type="button"
              data-testid="submit-appeal-btn"
              disabled={
                submittingAppeal ||
                saving ||
                uploadingDoc ||
                !gstinValid ||
                !tradeValid ||
                !hasAnyVerificationInput
              }
              onClick={() => {
                onSubmitAppeal(appealNote.trim());
                setAppealNote('');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#0B1120] text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              {submittingAppeal
                ? 'Submitting…'
                : verificationStatus === 'rejected'
                  ? 'Submit appeal & resubmit'
                  : 'Resubmit for review'}
            </button>
          </div>
        )}

      {verificationLogs.length > 0 && (
        <div
          data-testid="dealer-verification-audit-log"
          className="pt-3 border-t border-slate-200/80 space-y-2.5"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <History className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Verification history</span>
          </div>
          <ul className="space-y-2">
            {verificationLogs.map((entry) => (
              <li
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {logActionLabel[entry.action] ?? entry.action}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {new Date(entry.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-slate-700 leading-relaxed">{entry.note}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </ProfileSectionCard>
  );
}

export function AccountSectionCard({
  dealerName,
  dealerSlug,
  loginIdentifier,
  prefs,
  onChange,
  isDesktopActive,
  isDirty,
  isMobileOpen,
  onToggleMobile,
  saving,
  savedNotice,
  error,
  onSave,
  prevLabel,
  onPrev,
}: {
  dealerName: string;
  dealerSlug: string;
  loginIdentifier: string;
  prefs: DealerNotificationPrefs;
  onChange: (next: DealerNotificationPrefs) => void;
  isDesktopActive?: boolean;
  isDirty: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  saving: boolean;
  savedNotice: string | null;
  error: string | null;
  onSave: () => void;
  prevLabel?: string;
  onPrev?: () => void;
}) {
  const [signingOut, setSigningOut] = useState(false);
  const [deletionDrawerOpen, setDeletionDrawerOpen] = useState(false);
  const [copiedDeletion, setCopiedDeletion] = useState(false);

  const deletionBody = `Hello PuneGaadi Support,\n\nI would like to request deletion of my dealer account and data.\n\nBusiness name: ${dealerName}\nPublic link: punegaadi.in/d/${dealerSlug}\nAccount login: ${loginIdentifier || 'Dealer account'}\n\nPlease confirm once completed.`;
  const mailtoHref = `mailto:privacy@punegaadi.in?subject=${encodeURIComponent(
    `Data deletion request — ${dealerName}`
  )}&body=${encodeURIComponent(deletionBody)}`;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/dealer/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'fetch' },
      });
    } finally {
      window.location.assign('/dealer/login');
    }
  }

  return (
    <ProfileSectionCard
      sectionId="account"
      title="Account"
      summary="Account · Private login, alerts & privacy"
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error}
      saveDisabled={!isDirty}
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
    >
      <div>
        <ProfileFieldHeader
          htmlFor="profile-login-identifier"
          label="Login phone or email"
          visibility="private"
        />
        <input
          id="profile-login-identifier"
          type="text"
          readOnly
          value={loginIdentifier || 'Signed-in dealer account'}
          className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono text-slate-700"
        />
      </div>

      <div className="space-y-2.5">
        <p className="text-sm font-medium text-slate-900">
          Notification preferences
        </p>
        <ProfileSwitch
          id="notif-whatsapp-alerts"
          checked={prefs.whatsappEnquiryAlerts}
          onChange={(checked) =>
            onChange({ ...prefs, whatsappEnquiryAlerts: checked })
          }
          label="WhatsApp enquiry alerts"
          helperText="Receive alerts when buyers tap WhatsApp on your cars."
          visibility="private"
        />
        <ProfileSwitch
          id="notif-email-alerts"
          checked={prefs.emailEnquiryAlerts}
          onChange={(checked) =>
            onChange({ ...prefs, emailEnquiryAlerts: checked })
          }
          label="Email enquiry alerts"
          helperText="Send enquiry summaries to your private account email."
          visibility="private"
        />
        <ProfileSwitch
          id="notif-weekly-insights"
          checked={prefs.weeklyInsightsSummary}
          onChange={(checked) =>
            onChange({ ...prefs, weeklyInsightsSummary: checked })
          }
          label="Weekly insights summary"
          helperText="A weekly digest of views, clicks, and top-performing cars."
          visibility="private"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <LogOut className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>

          <button
            type="button"
            data-testid="request-data-deletion-btn"
            onClick={() => setDeletionDrawerOpen((open) => !open)}
            className="min-h-[44px] px-3 text-sm font-medium text-red-700 hover:text-red-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-sm"
          >
            Request data deletion
          </button>
        </div>

        {deletionDrawerOpen && (
          <div
            data-testid="data-deletion-panel"
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs text-slate-700"
          >
            <p className="font-semibold text-slate-950">
              Pre-filled data deletion request
            </p>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 font-sans text-xs text-slate-800">
              {deletionBody}
            </pre>
            <div className="flex flex-wrap gap-2">
              <a
                href={mailtoHref}
                className="min-h-[44px] px-4 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Open pre-filled email</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(deletionBody);
                    setCopiedDeletion(true);
                    setTimeout(() => setCopiedDeletion(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copiedDeletion ? 'Copied' : 'Copy request text'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ProfileSectionCard>
  );
}
