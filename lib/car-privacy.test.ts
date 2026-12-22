import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPublicRegistrationLabel,
  isValidOpaqueCarSlug,
  isValidPublicCarId,
  maskRegistrationNumber,
  parseCarUrlIdentifier,
  resolveCarPublicPathSegment,
  resolveCarUrlTransition,
  resolveImmutableCarPublicSlug,
  resolveInitialCarPublicSlug,
} from './registration';
import { generateOpaqueCarSlug, generatePublicCarId } from './car-slug';
import { buildBuyerWhatsappMessage } from './share';
import { parseCarMutationPayload } from './car-validation';
import { addFavoriteCar, isCarFavorited, parseFavoritesJson } from './favorites';

test('maskRegistrationNumber masks standard and BH-series Indian RC plates cleanly', () => {
  assert.equal(maskRegistrationNumber('MH12AB1234'), 'MH 12 •• ••••');
  assert.equal(maskRegistrationNumber('mh 04 ef 0363'), 'MH 04 •• ••••');
  assert.equal(maskRegistrationNumber('22BH1234AA'), '22 BH •••• ••');
  assert.equal(maskRegistrationNumber('invalid-plate'), 'RC hidden');
});

test('formatPublicRegistrationLabel reveals or masks based on showRegNumber', () => {
  assert.equal(
    formatPublicRegistrationLabel('MH12AB1234', true),
    'MH 12 AB 1234'
  );
  assert.equal(
    formatPublicRegistrationLabel('MH12AB1234', false),
    'MH 12 •• ••••'
  );
  assert.equal(formatPublicRegistrationLabel(null, false), 'RC hidden');
});

test('parseCarUrlIdentifier accepts both Indian plates and opaque car slugs', () => {
  assert.deepEqual(parseCarUrlIdentifier('mh12ab1234'), {
    normalized: 'MH12AB1234',
    valid: true,
    kind: 'reg',
  });
  assert.deepEqual(parseCarUrlIdentifier('CAR-7K3M9P2X'), {
    normalized: 'car-7k3m9p2x',
    valid: true,
    kind: 'opaque',
  });
  assert.deepEqual(parseCarUrlIdentifier('cars'), {
    normalized: '',
    valid: false,
    kind: null,
  });
  assert.deepEqual(parseCarUrlIdentifier('car-12'), {
    normalized: '',
    valid: false,
    kind: null,
  });
});

test('generateOpaqueCarSlug produces valid opaque URL slugs', () => {
  const slugA = generateOpaqueCarSlug();
  const slugB = generateOpaqueCarSlug();
  assert.equal(isValidOpaqueCarSlug(slugA), true);
  assert.equal(isValidOpaqueCarSlug(slugB), true);
  assert.match(slugA, /^car-[a-z0-9]{8}$/);
  assert.notEqual(slugA, slugB);
});

test('resolveInitialCarPublicSlug uses RC plate when disclosed and opaque slug when private', () => {
  assert.equal(
    resolveInitialCarPublicSlug({
      regNumber: 'mh 12 ab 1234',
      showRegNumber: true,
      opaqueSlug: 'car-7k3m9p2x',
    }),
    'MH12AB1234'
  );

  assert.equal(
    resolveInitialCarPublicSlug({
      regNumber: 'MH12AB1234',
      showRegNumber: false,
      opaqueSlug: 'car-7k3m9p2x',
    }),
    'car-7k3m9p2x'
  );
});

test('resolveImmutableCarPublicSlug locks URL even when dealer later toggles showRegNumber', () => {
  // Created private -> later toggled to show RC: URL stays opaque!
  assert.equal(
    resolveImmutableCarPublicSlug({
      existingPublicSlug: 'car-7k3m9p2x',
      regNumber: 'MH12AB1234',
      showRegNumber: true,
      fallbackOpaqueSlug: 'car-zzzzzzzz',
    }),
    'car-7k3m9p2x'
  );

  // Created public -> later toggled to hide RC: URL stays original!
  assert.equal(
    resolveImmutableCarPublicSlug({
      existingPublicSlug: 'MH12AB1234',
      regNumber: 'MH12AB1234',
      showRegNumber: false,
      fallbackOpaqueSlug: 'car-zzzzzzzz',
    }),
    'MH12AB1234'
  );

  // Legacy null fallback uses current preference
  assert.equal(
    resolveImmutableCarPublicSlug({
      existingPublicSlug: null,
      regNumber: 'MH12AB1234',
      showRegNumber: false,
      fallbackOpaqueSlug: 'car-fallback1',
    }),
    'car-fallback1'
  );
});

test('buildBuyerWhatsappMessage omits RC plate when hidden', () => {
  const shownMsg = buildBuyerWhatsappMessage({
    year: 2022,
    make: 'Honda',
    model: 'City',
    regNumber: 'MH12AB1234',
    carUrl: 'https://punegaadi.in/MH12AB1234',
  });
  assert.match(shownMsg, /MH12AB1234/);

  const hiddenMsg = buildBuyerWhatsappMessage({
    year: 2022,
    make: 'Honda',
    model: 'City',
    regNumber: null,
    carUrl: 'https://punegaadi.in/car-7k3m9p2x',
  });
  assert.doesNotMatch(hiddenMsg, /MH12AB1234/i);
  assert.doesNotMatch(hiddenMsg, /\(\)/);
  assert.match(hiddenMsg, /2022 Honda City/);
  assert.match(hiddenMsg, /car-7k3m9p2x/);
});

