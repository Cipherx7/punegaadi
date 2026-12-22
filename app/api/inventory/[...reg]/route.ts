import { NextRequest, NextResponse } from 'next/server';
import { parseCarUrlIdentifier } from '@/lib/registration';
import {
  getPublicCarBySlug,
  getSimilarPublicCars,
} from '@/lib/public-car-queries';
import { getCatalogueIndex } from '@/lib/catalogue';
import { buildCarSpecSections } from '@/lib/car-specs';

export const runtime = 'nodejs';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reg: string[] }> }
) {
  const { reg } = await context.params;
  let decodedReg: string;
  try {
    decodedReg = reg.map((part) => decodeURIComponent(part)).join('/');
  } catch {
    return NextResponse.json(
      { error: 'Invalid car identifier.' },
      { status: 400 }
    );
  }
  const parsed = parseCarUrlIdentifier(decodedReg);
  if (!parsed.valid) {
    return NextResponse.json(
      { error: 'Invalid car identifier.' },
      { status: 400 }
    );
  }

  const car = await getPublicCarBySlug(parsed.normalized);
  if (!car) {
    return NextResponse.json({ error: 'Car not found.' }, { status: 404 });
  }

  const specs = buildCarSpecSections(getCatalogueIndex(), {
    make: car.make,
    model: car.model,
    variant: car.variant,
    year: car.year,
    fuel: car.fuel,
    transmission: car.transmission,
    bodyType: car.bodyType,
    kmDriven: car.kmDriven,
    ownerCount: car.ownerCount,
    color: car.color,
    keysCount: car.keysCount,
    serviceHistory: car.serviceHistory,
    accidentFree: car.accidentFree,
    insuranceValidTill: car.insuranceValidTill,
    fitnessValidTill: car.fitnessValidTill,
    pucValidTill: car.pucValidTill,
    taxValidTill: car.taxValidTill,
    insuranceCompany: car.insuranceCompany,
    registeredAt: car.registeredAt,
    registeredPlace: car.registeredPlace,
    rtoCode: car.rtoCode,
    manufacturingMonthYr: car.manufacturingMonthYr,
    rcStatus: car.rcStatus,
    rcNorms: car.rcNorms,
    vehicleClassDesc: car.vehicleClassDesc,
    seatCapacity: car.seatCapacity,
    hypothecation: car.hypothecation,
    financier: car.financier,
    rtoNocIssued: car.rtoNocIssued,
  });

  const similarCars =
    car.status === 'sold'
      ? await getSimilarPublicCars({
          excludeCarId: car.id,
          bodyType: car.bodyType,
          priceInr: car.priceInr,
          limit: 4,
        })
      : [];

  return NextResponse.json(
    {
      car,
      specs,
      similarCars,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
