import {
  isValidSlug,
  isSafeLogoUrl,
  isValidLegalRegType,
  normalizeIndianPhone,
  normalizeIndianPincode,
  isValidRequiredMapUrl,
  slugifyDealerName,
  validateLegalRegNumber,
  type LegalRegType,
} from './dealer-utils';

export type OnboardingStepId =
  | 'name'
  | 'slug'
  | 'contact_name'
  | 'phone'
  | 'area'
  | 'address'
  | 'map'
  | 'logo_legal'
  | 'review';

export const ONBOARDING_STEP_ORDER: readonly OnboardingStepId[] = [
  'name',
  'slug',
  'contact_name',
  'phone',
  'area',
  'address',
  'map',
  'logo_legal',
  'review',
] as const;

export const POPULAR_PUNE_AREAS = [
  'Baner',
  'Kothrud',
  'Wakad',
  'Viman Nagar',
  'Kharadi',
  'Aundh',
  'Hadapsar',
  'Pimpri',
  'Chinchwad',
  'Hinjewadi',
  'Shivajinagar',
  'Sinhagad Road',
] as const;

const PROGRESS_BY_STEP: Record<OnboardingStepId, number> = {
  name: 11,
  slug: 22,
  contact_name: 33,
  phone: 44,
  area: 56,
  address: 67,
  map: 78,
  logo_legal: 89,
  review: 100,
};

export interface OnboardingFlowValidationInput {
  name: string;
  slug: string;
  slugAvailable: boolean | null;
  contactName: string;
  phone: string;
  sameAsPhone: boolean;
  whatsappNumber: string;
  area: string;
  address: string;
  pincode: string;
  landmark: string;
  mapUrl: string;
  legalRegType: LegalRegType;
  legalRegNumber: string;
}

export type OnboardingDraft = Omit<OnboardingFlowValidationInput, 'slugAvailable'> & {
  step: OnboardingStepId;
  returnToStep: OnboardingStepId | null;
  slugEditedManually: boolean;
  logoDataUrl: string | null;
};

export function isOnboardingDraft(value: unknown): value is OnboardingDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as OnboardingDraft;
  const fields = ['name', 'slug', 'contactName', 'phone', 'whatsappNumber', 'area',
    'address', 'pincode', 'landmark', 'mapUrl', 'legalRegNumber'] as const;
  return Object.keys(draft).length === fields.length + 6 &&
    fields.every(key => typeof draft[key] === 'string' && draft[key].length <= 4096) &&
    ONBOARDING_STEP_ORDER.includes(draft.step) &&
    (draft.returnToStep === null || ONBOARDING_STEP_ORDER.includes(draft.returnToStep)) &&
    typeof draft.slugEditedManually === 'boolean' &&
    typeof draft.sameAsPhone === 'boolean' &&
    isValidLegalRegType(draft.legalRegType) &&
    (draft.logoDataUrl === null || (typeof draft.logoDataUrl === 'string' &&
      draft.logoDataUrl.startsWith('data:image/') && isSafeLogoUrl(draft.logoDataUrl)));
}

export interface OnboardingAnswerChip {
  id: string;
  label: string;
  value: string;
  targetStep: OnboardingStepId;
}

export function computeOnboardingProgressPercent(step: OnboardingStepId): number {
  return PROGRESS_BY_STEP[step] ?? 11;
}

export function getNextOnboardingStep(
  currentStep: OnboardingStepId,
  returnToStep?: OnboardingStepId | null
): { nextStep: OnboardingStepId; nextReturnToStep: OnboardingStepId | null } {
  if (returnToStep && returnToStep !== currentStep) {
    return { nextStep: returnToStep, nextReturnToStep: null };
  }
  const idx = ONBOARDING_STEP_ORDER.indexOf(currentStep);
  if (idx < 0 || idx >= ONBOARDING_STEP_ORDER.length - 1) {
    return { nextStep: 'review', nextReturnToStep: null };
  }
  return {
    nextStep: ONBOARDING_STEP_ORDER[idx + 1],
    nextReturnToStep: null,
  };
}

export function getPrevOnboardingStep(
  currentStep: OnboardingStepId,
  returnToStep?: OnboardingStepId | null
): { prevStep: OnboardingStepId; nextReturnToStep: OnboardingStepId | null } {
  if (returnToStep && returnToStep !== currentStep) {
    return { prevStep: returnToStep, nextReturnToStep: null };
  }
  const idx = ONBOARDING_STEP_ORDER.indexOf(currentStep);
  if (idx <= 0) {
    return { prevStep: 'name', nextReturnToStep: null };
  }
  return {
    prevStep: ONBOARDING_STEP_ORDER[idx - 1],
    nextReturnToStep: null,
  };
}

