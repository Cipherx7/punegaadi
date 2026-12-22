'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Clock,
  AlertTriangle,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DEALER_PROFILE_SECTIONS,
  evaluateDealerProfileCompleteness,
  type DealerFullProfile,
  type DealerNotificationPrefs,
  type DealerProfileSectionId,
  type DealerVerificationLogEntry,
} from '@/lib/dealer-profile';
import { stripIndianCountryCode } from '@/lib/dealer-utils';
import {
  compressDealerLogo,
  uploadCarPhotoWithRetry,
} from '@/lib/image-compress';
import { ProfileHeaderCard } from './profile/ProfileHeaderCard';
import {
  BusinessSectionCard,
  ContactSectionCard,
  LocationSectionCard,
  type BusinessDraft,
  type ContactDraft,
  type LocationDraft,
} from './profile/ProfileCoreSections';
import {
  AccountSectionCard,
  HoursSectionCard,
  SpecialitiesSectionCard,
  VerificationSectionCard,
  type HoursDraft,
  type SpecialitiesDraft,
  type VerificationDraft,
} from './profile/ProfileOperationsSections';

function toBusinessDraft(d: DealerFullProfile): BusinessDraft {
  return {
    name: d.name,
    slug: d.slug,
    about: d.about ?? '',
    logoUrl: d.logoUrl ?? null,
    coverUrl: d.coverUrl ?? null,
    establishedYear: d.establishedYear ? String(d.establishedYear) : '',
  };
}

function toContactDraft(d: DealerFullProfile): ContactDraft {
  const phone10 = stripIndianCountryCode(d.phone);
  const wa10 = stripIndianCountryCode(d.whatsappNumber);
  return {
    contactName: d.contactName ?? '',
    phone: phone10,
    whatsappNumber: wa10,
    sameAsPhone: Boolean(phone10 && phone10 === wa10),
    email: d.email ?? '',
    showPhonePublicly: d.showPhonePublicly,
  };
}

function toLocationDraft(d: DealerFullProfile): LocationDraft {
  return {
    address: d.address ?? '',
    area: d.area ?? '',
    pincode: d.pincode ?? '',
    landmark: d.landmark ?? '',
    mapUrl: d.mapUrl ?? '',
  };
}

function toHoursDraft(d: DealerFullProfile): HoursDraft {
  return {
    hours: d.hours,
    appointmentOnly: d.appointmentOnly,
    viewingSlot: d.viewingSlot,
  };
}

function toSpecialitiesDraft(d: DealerFullProfile): SpecialitiesDraft {
  return {
    specialities: d.specialities,
    services: d.services,
    languages: d.languages,
    shareLanguage: d.shareLanguage,
  };
}

function toVerificationDraft(d: DealerFullProfile): VerificationDraft {
  return {
    gstin: d.gstin ?? '',
    tradeCertNo: d.tradeCertNo ?? '',
    verificationDocUrl: d.verificationDocUrl ?? null,
  };
}

