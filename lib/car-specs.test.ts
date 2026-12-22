import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildCatalogueIndex, type Catalogue } from './catalogue-core';
import { buildCarSpecSections } from './car-specs';
import {
  buildGoogleMapsPinUrl,
  extractCoordsFromMapUrl,
  isValidRequiredMapUrl,
} from './dealer-utils';

const rawCatalogue = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'data', 'catalogue.json'), 'utf8')
) as Catalogue;
const index = buildCatalogueIndex(rawCatalogue);

test('isValidRequiredMapUrl enforces compulsory Google Maps links', () => {
  assert.equal(isValidRequiredMapUrl(''), false);
  assert.equal(isValidRequiredMapUrl(null), false);
  assert.equal(isValidRequiredMapUrl('http://maps.google.com/?q=18.52,73.85'), false);
  assert.equal(isValidRequiredMapUrl('https://example.com/location'), false);
  assert.equal(isValidRequiredMapUrl('https://maps.app.goo.gl/abc123XYZ'), true);
  assert.equal(
    isValidRequiredMapUrl('https://www.google.com/maps/search/?api=1&query=18.520400,73.856700'),
    true
  );
  assert.equal(
    isValidRequiredMapUrl('https://maps.google.com/?q=18.5204,73.8567'),
    true
  );
});

test('buildGoogleMapsPinUrl and extractCoordsFromMapUrl round-trip coordinates', () => {
  const url = buildGoogleMapsPinUrl(18.5679, 73.7704);
  assert.equal(isValidRequiredMapUrl(url), true);
  const coords = extractCoordsFromMapUrl(url);
  assert.ok(coords);
  assert.ok(Math.abs(coords.lat - 18.5679) < 0.0001);
  assert.ok(Math.abs(coords.lng - 73.7704) < 0.0001);

  const atUrl = 'https://www.google.com/maps/@18.5204,73.8567,15z';
  const atCoords = extractCoordsFromMapUrl(atUrl);
  assert.deepEqual(atCoords, { lat: 18.5204, lng: 73.8567 });
});

test('buildCarSpecSections matches Hyundai Creta and populates engine, dimensions, features, and listing sections', () => {
  const specs = buildCarSpecSections(index, {
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX (O)',
    year: 2023,
    fuel: 'Petrol',
    transmission: 'Automatic',
    bodyType: 'suv',
    kmDriven: 22000,
    ownerCount: 1,
    color: 'White',
    keysCount: 2,
    serviceHistory: 'full',
    accidentFree: true,
  });

  assert.equal(specs.matched, true);
  assert.ok(specs.matchedModelLabel?.toLowerCase().includes('creta'));
  assert.ok(specs.matchedVariantUrl?.startsWith('https://'));
  assert.ok(specs.referenceExShowroomPrice?.startsWith('Rs '));
  assert.ok(specs.referenceExShowroomPrice?.endsWith(' lakh'));
  assert.ok(specs.sections.some((s) => s.id === 'engine'));
  assert.ok(specs.sections.some((s) => s.id === 'dimensions'));
  assert.ok(specs.sections.some((s) => s.id === 'listing'));
});

test('buildCarSpecSections normalizes brand aliases like Maruti -> Maruti Suzuki', () => {
  const specs = buildCarSpecSections(index, {
    make: 'Maruti',
    model: 'Swift',
    variant: 'ZXi',
    year: 2022,
    fuel: 'Petrol',
    transmission: 'Manual',
    kmDriven: 18500,
    ownerCount: 1,
  });

  assert.equal(specs.matched, true);
  assert.ok(specs.matchedModelLabel?.toLowerCase().includes('swift'));
  assert.ok(specs.sections.some((s) => s.id === 'engine'));
});

test('buildCarSpecSections gracefully falls back to listing details for unlisted classic cars', () => {
  const specs = buildCarSpecSections(index, {
    make: 'Hindustan Motors',
    model: 'Ambassador',
    variant: 'Classic',
    year: 2005,
    fuel: 'Diesel',
    transmission: 'Manual',
    kmDriven: 95000,
    ownerCount: 2,
    color: 'White',
  });

  assert.equal(specs.matched, false);
  assert.equal(specs.matchedVariantUrl, null);
  assert.equal(specs.sections.length, 1);
  assert.equal(specs.sections[0]?.id, 'listing');
  assert.ok(specs.sections[0]?.items.some((i) => i.label === 'Model' && i.value === 'Ambassador'));
});

test('buildCarSpecSections prioritizes primary RC data and uses VariantWise only where primary data lacks', () => {
  // Case 1: Primary RC data has seatCapacity=5, custom fuel/transmission, RTO/PUC/tax -> primary wins over VariantWise
  const primarySpecs = buildCarSpecSections(index, {
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX Custom RC',
    year: 2021,
    fuel: 'Diesel',
    transmission: 'Manual',
    bodyType: 'suv',
    seatCapacity: 7,
    rtoCode: 'MH-12',
    registeredPlace: 'Pune, Maharashtra',
    pucValidTill: '2027-02-17',
    taxValidTill: '2031-10-28',
    insuranceCompany: 'Tata AIG',
    insuranceValidTill: '2027-12-01',
    rcStatus: 'ACTIVE',
    hypothecation: true,
    financier: 'On cash',
  });

  assert.equal(primarySpecs.matchedModelLabel, 'Hyundai Creta · SX Custom RC');
  assert.equal(primarySpecs.sections[0]?.id, 'rc');
  const dimSection = primarySpecs.sections.find((s) => s.id === 'dimensions');
  assert.ok(dimSection);
  assert.equal(
    dimSection.items.find((i) => i.label === 'Seating capacity')?.value,
    '7 seats'
  );
  const engineSection = primarySpecs.sections.find((s) => s.id === 'engine');
  assert.ok(engineSection);
  assert.equal(
    engineSection.items.find((i) => i.label === 'Gearbox')?.value,
    'Manual'
  );
  assert.equal(
    engineSection.items.find((i) => i.label === 'Fuel type')?.value,
    'Diesel'
  );

  // Case 2: Primary RC lacks seatCapacity (null from seatCap: "0") -> VariantWise fills it
  const gapFilledSpecs = buildCarSpecSections(index, {
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX',
    year: 2021,
    fuel: 'Petrol',
    transmission: 'Automatic',
    bodyType: 'suv',
    seatCapacity: null,
    rtoCode: 'MH-15',
  });
  const gapDim = gapFilledSpecs.sections.find((s) => s.id === 'dimensions');
  assert.ok(gapDim);
  assert.equal(
    gapDim.items.find((i) => i.label === 'Seating capacity')?.value,
    '5 seats'
  );
});