export function isOnboardingStepValid(
  step: OnboardingStepId,
  state: OnboardingFlowValidationInput
): boolean {
  switch (step) {
    case 'name': {
      const trimmed = state.name.trim();
      return trimmed.length >= 2 && trimmed.length <= 80;
    }
    case 'slug': {
      const cleaned = slugifyDealerName(state.slug);
      return isValidSlug(cleaned) && state.slugAvailable !== false;
    }
    case 'contact_name': {
      const trimmed = state.contactName.trim();
      return trimmed.length >= 2 && trimmed.length <= 80;
    }
    case 'phone': {
      const normalizedPhone = normalizeIndianPhone(state.phone);
      const normalizedWa = normalizeIndianPhone(
        state.sameAsPhone ? state.phone : state.whatsappNumber
      );
      return Boolean(normalizedPhone && normalizedWa);
    }
    case 'area': {
      const trimmed = state.area.trim();
      return trimmed.length >= 2 && trimmed.length <= 60;
    }
    case 'address': {
      const addr = state.address.trim();
      if (addr.length < 5 || addr.length > 240) return false;
      if (state.landmark.trim().length > 120) return false;
      if (state.pincode.trim() && !normalizeIndianPincode(state.pincode)) {
        return false;
      }
      return true;
    }
    case 'map':
      return isValidRequiredMapUrl(state.mapUrl.trim());
    case 'logo_legal': {
      const trimmedReg = state.legalRegNumber.trim();
      if (!trimmedReg) return true;
      return validateLegalRegNumber(state.legalRegType, trimmedReg).valid;
    }
    case 'review':
      return (
        isOnboardingStepValid('name', state) &&
        isOnboardingStepValid('slug', state) &&
        isOnboardingStepValid('contact_name', state) &&
        isOnboardingStepValid('phone', state) &&
        isOnboardingStepValid('area', state) &&
        isOnboardingStepValid('address', state) &&
        isOnboardingStepValid('map', state) &&
        isOnboardingStepValid('logo_legal', state)
      );
  }
}

export function buildOnboardingAnswerChips(
  currentStep: OnboardingStepId,
  state: Pick<
    OnboardingFlowValidationInput,
    | 'name'
    | 'slug'
    | 'contactName'
    | 'phone'
    | 'sameAsPhone'
    | 'whatsappNumber'
    | 'area'
    | 'address'
    | 'mapUrl'
  >
): OnboardingAnswerChip[] {
  if (currentStep === 'name' || currentStep === 'review') {
    return [];
  }

  const chips: OnboardingAnswerChip[] = [];

  if (state.name.trim().length >= 2) {
    chips.push({
      id: 'name',
      label: 'Showroom',
      value: state.name.trim(),
      targetStep: 'name',
    });
  }

  const cleanedSlug = slugifyDealerName(state.slug);
  if (currentStep !== 'slug' && isValidSlug(cleanedSlug)) {
    chips.push({
      id: 'slug',
      label: 'Link',
      value: `/${cleanedSlug}`,
      targetStep: 'slug',
    });
  }

  if (currentStep !== 'contact_name' && state.contactName.trim().length >= 2) {
    chips.push({
      id: 'contact_name',
      label: 'Contact',
      value: state.contactName.trim(),
      targetStep: 'contact_name',
    });
  }

  const normalizedPhone = normalizeIndianPhone(state.phone);
  if (currentStep !== 'phone' && normalizedPhone) {
    chips.push({
      id: 'phone',
      label: 'Phone',
      value: normalizedPhone.slice(3),
      targetStep: 'phone',
    });
  }

  if (currentStep !== 'area' && state.area.trim().length >= 2) {
    chips.push({
      id: 'area',
      label: 'Area',
      value: state.area.trim(),
      targetStep: 'area',
    });
  }

  if (currentStep !== 'address' && state.address.trim().length >= 5) {
    chips.push({
      id: 'address',
      label: 'Address',
      value:
        state.address.trim().length > 22
          ? `${state.address.trim().slice(0, 22)}…`
          : state.address.trim(),
      targetStep: 'address',
    });
  }

  if (currentStep !== 'map' && isValidRequiredMapUrl(state.mapUrl.trim())) {
    chips.push({
      id: 'map',
      label: 'Map',
      value: 'Pin set',
      targetStep: 'map',
    });
  }

  return chips;
}