export function DealerProfileManager({
  initialDealer,
  initialVerificationLogs = [],
  mapsApiKey,
  initialSection = null,
  initialFocusId = null,
}: {
  initialDealer: DealerFullProfile;
  initialVerificationLogs?: DealerVerificationLogEntry[];
  mapsApiKey: string;
  initialSection?: DealerProfileSectionId | null;
  initialFocusId?: string | null;
}) {
  const router = useRouter();
  const [savedDealer, setSavedDealer] =
    useState<DealerFullProfile>(initialDealer);
  const [verificationLogs, setVerificationLogs] = useState<
    DealerVerificationLogEntry[]
  >(initialVerificationLogs);
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  // Per-section editable drafts
  const [business, setBusiness] = useState<BusinessDraft>(() =>
    toBusinessDraft(initialDealer)
  );
  const [contact, setContact] = useState<ContactDraft>(() =>
    toContactDraft(initialDealer)
  );
  const [location, setLocation] = useState<LocationDraft>(() =>
    toLocationDraft(initialDealer)
  );
  const [hoursDraft, setHoursDraft] = useState<HoursDraft>(() =>
    toHoursDraft(initialDealer)
  );
  const [specialitiesDraft, setSpecialitiesDraft] = useState<SpecialitiesDraft>(
    () => toSpecialitiesDraft(initialDealer)
  );
  const [verification, setVerification] = useState<VerificationDraft>(() =>
    toVerificationDraft(initialDealer)
  );
  const [accountPrefs, setAccountPrefs] = useState<DealerNotificationPrefs>(
    () => initialDealer.notificationPrefs
  );

  // Navigation & mobile accordion state (collapsed on mobile by default unless deep-linked)
  const [activeNavSection, setActiveNavSection] =
    useState<DealerProfileSectionId>(initialSection ?? 'business');
  const [openMobileSection, setOpenMobileSection] =
    useState<DealerProfileSectionId | null>(initialSection ?? null);

  // Per-section async save states
  const [savingSection, setSavingSection] =
    useState<DealerProfileSectionId | null>(null);
  const [sectionErrors, setSectionErrors] = useState<
    Partial<Record<DealerProfileSectionId, string>>
  >({});
  const [sectionSavedNotices, setSectionSavedNotices] = useState<
    Partial<Record<DealerProfileSectionId, string>>
  >({});
  const [uploadingHeaderLogo, setUploadingHeaderLogo] = useState(false);

  // Unsaved-changes modal for in-app navigation
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);

  // Dirty computation per section
  const dirtyBySection = useMemo(() => {
    const savedBiz = toBusinessDraft(savedDealer);
    const savedContact = toContactDraft(savedDealer);
    const savedLocation = toLocationDraft(savedDealer);
    const savedHours = toHoursDraft(savedDealer);
    const savedSpecs = toSpecialitiesDraft(savedDealer);
    const savedVerif = toVerificationDraft(savedDealer);
    const savedPrefs = savedDealer.notificationPrefs;

    return {
      business:
        business.name !== savedBiz.name ||
        business.slug !== savedBiz.slug ||
        business.about !== savedBiz.about ||
        business.logoUrl !== savedBiz.logoUrl ||
        business.coverUrl !== savedBiz.coverUrl ||
        business.establishedYear !== savedBiz.establishedYear,
      contact:
        contact.contactName !== savedContact.contactName ||
        contact.phone !== savedContact.phone ||
        (contact.sameAsPhone ? contact.phone : contact.whatsappNumber) !==
          savedContact.whatsappNumber ||
        contact.email !== savedContact.email ||
        contact.showPhonePublicly !== savedContact.showPhonePublicly,
      location:
        location.address !== savedLocation.address ||
        location.area !== savedLocation.area ||
        location.pincode !== savedLocation.pincode ||
        location.landmark !== savedLocation.landmark ||
        location.mapUrl !== savedLocation.mapUrl,
      hours: JSON.stringify(hoursDraft) !== JSON.stringify(savedHours),
      specialities:
        JSON.stringify(specialitiesDraft) !== JSON.stringify(savedSpecs),
      verification:
        verification.gstin !== savedVerif.gstin ||
        verification.tradeCertNo !== savedVerif.tradeCertNo ||
        verification.verificationDocUrl !== savedVerif.verificationDocUrl,
      account: JSON.stringify(accountPrefs) !== JSON.stringify(savedPrefs),
    } satisfies Record<DealerProfileSectionId, boolean>;
  }, [
    savedDealer,
    business,
    contact,
    location,
    hoursDraft,
    specialitiesDraft,
    verification,
    accountPrefs,
  ]);

  const hasAnyDirty = useMemo(
    () => Object.values(dirtyBySection).some(Boolean),
    [dirtyBySection]
  );

  // Completeness computed from saved dealer profile (matches server publish check)
  const completeness = useMemo(
    () => evaluateDealerProfileCompleteness(savedDealer),
    [savedDealer]
  );

  // Browser close/refresh unsaved guard
  useEffect(() => {
    if (!hasAnyDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasAnyDirty]);

  // In-app link navigation guard when unsaved changes exist
  useEffect(() => {
    if (!hasAnyDirty) return;
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href') ?? '';
      if (!href.startsWith('/') || href.startsWith('/dealer/profile')) return;
      event.preventDefault();
      setPendingNavHref(href);
    };
    document.addEventListener('click', handleDocumentClick, true);
    return () =>
      document.removeEventListener('click', handleDocumentClick, true);
  }, [hasAnyDirty]);

  const jumpToSectionAndField = useCallback(
    (section: DealerProfileSectionId, fieldId?: string) => {
      setActiveNavSection(section);
      setOpenMobileSection(section);
      setTimeout(() => {
        const targetEl =
          (fieldId ? document.getElementById(fieldId) : null) ??
          document.getElementById(`section-${section}`);
        if (targetEl) {
          const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          targetEl.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'center',
          });
          if (fieldId && targetEl instanceof HTMLElement) {
            targetEl.focus({ preventScroll: true });
          }
        }
      }, 60);
    },
    []
  );

  // Initial deep link focus if routed with ?section=...&focus=...
  useEffect(() => {
    if (initialSection) {
      jumpToSectionAndField(initialSection, initialFocusId ?? undefined);
    }
  }, [initialSection, initialFocusId, jumpToSectionAndField]);

  async function saveSection(
    section: DealerProfileSectionId,
    payload: Record<string, unknown>
  ) {
    setSavingSection(section);
    setSectionErrors((prev) => ({ ...prev, [section]: undefined }));
    setSectionSavedNotices((prev) => ({ ...prev, [section]: undefined }));

    try {
      const res = await fetch('/api/dealer/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ section, ...payload }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        dealer?: DealerFullProfile;
        verificationLogs?: DealerVerificationLogEntry[];
        error?: string;
      };

      if (!res.ok || !data.ok || !data.dealer) {
        setSectionErrors((prev) => ({
          ...prev,
          [section]: data.error ?? 'Could not save changes.',
        }));
        return;
      }

      const nextDealer = data.dealer;
      setSavedDealer(nextDealer);
      if (Array.isArray(data.verificationLogs)) {
        setVerificationLogs(data.verificationLogs);
      }
      if (section === 'business') setBusiness(toBusinessDraft(nextDealer));
      if (section === 'contact') setContact(toContactDraft(nextDealer));
      if (section === 'location') setLocation(toLocationDraft(nextDealer));
      if (section === 'hours') setHoursDraft(toHoursDraft(nextDealer));
      if (section === 'specialities') {
        setSpecialitiesDraft(toSpecialitiesDraft(nextDealer));
      }
      if (section === 'verification') {
        setVerification(toVerificationDraft(nextDealer));
      }
      if (section === 'account') {
        setAccountPrefs(nextDealer.notificationPrefs);
      }

      setSectionSavedNotices((prev) => ({ ...prev, [section]: 'Saved' }));
      setTimeout(() => {
        setSectionSavedNotices((prev) =>
          prev[section] === 'Saved' ? { ...prev, [section]: undefined } : prev
        );
      }, 3000);
      router.refresh();
    } catch {
      setSectionErrors((prev) => ({
        ...prev,
        [section]: 'Network error. Please try again.',
      }));
    } finally {
      setSavingSection(null);
    }
  }

  async function submitVerificationAppeal(appealNote: string) {
    setSubmittingAppeal(true);
    setSectionErrors((prev) => ({ ...prev, verification: undefined }));
    setSectionSavedNotices((prev) => ({ ...prev, verification: undefined }));

    try {
      const res = await fetch('/api/dealer/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          section: 'verification',
          gstin: verification.gstin,
          tradeCertNo: verification.tradeCertNo,
          verificationDocUrl: verification.verificationDocUrl,
          resubmit: true,
          appealNote,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        dealer?: DealerFullProfile;
        verificationLogs?: DealerVerificationLogEntry[];
        error?: string;
      };

      if (!res.ok || !data.ok || !data.dealer) {
        setSectionErrors((prev) => ({
          ...prev,
          verification: data.error ?? 'Could not submit appeal.',
        }));
        return;
      }

      setSavedDealer(data.dealer);
      setVerification(toVerificationDraft(data.dealer));
      if (Array.isArray(data.verificationLogs)) {
        setVerificationLogs(data.verificationLogs);
      }
      setSectionSavedNotices((prev) => ({
        ...prev,
        verification: 'Resubmitted for review',
      }));
      setTimeout(() => {
        setSectionSavedNotices((prev) =>
          prev.verification === 'Resubmitted for review'
            ? { ...prev, verification: undefined }
            : prev
        );
      }, 3500);
      router.refresh();
    } catch {
      setSectionErrors((prev) => ({
        ...prev,
        verification: 'Network error. Please try again.',
      }));
    } finally {
      setSubmittingAppeal(false);
    }
  }

  async function handleHeaderLogoSelect(file: File) {
    setSectionErrors((prev) => ({ ...prev, business: undefined }));
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setSectionErrors((prev) => ({
        ...prev,
        business: 'Logo must be a PNG, JPG, or WebP image.',
      }));
      return;
    }
    if (file.size > 1024 * 1024) {
      setSectionErrors((prev) => ({
        ...prev,
        business: 'Logo image must be 1 MB or smaller.',
      }));
      return;
    }

    setUploadingHeaderLogo(true);
    try {
      const compressed = await compressDealerLogo(file);
      const uploaded = await uploadCarPhotoWithRetry(
        compressed.blob,
        compressed.mimeType,
        { onProgress: () => undefined }
      );
      const nextBiz: BusinessDraft = { ...business, logoUrl: uploaded.url };
      setBusiness(nextBiz);
      await saveSection('business', {
        name: savedDealer.name,
        slug: savedDealer.slug,
        about: savedDealer.about,
        logoUrl: uploaded.url,
        coverUrl: savedDealer.coverUrl,
        establishedYear: savedDealer.establishedYear,
      });
    } catch (err) {
      setSectionErrors((prev) => ({
        ...prev,
        business:
          err instanceof Error ? err.message : 'Could not update logo.',
      }));
    } finally {
      setUploadingHeaderLogo(false);
    }
  }

  return (
    <div className="space-y-6">
      <ProfileHeaderCard
        name={business.name}
        slug={savedDealer.slug}
        logoUrl={business.logoUrl}
        verificationStatus={savedDealer.verificationStatus}
        completeness={completeness}
        uploadingLogo={uploadingHeaderLogo}
        onSelectLogoFile={handleHeaderLogoSelect}
        onJumpToMissing={(section, fieldId) =>
          jumpToSectionAndField(section, fieldId)
        }
      />

      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-6 space-y-6 lg:space-y-0">
        {/* Desktop sticky left section nav */}
        <nav
          aria-label="Profile sections"
          className="hidden lg:block lg:sticky lg:top-24 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden"
        >
          <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200/80">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Profile sections
            </p>
          </div>
          <ul className="p-2 space-y-1">
            {DEALER_PROFILE_SECTIONS.map((sec) => {
              const isActive = activeNavSection === sec.id;
              const isDirty = dirtyBySection[sec.id];
              const missingInSec = completeness.missingItems.filter(
                (m) => m.section === sec.id
              ).length;
              const needsVerification =
                sec.id === 'verification' &&
                savedDealer.verificationStatus !== 'verified';
              const Icon =
                sec.id === 'business'
                  ? Building2
                  : sec.id === 'contact'
                    ? Phone
                    : sec.id === 'location'
                      ? MapPin
                      : sec.id === 'hours'
                        ? Clock
                        : sec.id === 'specialities'
                          ? Sparkles
                          : sec.id === 'verification'
                            ? ShieldCheck
                            : Settings;
              return (
                <li key={sec.id}>
                  <button
                    type="button"
                    data-testid={`nav-section-${sec.id}`}
                    onClick={() => jumpToSectionAndField(sec.id)}
                    className={`w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium flex items-center justify-between gap-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                      isActive
                        ? 'bg-[#0B1120] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{sec.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {missingInSec > 0 && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isActive ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          {missingInSec} req
                        </span>
                      )}
                      {needsVerification && (
                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          Req
                        </span>
                      )}
                      {isDirty && (
                        <span
                          title="Unsaved changes"
                          className={`h-2 w-2 rounded-full ${
                            isActive ? 'bg-amber-300' : 'bg-amber-500'
                          }`}
                        />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {hasAnyDirty && (
            <p className="px-4 py-2.5 bg-amber-50/70 border-t border-amber-200/70 text-[11px] font-medium text-amber-900">
              Unsaved edits in{' '}
              {Object.values(dirtyBySection).filter(Boolean).length}{' '}
              {Object.values(dirtyBySection).filter(Boolean).length === 1
                ? 'section'
                : 'sections'}
            </p>
          )}
        </nav>

        {/* Middle workspace: focused single active section on desktop, accordions on mobile */}
        <div className="space-y-4 min-w-0">
          <BusinessSectionCard
            draft={business}
            savedSlug={savedDealer.slug}
            onChange={setBusiness}
            isDesktopActive={activeNavSection === 'business'}
            isDirty={dirtyBySection.business}
            isMobileOpen={openMobileSection === 'business'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'business' ? null : 'business'
              )
            }
            saving={savingSection === 'business'}
            savedNotice={sectionSavedNotices.business ?? null}
            error={sectionErrors.business ?? null}
            onSave={() =>
              saveSection('business', {
                name: business.name,
                slug: business.slug,
                about: business.about,
                logoUrl: business.logoUrl,
                coverUrl: business.coverUrl,
                establishedYear: business.establishedYear
                  ? Number(business.establishedYear)
                  : null,
              })
            }
            nextLabel="Contact"
            onNext={() => jumpToSectionAndField('contact')}
          />

          <ContactSectionCard
            draft={contact}
            onChange={setContact}
            isDesktopActive={activeNavSection === 'contact'}
            isDirty={dirtyBySection.contact}
            isMobileOpen={openMobileSection === 'contact'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'contact' ? null : 'contact'
              )
            }
            saving={savingSection === 'contact'}
            savedNotice={sectionSavedNotices.contact ?? null}
            error={sectionErrors.contact ?? null}
            onSave={() =>
              saveSection('contact', {
                contactName: contact.contactName,
                phone: contact.phone,
                whatsappNumber: contact.sameAsPhone
                  ? contact.phone
                  : contact.whatsappNumber,
                email: contact.email,
                showPhonePublicly: contact.showPhonePublicly,
              })
            }
            prevLabel="Business"
            onPrev={() => jumpToSectionAndField('business')}
            nextLabel="Location"
            onNext={() => jumpToSectionAndField('location')}
          />

          <LocationSectionCard
            draft={location}
            mapsApiKey={mapsApiKey}
            onChange={setLocation}
            isDesktopActive={activeNavSection === 'location'}
            isDirty={dirtyBySection.location}
            isMobileOpen={openMobileSection === 'location'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'location' ? null : 'location'
              )
            }
            saving={savingSection === 'location'}
            savedNotice={sectionSavedNotices.location ?? null}
            error={sectionErrors.location ?? null}
            onSave={() =>
              saveSection('location', {
                address: location.address,
                area: location.area,
                pincode: location.pincode,
                landmark: location.landmark,
                mapUrl: location.mapUrl,
              })
            }
            prevLabel="Contact"
            onPrev={() => jumpToSectionAndField('contact')}
            nextLabel="Hours and viewing"
            onNext={() => jumpToSectionAndField('hours')}
          />

          <HoursSectionCard
            draft={hoursDraft}
            onChange={setHoursDraft}
            isDesktopActive={activeNavSection === 'hours'}
            isDirty={dirtyBySection.hours}
            isMobileOpen={openMobileSection === 'hours'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) => (cur === 'hours' ? null : 'hours'))
            }
            saving={savingSection === 'hours'}
            savedNotice={sectionSavedNotices.hours ?? null}
            error={sectionErrors.hours ?? null}
            onSave={() =>
              saveSection('hours', {
                hours: hoursDraft.hours,
                appointmentOnly: hoursDraft.appointmentOnly,
                viewingSlot: hoursDraft.viewingSlot,
              })
            }
            prevLabel="Location"
            onPrev={() => jumpToSectionAndField('location')}
            nextLabel="Specialities"
            onNext={() => jumpToSectionAndField('specialities')}
          />

          <SpecialitiesSectionCard
            draft={specialitiesDraft}
            onChange={setSpecialitiesDraft}
            isDesktopActive={activeNavSection === 'specialities'}
            isDirty={dirtyBySection.specialities}
            isMobileOpen={openMobileSection === 'specialities'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'specialities' ? null : 'specialities'
              )
            }
            saving={savingSection === 'specialities'}
            savedNotice={sectionSavedNotices.specialities ?? null}
            error={sectionErrors.specialities ?? null}
            onSave={() =>
              saveSection('specialities', {
                specialities: specialitiesDraft.specialities,
                services: specialitiesDraft.services,
                languages: specialitiesDraft.languages,
                shareLanguage: specialitiesDraft.shareLanguage,
              })
            }
            prevLabel="Hours"
            onPrev={() => jumpToSectionAndField('hours')}
            nextLabel="Verification"
            onNext={() => jumpToSectionAndField('verification')}
          />

          <VerificationSectionCard
            draft={verification}
            verificationStatus={savedDealer.verificationStatus}
            verificationNote={savedDealer.verificationNote}
            verificationLogs={verificationLogs}
            onChange={setVerification}
            isDesktopActive={activeNavSection === 'verification'}
            isDirty={dirtyBySection.verification}
            isMobileOpen={openMobileSection === 'verification'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'verification' ? null : 'verification'
              )
            }
            saving={savingSection === 'verification'}
            submittingAppeal={submittingAppeal}
            savedNotice={sectionSavedNotices.verification ?? null}
            error={sectionErrors.verification ?? null}
            onSave={() =>
              saveSection('verification', {
                gstin: verification.gstin,
                tradeCertNo: verification.tradeCertNo,
                verificationDocUrl: verification.verificationDocUrl,
              })
            }
            onSubmitAppeal={submitVerificationAppeal}
            prevLabel="Specialities"
            onPrev={() => jumpToSectionAndField('specialities')}
            nextLabel="Account"
            onNext={() => jumpToSectionAndField('account')}
          />

          <AccountSectionCard
            dealerName={savedDealer.name}
            dealerSlug={savedDealer.slug}
            loginIdentifier={savedDealer.loginIdentifier}
            prefs={accountPrefs}
            onChange={setAccountPrefs}
            isDesktopActive={activeNavSection === 'account'}
            isDirty={dirtyBySection.account}
            isMobileOpen={openMobileSection === 'account'}
            onToggleMobile={() =>
              setOpenMobileSection((cur) =>
                cur === 'account' ? null : 'account'
              )
            }
            saving={savingSection === 'account'}
            savedNotice={sectionSavedNotices.account ?? null}
            error={sectionErrors.account ?? null}
            onSave={() =>
              saveSection('account', {
                notificationPrefs: accountPrefs,
              })
            }
            prevLabel="Verification"
            onPrev={() => jumpToSectionAndField('verification')}
          />

        </div>
      </div>

      {/* Unsaved changes leave confirmation modal */}
      {pendingNavHref && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="unsaved-nav-title"
          data-testid="unsaved-leave-modal"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="h-5 w-5 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="unsaved-nav-title"
                  className="text-base font-bold text-slate-950"
                >
                  You have unsaved changes
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  If you leave this page now, edits you have not saved in your
                  profile sections will be lost.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingNavHref(null)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                Stay on page
              </button>
              <button
                type="button"
                data-testid="confirm-leave-unsaved-btn"
                onClick={() => {
                  const dest = pendingNavHref;
                  setPendingNavHref(null);
                  router.push(dest);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Leave without saving
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
