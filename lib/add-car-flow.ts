import { CAR_MODELS_BY_BRAND, type CarModelOption } from './car-catalog';
import type { CarBodyType, CarPhotoKind, ServiceHistory } from './car-validation';
import { formatPriceInr } from './currency';
import {
  formatRegistrationDisplay,
  isValidIndianRegistrationNumber,
} from './registration';

export type AddCarStepId =
  | 'plate'
  | 'rc_confirm'
  | 'manual_brand'
  | 'manual_model'
  | 'manual_body'
  | 'manual_year'
  | 'manual_variant'
  | 'manual_fuel'
  | 'manual_gearbox'
  | 'manual_owner'
  | 'km'
  | 'price'
  | 'keys'
  | 'service'
  | 'accidents'
  | 'pending_work'
  | 'location'
  | 'photos'
  | 'review'
  | 'done';

export interface AddCarFlowState {
  carId: string | null;
  regNumber: string;
  plateVisibility: 'shown' | 'hidden';
  publicId: string | null;
  previewPublicId: string;
  make: string;
  model: string;
  variant: string;
  bodyType: CarBodyType;
  bodyTypeConfirmed?: boolean;
  year: string;
  fuel: string;
  transmission: string;
  ownerCount: number;
  kmDriven: string;
  priceInr: string;
  keysCount: number | null;
  serviceHistory: ServiceHistory;
  serviceHistoryConfirmed?: boolean;
  accidentFree: boolean | null;
  accidentsAnswered?: boolean;
  pendingWork: string;
  pendingWorkIncludedInPrice: boolean | null;
  pendingWorkAnswered?: boolean;
  locationSameAsDealer?: boolean;
  locationArea?: string;
  locationAddress?: string;
  locationMapUrl?: string;
  locationAnswered?: boolean;
  color: string;
  ownerName: string;
  status: 'draft' | 'active' | 'sold';
}

export interface AnswerChipItem {
  id: string;
  label: string;
  value: string;
  targetStep: AddCarStepId;
  readOnly?: boolean;
}

export const PHOTO_ANGLE_STEPS: readonly {
  kind: CarPhotoKind;
  title: string;
  instruction: string;
  shortLabel: string;
}[] = [
  {
    kind: 'front',
    title: 'Front (cover photo)',
    instruction: 'Stand 4–5 steps back so the whole front and bumper fit in frame.',
    shortLabel: 'Front',
  },
  {
    kind: 'rear',
    title: 'Rear',
    instruction: 'Show the full back, tail-lights, and boot.',
    shortLabel: 'Rear',
  },
  {
    kind: 'left',
    title: 'Left side',
    instruction: 'Step back to fit both left doors and wheels in frame.',
    shortLabel: 'Left side',
  },
  {
    kind: 'right',
    title: 'Right side',
    instruction: 'Capture the full right profile cleanly.',
    shortLabel: 'Right side',
  },
  {
    kind: 'interior',
    title: 'Interior',
    instruction: 'Show front and rear seats so buyers see the cabin condition.',
    shortLabel: 'Interior',
  },
  {
    kind: 'dashboard',
    title: 'Dashboard',
    instruction: 'Capture the steering wheel, infotainment, and centre console.',
    shortLabel: 'Dashboard',
  },
  {
    kind: 'odometer',
    title: 'Odometer',
    instruction: 'Turn ignition ON so the exact kilometre reading is sharp.',
    shortLabel: 'Odometer',
  },
  {
    kind: 'engine',
    title: 'Engine bay',
    instruction: 'Open the bonnet and shoot the clean engine bay from above.',
    shortLabel: 'Engine bay',
  },
] as const;

export function findCatalogModel(
  make: string,
  model: string
): CarModelOption | null {
  const brandKey = make.trim().toLowerCase();
  const modelKey = model.trim().toLowerCase();
  if (!brandKey || !modelKey) return null;
  const models = CAR_MODELS_BY_BRAND[brandKey] ?? [];
  return models.find((m) => m.name.toLowerCase() === modelKey) ?? null;
}

export function needsManualBodyType(make: string, model: string): boolean {
  if (!model.trim() || model === 'Draft') return false;
  return findCatalogModel(make, model) === null;
}

export function resolveBodyTypeForModel(
  make: string,
  model: string,
  fallback: CarBodyType
): CarBodyType {
  const found = findCatalogModel(make, model);
  return found ? found.bodyType : fallback;
}

