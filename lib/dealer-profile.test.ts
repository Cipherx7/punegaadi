import assert from 'node:assert/strict';
import test from 'node:test';
import {
  copyMondayHoursToAllDays,
  createDefaultWeeklyHours,
  evaluateDealerProfileCompleteness,
  getDealerPostingReadiness,
  isDealerVerified,
  isValidGstinFormat,
  isValidOptionalGoogleMapsUrl,
  isValidTradeCertNumber,
  toPublicDealerProfile,
} from './dealer-profile';
import { getPublishBlockers, parseCarMutationPayload } from './car-validation';
import { buildBuyerShareText, buildDealerShareMessage } from './share';

test('evaluateDealerProfileCompleteness computes missing items and blocks publishing until 7/7', () => {
  const partial = evaluateDealerProfileCompleteness({
    name: 'Shree Automobiles',
    slug: 'shree-automobiles',
    contactName: '',
    phone: '9822011223',
    whatsappNumber: '9822011223',
    address: '',
    area: 'Kothrud',
  });

  assert.equal(partial.filledCount, 5);
  assert.equal(partial.totalRequired, 7);
  assert.equal(partial.percent, 71);
  assert.equal(partial.canPublishCars, false);
  assert.equal(partial.missingItems.length, 2);
  assert.equal(partial.nextMissing?.key, 'contactName');
  assert.equal(partial.nextMissing?.section, 'contact');
  assert.equal(partial.nextMissing?.fieldId, 'profile-contact-name');

  const complete = evaluateDealerProfileCompleteness({
    name: 'Shree Automobiles',
    slug: 'shree-automobiles',
    contactName: 'Rajesh Kulkarni',
    phone: '9822011223',
    whatsappNumber: '9822011223',
    address: 'Plot 12, Paud Road, Near Karve Statue',
    area: 'Kothrud',
  });

  assert.equal(complete.filledCount, 7);
  assert.equal(complete.percent, 100);
  assert.equal(complete.canPublishCars, true);
  assert.equal(complete.missingItems.length, 0);
  assert.equal(complete.nextMissing, null);
});

test('copyMondayHoursToAllDays clones Monday open status and hours across all 7 days', () => {
  const hours = createDefaultWeeklyHours();
  hours.mon = { open: true, from: '09:30', to: '20:30' };
  hours.sun = { open: false, from: '11:00', to: '16:00' };

  const copied = copyMondayHoursToAllDays(hours);
  for (const day of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const) {
    assert.deepEqual(copied[day], { open: true, from: '09:30', to: '20:30' });
  }
});

test('validation helpers validate GSTIN, trade cert numbers, and Google Maps URLs', () => {
  assert.equal(isValidGstinFormat('27ABCDE1234F1Z5'), true);
  assert.equal(isValidGstinFormat('27abcde1234f1z5'), true);
  assert.equal(isValidGstinFormat('27ABCDE1234F1X5'), false);
  assert.equal(isValidGstinFormat('INVALID'), false);

  assert.equal(isValidTradeCertNumber('MH12/TC/2024/09'), true);
  assert.equal(isValidTradeCertNumber('A1'), false);

  assert.equal(isValidOptionalGoogleMapsUrl(''), true);
  assert.equal(isValidOptionalGoogleMapsUrl(null), true);
  assert.equal(
    isValidOptionalGoogleMapsUrl('https://maps.google.com/?q=18.5074,73.8077'),
    true
  );
  assert.equal(
    isValidOptionalGoogleMapsUrl('https://www.google.com/maps/place/Kothrud'),
    true
  );
  assert.equal(
    isValidOptionalGoogleMapsUrl('https://maps.app.goo.gl/abc123XYZ'),
    true
  );
  assert.equal(
    isValidOptionalGoogleMapsUrl('http://maps.google.com/?q=18.5,73.8'),
    false
  );
  assert.equal(
    isValidOptionalGoogleMapsUrl('https://evil.example.com/maps'),
    false
  );
});

