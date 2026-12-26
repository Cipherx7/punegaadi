import { and, asc, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import sharp from 'sharp';
import { db } from '../src/db/index.ts';
import { carPhotos, cars, dealers, photoBlobs } from '../src/db/schema.ts';
import { publicBrowseCarsWhere } from '../src/db/policies.ts';
import {
  formatPublicRegistrationLabel,
  HIDDEN_CAR_PATH_REGEX,
  OPAQUE_CAR_SLUG_REGEX,
  PUBLIC_CAR_ID_REGEX,
  resolveCarPublicPathSegment,
} from './registration';
import {
  toPublicDealerProfile,
  type SanitizedPublicDealerProfile,
} from './dealer-profile';

const LOCAL_PHOTO_RE = /^\/api\/photos\/([0-9a-f-]{36})$/i;

export interface PublicCarPhoto {
  id: string;
  url: string;
  position: number;
  kind: string;
  blurDataUrl?: string;
}

export interface PublicDealerInfo extends SanitizedPublicDealerProfile {
  sellerType: 'dealer' | 'individual';
}

export interface PublicCarDetail {
  id: string;
  publicSlug: string;
  publicId: string | null;
  plateVisibility: 'shown' | 'hidden';
  showRegNumber: boolean;
  regNumber: string | null;
  regNumberDisplay: string;
  make: string;
  model: string;
  variant: string | null;
  bodyType: string;
  year: number;
  fuel: string;
  transmission: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  insuranceValidTill: string | null;
  fitnessValidTill: string | null;
  pucValidTill: string | null;
  taxValidTill: string | null;
  insuranceCompany: string | null;
  registeredAt: string | null;
  registeredPlace: string | null;
  rtoCode: string | null;
  manufacturingMonthYr: string | null;
  rcStatus: string | null;
  rcNorms: string | null;
  vehicleClassDesc: string | null;
  seatCapacity: number | null;
  hypothecation: boolean | null;
  financier: string | null;
  rtoNocIssued: boolean | null;
  color: string | null;
  keysCount: number | null;
  serviceHistory: 'full' | 'partial' | 'none';
  accidentFree: boolean | null;
  pendingWork: string | null;
  pendingWorkIncludedInPrice: boolean | null;
  reasonForSelling: string | null;
  locationSameAsDealer: boolean;
  locationArea: string | null;
  locationAddress: string | null;
  locationMapUrl: string | null;
  status: 'active' | 'sold';
  visibility: 'public' | 'link_only';
  updatedAt: string;
  dealer: PublicDealerInfo;
  photos: PublicCarPhoto[];
}

export interface PublicCarSummary {
  id: string;
  publicSlug: string;
  showRegNumber: boolean;
  regNumber: string | null;
  regNumberDisplay: string;
  make: string;
  model: string;
  variant: string | null;
  bodyType: string;
  year: number;
  fuel: string;
  transmission: string;
  kmDriven: number;
  ownerCount: number;
  priceInr: number;
  color: string | null;
  dealerName: string;
  dealerSlug: string;
  area: string;
  coverUrl: string | null;
}

/**
 * Fetches an active or sold car by its public URL identifier (either its
 * immutable `publicSlug` or, when `showRegNumber` is true, its normalised plate).
 * Looking up a hidden-RC car by its raw plate returns null to prevent deanonymization.
 * Prefers active listings over older sold listings. Draft cars are never returned publicly.
 */
export async function getPublicCarBySlug(
  identifier: string
): Promise<PublicCarDetail | null> {
  try {
    const trimmed = identifier.trim();
    const lower = trimmed.toLowerCase();
    const hiddenPathMatch = lower.match(HIDDEN_CAR_PATH_REGEX);

    const lookupPredicate = hiddenPathMatch
      ? eq(cars.publicId, hiddenPathMatch[1])
      : OPAQUE_CAR_SLUG_REGEX.test(lower)
        ? eq(cars.publicSlug, lower)
        : and(
            eq(cars.regNumber, trimmed.toUpperCase()),
            eq(cars.plateVisibility, 'shown'),
            eq(cars.showRegNumber, true)
          );

    const fallbackIdPredicate =
      !hiddenPathMatch &&
      !OPAQUE_CAR_SLUG_REGEX.test(lower) &&
      PUBLIC_CAR_ID_REGEX.test(lower)
        ? or(lookupPredicate, eq(cars.publicId, lower))
        : lookupPredicate;

    const rows = await db
      .select({
        car: {
          id: cars.id,
          regNumber: cars.regNumber,
          showRegNumber: cars.showRegNumber,
          plateVisibility: cars.plateVisibility,
          publicId: cars.publicId,
          publicSlug: cars.publicSlug,
          make: cars.make,
          model: cars.model,
          variant: cars.variant,
          bodyType: cars.bodyType,
          year: cars.year,
          fuel: cars.fuel,
          transmission: cars.transmission,
          kmDriven: cars.kmDriven,
          ownerCount: cars.ownerCount,
          priceInr: cars.priceInr,
          insuranceValidTill: cars.insuranceValidTill,
          fitnessValidTill: cars.fitnessValidTill,
          pucValidTill: cars.pucValidTill,
          taxValidTill: cars.taxValidTill,
          insuranceCompany: cars.insuranceCompany,
          registeredAt: cars.registeredAt,
          registeredPlace: cars.registeredPlace,
          rtoCode: cars.rtoCode,
          manufacturingMonthYr: cars.manufacturingMonthYr,
          rcStatus: cars.rcStatus,
          rcNorms: cars.rcNorms,
          vehicleClassDesc: cars.vehicleClassDesc,
          seatCapacity: cars.seatCapacity,
          hypothecation: cars.hypothecation,
          financier: cars.financier,
          rtoNocIssued: cars.rtoNocIssued,
          color: cars.color,
          keysCount: cars.keysCount,
          serviceHistory: cars.serviceHistory,
          accidentFree: cars.accidentFree,
          pendingWork: cars.pendingWork,
          pendingWorkIncludedInPrice: cars.pendingWorkIncludedInPrice,
          locationSameAsDealer: cars.locationSameAsDealer,
          locationArea: cars.locationArea,
          locationAddress: cars.locationAddress,
          locationMapUrl: cars.locationMapUrl,
          status: cars.status,
          visibility: cars.visibility,
          updatedAt: cars.updatedAt,
        },
        dealer: {
          id: dealers.id,
          name: dealers.name,
          slug: dealers.slug,
          contactName: dealers.contactName,
          phone: dealers.phone,
          whatsappNumber: dealers.whatsappNumber,
          showPhonePublicly: dealers.showPhonePublicly,
          area: dealers.area,
          address: dealers.address,
          pincode: dealers.pincode,
          landmark: dealers.landmark,
          mapUrl: dealers.mapUrl,
          mapsUrl: dealers.mapsUrl,
          about: dealers.about,
          sellerType: dealers.sellerType,
          logoUrl: dealers.logoUrl,
          coverUrl: dealers.coverUrl,
          establishedYear: dealers.establishedYear,
          hours: dealers.hours,
          viewingSlot: dealers.viewingSlot,
          appointmentOnly: dealers.appointmentOnly,
          specialities: dealers.specialities,
          services: dealers.services,
          languages: dealers.languages,
          shareLanguage: dealers.shareLanguage,
          verificationStatus: dealers.verificationStatus,
        },
      })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(
        and(fallbackIdPredicate, inArray(cars.status, ['active', 'sold']))
      )
      .orderBy(
        sql`CASE WHEN ${cars.status} = 'active' THEN 0 ELSE 1 END`,
        desc(cars.updatedAt)
      )
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    const photoRows = await db
      .select({
        id: carPhotos.id,
        url: carPhotos.url,
        position: carPhotos.position,
        kind: carPhotos.kind,
      })
      .from(carPhotos)
      .where(eq(carPhotos.carId, row.car.id))
      .orderBy(asc(carPhotos.position));

    const blobIdByPhotoId = new Map<string, string>();
    for (const p of photoRows) {
      const m = p.url.match(LOCAL_PHOTO_RE);
      if (m) blobIdByPhotoId.set(p.id, m[1]);
    }

    const blurByBlobId = new Map<string, string>();
    if (blobIdByPhotoId.size > 0) {
      const blobRows = await db
        .select({
          id: photoBlobs.id,
          dataBase64: photoBlobs.dataBase64,
        })
        .from(photoBlobs)
        .where(inArray(photoBlobs.id, Array.from(blobIdByPhotoId.values())));

      await Promise.all(
        blobRows.map(async (b) => {
          if (b.dataBase64 === null) return; // Avoid downloading originals just for placeholders.
          try {
            const tiny = await sharp(Buffer.from(b.dataBase64, 'base64'))
              .rotate()
              .resize(16, 12, { fit: 'cover' })
              .blur(1)
              .jpeg({ quality: 50 })
              .toBuffer();
            blurByBlobId.set(
              b.id,
              `data:image/jpeg;base64,${tiny.toString('base64')}`
            );
          } catch {
            // Fall back to default client placeholder if image cannot be decoded
          }
        })
      );
    }

    const enrichedPhotos: PublicCarPhoto[] = photoRows.map((p) => {
      const blobId = blobIdByPhotoId.get(p.id);
      return {
        ...p,
        blurDataUrl: blobId ? blurByBlobId.get(blobId) : undefined,
      };
    });

    const showRegNumber =
      row.car.plateVisibility === 'shown' && row.car.showRegNumber;
    const plateVisibility: 'shown' | 'hidden' = showRegNumber
      ? 'shown'
      : 'hidden';
    const publicSlug = resolveCarPublicPathSegment({
      regNumber: row.car.regNumber,
      plateVisibility,
      publicId: row.car.publicId,
      publicSlug: row.car.publicSlug,
    });

    return {
      id: row.car.id,
      publicSlug: publicSlug || (row.car.publicSlug ?? ''),
      publicId: row.car.publicId ?? null,
      plateVisibility,
      showRegNumber,
      regNumber: showRegNumber ? row.car.regNumber : null,
      regNumberDisplay: formatPublicRegistrationLabel(
        row.car.regNumber,
        showRegNumber
      ),
      make: row.car.make,
      model: row.car.model,
      variant: row.car.variant,
      bodyType: row.car.bodyType,
      year: row.car.year,
      fuel: row.car.fuel,
      transmission: row.car.transmission,
      kmDriven: row.car.kmDriven,
      ownerCount: row.car.ownerCount,
      priceInr: row.car.priceInr,
      insuranceValidTill: row.car.insuranceValidTill,
      fitnessValidTill: row.car.fitnessValidTill,
      pucValidTill: row.car.pucValidTill,
      taxValidTill: row.car.taxValidTill,
      insuranceCompany: row.car.insuranceCompany,
      registeredAt: row.car.registeredAt,
      registeredPlace: row.car.registeredPlace,
      rtoCode: row.car.rtoCode,
      manufacturingMonthYr: row.car.manufacturingMonthYr,
      rcStatus: row.car.rcStatus,
      rcNorms: row.car.rcNorms,
      vehicleClassDesc: row.car.vehicleClassDesc,
      seatCapacity: row.car.seatCapacity,
      hypothecation: row.car.hypothecation,
      financier: row.car.financier,
      rtoNocIssued: row.car.rtoNocIssued,
      color: row.car.color,
      keysCount: row.car.keysCount,
      serviceHistory: row.car.serviceHistory,
      accidentFree: row.car.accidentFree,
      pendingWork: row.car.pendingWork,
      pendingWorkIncludedInPrice: row.car.pendingWorkIncludedInPrice,
      reasonForSelling: null,
      locationSameAsDealer: row.car.locationSameAsDealer,
      locationArea: row.car.locationArea,
      locationAddress: row.car.locationAddress,
      locationMapUrl: row.car.locationMapUrl,
      status: row.car.status as 'active' | 'sold',
      visibility: row.car.visibility,
      updatedAt: row.car.updatedAt.toISOString(),
      dealer: {
        ...toPublicDealerProfile(row.dealer),
        sellerType: row.dealer.sellerType,
      },
      photos: enrichedPhotos,
    };
  } catch (error) {
    console.error('Database query failed in getPublicCarBySlug:', error);
    return null;
  }
}

export const getPublicCarByReg = getPublicCarBySlug;

async function attachCoverUrls(
  items: Omit<PublicCarSummary, 'coverUrl'>[]
): Promise<PublicCarSummary[]> {
  if (items.length === 0) return [];
  const ids = items.map((i) => i.id);
  const photoRows = await db
    .select({
      carId: carPhotos.carId,
      url: carPhotos.url,
      position: carPhotos.position,
    })
    .from(carPhotos)
    .where(inArray(carPhotos.carId, ids))
    .orderBy(asc(carPhotos.position));

  const coverMap = new Map<string, string>();
  for (const p of photoRows) {
    if (!coverMap.has(p.carId)) {
      coverMap.set(p.carId, p.url);
    }
  }

  return items.map((item) => ({
    ...item,
    coverUrl: coverMap.get(item.id) ?? null,
  }));
}

/**
 * Fetches similar active + public cars (never link_only, draft, or sold)
 * to display beneath a SOLD car page.
 */
export async function getSimilarPublicCars(input: {
  excludeCarId: string;
  bodyType: string;
  priceInr: number;
  limit?: number;
}): Promise<PublicCarSummary[]> {
  const maxItems = input.limit ?? 4;
  try {
    const rows = await db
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
        bodyType: cars.bodyType,
        year: cars.year,
        fuel: cars.fuel,
        transmission: cars.transmission,
        kmDriven: cars.kmDriven,
        ownerCount: cars.ownerCount,
        priceInr: cars.priceInr,
        color: cars.color,
        dealerName: dealers.name,
        dealerSlug: dealers.slug,
        area: sql<string>`CASE WHEN ${cars.locationSameAsDealer} THEN ${dealers.area} ELSE COALESCE(NULLIF(${cars.locationArea}, ''), ${dealers.area}) END`,
      })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(and(publicBrowseCarsWhere(), ne(cars.id, input.excludeCarId)))
      .orderBy(
        sql`CASE WHEN ${cars.bodyType}::text = ${input.bodyType} THEN 0 ELSE 1 END`,
        sql`ABS(${cars.priceInr} - ${input.priceInr})`,
        desc(cars.createdAt)
      )
      .limit(maxItems);

    const sanitized = rows.map((row) => {
      const show = row.plateVisibility === 'shown' && row.showRegNumber;
      const slug = resolveCarPublicPathSegment({
        regNumber: row.regNumber,
        plateVisibility: show ? 'shown' : 'hidden',
        publicId: row.publicId,
        publicSlug: row.publicSlug,
      });
      return {
        ...row,
        showRegNumber: show,
        publicSlug: slug || (row.publicSlug ?? ''),
        regNumber: show ? row.regNumber : null,
        regNumberDisplay: formatPublicRegistrationLabel(row.regNumber, show),
      };
    });

    return await attachCoverUrls(sanitized);
  } catch (error) {
    console.error('Database query failed in getSimilarPublicCars:', error);
    return [];
  }
}

