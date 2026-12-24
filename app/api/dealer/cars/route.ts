import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { carPhotos, cars } from '@/src/db/schema.ts';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import {
  getDealerByUserId,
  ownsUploadedPhotos,
  getDealerCarsWithThumbnail,
} from '@/lib/dealer-queries';
import { computeDealerInventoryPortfolio } from '@/lib/dealer-utils';
import {
  evaluateDealerProfileCompleteness,
  isDealerVerified,
  normalizeVerificationStatus,
} from '@/lib/dealer-profile';
import { parseCarMutationPayload } from '@/lib/car-validation';
import { revalidatePublicInventory } from '@/lib/revalidate';
import { resolveCarUrlTransition } from '@/lib/registration';
import { generatePublicCarId } from '@/lib/car-slug';

export async function GET() {
  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Complete dealer setup first.' },
        { status: 404 }
      );
    }

    const dealerCars = await getDealerCarsWithThumbnail(dealer.id);
    const portfolio = computeDealerInventoryPortfolio(dealerCars);

    return NextResponse.json(
      {
        ok: true,
        dealer: {
          id: dealer.id,
          name: dealer.name,
          slug: dealer.slug,
          area: dealer.area,
          sellerType: dealer.sellerType,
          verificationStatus: normalizeVerificationStatus(
            dealer.verificationStatus
          ),
        },
        cars: dealerCars,
        portfolio,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to fetch dealer cars:', error);
    return NextResponse.json(
      { error: 'Could not load inventory right now.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const rawBody = (await request.json()) as Record<string, unknown>;
    const parsed = parseCarMutationPayload(rawBody, 'dealer');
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
            error: 'Verify your dealership before publishing cars live.',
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

    // Prevent creating a duplicate when an active listing already exists for this plate.
    const existingActive = await db
      .select({ id: cars.id })
      .from(cars)
      .where(
        and(eq(cars.regNumber, carValues.regNumber), eq(cars.status, 'active'))
      )
      .limit(1);

    if (existingActive.length > 0) {
      return NextResponse.json(
        {
          error:
            'An active listing with this registration number already exists.',
        },
        { status: 409 }
      );
    }

    let candidatePublicId = '';
    if (carValues.plateVisibility === 'hidden') {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidate = generatePublicCarId();
        const collision = await db
          .select({ id: cars.id })
          .from(cars)
          .where(eq(cars.publicId, candidate))
          .limit(1);
        if (collision.length === 0) {
          candidatePublicId = candidate;
          break;
        }
      }
      if (!candidatePublicId) {
        candidatePublicId = generatePublicCarId(8);
      }
    }

    const urlState = resolveCarUrlTransition({
      nextPlateVisibility: carValues.plateVisibility,
      regNumber: carValues.regNumber,
      generateNewPublicId: () => candidatePublicId,
    });

    const created = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(cars)
        .values({
          dealerId: dealer.id,
          ...carValues,
          plateVisibility: urlState.plateVisibility,
          showRegNumber: urlState.showRegNumber,
          publicId: urlState.publicId,
          publicSlug: urlState.publicSlug,
        })
        .returning();

      if (photos.length > 0) {
        await tx.insert(carPhotos).values(
          photos.map((photo, index) => ({
            carId: created.id,
            url: photo.url,
            kind: photo.kind,
            position: index,
          }))
        );
      }

      return created;
    });

    revalidatePublicInventory({
      regNumber: created.regNumber,
      publicSlug: created.publicSlug,
      publicId: created.publicId,
      dealerSlug: dealer.slug,
    });

    return NextResponse.json(
      {
        ok: true,
        car: {
          id: created.id,
          status: created.status,
          visibility: created.visibility,
          regNumber: created.regNumber,
          plateVisibility: created.plateVisibility,
          publicId: created.publicId,
          publicSlug: created.publicSlug ?? created.regNumber,
          showRegNumber: created.showRegNumber,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (pgCode === '23505') {
      return NextResponse.json(
        {
          error:
            'An active listing with this registration number already exists.',
        },
        { status: 409 }
      );
    }

    console.error('Failed to create dealer car:', error);
    return NextResponse.json(
      { error: 'Could not save car right now. Please try again.' },
      { status: 500 }
    );
  }
}
