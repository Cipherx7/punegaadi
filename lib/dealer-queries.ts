import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import {
  carPhotos,
  photoBlobs,
  cars,
  dealers,
  dealerOnboardingDrafts,
  dealerSlugRedirects,
  dealerVerificationLogs,
  dealerVerificationDocs,
  type Dealer,
  type NewDealer,
} from '../src/db/schema.ts';
import { ownedCarWhere } from '../src/db/policies.ts';
import type { DealerCarListItem, LegalRegType } from './dealer-utils';
import {
  createDefaultNotificationPrefs,
  createDefaultViewingSlot,
  createDefaultWeeklyHours,
  normalizeLanguagesList,
  normalizeNotificationPrefs,
  normalizeServicesList,
  normalizeShareLanguage,
  normalizeSpecialities,
  normalizeVerificationStatus,
  normalizeViewingSlot,
  normalizeWeeklyHours,
  type DealerFullProfile,
  type DealerVerificationAction,
  type DealerVerificationLogEntry,
  type DealerVerificationStatus,
} from './dealer-profile';
import { mapVerificationLogRow } from './admin-queries';
import { getDealerLast7DaysCarStats } from './dealer-analytics-queries';
import { resolveCarPublicPathSegment } from './registration';

export function mapDealerRowToFullProfile(
  row: Dealer,
  loginIdentifier: string
): DealerFullProfile {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    contactName: row.contactName ?? '',
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    email: row.email ?? null,
    showPhonePublicly: row.showPhonePublicly ?? true,
    address: row.address ?? '',
    area: row.area,
    pincode: row.pincode ?? null,
    landmark: row.landmark ?? null,
    mapUrl: row.mapsUrl ?? row.mapUrl ?? null,
    about: row.about ?? '',
    logoUrl: row.logoUrl ?? null,
    coverUrl: row.coverUrl ?? null,
    establishedYear: row.establishedYear ?? null,
    hours: normalizeWeeklyHours(row.hours ?? createDefaultWeeklyHours()),
    viewingSlot: normalizeViewingSlot(
      row.viewingSlot ?? createDefaultViewingSlot()
    ),
    appointmentOnly: Boolean(row.appointmentOnly),
    specialities: normalizeSpecialities(row.specialities),
    services: normalizeServicesList(row.services),
    languages: normalizeLanguagesList(row.languages),
    shareLanguage: normalizeShareLanguage(row.shareLanguage),
    notificationPrefs: normalizeNotificationPrefs(
      row.notificationPrefs ?? createDefaultNotificationPrefs()
    ),
    gstin: row.gstin ?? null,
    tradeCertNo: row.tradeCertNo ?? null,
    verificationDocUrl: row.verificationDocUrl ?? null,
    verificationStatus: normalizeVerificationStatus(row.verificationStatus),
    verificationNote: row.verificationNote ?? null,
    loginIdentifier,
  };
}

