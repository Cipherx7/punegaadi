import type {
  CarBodyType,
  CarPhotoKind,
  ServiceHistory,
} from '@/lib/car-validation';
import type {
  DealerCompletenessResult,
  DealerShareLanguage,
  DealerVerificationStatus,
} from '@/lib/dealer-profile';

export type PhotoUploadStatus =
  | 'compressing'
  | 'uploading'
  | 'retrying'
  | 'uploaded'
  | 'error';

export interface WizardPhotoItem {
  clientId: string;
  kind: CarPhotoKind;
  status: PhotoUploadStatus;
  progress: number;
  localPreviewUrl: string | null;
  remoteUrl: string | null;
  errorMessage: string | null;
  retryAttempt: number;
  file?: File;
}

export interface CarFormDraftState {
  carId: string | null;
  regNumber: string;
  showRegNumber: boolean;
  plateVisibility?: 'shown' | 'hidden';
  publicId?: string | null;
  publicSlug: string | null;
  make: string;
  model: string;
  variant: string;
  bodyType: CarBodyType;
  year: string;
  fuel: string;
  transmission: string;
  kmDriven: string;
  ownerCount: number;
  priceInr: string;
  insuranceValidTill: string;
  fitnessValidTill: string;
  pucValidTill: string;
  taxValidTill: string;
  insuranceCompany: string;
  registeredAt: string;
  registeredPlace: string;
  rtoCode: string;
  manufacturingMonthYr: string;
  rcStatus: string;
  rcNorms: string;
  vehicleClassDesc: string;
  seatCapacity: string;
  hypothecation: boolean | null;
  financier: string;
  rtoNocIssued: boolean | null;
  ownerName?: string;
  ownerNameMasked: string;
  color: string;
  keysCount: number | null;
  serviceHistory: ServiceHistory;
  accidentFree: boolean | null;
  pendingWork: string;
  pendingWorkIncludedInPrice: boolean | null;
  reasonForSelling: string;
  locationSameAsDealer?: boolean;
  locationArea?: string;
  locationAddress?: string;
  locationMapUrl?: string;
  status: 'draft' | 'active' | 'sold';
  visibility: 'public' | 'link_only';
}

export interface WizardDealerContext {
  id: string;
  name: string;
  slug: string;
  area: string;
  address?: string;
  sellerType: 'dealer' | 'individual';
  verificationStatus?: DealerVerificationStatus;
  verificationNote?: string | null;
  contactName?: string;
  phone?: string;
  showPhonePublicly?: boolean;
  viewingSlotLabel?: string;
  shareLanguage?: DealerShareLanguage;
  profileCompleteness?: DealerCompletenessResult;
}
