import { asc, eq } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { db } from '@/src/db/index.ts';
import { carPhotos, cars } from '@/src/db/schema.ts';
import { ownedCarWhere } from '@/src/db/policies.ts';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  evaluateDealerProfileCompleteness,
  formatViewingSlotLabel,
  normalizeShareLanguage,
  normalizeVerificationStatus,
  normalizeViewingSlot,
} from '@/lib/dealer-profile';
import { CarListingWizard } from '@/components/dealer/car-form/CarListingWizard';
import type {
  CarFormDraftState,
  WizardPhotoItem,
} from '@/components/dealer/car-form/types';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditDealerCarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    redirect('/dealer/onboarding');
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [car] = await db
    .select()
    .from(cars)
    .where(ownedCarWhere(id, dealer.id))
    .limit(1);

  if (!car) {
    notFound();
  }

  const photoRows = await db
    .select({
      id: carPhotos.id,
      url: carPhotos.url,
      kind: carPhotos.kind,
      position: carPhotos.position,
    })
    .from(carPhotos)
    .where(eq(carPhotos.carId, car.id))
    .orderBy(asc(carPhotos.position));

  const initialForm: CarFormDraftState = {
    carId: car.id,
    regNumber: car.regNumber,
    showRegNumber: car.showRegNumber,
    publicSlug: car.publicSlug ?? car.regNumber,
    make: car.make,
    model: car.model,
    variant: car.variant ?? '',
    bodyType: car.bodyType,
    year: String(car.year),
    fuel: car.fuel,
    transmission: car.transmission,
    kmDriven: String(car.kmDriven),
    ownerCount: car.ownerCount,
    priceInr: car.priceInr > 0 ? String(car.priceInr) : '',
    insuranceValidTill: car.insuranceValidTill ?? '',
    fitnessValidTill: car.fitnessValidTill ?? '',
    pucValidTill: car.pucValidTill ?? '',
    taxValidTill: car.taxValidTill ?? '',
    insuranceCompany: car.insuranceCompany ?? '',
    registeredAt: car.registeredAt ?? '',
    registeredPlace: car.registeredPlace ?? '',
    rtoCode: car.rtoCode ?? '',
    manufacturingMonthYr: car.manufacturingMonthYr ?? '',
    rcStatus: car.rcStatus ?? '',
    rcNorms: car.rcNorms ?? '',
    vehicleClassDesc: car.vehicleClassDesc ?? '',
    seatCapacity: car.seatCapacity ? String(car.seatCapacity) : '',
    hypothecation: car.hypothecation,
    financier: car.financier ?? '',
    rtoNocIssued: car.rtoNocIssued,
    ownerNameMasked: car.ownerNameMasked ?? '',
    color: car.color ?? '',
    keysCount: car.keysCount,
    serviceHistory: car.serviceHistory,
    accidentFree: car.accidentFree,
    pendingWork: car.pendingWork ?? '',
    pendingWorkIncludedInPrice: car.pendingWorkIncludedInPrice,
    reasonForSelling: car.reasonForSelling ?? '',
    locationSameAsDealer: car.locationSameAsDealer,
    locationArea: car.locationArea ?? '',
    locationAddress: car.locationAddress ?? '',
    locationMapUrl: car.locationMapUrl ?? '',
    status: car.status,
    visibility: car.visibility,
  };

  const initialPhotos: WizardPhotoItem[] = photoRows.map((photo) => ({
    clientId: photo.id,
    kind: photo.kind,
    status: 'uploaded',
    progress: 100,
    localPreviewUrl: null,
    remoteUrl: photo.url,
    errorMessage: null,
    retryAttempt: 0,
  }));

  const profileCompleteness = evaluateDealerProfileCompleteness(dealer);
  const viewingSlotLabel = formatViewingSlotLabel(
    normalizeViewingSlot(dealer.viewingSlot)
  );

  return (
    <CarListingWizard
      mode="edit"
      dealer={{
        id: dealer.id,
        name: dealer.name,
        slug: dealer.slug,
        area: dealer.area,
        address: dealer.address ?? '',
        sellerType: dealer.sellerType,
        verificationStatus: normalizeVerificationStatus(dealer.verificationStatus),
        verificationNote: dealer.verificationNote ?? null,
        contactName: dealer.contactName ?? '',
        phone: dealer.phone,
        showPhonePublicly: dealer.showPhonePublicly ?? true,
        viewingSlotLabel,
        shareLanguage: normalizeShareLanguage(dealer.shareLanguage),
        profileCompleteness,
      }}
      initialForm={initialForm}
      initialPhotos={initialPhotos}
    />
  );
}