test('toPublicDealerProfile strips private fields and hides phone digits when showPhonePublicly is false', () => {
  const rowWithPrivateData = {
    id: 'dealer-1',
    name: 'Shree Automobiles',
    slug: 'shree-automobiles',
    contactName: 'Rajesh Kulkarni',
    phone: '9822011223',
    whatsappNumber: '9822011223',
    email: 'owner@secret.example',
    gstin: '27ABCDE1234F1Z5',
    tradeCertNo: 'MH12TC01',
    verificationDocUrl: '/api/dealer/verification-doc/doc-1',
    verificationStatus: 'pending',
    verificationNote: 'Internal note',
    notificationPrefs: { whatsappEnquiryAlerts: true },
    showPhonePublicly: false,
    area: 'Kothrud',
    address: 'Plot 12, Paud Road',
    pincode: '411038',
    landmark: 'Near Karve Statue',
    mapUrl: 'https://maps.google.com/?q=18.5,73.8',
    about: 'Family-run pre-owned showroom.',
    logoUrl: null,
    coverUrl: null,
    establishedYear: 2012,
    hours: createDefaultWeeklyHours(),
    viewingSlot: { days: 'Mon–Sat', from: '10:30', to: '19:00' },
    appointmentOnly: true,
    specialities: {
      brands: ['Maruti Suzuki'],
      bodyTypes: ['SUV'],
      priceBands: ['6-10'],
    },
    services: ['Finance help'],
    languages: ['English', 'Marathi'],
    shareLanguage: 'mr',
  };

  const sanitized = toPublicDealerProfile(rowWithPrivateData) as unknown as Record<
    string,
    unknown
  >;

  assert.equal(sanitized.phone, null);
  assert.equal(sanitized.whatsappNumber, null);
  assert.equal(sanitized.whatsappHrefBase, 'https://wa.me/919822011223');
  assert.equal(sanitized.isVerified, false);

  for (const forbidden of [
    'email',
    'gstin',
    'tradeCertNo',
    'verificationDocUrl',
    'verificationStatus',
    'verificationNote',
    'notificationPrefs',
  ]) {
    assert.equal(forbidden in sanitized, false, `${forbidden} leaked`);
  }

  const verifiedPublic = toPublicDealerProfile({
    ...rowWithPrivateData,
    showPhonePublicly: true,
    verificationStatus: 'verified',
  });
  assert.equal(verifiedPublic.phone, '9822011223');
  assert.equal(verifiedPublic.whatsappNumber, '9822011223');
  assert.equal(verifiedPublic.isVerified, true);
});

test('buildDealerShareMessage preserves legacy single-line format and formats multilingual/private shares', () => {
  const legacy = buildDealerShareMessage({
    year: 2021,
    make: 'Maruti Suzuki',
    model: 'Swift',
    priceInr: 625000,
    kmDriven: 32000,
    carUrl: 'https://punegaadi.in/MH12AB1234',
  });
  assert.equal(
    legacy,
    '2021 Maruti Suzuki Swift · ₹6.25 Lakh · 32,000 km. https://punegaadi.in/MH12AB1234'
  );

  const mrHiddenPhone = buildDealerShareMessage({
    year: 2021,
    make: 'Maruti Suzuki',
    model: 'Swift',
    priceInr: 625000,
    kmDriven: 32000,
    carUrl: 'https://punegaadi.in/MH12AB1234',
    contactName: 'Rajesh Kulkarni',
    phone: '9822011223',
    showPhonePublicly: false,
    viewingSlotLabel: 'Mon–Sat, 10:30–19:00',
    shareLanguage: 'mr',
  });
  assert.match(mrHiddenPhone, /पाहण्याची वेळ: Mon–Sat, 10:30–19:00/);
  assert.match(mrHiddenPhone, /संपर्क: Rajesh Kulkarni/);
  assert.doesNotMatch(mrHiddenPhone, /9822011223/);
});

test('share builders include key facts, condition, and pending work notes when provided', () => {
  const dealerText = buildDealerShareMessage({
    year: 2022,
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX',
    priceInr: 1380000,
    kmDriven: 28500,
    fuel: 'Diesel',
    transmission: 'Automatic',
    ownerCount: 1,
    color: 'White',
    keysCount: 2,
    accidentFree: true,
    pendingWork: 'Front bumper touch-up',
    pendingWorkIncludedInPrice: true,
    carUrl: 'https://punegaadi.in/MH12CD5678',
    shareLanguage: 'en',
  });

  assert.match(dealerText, /2022 Hyundai Creta SX/);
  assert.match(dealerText, /Key facts: 2022 · 28,500 km · Diesel · Automatic · 1st owner · White/);
  assert.match(
    dealerText,
    /Condition: 2 keys · No accidents · Pending work: Front bumper touch-up \(Included in price\)/
  );

  const buyerText = buildBuyerShareText({
    year: 2022,
    make: 'Hyundai',
    model: 'Creta',
    priceInr: 1380000,
    kmDriven: 28500,
    fuel: 'Diesel',
    transmission: 'Automatic',
    ownerCount: 1,
    color: 'White',
    keysCount: 2,
    accidentFree: true,
    pendingWork: '',
  });

  assert.match(buyerText, /Key facts: 2022 · 28,500 km · Diesel · Automatic · 1st owner · White/);
  assert.match(buyerText, /Condition: 2 keys · No accidents · Pending work: None reported/);
});

