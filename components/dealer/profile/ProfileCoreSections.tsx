'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import {
  PUNE_AREAS,
  isValidSlug,
  normalizeEmail,
  normalizeIndianPhone,
  normalizeIndianPincode,
} from '@/lib/dealer-utils';
import { isValidOptionalGoogleMapsUrl } from '@/lib/dealer-profile';
import {
  compressDealerCover,
  compressDealerLogo,
  uploadCarPhotoWithRetry,
} from '@/lib/image-compress';
import { DealerMapPicker } from '@/components/dealer/DealerMapPicker';
import {
  ProfileFieldHeader,
  ProfileSectionCard,
  ProfileSwitch,
} from './ProfileFieldPrimitives';

export interface BusinessDraft {
  name: string;
  slug: string;
  about: string;
  logoUrl: string | null;
  coverUrl: string | null;
  establishedYear: string;
}

export interface ContactDraft {
  contactName: string;
  phone: string;
  whatsappNumber: string;
  sameAsPhone: boolean;
  email: string;
  showPhonePublicly: boolean;
}

export interface LocationDraft {
  address: string;
  area: string;
  pincode: string;
  landmark: string;
  mapUrl: string;
}

type SlugStatus = 'same' | 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function BusinessSectionCard({
  draft,
  savedSlug,
  onChange,
  isDesktopActive,
  isDirty,
  isMobileOpen,
  onToggleMobile,
  saving,
  savedNotice,
  error,
  onSave,
  nextLabel,
  onNext,
}: {
  draft: BusinessDraft;
  savedSlug: string;
  onChange: (next: BusinessDraft) => void;
  isDesktopActive?: boolean;
  isDirty: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  saving: boolean;
  savedNotice: string | null;
  error: string | null;
  onSave: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [confirmSlugChangeOpen, setConfirmSlugChangeOpen] = useState(false);
  const [checkedSlugResult, setCheckedSlugResult] = useState<{
    slug: string;
    available: boolean;
  } | null>(null);

  const normalizedSlug = draft.slug.trim().toLowerCase();
  const slugChanged = normalizedSlug !== savedSlug;
  const slugStatus: SlugStatus = !normalizedSlug
    ? 'idle'
    : !slugChanged
      ? 'same'
      : !isValidSlug(normalizedSlug)
        ? 'invalid'
        : checkedSlugResult && checkedSlugResult.slug === normalizedSlug
          ? checkedSlugResult.available
            ? 'available'
            : 'taken'
          : 'checking';

  useEffect(() => {
    if (!slugChanged || !normalizedSlug || !isValidSlug(normalizedSlug)) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/dealer/slug-check?slug=${encodeURIComponent(normalizedSlug)}`
        );
        if (cancelled || !res.ok) return;
        const data = (await res.json()) as { valid?: boolean; available?: boolean };
        if (cancelled || !data.valid) return;
        setCheckedSlugResult({
          slug: normalizedSlug,
          available: Boolean(data.available),
        });
      } catch {
        // Ignore transient errors
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalizedSlug, slugChanged]);

  async function handleLogoUpload(file: File) {
    setMediaError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMediaError('Logo must be a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setMediaError('Logo image must be 1 MB or smaller.');
      return;
    }
    setUploadingLogo(true);
    try {
      const compressed = await compressDealerLogo(file);
      const uploaded = await uploadCarPhotoWithRetry(
        compressed.blob,
        compressed.mimeType,
        { onProgress: () => undefined }
      );
      onChange({ ...draft, logoUrl: uploaded.url });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Could not upload logo.'
      );
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleCoverUpload(file: File) {
    setMediaError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMediaError('Cover photo must be a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMediaError('Cover photo must be 2 MB or smaller.');
      return;
    }
    setUploadingCover(true);
    try {
      const compressed = await compressDealerCover(file);
      const uploaded = await uploadCarPhotoWithRetry(
        compressed.blob,
        compressed.mimeType,
        { onProgress: () => undefined }
      );
      onChange({ ...draft, coverUrl: uploaded.url });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Could not upload cover photo.'
      );
    } finally {
      setUploadingCover(false);
    }
  }

  const currentYear = new Date().getFullYear();
  const parsedYear = draft.establishedYear.trim()
    ? Number(draft.establishedYear.trim())
    : null;
  const yearInvalid =
    parsedYear !== null &&
    (!Number.isInteger(parsedYear) ||
      parsedYear < 1950 ||
      parsedYear > currentYear);

  const inlineNameInvalid =
    draft.name.trim().length > 0 && draft.name.trim().length < 2;

  const filledRequired =
    (draft.name.trim().length >= 2 ? 1 : 0) +
    (isValidSlug(normalizedSlug) ? 1 : 0);
  const summary =
    filledRequired === 2
      ? `Business · ${draft.name.trim() || 'Ready'}`
      : `Business · ${filledRequired} of 2 required filled`;

  function handleSaveClick() {
    if (slugChanged && !confirmSlugChangeOpen) {
      setConfirmSlugChangeOpen(true);
      return;
    }
    setConfirmSlugChangeOpen(false);
    onSave();
  }

  return (
    <ProfileSectionCard
      sectionId="business"
      title="Business"
      summary={summary}
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error || mediaError}
      saveDisabled={
        !isDirty ||
        draft.name.trim().length < 2 ||
        !isValidSlug(normalizedSlug) ||
        slugStatus === 'taken' ||
        slugStatus === 'invalid' ||
        slugStatus === 'checking' ||
        yearInvalid ||
        uploadingLogo ||
        uploadingCover
      }
      onSave={handleSaveClick}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4">
        <div>
          <ProfileFieldHeader
            htmlFor="profile-name"
            label="Business name"
            required
            visibility="public"
          />
          <input
            id="profile-name"
            type="text"
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            required
            minLength={2}
            maxLength={80}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {inlineNameInvalid && (
            <p className="mt-1 text-xs text-red-700">
              Enter at least 2 characters for your business name.
            </p>
          )}
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-slug"
            label="Page link (slug)"
            required
            visibility="public"
          />
          <div className="flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10 overflow-hidden">
            <span className="pl-3 pr-0.5 text-xs font-mono text-slate-500 select-none shrink-0">
              punegaadi.in/d/
            </span>
            <input
              id="profile-slug"
              type="text"
              value={draft.slug}
              onChange={(e) => {
                setConfirmSlugChangeOpen(false);
                onChange({
                  ...draft,
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]+/g, '-')
                    .replace(/-{2,}/g, '-')
                    .slice(0, 48),
                });
              }}
              required
              className="h-12 w-full bg-transparent pr-3.5 font-mono text-sm text-slate-950 focus:outline-none"
            />
          </div>
          {(slugStatus === 'checking' ||
            slugStatus === 'available' ||
            slugStatus === 'taken' ||
            slugStatus === 'invalid') && (
            <div className="mt-1 text-xs" aria-live="polite">
              {slugStatus === 'checking' && (
                <span className="text-slate-500">Checking availability…</span>
              )}
              {slugStatus === 'available' && (
                <span className="text-emerald-700 font-medium">
                  Available — punegaadi.in/d/{normalizedSlug}
                </span>
              )}
              {slugStatus === 'taken' && (
                <span className="text-red-700 font-medium">
                  Already taken. Choose a different link.
                </span>
              )}
              {slugStatus === 'invalid' && (
                <span className="text-red-700">
                  Use 2–48 lowercase letters, digits, or hyphens.
                </span>
              )}
            </div>
          )}
          {slugChanged && (
            <p className="mt-1.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Changing your link sets up a permanent 301 redirect from{' '}
              <span className="font-mono">punegaadi.in/d/{savedSlug}</span> to{' '}
              <span className="font-mono">punegaadi.in/d/{normalizedSlug}</span>.
            </p>
          )}
        </div>
      </div>

      {confirmSlugChangeOpen && (
        <div
          role="alertdialog"
          aria-label="Confirm page link change"
          data-testid="slug-change-confirm-box"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="h-5 w-5 text-amber-800 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs sm:text-sm text-amber-950 space-y-1">
              <p className="font-semibold">
                Update public page link to punegaadi.in/d/{normalizedSlug}?
              </p>
              <p>
                Your old link (<span className="font-mono">/d/{savedSlug}</span>
                ) will keep redirecting (301) to the new address, and printed QR
                codes or shared links may take a moment to update.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="confirm-slug-save-btn"
              onClick={() => {
                setConfirmSlugChangeOpen(false);
                onSave();
              }}
              className="min-h-[44px] px-4 rounded-xl bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800"
            >
              Confirm link change &amp; save
            </button>
            <button
              type="button"
              onClick={() => setConfirmSlugChangeOpen(false)}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div>
        <ProfileFieldHeader
          htmlFor="profile-about"
          label="About"
          visibility="public"
        />
        <textarea
          id="profile-about"
          rows={3}
          maxLength={300}
          value={draft.about}
          onChange={(e) => onChange({ ...draft, about: e.target.value })}
          placeholder="Tell Pune buyers what sets your showroom apart — quality checks, RC support, warranty..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
        />
        <p className="mt-1 flex justify-end text-xs text-slate-500">
          <span className="tabular-nums">{draft.about.length}/300</span>
        </p>
      </div>

      {/* Logo & Showroom Cover */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <ProfileFieldHeader
            htmlFor="profile-logo-upload"
            label="Logo (square, up to 1 MB)"
            visibility="public"
          />
          <input
            ref={logoInputRef}
            id="profile-logo-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleLogoUpload(f);
              e.target.value = '';
            }}
          />
          <div className="flex items-center gap-3">
            {draft.logoUrl ? (
              <img
                src={draft.logoUrl}
                alt="Showroom logo"
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-xl border border-slate-200 object-cover bg-white shrink-0"
              />
            ) : (
              <div className="h-14 w-14 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                <Building2 className="h-6 w-6 text-slate-400" aria-hidden="true" />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => logoInputRef.current?.click()}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                {uploadingLogo ? 'Compressing…' : draft.logoUrl ? 'Replace' : 'Upload logo'}
              </button>
              {draft.logoUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ ...draft, logoUrl: null })}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-cover-upload"
            label="Showroom cover photo (wide, up to 2 MB)"
            visibility="public"
          />
          <input
            ref={coverInputRef}
            id="profile-cover-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleCoverUpload(f);
              e.target.value = '';
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            {draft.coverUrl ? (
              <img
                src={draft.coverUrl}
                alt="Showroom cover"
                referrerPolicy="no-referrer"
                className="h-14 w-20 rounded-xl border border-slate-200 object-cover bg-slate-100 shrink-0"
              />
            ) : (
              <div className="h-14 w-20 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                <ImagePlus className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                {uploadingCover ? 'Compressing…' : draft.coverUrl ? 'Replace' : 'Upload cover'}
              </button>
              {draft.coverUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ ...draft, coverUrl: null })}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" aria-label="Remove cover photo" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="sm:max-w-[220px]">
        <ProfileFieldHeader
          htmlFor="profile-established-year"
          label="Year established"
          visibility="public"
        />
        <input
          id="profile-established-year"
          type="number"
          inputMode="numeric"
          min={1950}
          max={currentYear}
          placeholder="e.g. 2014"
          value={draft.establishedYear}
          onChange={(e) =>
            onChange({
              ...draft,
              establishedYear: e.target.value.replace(/[^\d]/g, '').slice(0, 4),
            })
          }
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
        />
        {yearInvalid && (
          <p className="mt-1 text-xs text-red-700">
            Enter a year between 1950 and {currentYear}.
          </p>
        )}
      </div>
    </ProfileSectionCard>
  );
}

export function ContactSectionCard({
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
  draft: ContactDraft;
  onChange: (next: ContactDraft) => void;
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
  const effectiveWa = draft.sameAsPhone ? draft.phone : draft.whatsappNumber;
  const contactValid = draft.contactName.trim().length >= 2;
  const phoneValid = Boolean(normalizeIndianPhone(draft.phone));
  const waValid = Boolean(normalizeIndianPhone(effectiveWa));
  const emailTrimmed = draft.email.trim();
  const emailValid = !emailTrimmed || Boolean(normalizeEmail(emailTrimmed));

  const filledCount =
    (contactValid ? 1 : 0) +
    (phoneValid ? 1 : 0) +
    (waValid ? 1 : 0) +
    (emailTrimmed && emailValid ? 1 : 0);

  return (
    <ProfileSectionCard
      sectionId="contact"
      title="Contact"
      summary={`Contact · ${filledCount} of 4 filled`}
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error}
      saveDisabled={
        !isDirty || !contactValid || !phoneValid || !waValid || !emailValid
      }
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <ProfileFieldHeader
            htmlFor="profile-contact-name"
            label="Contact person name"
            required
            visibility="public"
          />
          <input
            id="profile-contact-name"
            type="text"
            value={draft.contactName}
            onChange={(e) => onChange({ ...draft, contactName: e.target.value })}
            placeholder="e.g. Rajesh Kulkarni"
            maxLength={80}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {draft.contactName.trim().length > 0 && !contactValid && (
            <p className="mt-1 text-xs text-red-700">
              Enter at least 2 characters for the contact person name.
            </p>
          )}
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-email"
            label="Email"
            visibility="private"
          />
          <input
            id="profile-email"
            type="email"
            value={draft.email}
            onChange={(e) => onChange({ ...draft, email: e.target.value })}
            placeholder="showroom@example.com"
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {!emailValid && (
            <p className="mt-1 text-xs text-red-700">
              Enter a valid email address.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <ProfileFieldHeader
            htmlFor="profile-phone"
            label="Phone"
            required
            visibility="public"
          />
          <div className="flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10">
            <span className="pl-3.5 pr-2 text-base font-medium text-slate-500 select-none">
              +91
            </span>
            <input
              id="profile-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={draft.phone}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 10);
                onChange({
                  ...draft,
                  phone: digits,
                  whatsappNumber: draft.sameAsPhone
                    ? digits
                    : draft.whatsappNumber,
                });
              }}
              className="h-12 w-full bg-transparent pr-3.5 text-base text-slate-950 tabular-nums focus:outline-none"
            />
          </div>
          {draft.phone && !phoneValid ? (
            <p className="mt-1 text-xs text-red-700">
              Enter a valid 10-digit Indian mobile starting with 6–9.
            </p>
          ) : null}
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-whatsapp"
            label="WhatsApp number"
            required
            visibility="public"
          />
          <div className="flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10">
            <span className="pl-3.5 pr-2 text-base font-medium text-slate-500 select-none">
              +91
            </span>
            <input
              id="profile-whatsapp"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              disabled={draft.sameAsPhone}
              value={effectiveWa}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 10);
                onChange({ ...draft, whatsappNumber: digits });
              }}
              className="h-12 w-full bg-transparent pr-3.5 text-base text-slate-950 tabular-nums focus:outline-none disabled:text-slate-500"
            />
          </div>

          <label className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.sameAsPhone}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange({
                  ...draft,
                  sameAsPhone: checked,
                  whatsappNumber: checked ? draft.phone : draft.whatsappNumber,
                });
              }}
              className="h-4 w-4 rounded border-slate-300 accent-slate-950"
            />
            <span>Same as phone</span>
          </label>
        </div>
      </div>

      <ProfileSwitch
        id="profile-show-phone-publicly"
        checked={draft.showPhonePublicly}
        onChange={(checked) => onChange({ ...draft, showPhonePublicly: checked })}
        label="Show my phone and WhatsApp number on listings"
        helperText="If turned off, buyers see only the WhatsApp button (which still opens a chat) and your phone number is hidden."
        visibility="public"
      />
    </ProfileSectionCard>
  );
}

export function LocationSectionCard({
  draft,
  mapsApiKey,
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
  draft: LocationDraft;
  mapsApiKey: string;
  onChange: (next: LocationDraft) => void;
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
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);

  const filteredAreas = useMemo(() => {
    const q = draft.area.trim().toLowerCase();
    if (!q) return [...PUNE_AREAS];
    return PUNE_AREAS.filter((item) => item.toLowerCase().includes(q));
  }, [draft.area]);

  const addressValid = draft.address.trim().length >= 5;
  const areaValid = draft.area.trim().length >= 2;
  const pincodeValid =
    !draft.pincode.trim() || Boolean(normalizeIndianPincode(draft.pincode));
  const mapUrlValid = isValidOptionalGoogleMapsUrl(draft.mapUrl);

  const requiredFilled = (addressValid ? 1 : 0) + (areaValid ? 1 : 0);

  return (
    <ProfileSectionCard
      sectionId="location"
      title="Location"
      summary={
        requiredFilled === 2
          ? `Location · ${draft.area.trim()}, Pune`
          : `Location · ${requiredFilled} of 2 required filled`
      }
      isDesktopActive={isDesktopActive}
      isMobileOpen={isMobileOpen}
      onToggleMobile={onToggleMobile}
      isDirty={isDirty}
      saving={saving}
      savedNotice={savedNotice}
      error={error}
      saveDisabled={
        !isDirty ||
        !addressValid ||
        !areaValid ||
        !pincodeValid ||
        !mapUrlValid
      }
      onSave={onSave}
      prevLabel={prevLabel}
      onPrev={onPrev}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <div>
        <ProfileFieldHeader
          htmlFor="profile-address"
          label="Address"
          required
          visibility="public"
        />
        <textarea
          id="profile-address"
          rows={2}
          maxLength={240}
          placeholder="Shop / plot number, street name, building..."
          value={draft.address}
          onChange={(e) => onChange({ ...draft, address: e.target.value })}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
        />
        {draft.address.trim().length > 0 && !addressValid && (
          <p className="mt-1 text-xs text-red-700">
            Enter your complete showroom address (at least 5 characters).
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative">
          <ProfileFieldHeader
            htmlFor="profile-area"
            label="Area or locality"
            required
            visibility="public"
          />
          <input
            id="profile-area"
            type="text"
            role="combobox"
            aria-expanded={areaDropdownOpen}
            aria-controls="pune-area-suggestions"
            aria-autocomplete="list"
            value={draft.area}
            onFocus={() => setAreaDropdownOpen(true)}
            onBlur={() => setTimeout(() => setAreaDropdownOpen(false), 150)}
            onChange={(e) => {
              onChange({ ...draft, area: e.target.value });
              setAreaDropdownOpen(true);
            }}
            placeholder="Search Pune locality or type your own"
            maxLength={60}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {areaDropdownOpen && filteredAreas.length > 0 && (
            <ul
              id="pune-area-suggestions"
              role="listbox"
              className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
            >
              {filteredAreas.map((locality) => (
                <li key={locality}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={draft.area === locality}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange({ ...draft, area: locality });
                      setAreaDropdownOpen(false);
                    }}
                    className="w-full min-h-[44px] px-3.5 text-left text-sm text-slate-900 hover:bg-slate-100 flex items-center justify-between"
                  >
                    <span>{locality}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {draft.area.trim().length > 0 && !areaValid && (
            <p className="mt-1 text-xs text-red-700">
              Enter a valid locality name (at least 2 characters).
            </p>
          )}
        </div>

        <div>
          <ProfileFieldHeader
            htmlFor="profile-pincode"
            label="PIN code"
            visibility="public"
          />
          <input
            id="profile-pincode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="411045"
            value={draft.pincode}
            onChange={(e) =>
              onChange({
                ...draft,
                pincode: e.target.value.replace(/[^\d]/g, '').slice(0, 6),
              })
            }
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
          />
          {!pincodeValid && (
            <p className="mt-1 text-xs text-red-700">
              Enter a valid 6-digit PIN code.
            </p>
          )}
        </div>
      </div>

      <div>
        <ProfileFieldHeader
          htmlFor="profile-landmark"
          label="Landmark"
          visibility="public"
        />
        <input
          id="profile-landmark"
          type="text"
          maxLength={120}
          placeholder="e.g. Opposite Balewadi High Street"
          value={draft.landmark}
          onChange={(e) => onChange({ ...draft, landmark: e.target.value })}
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ProfileFieldHeader
            label="Google Maps link"
            visibility="public"
          />
          {draft.mapUrl.trim() && mapUrlValid && (
            <a
              href={draft.mapUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-in-maps-btn"
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              <span>Open in Maps</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
        <DealerMapPicker
          apiKey={mapsApiKey}
          value={draft.mapUrl}
          onChange={(nextUrl) => onChange({ ...draft, mapUrl: nextUrl })}
          inputId="profile-map-url"
          required={false}
        />
        {!mapUrlValid && (
          <p className="text-xs text-red-700">
            Enter a valid HTTPS Google Maps URL (e.g. maps.google.com or maps.app.goo.gl).
          </p>
        )}
      </div>
    </ProfileSectionCard>
  );
}