/**
 * Fetches a dealer's public lot page (only active + public cars).
 */
export async function getPublicDealerLot(slug: string): Promise<{
  dealer: PublicDealerInfo;
  cars: PublicCarSummary[];
} | null> {
  try {
    const [dealerRow] = await db
      .select({
        id: dealers.id,
        name: dealers.name,
        slug: dealers.slug,
        contactName: dealers.contactName,
        phone: dealers.phone,
        whatsappNumber: dealers.whatsappNumber,
        showPhonePublicly: dealers.showPhonePublicly,
        area: dealers.area,
        address: dealers.address,
        pincode: dealers.pincode,
        landmark: dealers.landmark,
        mapUrl: dealers.mapUrl,
        mapsUrl: dealers.mapsUrl,
        about: dealers.about,
        sellerType: dealers.sellerType,
        logoUrl: dealers.logoUrl,
        coverUrl: dealers.coverUrl,
        establishedYear: dealers.establishedYear,
        hours: dealers.hours,
        viewingSlot: dealers.viewingSlot,
        appointmentOnly: dealers.appointmentOnly,
        specialities: dealers.specialities,
        services: dealers.services,
        languages: dealers.languages,
        shareLanguage: dealers.shareLanguage,
        verificationStatus: dealers.verificationStatus,
      })
      .from(dealers)
      .where(eq(dealers.slug, slug))
      .limit(1);

    if (!dealerRow) return null;

    const dealer: PublicDealerInfo = {
      ...toPublicDealerProfile(dealerRow),
      sellerType: dealerRow.sellerType,
    };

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
        bodyType: cars.bodyType,
        year: cars.year,
        fuel: cars.fuel,
        transmission: cars.transmission,
        kmDriven: cars.kmDriven,
        ownerCount: cars.ownerCount,
        priceInr: cars.priceInr,
        color: cars.color,
        dealerName: dealers.name,
        dealerSlug: dealers.slug,
        area: sql<string>`CASE WHEN ${cars.locationSameAsDealer} THEN ${dealers.area} ELSE COALESCE(NULLIF(${cars.locationArea}, ''), ${dealers.area}) END`,
      })
      .from(cars)
      .innerJoin(dealers, eq(cars.dealerId, dealers.id))
      .where(and(eq(cars.dealerId, dealer.id), publicBrowseCarsWhere()))
      .orderBy(desc(cars.createdAt));

    const sanitizedCars = carRows.map((row) => {
      const show = row.plateVisibility === 'shown' && row.showRegNumber;
      const slug = resolveCarPublicPathSegment({
        regNumber: row.regNumber,
        plateVisibility: show ? 'shown' : 'hidden',
        publicId: row.publicId,
        publicSlug: row.publicSlug,
      });
      return {
        ...row,
        showRegNumber: show,
        publicSlug: slug || (row.publicSlug ?? ''),
        regNumber: show ? row.regNumber : null,
        regNumberDisplay: formatPublicRegistrationLabel(row.regNumber, show),
      };
    });

    return {
      dealer,
      cars: await attachCoverUrls(sanitizedCars),
    };
  } catch (error) {
    console.error('Database query failed in getPublicDealerLot:', error);
    return null;
  }
}