export async function getDealerByUserId(userId: string): Promise<Dealer | null> {
  try {
    const rows = await db
      .select()
      .from(dealers)
      .where(eq(dealers.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getDealerByUserId:', error);
    throw new Error('Could not load dealer profile. Please try again.', {
      cause: error,
    });
  }
}

export async function isSlugAvailable(
  slug: string,
  excludeDealerId?: string
): Promise<boolean> {
  try {
    const whereDealer = excludeDealerId
      ? and(eq(dealers.slug, slug), ne(dealers.id, excludeDealerId))
      : eq(dealers.slug, slug);
    const whereRedirect = excludeDealerId
      ? and(
          eq(dealerSlugRedirects.oldSlug, slug),
          ne(dealerSlugRedirects.dealerId, excludeDealerId)
        )
      : eq(dealerSlugRedirects.oldSlug, slug);

    const [dealerRows, redirectRows] = await Promise.all([
      db.select({ id: dealers.id }).from(dealers).where(whereDealer).limit(1),
      db
        .select({ oldSlug: dealerSlugRedirects.oldSlug })
        .from(dealerSlugRedirects)
        .where(whereRedirect)
        .limit(1),
    ]);
    return dealerRows.length === 0 && redirectRows.length === 0;
  } catch (error) {
    console.error('Database query failed in isSlugAvailable:', error);
    throw new Error('Could not check slug availability.', { cause: error });
  }
}

export async function recordDealerSlugRedirect(
  oldSlug: string,
  newSlug: string,
  dealerId: string
): Promise<void> {
  if (!oldSlug || oldSlug === newSlug) return;
  await db
    .delete(dealerSlugRedirects)
    .where(
      and(
        eq(dealerSlugRedirects.oldSlug, newSlug),
        eq(dealerSlugRedirects.dealerId, dealerId)
      )
    );
  await db
    .insert(dealerSlugRedirects)
    .values({
      oldSlug,
      dealerId,
    })
    .onConflictDoUpdate({
      target: dealerSlugRedirects.oldSlug,
      set: { dealerId },
    });
}

export async function resolveDealerSlugRedirect(
  oldSlug: string
): Promise<string | null> {
  try {
    const rows = await db
      .select({ currentSlug: dealers.slug })
      .from(dealerSlugRedirects)
      .innerJoin(dealers, eq(dealerSlugRedirects.dealerId, dealers.id))
      .where(eq(dealerSlugRedirects.oldSlug, oldSlug))
      .limit(1);
    const target = rows[0]?.currentSlug ?? null;
    if (!target || target === oldSlug) return null;
    return target;
  } catch (error) {
    console.error('Database query failed in resolveDealerSlugRedirect:', error);
    return null;
  }
}

export async function createDealerProfile(input: {
  userId: string;
  name: string;
  slug: string;
  contactName?: string;
  phone: string;
  whatsappNumber: string;
  address?: string;
  pincode?: string | null;
  landmark?: string | null;
  mapUrl?: string | null;
  area: string;
  sellerType: 'dealer' | 'individual';
  logoUrl: string | null;
  legalRegType?: LegalRegType | null;
  legalRegNumber?: string | null;
}): Promise<Dealer> {
  try {
    const rows = await db.transaction(async (tx) => {
      await tx.delete(dealerOnboardingDrafts).where(eq(dealerOnboardingDrafts.userId, input.userId));
      return tx
        .insert(dealers)
        .values({
          userId: input.userId,
          name: input.name,
          slug: input.slug,
          contactName: input.contactName ?? '',
          phone: input.phone,
          whatsappNumber: input.whatsappNumber,
          address: input.address ?? '',
          pincode: input.pincode ?? null,
          landmark: input.landmark ?? null,
          mapUrl: input.mapUrl ?? null,
          mapsUrl: input.mapUrl ?? null,
          area: input.area,
          sellerType: input.sellerType,
          logoUrl: input.logoUrl,
          legalRegType: input.legalRegType ?? null,
          legalRegNumber: input.legalRegNumber ?? null,
          gstin: input.legalRegType === 'gstin' ? (input.legalRegNumber ?? null) : null,
          verificationStatus:
            input.legalRegType === 'gstin' && input.legalRegNumber
              ? 'pending'
              : 'not_submitted',
        })
        .returning();
    });
    const created = rows[0];
    if (created && created.verificationStatus === 'pending') {
      await recordDealerVerificationLog({
        dealerId: created.id,
        action: 'submitted',
        fromStatus: 'not_submitted',
        toStatus: 'pending',
        note: 'Submitted GSTIN during dealership onboarding.',
        actorIdentifier: input.phone,
      });
    }
    return created;
  } catch (error) {
    console.error('Database query failed in createDealerProfile:', error);
    throw error;
  }
}

export async function updateDealerProfile(
  dealerId: string,
  input: {
    name: string;
    slug: string;
    phone: string;
    whatsappNumber: string;
    address: string;
    pincode: string | null;
    mapUrl: string | null;
    area: string;
    sellerType: 'dealer' | 'individual';
    logoUrl: string | null;
    legalRegType: LegalRegType | null;
    legalRegNumber: string | null;
  }
): Promise<Dealer | null> {
  try {
    const rows = await db
      .update(dealers)
      .set({
        name: input.name,
        slug: input.slug,
        phone: input.phone,
        whatsappNumber: input.whatsappNumber,
        address: input.address,
        pincode: input.pincode,
        mapUrl: input.mapUrl,
        mapsUrl: input.mapUrl,
        area: input.area,
        sellerType: input.sellerType,
        logoUrl: input.logoUrl,
        legalRegType: input.legalRegType,
        legalRegNumber: input.legalRegNumber,
      })
      .where(eq(dealers.id, dealerId))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateDealerProfile:', error);
    throw error;
  }
}

export async function updateDealerProfileFields(
  dealerId: string,
  patch: Partial<NewDealer>
): Promise<Dealer | null> {
  try {
    const rows = await db
      .update(dealers)
      .set(patch)
      .where(eq(dealers.id, dealerId))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateDealerProfileFields:', error);
    throw error;
  }
}

export async function recordDealerVerificationLog(input: {
  dealerId: string;
  action: DealerVerificationAction;
  fromStatus: DealerVerificationStatus;
  toStatus: DealerVerificationStatus;
  note?: string | null;
  actorIdentifier: string;
}): Promise<void> {
  await db.insert(dealerVerificationLogs).values({
    dealerId: input.dealerId,
    action: input.action,
    fromStatus: input.fromStatus,
    toStatus: input.toStatus,
    note: input.note?.trim() ? input.note.trim() : null,
    actorIdentifier: input.actorIdentifier,
  });
}

export async function getDealerVerificationLogs(
  dealerId: string,
  limit = 30
): Promise<DealerVerificationLogEntry[]> {
  const rows = await db
    .select()
    .from(dealerVerificationLogs)
    .where(eq(dealerVerificationLogs.dealerId, dealerId))
    .orderBy(desc(dealerVerificationLogs.createdAt))
    .limit(limit);
  return rows.map(mapVerificationLogRow);
}

export async function getDealerCarsWithThumbnail(
  dealerId: string
): Promise<DealerCarListItem[]> {
  try {
    const carRows = await db
      .select({
        id: cars.id,
        regNumber: cars.regNumber,
        publicSlug: cars.publicSlug,
        publicId: cars.publicId,
        plateVisibility: cars.plateVisibility,
        showRegNumber: cars.showRegNumber,
        make: cars.make,
        model: cars.model,
        variant: cars.variant,
        year: cars.year,
        kmDriven: cars.kmDriven,
        fuel: cars.fuel,
        transmission: cars.transmission,
        ownerCount: cars.ownerCount,
        color: cars.color,
        keysCount: cars.keysCount,
        accidentFree: cars.accidentFree,
        pendingWork: cars.pendingWork,
        pendingWorkIncludedInPrice: cars.pendingWorkIncludedInPrice,
        priceInr: cars.priceInr,
        status: cars.status,
        visibility: cars.visibility,
        updatedAt: cars.updatedAt,
      })
      .from(cars)
      .where(eq(cars.dealerId, dealerId))
      .orderBy(desc(cars.updatedAt));

    if (carRows.length === 0) {
      return [];
    }

    const carIds = carRows.map((c) => c.id);
    const photoRows = await db
      .select({
        carId: carPhotos.carId,
        url: carPhotos.url,
        position: carPhotos.position,
      })
      .from(carPhotos)
      .where(inArray(carPhotos.carId, carIds))
      .orderBy(asc(carPhotos.position));

    const thumbByCarId = new Map<string, string>();
    const photoCountByCarId = new Map<string, number>();
    for (const photo of photoRows) {
      if (!thumbByCarId.has(photo.carId)) {
        thumbByCarId.set(photo.carId, photo.url);
      }
      photoCountByCarId.set(
        photo.carId,
        (photoCountByCarId.get(photo.carId) ?? 0) + 1
      );
    }

    const stats7d = await getDealerLast7DaysCarStats(dealerId);

    return carRows.map((row) => {
      const stat = stats7d.get(row.id);
      const isShown = row.plateVisibility === 'shown' && row.showRegNumber;
      const resolvedSlug = resolveCarPublicPathSegment({
        regNumber: row.regNumber,
        plateVisibility: isShown ? 'shown' : 'hidden',
        publicId: row.publicId,
        publicSlug: row.publicSlug,
      });
      return {
        id: row.id,
        regNumber: row.regNumber,
        publicSlug: resolvedSlug || (row.publicSlug ?? row.regNumber),
        publicId: row.publicId,
        plateVisibility: row.plateVisibility,
        showRegNumber: isShown,
        make: row.make,
        model: row.model,
        variant: row.variant,
        year: row.year,
        kmDriven: row.kmDriven,
        fuel: row.fuel,
        transmission: row.transmission,
        ownerCount: row.ownerCount,
        color: row.color,
        keysCount: row.keysCount,
        accidentFree: row.accidentFree,
        pendingWork: row.pendingWork,
        pendingWorkIncludedInPrice: row.pendingWorkIncludedInPrice,
        photoCount: photoCountByCarId.get(row.id) ?? 0,
        priceInr: row.priceInr,
        status: row.status,
        visibility: row.visibility,
        updatedAt: row.updatedAt.toISOString(),
        thumbnailUrl: thumbByCarId.get(row.id) ?? null,
        views7d: stat?.views7d ?? 0,
        waTaps7d: stat?.waTaps7d ?? 0,
      };
    });
  } catch (error) {
    console.error('Database query failed in getDealerCarsWithThumbnail:', error);
    throw new Error('Could not load inventory right now. Please try again.', {
      cause: error,
    });
  }
}

export async function updateOwnedCar(
  carId: string,
  dealerId: string,
  patch: {
    status?: 'draft' | 'active' | 'sold';
    visibility?: 'public' | 'link_only';
    showRegNumber?: boolean;
    plateVisibility?: 'shown' | 'hidden';
    publicId?: string | null;
    publicSlug?: string;
  }
) {
  try {
    const rows = await db
      .update(cars)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(ownedCarWhere(carId, dealerId))
      .returning({
        id: cars.id,
        regNumber: cars.regNumber,
        publicSlug: cars.publicSlug,
        publicId: cars.publicId,
        plateVisibility: cars.plateVisibility,
        showRegNumber: cars.showRegNumber,
        status: cars.status,
        visibility: cars.visibility,
        updatedAt: cars.updatedAt,
      });

    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateOwnedCar:', error);
    throw error;
  }
}

export async function deleteOwnedCar(
  carId: string,
  dealerId: string
): Promise<{ id: string; regNumber: string; publicSlug: string | null } | null> {
  try {
    const rows = await db
      .delete(cars)
      .where(ownedCarWhere(carId, dealerId))
      .returning({
        id: cars.id,
        regNumber: cars.regNumber,
        publicSlug: cars.publicSlug,
      });
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in deleteOwnedCar:', error);
    throw new Error('Could not delete car right now. Please try again.', {
      cause: error,
    });
  }
}

export async function ownsUploadedPhotos(dealerId: string, photos: { url: string }[]): Promise<boolean> {
  const ids = [...new Set(photos.filter(p => p.url.startsWith('/api/photos/')).map(p => p.url.slice('/api/photos/'.length)))];
  if (!ids.length) return true;
  const owned = await db.select({ id: photoBlobs.id }).from(photoBlobs)
    .where(and(eq(photoBlobs.dealerId, dealerId), inArray(photoBlobs.id, ids)));
  return owned.length === ids.length;
}

export async function ownsVerificationDocument(dealerId: string, documentUrl: string): Promise<boolean> {
  const [doc] = await db.select({ id: dealerVerificationDocs.id }).from(dealerVerificationDocs)
    .where(and(eq(dealerVerificationDocs.dealerId, dealerId), eq(dealerVerificationDocs.id, documentUrl.split('/').pop()!))).limit(1);
  return Boolean(doc);
}
