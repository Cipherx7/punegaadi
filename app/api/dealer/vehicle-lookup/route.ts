import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { cars } from '@/src/db/schema.ts';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  isValidIndianRegistrationNumber,
  normalizeRegistrationNumber,
} from '@/lib/registration';
import { lookupVehicleDetails } from '@/lib/vehicle-provider';
import { getClientIp, getVehicleLookupLimiter } from '@/lib/rate-limit';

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

  const clientIp = getClientIp(request);
  const lookupLimit = await getVehicleLookupLimiter().check(
    `${session.userId}:${clientIp}`
  );
  if (!lookupLimit.allowed) {
    return NextResponse.json(
      {
        error:
          'Too many vehicle lookups in a short time. Wait a minute or enter the car details manually.',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(lookupLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Complete onboarding first.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      regNumber?: unknown;
      excludeCarId?: unknown;
      checkDuplicateOnly?: unknown;
    };

    const rawReg = typeof body.regNumber === 'string' ? body.regNumber : '';
    const normalizedReg = normalizeRegistrationNumber(rawReg);

    if (!isValidIndianRegistrationNumber(normalizedReg)) {
      return NextResponse.json(
        { error: 'Enter a valid Indian or BH-series registration number.' },
        { status: 400 }
      );
    }

    const excludeCarId =
      typeof body.excludeCarId === 'string' ? body.excludeCarId : null;

    const existingActive = await db
      .select({ id: cars.id, dealerId: cars.dealerId })
      .from(cars)
      .where(
        and(eq(cars.regNumber, normalizedReg), eq(cars.status, 'active'))
      )
      .limit(1);

    const duplicate = existingActive[0];
    if (duplicate && duplicate.id !== excludeCarId) {
      return NextResponse.json({
        normalizedReg,
        duplicateActive: true,
        isOwnListing: duplicate.dealerId === dealer.id,
        existingCarId:
          duplicate.dealerId === dealer.id ? duplicate.id : null,
        found: false,
        details: null,
      });
    }

    if (body.checkDuplicateOnly === true) {
      return NextResponse.json({
        normalizedReg,
        duplicateActive: false,
        found: false,
        details: null,
      });
    }

    const lookup = await lookupVehicleDetails(normalizedReg);

    if (lookup.status === 'unconfigured') {
      return NextResponse.json(
        { error: lookup.error },
        { status: 503 }
      );
    }

    if (lookup.status === 'upstream_error') {
      return NextResponse.json(
        { error: lookup.error },
        { status: 502 }
      );
    }

    return NextResponse.json({
      normalizedReg,
      duplicateActive: false,
      found: lookup.status === 'found',
      details: lookup.status === 'found' ? lookup.details : null,
    });
  } catch (error) {
    console.error('Vehicle lookup failed:', error);
    return NextResponse.json(
      {
        error:
          'Vehicle lookup is temporarily unavailable. You can enter details manually.',
      },
      { status: 500 }
    );
  }
}
