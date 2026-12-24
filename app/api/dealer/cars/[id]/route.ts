import { and, asc, eq, ne } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { carPhotos, cars } from '@/src/db/schema.ts';
import { ownedCarWhere } from '@/src/db/policies.ts';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import {
  deleteOwnedCar,
  getDealerByUserId,
  ownsUploadedPhotos,
  updateOwnedCar,
} from '@/lib/dealer-queries';
import { parseCarMutationPayload } from '@/lib/car-validation';
import {
  evaluateDealerProfileCompleteness,
  isDealerVerified,
  normalizeVerificationStatus,
} from '@/lib/dealer-profile';
import { revalidatePublicInventory } from '@/lib/revalidate';
import { resolveCarUrlTransition } from '@/lib/registration';
import { generatePublicCarId } from '@/lib/car-slug';

async function allocateUniquePublicId(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generatePublicCarId();
    const collision = await db
      .select({ id: cars.id })
      .from(cars)
      .where(eq(cars.publicId, candidate))
      .limit(1);
    if (collision.length === 0) {
      return candidate;
    }
  }
  return generatePublicCarId(8);
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid car ID.' }, { status: 400 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer profile not found.' },
        { status: 403 }
      );
    }

    const [car] = await db
      .select()
      .from(cars)
      .where(ownedCarWhere(id, dealer.id))
      .limit(1);

    if (!car) {
      return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
    }

    const photos = await db
      .select({
        id: carPhotos.id,
        url: carPhotos.url,
        kind: carPhotos.kind,
        position: carPhotos.position,
      })
      .from(carPhotos)
      .where(eq(carPhotos.carId, car.id))
      .orderBy(asc(carPhotos.position));

    return NextResponse.json({ ok: true, car, photos });
  } catch (error) {
    console.error('Failed to fetch dealer car:', error);
    return NextResponse.json(
      { error: 'Could not load car details.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid car ID.' }, { status: 400 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer profile not found.' },
        { status: 403 }
      );
    }

    if (dealer.sellerType !== 'dealer') {
      return NextResponse.json(
        { error: 'Only registered car dealers can list cars on PuneGaadi.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Expected a car object.' }, { status: 400 });
    }

    // Full edit / publish update from Add/Edit Car flow
    if (body.fullUpdate === true) {
      const parsed = parseCarMutationPayload(body, 'dealer');
      if (!parsed.ok) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const { photos, ...carValues } = parsed.data;
      if (!(await ownsUploadedPhotos(dealer.id, photos))) {
        return NextResponse.json({ error: 'One or more photos do not belong to this dealership.' }, { status: 400 });
      }

      if (carValues.status === 'active') {
        if (!isDealerVerified(dealer)) {
          return NextResponse.json(
            {
              error: 'Verify your dealership before publishing cars.',
              verificationRequired: true,
              verificationStatus: normalizeVerificationStatus(
                dealer.verificationStatus
              ),
            },
            { status: 403 }
          );
        }
        const completeness = evaluateDealerProfileCompleteness(dealer);
        if (!completeness.canPublishCars) {
          const missingList = completeness.missingItems
            .map((item) => item.label)
            .join(', ');
          return NextResponse.json(
            {
              error: `Complete your dealer profile before publishing a car (${missingList}).`,
              missingProfileItems: completeness.missingItems,
            },
            { status: 400 }
          );
        }
        const duplicate = await db
          .select({ id: cars.id })
          .from(cars)
          .where(
            and(
              eq(cars.regNumber, carValues.regNumber),
              eq(cars.status, 'active'),
              ne(cars.id, id)
            )
          )
          .limit(1);

        if (duplicate.length > 0) {
          return NextResponse.json(
            {
              error:
                'Another active listing already uses this registration number.',
            },
            { status: 409 }
          );
        }
      }

      const [existingBeforeUpdate] = await db
        .select({
          regNumber: cars.regNumber,
          publicSlug: cars.publicSlug,
          publicId: cars.publicId,
          plateVisibility: cars.plateVisibility,
        })
        .from(cars)
        .where(ownedCarWhere(id, dealer.id))
        .limit(1);

      if (!existingBeforeUpdate) {
        return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
      }

      const freshPublicId =
        carValues.plateVisibility === 'hidden' &&
        (existingBeforeUpdate.plateVisibility !== 'hidden' ||
          !existingBeforeUpdate.publicId)
          ? await allocateUniquePublicId()
          : '';

      const urlState = resolveCarUrlTransition({
        previousPlateVisibility: existingBeforeUpdate.plateVisibility,
        previousPublicId: existingBeforeUpdate.publicId,
        nextPlateVisibility: carValues.plateVisibility,
        regNumber: carValues.regNumber,
        generateNewPublicId: () => freshPublicId,
      });

      const updated = await db.transaction(async (tx) => {
        const [updated] = await tx
          .update(cars)
          .set({
            ...carValues,
            plateVisibility: urlState.plateVisibility,
            showRegNumber: urlState.showRegNumber,
            publicId: urlState.publicId,
            publicSlug: urlState.publicSlug,
            updatedAt: new Date(),
          })
          .where(ownedCarWhere(id, dealer.id))
          .returning({
            id: cars.id,
            status: cars.status,
            visibility: cars.visibility,
            updatedAt: cars.updatedAt,
            regNumber: cars.regNumber,
            publicSlug: cars.publicSlug,
            publicId: cars.publicId,
            plateVisibility: cars.plateVisibility,
            showRegNumber: cars.showRegNumber,
          });

        if (!updated) return null;

        await tx.delete(carPhotos).where(eq(carPhotos.carId, updated.id));
        if (photos.length > 0) {
          await tx.insert(carPhotos).values(
            photos.map((photo, index) => ({
              carId: updated.id,
              url: photo.url,
              kind: photo.kind,
              position: index,
            }))
          );
        }

        return updated;
      });
      if (!updated) {
        return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
      }

      revalidatePublicInventory({
        regNumber: updated.regNumber,
        previousRegNumber: existingBeforeUpdate.regNumber,
        publicSlug: updated.publicSlug,
        previousPublicSlug: existingBeforeUpdate.publicSlug,
        publicId: updated.publicId ?? existingBeforeUpdate.publicId,
        dealerSlug: dealer.slug,
      });

      return NextResponse.json({
        ok: true,
        car: {
          id: updated.id,
          status: updated.status,
          visibility: updated.visibility,
          regNumber: updated.regNumber,
          publicSlug: updated.publicSlug ?? updated.regNumber,
          publicId: updated.publicId,
          plateVisibility: updated.plateVisibility,
          showRegNumber: updated.showRegNumber,
          updatedAt: updated.updatedAt.toISOString(),
        },
      });
    }

    // Quick status / visibility / RC-disclosure update from dashboard row actions
    const patch: {
      status?: 'draft' | 'active' | 'sold';
      visibility?: 'public' | 'link_only';
      showRegNumber?: boolean;
      plateVisibility?: 'shown' | 'hidden';
      publicId?: string | null;
      publicSlug?: string;
    } = {};

    if (body.status !== undefined) {
      if (
        body.status !== 'draft' &&
        body.status !== 'active' &&
        body.status !== 'sold'
      ) {
        return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
      }
      if (body.status === 'active') {
        if (!isDealerVerified(dealer)) {
          return NextResponse.json(
            {
              error: 'Verify your dealership before publishing cars.',
              verificationRequired: true,
              verificationStatus: normalizeVerificationStatus(
                dealer.verificationStatus
              ),
            },
            { status: 403 }
          );
        }
        const completeness = evaluateDealerProfileCompleteness(dealer);
        if (!completeness.canPublishCars) {
          const missingList = completeness.missingItems
            .map((item) => item.label)
            .join(', ');
          return NextResponse.json(
            {
              error: `Complete your dealer profile before publishing a car (${missingList}).`,
              missingProfileItems: completeness.missingItems,
            },
            { status: 400 }
          );
        }
      }
      if (body.status === 'active') {
        const [existing] = await db.select().from(cars)
          .where(ownedCarWhere(id, dealer.id)).limit(1);
        if (!existing) {
          return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
        }
        const photos = await db.select().from(carPhotos)
          .where(eq(carPhotos.carId, id));
        const parsed = parseCarMutationPayload({ ...existing, photos, status: 'active' });
        if (!parsed.ok) {
          return NextResponse.json({ error: parsed.error }, { status: 400 });
        }
      }
      patch.status = body.status;
    }

    if (body.visibility !== undefined) {
      if (body.visibility !== 'public' && body.visibility !== 'link_only') {
        return NextResponse.json(
          { error: 'Invalid visibility.' },
          { status: 400 }
        );
      }
      patch.visibility = body.visibility;
    }

    let previousPublicSlug: string | null = null;
    let previousPublicId: string | null = null;

    if (
      body.showRegNumber !== undefined ||
      body.plateVisibility !== undefined
    ) {
      const nextPlateVisibility: 'shown' | 'hidden' =
        body.plateVisibility === 'hidden' || body.showRegNumber === false
          ? 'hidden'
          : 'shown';

      const [existing] = await db
        .select({
          regNumber: cars.regNumber,
          plateVisibility: cars.plateVisibility,
          publicId: cars.publicId,
          publicSlug: cars.publicSlug,
        })
        .from(cars)
        .where(ownedCarWhere(id, dealer.id))
        .limit(1);

      if (!existing) {
        return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
      }

      previousPublicSlug = existing.publicSlug;
      previousPublicId = existing.publicId;

      const freshId =
        nextPlateVisibility === 'hidden' &&
        (existing.plateVisibility !== 'hidden' || !existing.publicId)
          ? await allocateUniquePublicId()
          : '';

      const urlState = resolveCarUrlTransition({
        previousPlateVisibility: existing.plateVisibility,
        previousPublicId: existing.publicId,
        nextPlateVisibility,
        regNumber: existing.regNumber,
        generateNewPublicId: () => freshId,
      });

      patch.plateVisibility = urlState.plateVisibility;
      patch.showRegNumber = urlState.showRegNumber;
      patch.publicId = urlState.publicId;
      patch.publicSlug = urlState.publicSlug;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { error: 'No valid changes provided.' },
        { status: 400 }
      );
    }

    const updated = await updateOwnedCar(id, dealer.id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
    }

    revalidatePublicInventory({
      regNumber: updated.regNumber,
      publicSlug: updated.publicSlug,
      previousPublicSlug,
      publicId: updated.publicId ?? previousPublicId,
      dealerSlug: dealer.slug,
    });

    return NextResponse.json({
      ok: true,
      car: {
        id: updated.id,
        status: updated.status,
        visibility: updated.visibility,
        publicSlug: updated.publicSlug ?? updated.regNumber,
        publicId: updated.publicId,
        plateVisibility: updated.plateVisibility,
        showRegNumber: updated.showRegNumber,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (pgCode === '23505') {
      return NextResponse.json(
        {
          error:
            'Another active listing already uses this registration number.',
        },
        { status: 409 }
      );
    }

    console.error('Failed to update dealer car:', error);
    return NextResponse.json(
      { error: 'Could not update car right now. Please try again.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid car ID.' }, { status: 400 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer profile not found.' },
        { status: 403 }
      );
    }

    const deleted = await deleteOwnedCar(id, dealer.id);
    if (!deleted) {
      return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
    }

    revalidatePublicInventory({
      regNumber: deleted.regNumber,
      publicSlug: deleted.publicSlug,
      dealerSlug: dealer.slug,
    });

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error('Failed to delete dealer car:', error);
    return NextResponse.json(
      { error: 'Could not delete car right now. Please try again.' },
      { status: 500 }
    );
  }
}
