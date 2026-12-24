'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, ChevronRight, MapPin, X } from 'lucide-react';
import {
  isValidSlug,
  LEGAL_REG_TYPES,
  normalizeIndianPhone,
  normalizeIndianPincode,
  PUNE_AREAS,
  slugifyDealerName,
  validateLegalRegNumber,
  type LegalRegType,
} from '@/lib/dealer-utils';
import {
  buildOnboardingAnswerChips,
  computeOnboardingProgressPercent,
  getNextOnboardingStep,
  getPrevOnboardingStep,
  isOnboardingStepValid,
  POPULAR_PUNE_AREAS,
  type OnboardingStepId,
  type OnboardingDraft,
} from '@/lib/dealer-onboarding-flow';
import { DealerMapPicker } from '@/components/dealer/DealerMapPicker';

type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function DealerOnboardingForm({
  draft,
  saveDraftAction,
  initialPhone,
  mapsApiKey,
}: {
  draft?: OnboardingDraft;
  saveDraftAction: (draft: OnboardingDraft) => Promise<boolean>;
  initialPhone: string;
  mapsApiKey: string;
}) {
  const router = useRouter();
  const exitDialog = useRef<HTMLDialogElement>(null);

  const [step, setStep] = useState<OnboardingStepId>(draft?.step ?? 'name');
  const [returnToStep, setReturnToStep] = useState<OnboardingStepId | null>(draft?.returnToStep ?? null);

  const [name, setName] = useState(draft?.name ?? '');
  const [slug, setSlug] = useState(draft?.slug ?? '');
  const [slugEditedManually, setSlugEditedManually] = useState(draft?.slugEditedManually ?? false);
  const [checkedSlugResult, setCheckedSlugResult] = useState<{
    slug: string;
    available: boolean;
  } | null>(null);

  const [contactName, setContactName] = useState(draft?.contactName ?? '');
  const [phone, setPhone] = useState(draft?.phone ?? initialPhone);
  const [sameAsPhone, setSameAsPhone] = useState(draft?.sameAsPhone ?? true);
  const [whatsappNumber, setWhatsappNumber] = useState(draft?.whatsappNumber ?? initialPhone);
  const [area, setArea] = useState(draft?.area ?? '');
  const [address, setAddress] = useState(draft?.address ?? '');
  const [landmark, setLandmark] = useState(draft?.landmark ?? '');
  const [pincode, setPincode] = useState(draft?.pincode ?? '');
  const [mapUrl, setMapUrl] = useState(draft?.mapUrl ?? '');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(draft?.logoDataUrl ?? null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [legalRegType, setLegalRegType] = useState<LegalRegType>(draft?.legalRegType ?? 'gstin');
  const [legalRegNumber, setLegalRegNumber] = useState(draft?.legalRegNumber ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [exiting, setExiting] = useState<'home' | 'logout' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cleanedSlug = slugifyDealerName(slug);

  const slugStatus: SlugStatus = !cleanedSlug
    ? 'idle'
    : !isValidSlug(cleanedSlug)
      ? 'invalid'
      : checkedSlugResult && checkedSlugResult.slug === cleanedSlug
        ? checkedSlugResult.available
          ? 'available'
          : 'taken'
        : 'checking';

  const slugAvailableForValidation =
    slugStatus === 'available' ? true : slugStatus === 'taken' ? false : null;

  const selectedLegalMeta =
    LEGAL_REG_TYPES.find((item) => item.value === legalRegType) ??
    LEGAL_REG_TYPES[0];
  const liveLegalCheck = legalRegNumber.trim()
    ? validateLegalRegNumber(legalRegType, legalRegNumber)
    : null;

  function handleNameChange(value: string) {
    setName(value);
    if (!slugEditedManually) {
      setSlug(slugifyDealerName(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugEditedManually(true);
    setSlug(
      value
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-{2,}/g, '-')
        .slice(0, 48)
    );
  }

  useEffect(() => {
    if (!cleanedSlug || !isValidSlug(cleanedSlug)) {
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/dealer/slug-check?slug=${encodeURIComponent(cleanedSlug)}`
        );
        if (cancelled || !res.ok) return;
        const data = (await res.json()) as {
          valid?: boolean;
          available?: boolean;
        };
        if (cancelled || !data.valid) return;
        setCheckedSlugResult({
          slug: cleanedSlug,
          available: Boolean(data.available),
        });
      } catch {
        // Ignore transient network errors during live check
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanedSlug]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  function handleLogoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setLogoError('Choose a PNG, JPG, or WebP image.');
      return;
    }

    if (file.size > 500 * 1024) {
      setLogoError('Logo image must be under 500 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  const answers = {
    name, slug, contactName, phone, sameAsPhone, whatsappNumber,
    area, address, pincode, landmark, mapUrl, legalRegType, legalRegNumber,
  };
  const validationInput = { ...answers, slugAvailable: slugAvailableForValidation };

  async function handleExit(destination: 'home' | 'logout') {
    if (exiting) return;
    setExiting(destination);
    let saved = false;
    try {
      saved = await saveDraftAction({ ...answers, step, returnToStep, slugEditedManually, logoDataUrl });
      if (!saved) throw new Error('Draft save failed');
      if (destination === 'logout') {
        const response = await fetch('/api/dealer/auth/logout', {
          method: 'POST',
          headers: { 'X-Requested-With': 'fetch' },
        });
        if (!response.ok) throw new Error('Sign out failed');
      }
      window.location.replace(destination === 'home' ? '/' : '/dealer/login');
    } catch {
      exitDialog.current?.close();
      setError(saved ? 'Progress saved. Could not sign out. Please try again.'
        : 'Could not save your progress. You’re still here. Please try again.');
      setExiting(null);
    }
  }

  const canAdvanceCurrentStep =
    step === 'slug'
      ? slugStatus === 'available'
      : isOnboardingStepValid(step, validationInput);

  function goNext(overrideReturnToStep?: OnboardingStepId | null) {
    setError(null);
    const effectiveReturn =
      overrideReturnToStep !== undefined ? overrideReturnToStep : returnToStep;
    const transition = getNextOnboardingStep(step, effectiveReturn);
    setStep(transition.nextStep);
    setReturnToStep(transition.nextReturnToStep);
  }

  function handleBackClick() {
    setError(null);
    const transition = getPrevOnboardingStep(step, returnToStep);
    setStep(transition.prevStep);
    setReturnToStep(transition.nextReturnToStep);
  }

  function jumpToEdit(targetStep: OnboardingStepId) {
    setError(null);
    if (!returnToStep) {
      setReturnToStep(step);
    }
    setStep(targetStep);
  }

  async function handleSubmitOnboarding() {
    setError(null);

    if (slugStatus === 'taken' || slugStatus === 'invalid') {
      setError('Choose an available showroom link before finishing.');
      setStep('slug');
      return;
    }

    if (!isOnboardingStepValid('review', validationInput)) {
      setError('Please complete all required details before finishing.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/dealer/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          name: name.trim(),
          slug: cleanedSlug,
          contactName: contactName.trim(),
          phone,
          whatsappNumber: sameAsPhone ? phone : whatsappNumber,
          area: area.trim(),
          address: address.trim(),
          landmark: landmark.trim() || null,
          pincode: pincode.trim() || '',
          mapUrl: mapUrl.trim(),
          sellerType: 'dealer',
          logoUrl: logoDataUrl,
          legalRegType: legalRegNumber.trim() ? legalRegType : null,
          legalRegNumber: legalRegNumber.trim() || null,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not save your profile. Check all fields.');
        return;
      }

      router.replace(data.redirectTo ?? '/dealer');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const chips = useMemo(
    () =>
      buildOnboardingAnswerChips(step, {
        name,
        slug,
        contactName,
        phone,
        sameAsPhone,
        whatsappNumber,
        area,
        address,
        mapUrl,
      }),
    [step, name, slug, contactName, phone, sameAsPhone, whatsappNumber, area, address, mapUrl]
  );

  const progressPercent = computeOnboardingProgressPercent(step);
  const normalizedPhoneDisplay = normalizeIndianPhone(phone);
  const normalizedWaDisplay = normalizeIndianPhone(
    sameAsPhone ? phone : whatsappNumber
  );
  const pincodeValidOrEmpty =
    !pincode.trim() || Boolean(normalizeIndianPincode(pincode));

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-30 bg-[#0B1120] text-white border-b border-white/10">
        <div className="max-w-[560px] mx-auto h-14 px-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="justify-self-start">
            {step !== 'name' ? (
              <button
                type="button"
                onClick={handleBackClick}
                data-testid="onboarding-back-btn"
                className="min-h-[44px] -ml-2 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-100 hover:bg-white/10 hover:text-white transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{returnToStep ? 'Back to review' : 'Back'}</span>
              </button>
            ) : (
              <span aria-hidden="true" />
            )}
          </div>

          <p className="text-sm sm:text-base font-bold tracking-tight text-white truncate max-w-[180px] sm:max-w-[260px] text-center">
            {name.trim() || 'Set up showroom'}
          </p>

          <div className="justify-self-end">
            <button
              type="button"
              onClick={() => exitDialog.current?.showModal()}
              disabled={submitting}
              data-testid="onboarding-exit-btn"
              className="min-h-[44px] -mr-2 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Exit setup</span>
            </button>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Showroom setup progress"
          className="h-1 w-full bg-slate-800"
        >
          <div
            className="h-full bg-white transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <dialog
        ref={exitDialog}
        onCancel={(event) => { if (exiting) event.preventDefault(); }}
        aria-labelledby="onboarding-exit-title"
        aria-describedby="onboarding-exit-description"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-6 text-slate-950 shadow-xl backdrop:bg-slate-950/60"
      >
        <h2 id="onboarding-exit-title" className="text-lg font-bold">Leave showroom setup?</h2>
        <p id="onboarding-exit-description" className="mt-2 text-sm text-slate-600">
          We’ll save your answers and current step to your account whether you go home or sign out. Return to the dealer portal to continue.
        </p>
        <form method="dialog" className="mt-5 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={!!exiting} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold">
            Keep setting up
          </button>
          <button type="button" disabled={!!exiting} onClick={() => handleExit('home')} className="min-h-11 rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white">
            {exiting === 'home' ? 'Saving…' : 'Save & exit'}
          </button>
          <button type="button" disabled={!!exiting} onClick={() => handleExit('logout')} className="min-h-11 px-3 text-sm font-medium underline disabled:opacity-50">
            {exiting === 'logout' ? 'Signing out…' : 'Sign out'}
          </button>
        </form>
      </dialog>

      {chips.length > 0 && (
        <div
          data-testid="onboarding-chip-strip"
          className="border-b border-slate-200 bg-white"
        >
          <div className="max-w-[560px] mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto">
            {chips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                data-testid={`onboarding-chip-${chip.id}`}
                onClick={() => jumpToEdit(chip.targetStep)}
                className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                <span className="text-slate-500 font-medium">{chip.label}:</span>
                <span>{chip.value}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[560px] mx-auto px-4 pt-6 pb-28 sm:pb-12 flex flex-col">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        {step === 'name' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 1 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  What&apos;s your dealership name?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Buyers see this at the top of your showroom page and on every shared car.
                </p>
              </div>

              <div>
                <label
                  htmlFor="dealer-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Dealership name <span className="text-red-600">*</span>
                </label>
                <input
                  id="dealer-name"
                  data-testid="onboarding-name-input"
                  name="name"
                  type="text"
                  autoFocus
                  placeholder="Sahyadri Motors"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  className="mt-2 min-h-[54px] w-full rounded-xl border border-slate-300 bg-white px-4 text-lg font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                />
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'slug' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 2 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Choose your showroom link
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Short, memorable web address you can share on WhatsApp.
                </p>
              </div>

              <div>
                <label
                  htmlFor="dealer-slug"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Inventory link slug <span className="text-red-600">*</span>
                </label>
                <div className="mt-2 flex items-center rounded-xl border border-slate-300 bg-white px-3.5 focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
                  <span className="text-sm font-medium text-slate-500 select-none shrink-0">
                    punegaadi.in/
                  </span>
                  <input
                    id="dealer-slug"
                    data-testid="onboarding-slug-input"
                    name="slug"
                    type="text"
                    autoFocus
                    placeholder="sahyadri-motors"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    required
                    className="min-h-[54px] flex-1 min-w-0 bg-transparent pl-1 font-mono text-base font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="mt-2 min-h-[20px] text-xs" aria-live="polite">
                  {slugStatus === 'checking' && (
                    <span className="text-slate-600">Checking availability…</span>
                  )}
                  {slugStatus === 'available' && (
                    <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Available — punegaadi.in/{cleanedSlug}
                    </span>
                  )}
                  {slugStatus === 'taken' && (
                    <span className="text-red-700 font-medium">
                      Already taken. Try adding your Pune area.
                    </span>
                  )}
                  {slugStatus === 'invalid' && (
                    <span className="text-red-700">
                      Use at least 2 lowercase letters, numbers, or hyphens.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={
                slugStatus === 'checking'
                  ? 'Checking link…'
                  : returnToStep
                    ? 'Save & return to review'
                    : 'Continue'
              }
            />
          </form>
        )}

        {step === 'contact_name' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 3 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Who should buyers ask for?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Enter the main sales or owner name shown to callers and on WhatsApp shares.
                </p>
              </div>

              <div>
                <label
                  htmlFor="dealer-contact-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Contact person name <span className="text-red-600">*</span>
                </label>
                <input
                  id="dealer-contact-name"
                  data-testid="onboarding-contact-name-input"
                  name="contactName"
                  type="text"
                  autoFocus
                  placeholder="Rajesh Kulkarni"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  className="mt-2 min-h-[54px] w-full rounded-xl border border-slate-300 bg-white px-4 text-lg font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                />
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'phone' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 4 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Where should buyers call &amp; WhatsApp?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Buyer enquiries and test-drive requests go straight to these numbers.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="onboarding-phone"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Phone number <span className="text-red-600">*</span>
                  </label>
                  <div className="mt-2 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
                    <span className="pl-4 pr-2 text-base font-medium text-slate-500 select-none">
                      +91
                    </span>
                    <input
                      id="onboarding-phone"
                      data-testid="onboarding-phone-input"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9822012345"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (sameAsPhone) setWhatsappNumber(e.target.value);
                      }}
                      required
                      className="min-h-[54px] w-full bg-transparent pr-4 text-lg font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="onboarding-whatsapp"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    WhatsApp number <span className="text-red-600">*</span>
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/15">
                    <span className="pl-4 pr-2 text-base font-medium text-slate-500 select-none">
                      +91
                    </span>
                    <input
                      id="onboarding-whatsapp"
                      data-testid="onboarding-whatsapp-input"
                      name="whatsappNumber"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9822012345"
                      value={sameAsPhone ? phone : whatsappNumber}
                      disabled={sameAsPhone}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      required
                      className="min-h-[54px] w-full bg-transparent pr-4 text-lg font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:outline-none tabular-nums disabled:text-slate-500"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={sameAsPhone}
                      onChange={(e) => {
                        setSameAsPhone(e.target.checked);
                        if (e.target.checked) setWhatsappNumber(phone);
                      }}
                      className="h-4 w-4 rounded border-slate-300 accent-slate-950"
                    />
                    <span>Same as phone number</span>
                  </label>
                </div>
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'area' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 5 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Which Pune area is your showroom in?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Helps nearby buyers find your cars when filtering by locality.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Popular Pune localities
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_PUNE_AREAS.map((locality) => {
                    const selected =
                      area.trim().toLowerCase() === locality.toLowerCase();
                    return (
                      <button
                        key={locality}
                        type="button"
                        data-testid={`area-option-${locality}`}
                        onClick={() => {
                          setArea(locality);
                          setError(null);
                          const transition = getNextOnboardingStep(
                            'area',
                            returnToStep
                          );
                          setStep(transition.nextStep);
                          setReturnToStep(transition.nextReturnToStep);
                        }}
                        className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-medium transition-colors ${
                          selected
                            ? 'border-slate-950 bg-slate-950 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        {locality}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="dealer-area"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Or type your Pune area <span className="text-red-600">*</span>
                </label>
                <input
                  id="dealer-area"
                  data-testid="onboarding-area-input"
                  name="area"
                  type="text"
                  list="pune-areas-list"
                  placeholder="e.g. Baner, Kothrud, Wakad"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  required
                  minLength={2}
                  maxLength={60}
                  className="mt-2 min-h-[52px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-medium text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                />
                <datalist id="pune-areas-list">
                  {PUNE_AREAS.map((locality) => (
                    <option key={locality} value={locality} />
                  ))}
                </datalist>
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'address' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 6 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  What&apos;s your showroom address?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Required so buyers know exactly where to visit for a test drive.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="dealer-address"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Street / Plot address <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="dealer-address"
                    data-testid="onboarding-address-input"
                    name="address"
                    rows={3}
                    autoFocus
                    required
                    minLength={5}
                    maxLength={240}
                    placeholder="Plot 14, Baner Pashan Link Road, Opp. Metro Station"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                  />
                  {address.trim().length > 0 && address.trim().length < 5 && (
                    <p className="mt-1 text-xs text-slate-600">
                      Enter at least 5 characters.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="dealer-landmark"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Landmark (optional)
                    </label>
                    <input
                      id="dealer-landmark"
                      data-testid="onboarding-landmark-input"
                      name="landmark"
                      type="text"
                      maxLength={120}
                      placeholder="Near Balewadi High Street"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dealer-pincode"
                      className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Pincode (optional)
                    </label>
                    <input
                      id="dealer-pincode"
                      data-testid="onboarding-pincode-input"
                      name="pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="411045"
                      value={pincode}
                      onChange={(e) =>
                        setPincode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
                      }
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 tabular-nums placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/15"
                    />
                    {!pincodeValidOrEmpty && (
                      <p className="mt-1 text-xs text-red-700">
                        Enter a 6-digit Indian pincode.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'map' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 7 of 8 · Required
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Pin your showroom on Google Maps
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Buyers can open one-tap directions right from your showroom or car pages.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <DealerMapPicker
                  apiKey={mapsApiKey}
                  value={mapUrl}
                  onChange={setMapUrl}
                  inputId="dealer-map-url"
                  required
                />
              </div>
            </div>

            <OnboardingContinueBar
              disabled={!canAdvanceCurrentStep}
              label={returnToStep ? 'Save & return to review' : 'Continue'}
            />
          </form>
        )}

        {step === 'logo_legal' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canAdvanceCurrentStep) goNext();
            }}
            className="flex-1 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Step 8 of 8 · Optional
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Add logo &amp; legal ID
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Builds instant trust with buyers. You can skip this now and add it later in Profile.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <label
                  htmlFor="dealer-logo"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Showroom logo (optional)
                </label>
                <div className="flex items-center gap-4">
                  {logoDataUrl && (
                    <img
                      src={logoDataUrl}
                      alt="Logo preview"
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-lg border border-slate-200 object-cover bg-white shrink-0"
                    />
                  )}
                  <div className="flex-1 flex flex-wrap items-center gap-2">
                    <input
                      id="dealer-logo"
                      name="logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoSelect}
                      className="block w-full text-sm text-slate-700 file:mr-3 file:min-h-[44px] file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-4 file:text-sm file:font-medium file:text-slate-900 hover:file:bg-slate-50"
                    />
                    {logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoDataUrl(null)}
                        className="min-h-[40px] px-2 text-sm font-medium text-slate-600 hover:text-slate-950"
                      >
                        Remove logo
                      </button>
                    )}
                  </div>
                </div>
                {logoError && (
                  <p className="text-xs text-red-700">{logoError}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Company legal registration (optional)
                  </span>
                  <p className="mt-0.5 text-xs text-slate-600">
                    GSTIN, Shop Act, or Trade Certificate number for showroom verification.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="dealer-legal-type"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Document type
                    </label>
                    <select
                      id="dealer-legal-type"
                      value={legalRegType}
                      onChange={(e) =>
                        setLegalRegType(e.target.value as LegalRegType)
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-950 focus:border-slate-950 focus:outline-none"
                    >
                      {LEGAL_REG_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dealer-legal-number"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Registration number
                    </label>
                    <input
                      id="dealer-legal-number"
                      type="text"
                      placeholder={selectedLegalMeta.placeholder}
                      value={legalRegNumber}
                      onChange={(e) =>
                        setLegalRegNumber(e.target.value.toUpperCase())
                      }
                      maxLength={32}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
                    />
                  </div>
                </div>

                {liveLegalCheck && !liveLegalCheck.valid && (
                  <p className="text-xs text-red-700">{liveLegalCheck.error}</p>
                )}
              </div>
            </div>

            <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
              <div className="max-w-[560px] mx-auto flex flex-col sm:flex-row gap-2.5">
                {!returnToStep && (
                  <button
                    type="button"
                    data-testid="onboarding-skip-logo-btn"
                    onClick={() => {
                      setLogoDataUrl(null);
                      setLegalRegNumber('');
                      goNext();
                    }}
                    className="min-h-[48px] sm:flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Skip &amp; review
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!canAdvanceCurrentStep}
                  data-testid="onboarding-continue-btn"
                  className="min-h-[48px] sm:flex-[1.4] rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none disabled:opacity-45"
                >
                  {returnToStep ? 'Save & return to review' : 'Continue to review'}
                </button>
              </div>
            </div>
          </form>
        )}

        {step === 'review' && (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Ready to launch
                </p>
                <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
                  Review your showroom details
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Tap any row to make a quick change before opening your dealer dashboard.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
                <ReviewRow
                  label="Dealership name"
                  value={name.trim()}
                  onEdit={() => jumpToEdit('name')}
                  testId="review-row-name"
                />
                <ReviewRow
                  label="Showroom link"
                  value={`punegaadi.in/${cleanedSlug}`}
                  mono
                  onEdit={() => jumpToEdit('slug')}
                  testId="review-row-slug"
                />
                <ReviewRow
                  label="Contact person"
                  value={contactName.trim()}
                  onEdit={() => jumpToEdit('contact_name')}
                  testId="review-row-contact"
                />
                <ReviewRow
                  label="Phone & WhatsApp"
                  value={
                    normalizedPhoneDisplay === normalizedWaDisplay
                      ? `${normalizedPhoneDisplay ?? phone} (Calls & WhatsApp)`
                      : `Call: ${normalizedPhoneDisplay ?? phone} · WA: ${normalizedWaDisplay ?? whatsappNumber}`
                  }
                  onEdit={() => jumpToEdit('phone')}
                  testId="review-row-phone"
                />
                <ReviewRow
                  label="Pune area"
                  value={area.trim()}
                  onEdit={() => jumpToEdit('area')}
                  testId="review-row-area"
                />
                <ReviewRow
                  label="Showroom address"
                  value={[
                    address.trim(),
                    landmark.trim(),
                    pincode.trim(),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  onEdit={() => jumpToEdit('address')}
                  testId="review-row-address"
                />
                <ReviewRow
                  label="Google Maps pin"
                  value="Location set"
                  icon={<MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0" />}
                  onEdit={() => jumpToEdit('map')}
                  testId="review-row-map"
                />
                <ReviewRow
                  label="Logo & legal ID"
                  value={
                    [
                      logoDataUrl ? 'Logo uploaded' : 'No logo yet',
                      legalRegNumber.trim()
                        ? `${selectedLegalMeta.label}: ${legalRegNumber.trim()}`
                        : 'Verification later',
                    ].join(' · ')
                  }
                  onEdit={() => jumpToEdit('logo_legal')}
                  testId="review-row-logo-legal"
                />
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
                Showroom details are ready. Complete business verification in Profile before posting or publishing cars.
              </div>
            </div>

            <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
              <div className="max-w-[560px] mx-auto">
                <button
                  type="button"
                  disabled={submitting || !isOnboardingStepValid('review', validationInput)}
                  onClick={handleSubmitOnboarding}
                  data-testid="onboarding-submit-btn"
                  className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none disabled:opacity-50"
                >
                  {submitting ? 'Creating showroom…' : 'Finish & open dashboard'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function OnboardingContinueBar({
  disabled,
  label,
}: {
  disabled: boolean;
  label: string;
}) {
  return (
    <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
      <div className="max-w-[560px] mx-auto">
        <button
          type="submit"
          disabled={disabled}
          data-testid="onboarding-continue-btn"
          className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
        >
          {label}
        </button>
      </div>
    </div>
  );
}

function ReviewRow({
  label,
  value,
  mono = false,
  icon,
  onEdit,
  testId,
}: {
  label: string;
  value: string;
  mono?: boolean;
  icon?: React.ReactNode;
  onEdit: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onEdit}
      data-testid={testId}
      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p
          className={`mt-0.5 text-sm font-semibold text-slate-950 truncate flex items-center gap-1.5 ${
            mono ? 'font-mono' : ''
          }`}
        >
          {icon}
          <span className="truncate">{value}</span>
        </p>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
    </button>
  );
}