export interface PublicDirectoryDealer {
  id: string;
  name: string;
  slug: string;
  area: string;
  sellerType: 'dealer' | 'individual';
  logoUrl: string | null;
  activeCarCount: number;
}

/**
 * Lists all Pune dealers/sellers with their active public car counts and available Pune areas.
 */
export async function getPublicDealersDirectory(areaFilter?: string): Promise<{
  dealers: PublicDirectoryDealer[];
  areas: string[];
  totalCount: number;
}> {
  try {
    const [dealerRows, activeCars] = await Promise.all([
      db
        .select({
          id: dealers.id,
          name: dealers.name,
          slug: dealers.slug,
          area: dealers.area,
          sellerType: dealers.sellerType,
          logoUrl: dealers.logoUrl,
        })
        .from(dealers)
        .orderBy(asc(dealers.name)),
      db
        .select({ dealerId: cars.dealerId })
        .from(cars)
        .where(publicBrowseCarsWhere()),
    ]);

    const countByDealer = new Map<string, number>();
    for (const row of activeCars) {
      countByDealer.set(
        row.dealerId,
        (countByDealer.get(row.dealerId) ?? 0) + 1
      );
    }

    const areasSet = new Set<string>();
    const enriched: PublicDirectoryDealer[] = dealerRows.map((d) => {
      areasSet.add(d.area);
      return {
        ...d,
        activeCarCount: countByDealer.get(d.id) ?? 0,
      };
    });

    const sortedAll = enriched.sort(
      (a, b) =>
        b.activeCarCount - a.activeCarCount || a.name.localeCompare(b.name)
    );

    const normalizedArea = areaFilter?.trim().toLowerCase() ?? '';
    const filtered = normalizedArea
      ? sortedAll.filter((d) => d.area.toLowerCase() === normalizedArea)
      : sortedAll;

    return {
      dealers: filtered,
      areas: Array.from(areasSet).sort((a, b) => a.localeCompare(b)),
      totalCount: sortedAll.length,
    };
  } catch (error) {
    console.error('Database query failed in getPublicDealersDirectory:', error);
    return { dealers: [], areas: [], totalCount: 0 };
  }
}