test('parseCarMutationPayload defaults showRegNumber to true and preserves explicit false', () => {
  const basePayload = {
    regNumber: 'MH12CD5678',
    make: 'Hyundai',
    model: 'Creta',
    bodyType: 'suv',
    year: 2022,
    fuel: 'Petrol',
    transmission: 'Automatic',
    kmDriven: 18000,
    ownerCount: 1,
    priceInr: 1450000,
    status: 'draft',
    visibility: 'public',
    photos: [],
  };

  const defaultParsed = parseCarMutationPayload(basePayload, 'dealer');
  assert.equal(defaultParsed.ok, true);
  if (defaultParsed.ok) {
    assert.equal(defaultParsed.data.showRegNumber, true);
  }

  const hiddenParsed = parseCarMutationPayload(
    { ...basePayload, showRegNumber: false },
    'dealer'
  );
  assert.equal(hiddenParsed.ok, true);
  if (hiddenParsed.ok) {
    assert.equal(hiddenParsed.data.showRegNumber, false);
  }
});

test('favorites support opaque car slugs without leaking hidden RC numbers', () => {
  const saved = addFavoriteCar([], {
    regNumber: 'car-7k3m9p2x',
    publicSlug: 'car-7k3m9p2x',
    make: 'Tata',
    model: 'Nexon',
    variant: 'XZ+',
    bodyType: 'suv',
    year: 2023,
    fuel: 'Petrol',
    kmDriven: 12000,
    ownerCount: 1,
    priceInr: 1050000,
    color: 'White',
    dealerName: 'Pune Motors',
    area: 'Baner',
  });

  assert.equal(saved.length, 1);
  assert.equal(saved[0].regNumber, 'car-7k3m9p2x');
  assert.equal(isCarFavorited(saved, 'CAR-7K3M9P2X'), true);

  const restored = parseFavoritesJson(JSON.stringify(saved));
  assert.equal(restored.length, 1);
  assert.equal(restored[0].regNumber, 'car-7k3m9p2x');
});

test('public car ID and c/{id} path parsing and Shown <-> Hidden transitions work accurately', () => {
  const id1 = generatePublicCarId();
  const id2 = generatePublicCarId();
  assert.equal(isValidPublicCarId(id1), true);
  assert.equal(isValidPublicCarId(id2), true);
  assert.match(id1, /^[a-z0-9]{8}$/);
  assert.notEqual(id1, id2);

  assert.deepEqual(parseCarUrlIdentifier('c/k7m2p9x4'), {
    normalized: 'c/k7m2p9x4',
    valid: true,
    kind: 'opaque',
  });
  assert.deepEqual(parseCarUrlIdentifier('K7M2P9X4'), {
    normalized: 'c/k7m2p9x4',
    valid: true,
    kind: 'opaque',
  });

  // Shown -> Hidden creates fresh publicId and switches URL to c/{id}
  const hiddenTransition = resolveCarUrlTransition({
    previousPlateVisibility: 'shown',
    previousPublicId: null,
    nextPlateVisibility: 'hidden',
    regNumber: 'MH14FW8044',
    generateNewPublicId: () => 'ab12cd34',
  });
  assert.deepEqual(hiddenTransition, {
    plateVisibility: 'hidden',
    showRegNumber: false,
    publicId: 'ab12cd34',
    publicSlug: 'c/ab12cd34',
  });

  // Hidden -> Shown retains previous publicId for 301 redirect while URL becomes /{REG}
  const shownTransition = resolveCarUrlTransition({
    previousPlateVisibility: 'hidden',
    previousPublicId: 'ab12cd34',
    nextPlateVisibility: 'shown',
    regNumber: 'MH14FW8044',
    generateNewPublicId: () => 'zz99zz99',
  });
  assert.deepEqual(shownTransition, {
    plateVisibility: 'shown',
    showRegNumber: true,
    publicId: 'ab12cd34',
    publicSlug: 'MH14FW8044',
  });

  // Shown -> Hidden again generates a NEW publicId
  const reHiddenTransition = resolveCarUrlTransition({
    previousPlateVisibility: 'shown',
    previousPublicId: 'ab12cd34',
    nextPlateVisibility: 'hidden',
    regNumber: 'MH14FW8044',
    generateNewPublicId: () => 'xy78zw56',
  });
  assert.deepEqual(reHiddenTransition, {
    plateVisibility: 'hidden',
    showRegNumber: false,
    publicId: 'xy78zw56',
    publicSlug: 'c/xy78zw56',
  });

  assert.equal(
    resolveCarPublicPathSegment({
      regNumber: 'MH14FW8044',
      plateVisibility: 'hidden',
      publicId: 'xy78zw56',
      publicSlug: 'c/xy78zw56',
    }),
    'c/xy78zw56'
  );
  assert.equal(
    resolveCarPublicPathSegment({
      regNumber: 'MH14FW8044',
      plateVisibility: 'shown',
      publicId: 'xy78zw56',
      publicSlug: 'MH14FW8044',
    }),
    'MH14FW8044'
  );
});

