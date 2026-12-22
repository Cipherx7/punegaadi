import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterDealerCars,
  formatInventoryUpdatedLabel,
  getDraftNextHint,
  type DealerCarListItem,
} from './dealer-utils';

const SAMPLE_CARS: DealerCarListItem[] = [
  {
    id: '1',
    regNumber: 'MH12AB1234',
    publicSlug: 'MH12AB1234',
    showRegNumber: true,
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX 1.5 Petrol',
    year: 2021,
    kmDriven: 45145,
    fuel: 'Petrol',
    transmission: 'Manual',
    ownerCount: 1,
    photoCount: 3,
    priceInr: 651000,
    status: 'active',
    visibility: 'public',
    updatedAt: '2026-12-15T10:00:00.000Z',
    thumbnailUrl: null,
    views7d: 7,
    waTaps7d: 1,
  },
  {
    id: '2',
    regNumber: 'MH14FW8044',
    publicSlug: 'MH14FW8044',
    showRegNumber: true,
    make: 'Mercedes Benz',
    model: 'GLE',
    variant: '250 D 4MATIC',
    year: 2016,
    kmDriven: 35556,
    fuel: 'Diesel',
    transmission: 'Automatic',
    ownerCount: 2,
    photoCount: 2,
    priceInr: 545000,
    status: 'active',
    visibility: 'link_only',
    updatedAt: '2026-12-16T10:00:00.000Z',
    thumbnailUrl: null,
    views7d: 25,
    waTaps7d: 3,
  },
  {
    id: '3',
    regNumber: 'MH15FT9000',
    publicSlug: 'c/vqvq4t5x',
    showRegNumber: false,
    make: 'Tata',
    model: 'Nexon',
    variant: 'XZ+',
    year: 2023,
    kmDriven: 12000,
    fuel: 'Petrol',
    transmission: 'Manual',
    ownerCount: 1,
    photoCount: 0,
    priceInr: 950000,
    status: 'draft',
    visibility: 'public',
    updatedAt: '2026-12-17T02:00:00.000Z',
    thumbnailUrl: null,
    views7d: 0,
    waTaps7d: 0,
  },
];

test('filterDealerCars supports make/model/variant search, visibility, RC plate filter, and sorting', () => {
  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, { status: 'all', searchReg: 'creta' }).map(
      (c) => c.id
    ),
    ['1']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, { status: 'all', searchReg: '4matic' }).map(
      (c) => c.id
    ),
    ['2']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, {
      status: 'all',
      searchReg: '',
      visibility: 'link_only',
    }).map((c) => c.id),
    ['2']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, {
      status: 'all',
      searchReg: '',
      plate: 'hidden',
    }).map((c) => c.id),
    ['3']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, {
      status: 'all',
      searchReg: '',
      sort: 'price_asc',
    }).map((c) => c.id),
    ['2', '1', '3']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, {
      status: 'all',
      searchReg: '',
      sort: 'price_desc',
    }).map((c) => c.id),
    ['3', '1', '2']
  );

  assert.deepEqual(
    filterDealerCars(SAMPLE_CARS, {
      status: 'all',
      searchReg: '',
      sort: 'views_desc',
    }).map((c) => c.id),
    ['2', '1', '3']
  );
});

test('getDraftNextHint highlights first missing publish blocker', () => {
  assert.equal(
    getDraftNextHint({
      photoCount: 0,
      priceInr: 600000,
      kmDriven: 20000,
      make: 'Maruti Suzuki',
      model: 'Swift',
    }),
    'Add photos'
  );
  assert.equal(
    getDraftNextHint({
      photoCount: 2,
      priceInr: 0,
      kmDriven: 20000,
      make: 'Maruti Suzuki',
      model: 'Swift',
    }),
    'Set price'
  );
  assert.equal(
    getDraftNextHint({
      photoCount: 2,
      priceInr: 600000,
      kmDriven: 20000,
      make: 'Maruti Suzuki',
      model: 'Swift',
      fuel: 'Petrol',
      transmission: 'Manual',
    }),
    'Ready to publish'
  );
});

test('formatInventoryUpdatedLabel formats human-readable relative dates', () => {
  const now = new Date('2026-12-17T10:00:00.000Z');
  assert.equal(
    formatInventoryUpdatedLabel('2026-12-17T10:00:00.000Z', now),
    'Just now'
  );
  assert.equal(
    formatInventoryUpdatedLabel('2026-12-15T10:00:00.000Z', now),
    '2 days ago'
  );
  assert.equal(
    formatInventoryUpdatedLabel('2026-12-16T09:00:00.000Z', now),
    '1 day ago'
  );
});
