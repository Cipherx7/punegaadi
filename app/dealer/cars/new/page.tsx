import { asc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/src/db/index.ts';
import { carPhotos, cars } from '@/src/db/schema.ts';
import { ownedCarWhere } from '@/src/db/policies.ts';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { generatePublicCarId } from '@/lib/car-slug';
import { resolveFirstUnansweredStep } from '@/lib/add-car-flow';
import {
  evaluateDealerProfileCompleteness,
  formatViewingSlotLabel,
  normalizeShareLanguage,
  normalizeVerificationStatus,
  normalizeViewingSlot,
} from '@/lib/dealer-profile';
import { AddCarFlow } from '@/components/dealer/add-car/AddCarFlow';
import type { CarFormDraftState, WizardPhotoItem } from '@/components/dealer/car-form/types';

export const dynamic = 'force-dynamic';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function NewDealerCarPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    redirect('/dealer/onboarding');
  }

  const { draft } = await searchParams;
  const draftId = typeof draft === 'string' && UUID_REGEX.test(draft) ? draft : null;

  let initialForm: CarFormDraftState = {
    carId: null,
    regNumber: '',
    showRegNumber: true,
    plateVisibility: 'shown',
    publicId: null,
    publicSlug: null,
    make: '',
    model: '',
    variant: '',
    bodyType: 'other',
    year: '',
    fuel: '',
    transmission: '',
    kmDriven: '',
    ownerCount: 0,
    priceInr: '',
    insuranceValidTill: '',
    fitnessValidTill: '',
    pucValidTill: '',
    taxValidTill: '',
    insuranceCompany: '',
    registeredAt: '',
    registeredPlace: '',
    rtoCode: '',
    manufacturingMonthYr: '',
    rcStatus: '',
    rcNorms: '',
    vehicleClassDesc: '',
    seatCapacity: '',
    hypothecation: null,
    financier: '',
    rtoNocIssued: null,
    ownerName: '',
    ownerNameMasked: '',
    color: '',
    keysCount: null,
    serviceHistory: 'none',
    accidentFree: null,
    pendingWork: '',
    pendingWorkIncludedInPrice: null,
    reasonForSelling: '',
    locationSameAsDealer: true,
    locationArea: '',
    locationAddress: '',
    locationMapUrl: '',
    status: 'draft',
    visibility: 'public',
  };

  let initialPhotos: WizardPhotoItem[] = [];
  let initialStep = resolveFirstUnansweredStep(
    {
      regNumber: '',
      make: '',
      model: '',
      bodyType: 'other',
      year: '',
      fuel: '',
      transmission: '',
      ownerCount: 0,
      kmDriven: '',
      priceInr: '',
      keysCount: null,
      locationSameAsDealer: true,
      locationArea: '',
      locationAddress: '',
    },
    0
  );

  if (draftId) {
    const [existing] = await db
      .select()
      .from(cars)
      .where(ownedCarWhere(draftId, dealer.id))
      .limit(1);

    if (existing) {
      const photoRows = await db
        .select({
          id: carPhotos.id,
          url: carPhotos.url,
          kind: carPhotos.kind,
          position: carPhotos.position,
        })
        .from(carPhotos)
        .where(eq(carPhotos.carId, existing.id))
        .orderBy(asc(carPhotos.position));

      const isBrandDraft = existing.make === 'Pending';
      const isModelDraft = existing.model === 'Draft';

      initialForm = {
        carId: existing.id,
        regNumber: existing.regNumber,
        showRegNumber: existing.showRegNumber,
        plateVisibility: existing.plateVisibility,
        publicId: existing.publicId ?? null,
        publicSlug: existing.publicSlug ?? existing.regNumber,
        make: isBrandDraft ? '' : existing.make,
        model: isModelDraft ? '' : existing.model,
        variant: existing.variant ?? '',
        bodyType: existing.bodyType,
        year: existing.year > 0 ? String(existing.year) : '',
        fuel: existing.fuel ?? '',
        transmission: existing.transmission ?? '',
        kmDriven: existing.kmDriven > 0 || existing.priceInr > 0 ? String(existing.kmDriven) : '',
        ownerCount: existing.ownerCount ?? 0,
        priceInr: existing.priceInr > 0 ? String(existing.priceInr) : '',
        insuranceValidTill: existing.insuranceValidTill ?? '',
        fitnessValidTill: existing.fitnessValidTill ?? '',
        pucValidTill: existing.pucValidTill ?? '',
        taxValidTill: existing.taxValidTill ?? '',
        insuranceCompany: existing.insuranceCompany ?? '',
        registeredAt: existing.registeredAt ?? '',
        registeredPlace: existing.registeredPlace ?? '',
        rtoCode: existing.rtoCode ?? '',
        manufacturingMonthYr: existing.manufacturingMonthYr ?? '',
        rcStatus: existing.rcStatus ?? '',
        rcNorms: existing.rcNorms ?? '',
        vehicleClassDesc: existing.vehicleClassDesc ?? '',
        seatCapacity: existing.seatCapacity ? String(existing.seatCapacity) : '',
        hypothecation: existing.hypothecation,
        financier: existing.financier ?? '',
        rtoNocIssued: existing.rtoNocIssued,
        ownerName: existing.ownerName ?? '',
        ownerNameMasked: existing.ownerNameMasked ?? '',
        color: existing.color ?? '',
        keysCount: existing.keysCount,
        serviceHistory: existing.serviceHistory,
        accidentFree: existing.accidentFree,
        pendingWork: existing.pendingWork ?? '',
        pendingWorkIncludedInPrice: existing.pendingWorkIncludedInPrice,
        reasonForSelling: '',
        locationSameAsDealer: existing.locationSameAsDealer,
        locationArea: existing.locationArea ?? '',
        locationAddress: existing.locationAddress ?? '',
        locationMapUrl: existing.locationMapUrl ?? '',
        status: existing.status,
        visibility: existing.visibility,
      };

      initialPhotos = photoRows.map((p) => ({
        clientId: p.id,
        kind: p.kind,
        status: 'uploaded',
        progress: 100,
        localPreviewUrl: null,
        remoteUrl: p.url,
        errorMessage: null,
        retryAttempt: 0,
      }));

      initialStep = resolveFirstUnansweredStep(
        {
          regNumber: initialForm.regNumber,
          make: existing.make,
          model: existing.model,
          bodyType: initialForm.bodyType,
          year: initialForm.year,
          fuel: initialForm.fuel,
          transmission: initialForm.transmission,
          ownerCount: initialForm.ownerCount,
          kmDriven: initialForm.kmDriven,
          priceInr: initialForm.priceInr,
          keysCount: initialForm.keysCount,
          locationSameAsDealer: initialForm.locationSameAsDealer,
          locationArea: initialForm.locationArea,
          locationAddress: initialForm.locationAddress,
        },
        initialPhotos.length
      );
    }
  }

  const profileCompleteness = evaluateDealerProfileCompleteness(dealer);
  const viewingSlotLabel = formatViewingSlotLabel(
    normalizeViewingSlot(dealer.viewingSlot)
  );

  return (
    <AddCarFlow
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
      initialStep={initialStep}
      previewPublicId={initialForm.publicId ?? generatePublicCarId()}
    />
  );
}