test('dealer verification gate blocks unverified dealers from posting', () => {
  const baseDealer = {
    name: 'Shree Automobiles',
    slug: 'shree-automobiles',
    contactName: 'Rajesh Kulkarni',
    phone: '9822011223',
    whatsappNumber: '9822011223',
    address: 'Plot 12, Paud Road',
    area: 'Kothrud',
  };

  assert.equal(isDealerVerified({ verificationStatus: 'verified' }), true);
  assert.equal(isDealerVerified({ verificationStatus: 'pending' }), false);
  assert.equal(isDealerVerified({ verificationStatus: 'not_submitted' }), false);
  assert.equal(isDealerVerified(undefined), false);

  const pending = getDealerPostingReadiness({
    ...baseDealer,
    verificationStatus: 'pending',
  });
  assert.equal(pending.canPostCars, false);
  assert.equal(pending.isVerified, false);

  const needsChanges = getDealerPostingReadiness({
    ...baseDealer,
    verificationStatus: 'needs_changes',
    verificationNote: 'Upload clear GST certificate',
  });
  assert.equal(needsChanges.canPostCars, false);
  assert.match(needsChanges.detail, /Upload clear GST certificate/);

  const rejected = getDealerPostingReadiness({
    ...baseDealer,
    verificationStatus: 'rejected',
    verificationNote: 'GSTIN does not match showroom registration',
  });
  assert.equal(rejected.canPostCars, false);
  assert.equal(rejected.isVerified, false);
  assert.equal(rejected.verificationStatus, 'rejected');
  assert.match(rejected.detail, /GSTIN does not match showroom registration/);

  const verifiedReady = getDealerPostingReadiness({
    ...baseDealer,
    verificationStatus: 'verified',
  });
  assert.equal(verifiedReady.canPostCars, true);
  assert.equal(verifiedReady.isVerified, true);
});

test('car location toggle validates custom area/address/map URL on publish and API payload', () => {
  const basePayload = {
    regNumber: 'MH12AB1234',
    make: 'Hyundai',
    model: 'Creta',
    year: 2022,
    fuel: 'Petrol',
    transmission: 'Automatic',
    kmDriven: 25000,
    ownerCount: 1,
    priceInr: 1250000,
    status: 'active',
    photos: [
      {
        url: '/api/photos/11111111-1111-1111-1111-111111111111',
        kind: 'front',
        position: 0,
      },
    ],
  };

  const sameResult = parseCarMutationPayload({
    ...basePayload,
    locationSameAsDealer: true,
    locationArea: 'Baner',
    locationAddress: 'Should be cleared',
  });
  assert.equal(sameResult.ok, true);
  if (sameResult.ok) {
    assert.equal(sameResult.data.locationSameAsDealer, true);
    assert.equal(sameResult.data.locationArea, null);
    assert.equal(sameResult.data.locationAddress, null);
  }

  const missingCustom = parseCarMutationPayload({
    ...basePayload,
    locationSameAsDealer: false,
    locationArea: 'Baner',
    locationAddress: '',
  });
  assert.equal(missingCustom.ok, false);

  const badMapUrl = parseCarMutationPayload({
    ...basePayload,
    locationSameAsDealer: false,
    locationArea: 'Baner',
    locationAddress: 'Near Balewadi High Street, Baner',
    locationMapUrl: 'https://evil.example.com/map',
  });
  assert.equal(badMapUrl.ok, false);

  const validCustom = parseCarMutationPayload({
    ...basePayload,
    locationSameAsDealer: false,
    locationArea: 'Baner',
    locationAddress: 'Near Balewadi High Street, Baner',
    locationMapUrl: 'https://maps.google.com/?q=18.559,73.786',
  });
  assert.equal(validCustom.ok, true);

  const blockers = getPublishBlockers({
    regNumber: 'MH12AB1234',
    make: 'Hyundai',
    model: 'Creta',
    year: 2022,
    fuel: 'Petrol',
    transmission: 'Automatic',
    kmDriven: 25000,
    priceInr: 1250000,
    photosCount: 1,
    locationSameAsDealer: false,
    locationArea: '',
    locationAddress: 'abc',
  });
  assert.ok(blockers.includes('Car location area'));
  assert.ok(blockers.includes('Car location address'));
});