/**
 * Lists only active + public cars for sitemap.xml (strictly excludes link_only).
 */
export async function getSitemapPublicCars(): Promise<
  { publicSlug: string; updatedAt: Date }[]
> {
  try {
    const rows = await db
      .select({
        publicSlug: cars.publicSlug,
        publicId: cars.publicId,
        plateVisibility: cars.plateVisibility,
        showRegNumber: cars.showRegNumber,
        regNumber: cars.regNumber,
        updatedAt: cars.updatedAt,
      })
      .from(cars)
      .where(publicBrowseCarsWhere())
      .orderBy(desc(cars.updatedAt));

    return rows
      .map((row) => {
        const show = row.plateVisibility === 'shown' && row.showRegNumber;
        const slug = resolveCarPublicPathSegment({
          regNumber: row.regNumber,
          plateVisibility: show ? 'shown' : 'hidden',
          publicId: row.publicId,
          publicSlug: row.publicSlug,
        });
        return {
          publicSlug: slug || (row.publicSlug ?? ''),
          updatedAt: row.updatedAt,
        };
      })
      .filter((row) => Boolean(row.publicSlug));
  } catch (error) {
    console.error('Database query failed in getSitemapPublicCars:', error);
    return [];
  }
}

export async function getSitemapPublicDealers(): Promise<
  { slug: string; createdAt: Date }[]
> {
  try {
    return await db
      .select({
        slug: dealers.slug,
        createdAt: dealers.createdAt,
      })
      .from(dealers)
      .orderBy(asc(dealers.name));
  } catch (error) {
    console.error('Database query failed in getSitemapPublicDealers:', error);
    return [];
  }
}