export function formatIndianDigits(rawDigits: string): string {
  const clean = rawDigits.replace(/[^\d]/g, '');
  if (!clean) return '';
  const trimmed = clean.replace(/^0+(?=\d)/, '');
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return trimmed;
  return num.toLocaleString('en-IN');
}

export function sanitizeNumericString(raw: string, maxDigits = 9): string {
  const clean = raw.replace(/[^\d]/g, '').slice(0, maxDigits);
  if (!clean) return '';
  return clean.replace(/^0+(?=\d)/, '');
}

export function formatOwnerOptionLabel(ownerCount: number): string {
  if (ownerCount === 1) return '1st owner';
  if (ownerCount === 2) return '2nd owner';
  if (ownerCount === 3) return '3rd owner';
  return '4th or more';
}

export function formatServiceLabel(history: ServiceHistory): string {
  if (history === 'full') return 'Full records';
  if (history === 'partial') return 'Partial records';
  return 'No records';
}

export function formatAccidentsLabel(accidentFree: boolean | null): string {
  if (accidentFree === true) return 'No accidents';
  if (accidentFree === false) return 'Had an accident';
  return 'Not sure';
}

const PROGRESS_BY_STEP: Record<AddCarStepId, number> = {
  plate: 6,
  rc_confirm: 14,
  manual_brand: 10,
  manual_model: 14,
  manual_body: 18,
  manual_year: 22,
  manual_variant: 26,
  manual_fuel: 30,
  manual_gearbox: 34,
  manual_owner: 38,
  km: 44,
  price: 52,
  keys: 60,
  service: 68,
  accidents: 74,
  pending_work: 78,
  location: 84,
  photos: 90,
  review: 96,
  done: 100,
};

export function computeFlowProgressPercent(step: AddCarStepId): number {
  return PROGRESS_BY_STEP[step] ?? 10;
}

export function getNextStepAfter(
  currentStep: AddCarStepId,
  state: Pick<
    AddCarFlowState,
    'make' | 'model' | 'transmission'
  >,
  options: {
    rcFound?: boolean;
    manualAction?: 'brand_changed' | 'model_changed';
    returnToStep?: AddCarStepId | null;
  } = {}
): { nextStep: AddCarStepId; nextReturnToStep: AddCarStepId | null } {
  const { returnToStep } = options;

  if (returnToStep) {
    if (currentStep === 'manual_brand' && options.manualAction === 'brand_changed') {
      return { nextStep: 'manual_model', nextReturnToStep: returnToStep };
    }
    if (currentStep === 'manual_model') {
      if (needsManualBodyType(state.make, state.model)) {
        return { nextStep: 'manual_body', nextReturnToStep: returnToStep };
      }
      if (returnToStep === 'manual_body') {
        return { nextStep: 'manual_year', nextReturnToStep: null };
      }
    }
    return { nextStep: returnToStep, nextReturnToStep: null };
  }

  switch (currentStep) {
    case 'plate':
      return {
        nextStep: options.rcFound ? 'rc_confirm' : 'manual_brand',
        nextReturnToStep: null,
      };
    case 'rc_confirm':
      return {
        nextStep: state.transmission.trim() ? 'km' : 'manual_gearbox',
        nextReturnToStep: null,
      };
    case 'manual_brand':
      return { nextStep: 'manual_model', nextReturnToStep: null };
    case 'manual_model':
      return {
        nextStep: needsManualBodyType(state.make, state.model)
          ? 'manual_body'
          : 'manual_year',
        nextReturnToStep: null,
      };
    case 'manual_body':
      return { nextStep: 'manual_year', nextReturnToStep: null };
    case 'manual_year':
      return { nextStep: 'manual_variant', nextReturnToStep: null };
    case 'manual_variant':
      return { nextStep: 'manual_fuel', nextReturnToStep: null };
    case 'manual_fuel':
      return { nextStep: 'manual_gearbox', nextReturnToStep: null };
    case 'manual_gearbox':
      return { nextStep: 'manual_owner', nextReturnToStep: null };
    case 'manual_owner':
      return { nextStep: 'km', nextReturnToStep: null };
    case 'km':
      return { nextStep: 'price', nextReturnToStep: null };
    case 'price':
      return { nextStep: 'keys', nextReturnToStep: null };
    case 'keys':
      return { nextStep: 'service', nextReturnToStep: null };
    case 'service':
      return { nextStep: 'accidents', nextReturnToStep: null };
    case 'accidents':
      return { nextStep: 'pending_work', nextReturnToStep: null };
    case 'pending_work':
      return { nextStep: 'location', nextReturnToStep: null };
    case 'location':
      return { nextStep: 'photos', nextReturnToStep: null };
    case 'photos':
      return { nextStep: 'review', nextReturnToStep: null };
    case 'review':
      return { nextStep: 'done', nextReturnToStep: null };
    case 'done':
      return { nextStep: 'done', nextReturnToStep: null };
  }
}

export function getPreviousStep(
  currentStep: AddCarStepId,
  state: Pick<AddCarFlowState, 'make' | 'model'>,
  options: { rcVerified?: boolean } = {}
): AddCarStepId {
  switch (currentStep) {
    case 'plate':
      return 'plate';
    case 'rc_confirm':
    case 'manual_brand':
      return 'plate';
    case 'manual_model':
      return 'manual_brand';
    case 'manual_body':
      return 'manual_model';
    case 'manual_year':
      return needsManualBodyType(state.make, state.model)
        ? 'manual_body'
        : 'manual_model';
    case 'manual_variant':
      return 'manual_year';
    case 'manual_fuel':
      return 'manual_variant';
    case 'manual_gearbox':
      return options.rcVerified ? 'rc_confirm' : 'manual_fuel';
    case 'manual_owner':
      return 'manual_gearbox';
    case 'km':
      return options.rcVerified ? 'rc_confirm' : 'manual_owner';
    case 'price':
      return 'km';
    case 'keys':
      return 'price';
    case 'service':
      return 'keys';
    case 'accidents':
      return 'service';
    case 'pending_work':
      return 'accidents';
    case 'location':
      return 'pending_work';
    case 'photos':
      return 'location';
    case 'review':
      return 'photos';
    case 'done':
      return 'done';
  }
}

/**
 * Resolves the first unanswered step when resuming an existing draft car.
 */
export function resolveFirstUnansweredStep(
  state: Pick<
    AddCarFlowState,
    | 'regNumber'
    | 'make'
    | 'model'
    | 'bodyType'
    | 'year'
    | 'fuel'
    | 'transmission'
    | 'ownerCount'
    | 'kmDriven'
    | 'priceInr'
    | 'keysCount'
    | 'locationSameAsDealer'
    | 'locationArea'
    | 'locationAddress'
  >,
  photoCount: number
): AddCarStepId {
  if (!isValidIndianRegistrationNumber(state.regNumber)) {
    return 'plate';
  }
  if (!state.make.trim() || state.make.trim() === 'Pending') {
    return 'manual_brand';
  }
  if (!state.model.trim() || state.model.trim() === 'Draft') {
    return 'manual_model';
  }
  if (
    needsManualBodyType(state.make, state.model) &&
    state.bodyType === 'other' &&
    !state.year.trim()
  ) {
    return 'manual_body';
  }
  if (!state.year.trim()) {
    return 'manual_year';
  }
  if (!state.fuel.trim()) {
    return 'manual_fuel';
  }
  if (!state.transmission.trim()) {
    return 'manual_gearbox';
  }
  if (!Number.isInteger(state.ownerCount) || state.ownerCount < 1) {
    return 'manual_owner';
  }

  const kmNum = state.kmDriven.trim() === '' ? null : Number(state.kmDriven);
  const priceNum = state.priceInr.trim() === '' ? null : Number(state.priceInr);

  if (kmNum === null || (kmNum === 0 && (!priceNum || priceNum <= 0))) {
    return 'km';
  }
  if (priceNum === null || priceNum <= 0) {
    return 'price';
  }
  if (state.keysCount === null) {
    return 'keys';
  }
  if (
    state.locationSameAsDealer === false &&
    ((state.locationArea ?? '').trim().length < 2 ||
      (state.locationAddress ?? '').trim().length < 5)
  ) {
    return 'location';
  }
  if (photoCount < 1) {
    return 'photos';
  }
  return 'review';
}

export function buildAnswerChips(
  currentStep: AddCarStepId,
  state: AddCarFlowState,
  photoCount: number
): AnswerChipItem[] {
  if (
    currentStep === 'plate' ||
    currentStep === 'review' ||
    currentStep === 'done'
  ) {
    return [];
  }

  const chips: AnswerChipItem[] = [];

  if (isValidIndianRegistrationNumber(state.regNumber)) {
    chips.push({
      id: 'plate',
      label: 'Plate',
      value: formatRegistrationDisplay(state.regNumber),
      targetStep: 'plate',
      readOnly: true,
    });
  }

  if (state.make.trim() && state.make !== 'Pending' && currentStep !== 'manual_brand') {
    chips.push({
      id: 'make',
      label: 'Brand',
      value: state.make,
      targetStep: 'manual_brand',
    });
  }

  if (state.model.trim() && state.model !== 'Draft' && currentStep !== 'manual_model') {
    chips.push({
      id: 'model',
      label: 'Model',
      value: state.model,
      targetStep: 'manual_model',
    });
  }

  if (
    needsManualBodyType(state.make, state.model) &&
    state.bodyTypeConfirmed &&
    currentStep !== 'manual_body'
  ) {
    chips.push({
      id: 'bodyType',
      label: 'Body',
      value: state.bodyType.toUpperCase(),
      targetStep: 'manual_body',
    });
  }

  if (state.year.trim() && currentStep !== 'manual_year') {
    chips.push({
      id: 'year',
      label: 'Year',
      value: state.year,
      targetStep: 'manual_year',
    });
  }

  if (state.variant.trim() && currentStep !== 'manual_variant') {
    chips.push({
      id: 'variant',
      label: 'Variant',
      value: state.variant,
      targetStep: 'manual_variant',
    });
  }

  if (state.fuel.trim() && currentStep !== 'manual_fuel') {
    chips.push({
      id: 'fuel',
      label: 'Fuel',
      value: state.fuel,
      targetStep: 'manual_fuel',
    });
  }

  if (state.transmission.trim() && currentStep !== 'manual_gearbox') {
    chips.push({
      id: 'transmission',
      label: 'Gearbox',
      value: state.transmission,
      targetStep: 'manual_gearbox',
    });
  }

  if (state.ownerCount >= 1 && currentStep !== 'manual_owner') {
    chips.push({
      id: 'ownerCount',
      label: 'Owner',
      value: formatOwnerOptionLabel(state.ownerCount),
      targetStep: 'manual_owner',
    });
  }

  if (
    state.kmDriven.trim() !== '' &&
    Number.isFinite(Number(state.kmDriven)) &&
    currentStep !== 'km' &&
    (Number(state.kmDriven) > 0 || Number(state.priceInr) > 0)
  ) {
    chips.push({
      id: 'kmDriven',
      label: 'KM',
      value: `${Number(state.kmDriven).toLocaleString('en-IN')} km`,
      targetStep: 'km',
    });
  }

  if (
    state.priceInr.trim() !== '' &&
    Number(state.priceInr) > 0 &&
    currentStep !== 'price'
  ) {
    chips.push({
      id: 'priceInr',
      label: 'Price',
      value: formatPriceInr(Number(state.priceInr)),
      targetStep: 'price',
    });
  }

  if (state.keysCount !== null && currentStep !== 'keys') {
    chips.push({
      id: 'keysCount',
      label: 'Keys',
      value: state.keysCount === 1 ? '1 key' : `${state.keysCount} keys`,
      targetStep: 'keys',
    });
  }

  if (state.serviceHistoryConfirmed && currentStep !== 'service') {
    chips.push({
      id: 'serviceHistory',
      label: 'Service',
      value: formatServiceLabel(state.serviceHistory),
      targetStep: 'service',
    });
  }

  if (state.accidentsAnswered && currentStep !== 'accidents') {
    chips.push({
      id: 'accidents',
      label: 'Accidents',
      value: formatAccidentsLabel(state.accidentFree),
      targetStep: 'accidents',
    });
  }

  if (state.pendingWorkAnswered && currentStep !== 'pending_work') {
    chips.push({
      id: 'pendingWork',
      label: 'Work',
      value: state.pendingWork.trim() ? 'Pending' : 'Ready',
      targetStep: 'pending_work',
    });
  }

  if (state.locationAnswered && currentStep !== 'location') {
    chips.push({
      id: 'location',
      label: 'Location',
      value:
        state.locationSameAsDealer !== false
          ? 'Same as showroom'
          : state.locationArea?.trim() || 'Different location',
      targetStep: 'location',
    });
  }

  if (photoCount > 0 && currentStep !== 'photos') {
    chips.push({
      id: 'photos',
      label: 'Photos',
      value: `${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`,
      targetStep: 'photos',
    });
  }

  return chips;
}
