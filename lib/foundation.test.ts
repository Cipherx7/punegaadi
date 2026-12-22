import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRegistrationDisplay,
  isValidIndianRegistrationNumber,
  normalizeRegistrationNumber,
  parseRegistrationNumber,
} from './registration';
import { formatPortfolioInr, formatPriceInr } from './currency';
import { getDictionary, SUPPORTED_LOCALES } from './i18n';
import {
  computeDealerInventoryPortfolio,
  filterDealerCars,
  isSafeLogoUrl,
  isSafeMapUrl,
  isValidSlug,
  normalizeEmail,
  normalizeIndianPhone,
  normalizeIndianPincode,
  slugifyDealerName,
  validateLegalRegNumber,
  type DealerCarListItem,
} from './dealer-utils';
import {
  canMutateDealerResource,
  canReadCar,
  canReadDealerAnalytics,
} from '../src/db/policies';
import {
  Cars24VehicleProvider,
  getVehicleProvider,
  parseCars24VehiclePayload,
  RealVehicleProvider,
  sanitizeVehicleProviderPayload,
} from './vehicle-provider';
import {
  getPublishBlockers,
  parseCarMutationPayload,
  reorderPhotos,
} from './car-validation';
import {
  buildBuyerWhatsappMessage,
  buildBuyerWhatsappUrl,
  buildCarOgMeta,
  buildDealerShareMessage,
  buildDealerShareWhatsappUrl,
} from './share';
import { buildOtpWebhookPayload, parseSafeWebhookUrl } from './sms-webhook';
import { DEFAULT_SILHOUETTE_TINT, resolveCarColorTint } from './car-color';
import {
  buildBrowseHref,
  countActiveBrowseFilters,
  parseBrowseFilters,
} from './browse-filters';
import {
  buildDealerCatalogueShareMessage,
  buildDealerCatalogueWhatsappUrl,
  buildDealerLotOgTitle,
  computeCollageTileLayout,
  filterAndSortDealerLotCars,
  parseDealerLotFilters,
} from './dealer-lot';
import { createRateLimiter } from './rate-limit';
import { getStaticSiteOrigin } from './site-url';
import {
  appendWhatsappSourceParam,
  computeCarHintBadges,
  computeEnquiryRate,
  computePeriodChange,
  computeStockGaps,
  computeTopDealerScore,
  detectEventSource,
  isLikelyBotUserAgent,
  rankMostViewedCars,
  rankTopDealers,
  resolvePriceBand,
  stripWhatsappSourceParam,
} from './analytics';
import {
  createBuyerSessionToken,
  parseBuyerSessionToken,
} from './buyer-session';
import {
  createSessionToken,
  hashChallengeSecret,
  parseSessionToken,
  verifyOtpChallengeCode,
} from './session';
import {
  addFavoriteCar,
  formatBuyerPhoneDisplay,
  getBuyerInitials,
  getFavoritesStorageKey,
  isCarFavorited,
  parseFavoritesJson,
  removeFavoriteCar,
  toggleFavoriteCar,
} from './favorites';
import {
  CAR_BRANDS,
  CAR_COLOR_OPTIONS,
  filterCarBrands,
  findBrandByName,
  getManufacturingYears,
  getModelsForBrandAndYear,
  getVariantsForModel,
} from './car-catalog';
import {
  getNextPuneTheme,
  parsePuneTheme,
  PUNE_THEME_META,
  THEME_STORAGE_KEY,
} from './theme';

test('registration normalisation strips spaces and hyphens and uppercases', () => {
  assert.equal(normalizeRegistrationNumber('mh-12 ab 1234'), 'MH12AB1234');
  assert.equal(normalizeRegistrationNumber('  22 bh - 1234 aa  '), '22BH1234AA');
});

test('registration validation accepts standard Indian and BH-series plates', () => {
  assert.equal(isValidIndianRegistrationNumber('MH12AB1234'), true);
  assert.equal(isValidIndianRegistrationNumber('mh 14 c 9999'), true);
  assert.equal(isValidIndianRegistrationNumber('DL1C1234'), true);
  assert.equal(isValidIndianRegistrationNumber('22BH1234AA'), true);
  assert.equal(isValidIndianRegistrationNumber('24-bh-0001-a'), true);

  assert.equal(parseRegistrationNumber('MH12AB1234').format, 'standard');
  assert.equal(parseRegistrationNumber('22BH1234AA').format, 'bh');

  assert.equal(formatRegistrationDisplay('mh12ab1234'), 'MH 12 AB 1234');
  assert.equal(formatRegistrationDisplay('22bh1234aa'), '22 BH 1234 AA');
});

test('registration validation rejects malformed plates', () => {
  assert.equal(isValidIndianRegistrationNumber(''), false);
  assert.equal(isValidIndianRegistrationNumber('MH12AB123'), false);
  assert.equal(isValidIndianRegistrationNumber('1234567890'), false);
  assert.equal(isValidIndianRegistrationNumber('MH12ABCD1234'), false);
  assert.equal(isValidIndianRegistrationNumber('22XY1234AA'), false);
});

test('INR Lakh formatting matches Indian convention', () => {
  assert.equal(formatPriceInr(1_850_000), '₹18.50 Lakh');
  assert.equal(formatPriceInr(450_000), '₹4.50 Lakh');
  assert.equal(formatPriceInr(10_000_000), '₹100.00 Lakh');
  assert.equal(formatPriceInr(85_000), '₹85,000');
  assert.equal(formatPriceInr(-10), '₹0');
});

test('dealer onboarding helpers validate slugs, phones, emails, and safe logos', () => {
  assert.equal(slugifyDealerName('Sahyadri Motors Pune!'), 'sahyadri-motors-pune');
  assert.equal(isValidSlug('sahyadri-motors'), true);
  assert.equal(isValidSlug('a'), false);
  assert.equal(isValidSlug('Bad_Slug'), false);

  assert.equal(normalizeIndianPhone('98220 12345'), '+919822012345');
  assert.equal(normalizeIndianPhone('+91-98220-12345'), '+919822012345');
  assert.equal(normalizeIndianPhone('09822012345'), '+919822012345');
  assert.equal(normalizeIndianPhone('1234567890'), null);

  assert.equal(normalizeEmail(' Dealer@Example.IN '), 'dealer@example.in');
  assert.equal(normalizeEmail('not-an-email'), null);

  assert.equal(isSafeLogoUrl('data:image/png;base64,AAAA'), true);
  assert.equal(isSafeLogoUrl('https://cdn.example.com/logo.png'), true);
  assert.equal(isSafeLogoUrl('javascript:alert(1)'), false);
  assert.equal(isSafeLogoUrl('data:image/svg+xml;base64,AAAA'), false);
});

test('row-level access policies enforce public, link_only, and dealer ownership rules', () => {
  const activePublic = {
    dealerId: 'dealer-1',
    status: 'active' as const,
    visibility: 'public' as const,
  };
  const activeLinkOnly = {
    dealerId: 'dealer-1',
    status: 'active' as const,
    visibility: 'link_only' as const,
  };
  const draftCar = {
    dealerId: 'dealer-1',
    status: 'draft' as const,
    visibility: 'public' as const,
  };

  assert.equal(canReadCar(activePublic, { mode: 'browse' }), true);
  assert.equal(canReadCar(activePublic, { mode: 'direct_link' }), true);

  assert.equal(canReadCar(activeLinkOnly, { mode: 'browse' }), false);
  assert.equal(canReadCar(activeLinkOnly, { mode: 'direct_link' }), true);

  assert.equal(canReadCar(draftCar, { mode: 'browse' }), false);
  assert.equal(canReadCar(draftCar, { mode: 'direct_link' }), false);
  assert.equal(
    canReadCar(draftCar, { mode: 'direct_link', viewerDealerId: 'dealer-1' }),
    true
  );
  assert.equal(
    canReadCar(draftCar, { mode: 'direct_link', viewerDealerId: 'dealer-2' }),
    false
  );

  assert.equal(canMutateDealerResource('dealer-1', 'dealer-1'), true);
  assert.equal(canMutateDealerResource('dealer-1', 'dealer-2'), false);
  assert.equal(canMutateDealerResource('dealer-1', null), false);
});

test('dealer car filter normalises registration search and applies status tabs', () => {
  const cars: DealerCarListItem[] = [
    {
      id: '1',
      regNumber: 'MH12AB1234',
      publicSlug: 'MH12AB1234',
      showRegNumber: true,
      make: 'Hyundai',
      model: 'Creta',
      variant: 'SX',
      year: 2021,
      kmDriven: 32000,
      priceInr: 1_280_000,
      status: 'active',
      visibility: 'public',
      updatedAt: '2026-11-27T10:00:00.000Z',
      thumbnailUrl: null,
    },
    {
      id: '2',
      regNumber: '22BH9988AA',
      publicSlug: 'car-9988aabb',
      showRegNumber: false,
      make: 'Tata',
      model: 'Nexon',
      variant: null,
      year: 2023,
      kmDriven: 14500,
      priceInr: 1_050_000,
      status: 'sold',
      visibility: 'link_only',
      updatedAt: '2026-11-26T10:00:00.000Z',
      thumbnailUrl: null,
    },
  ];

  assert.equal(
    filterDealerCars(cars, { status: 'all', searchReg: 'mh-12 ab' }).length,
    1
  );
  assert.equal(
    filterDealerCars(cars, { status: 'sold', searchReg: '' })[0]?.id,
    '2'
  );
  assert.equal(
    filterDealerCars(cars, { status: 'draft', searchReg: '' }).length,
    0
  );
});

test('i18n structure supports English now with Hindi and Marathi slots ready', () => {
  assert.deepEqual([...SUPPORTED_LOCALES], ['en', 'hi', 'mr']);
  assert.equal(getDictionary('en').brandName, 'PuneGaadi');
  assert.equal(getDictionary('mr').brandName, 'PuneGaadi');
});

test('vehicle provider adapter strips owner PII and handles mock/real lookups', async () => {
  const sanitized = sanitizeVehicleProviderPayload({
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX',
    body_type: 'suv',
    fuel: 'Petrol',
    year: 2021,
    owner_count: 1,
    insurance_valid_till: '2027-06-18',
    fitness_valid_till: '2036-06-17',
    color: 'White',
    owner_name: 'Rahul Patil',
    owner_address: 'Baner, Pune',
    owner_phone: '+919822012345',
  });

  assert.ok(sanitized);
  assert.equal(sanitized.make, 'Hyundai');
  assert.equal('owner_name' in sanitized, false);
  assert.equal('owner_address' in sanitized, false);
  assert.equal('owner_phone' in sanitized, false);

  // Default provider is Cars24VehicleProvider (no mock data fallback)
  assert.equal(getVehicleProvider() instanceof Cars24VehicleProvider, true);

  // Unconfigured Cars24 & Real providers report unconfigured without inventing mock data
  const unconfiguredCars24 = new Cars24VehicleProvider(
    'https://vehicle.cars24.team/v1/2025-09/vehicle-number',
    ''
  );
  const cars24Res = await unconfiguredCars24.lookup('MH12ZZ9999');
  assert.equal(cars24Res.status, 'unconfigured');
  assert.equal(await unconfiguredCars24.getVehicleDetails('MH12ZZ9999'), null);

  const real = new RealVehicleProvider('', '');
  assert.equal((await real.lookup('MH12AB1234')).status, 'unconfigured');
  assert.equal(await real.getVehicleDetails('MH12AB1234'), null);
});

test('publish blockers require cover photo, positive price, and core vehicle details', () => {
  const incomplete = getPublishBlockers({
    regNumber: 'MH12AB1234',
    make: 'Hyundai',
    model: 'Creta',
    year: 2021,
    fuel: 'Petrol',
    transmission: '',
    kmDriven: 32000,
    priceInr: 0,
    photosCount: 0,
  });
  assert.equal(incomplete.includes('Transmission'), true);
  assert.equal(incomplete.includes('Price in rupees'), true);
  assert.equal(incomplete.includes('At least 1 cover photo'), true);

  const ready = getPublishBlockers({
    regNumber: 'MH12AB1234',
    make: 'Hyundai',
    model: 'Creta',
    year: 2021,
    fuel: 'Petrol',
    transmission: 'Manual',
    kmDriven: 32000,
    priceInr: 1_280_000,
    photosCount: 1,
  });
  assert.deepEqual(ready, []);
});

test('car mutation payload strips reasonForSelling for dealers and reorders photos cleanly', () => {
  const dealerDraft = parseCarMutationPayload(
    {
      regNumber: 'mh 12 ab 1234',
      make: 'Hyundai',
      model: 'Creta',
      year: 2021,
      fuel: 'Petrol',
      transmission: 'Manual',
      kmDriven: 34000,
      priceInr: 0,
      reasonForSelling: 'Should be stripped for dealers',
      status: 'draft',
      photos: [],
    },
    'dealer'
  );
  assert.equal(dealerDraft.ok, true);
  if (dealerDraft.ok) {
    assert.equal(dealerDraft.data.regNumber, 'MH12AB1234');
    assert.equal(dealerDraft.data.reasonForSelling, null);
  }

  // Even if legacy 'individual' is passed, dealer-only policy strips reasonForSelling
  const legacyAttempt = parseCarMutationPayload(
    {
      regNumber: 'MH14XY5678',
      make: 'Tata',
      model: 'Nexon',
      year: 2022,
      fuel: 'Petrol',
      transmission: 'Manual',
      kmDriven: 18000,
      priceInr: 0,
      reasonForSelling: 'Upgrading car',
      status: 'draft',
      photos: [],
    },
    'individual'
  );
  assert.equal(legacyAttempt.ok, true);
  if (legacyAttempt.ok) {
    assert.equal(legacyAttempt.data.reasonForSelling, null);
  }

  const reordered = reorderPhotos(['front', 'rear', 'interior'], 2, 0);
  assert.deepEqual(reordered, ['interior', 'front', 'rear']);
});

test('WhatsApp share messages and OG metadata match exact required formats', () => {
  const buyerMsg = buildBuyerWhatsappMessage({
    year: 2021,
    make: 'Hyundai',
    model: 'Creta',
    regNumber: 'mh-12 ab 1234',
    carUrl: 'https://punegaadi.in/MH12AB1234',
  });
  assert.equal(
    buyerMsg,
    'Hi, I am interested in the 2021 Hyundai Creta, MH12AB1234. https://punegaadi.in/MH12AB1234'
  );

  const buyerUrl = buildBuyerWhatsappUrl({
    whatsappNumber: '+91 98220 12345',
    year: 2021,
    make: 'Hyundai',
    model: 'Creta',
    regNumber: 'MH12AB1234',
    carUrl: 'https://punegaadi.in/MH12AB1234',
  });
  assert.equal(buyerUrl.startsWith('https://wa.me/919822012345?text='), true);

  const dealerMsg = buildDealerShareMessage({
    year: 2021,
    make: 'Hyundai',
    model: 'Creta',
    priceInr: 1_280_000,
    kmDriven: 34500,
    carUrl: 'https://punegaadi.in/MH12AB1234',
  });
  assert.equal(
    dealerMsg,
    '2021 Hyundai Creta · ₹12.80 Lakh · 34,500 km. https://punegaadi.in/MH12AB1234'
  );
  assert.equal(
    buildDealerShareWhatsappUrl({
      year: 2021,
      make: 'Hyundai',
      model: 'Creta',
      priceInr: 1_280_000,
      kmDriven: 34500,
      carUrl: 'https://punegaadi.in/MH12AB1234',
    }).startsWith('https://wa.me/?text='),
    true
  );

  const og = buildCarOgMeta({
    year: 2021,
    make: 'Hyundai',
    model: 'Creta',
    priceInr: 1_280_000,
    kmDriven: 34500,
    fuel: 'Petrol',
    ownerCount: 1,
    area: 'Baner',
  });
  assert.equal(og.title, '2021 Hyundai Creta · ₹12.80 Lakh');
  assert.equal(og.description, '34,500 km · Petrol · 1st owner · Baner, Pune');
});

test('SMS webhook helper builds payload and blocks cloud metadata SSRF hosts', () => {
  assert.equal(parseSafeWebhookUrl('http://169.254.169.254/latest'), null);
  assert.equal(parseSafeWebhookUrl('http://metadata.google.internal/v1'), null);
  assert.equal(parseSafeWebhookUrl('ftp://sms.example.com'), null);
  assert.ok(parseSafeWebhookUrl('https://hooks.example.com/sms'));

  const payload = buildOtpWebhookPayload({
    phone: '+919822012345',
    otp: '482910',
    challengeId: 'ch-1',
  });
  assert.equal(payload.phone, '+919822012345');
  assert.equal(payload.phone_national, '9822012345');
  assert.equal(payload.otp, '482910');
  assert.equal(payload.event, 'dealer.otp');
});

test('car colour tinting and browse URL filter parsing work accurately', () => {
  assert.equal(resolveCarColorTint('Polar White'), '#F1F5F9');
  assert.equal(resolveCarColorTint('Radiant Red'), '#B91C1C');
  assert.equal(resolveCarColorTint(null), DEFAULT_SILHOUETTE_TINT);

  const parsed = parseBrowseFilters({
    budget: '6-10',
    body: 'SUV',
    owners: '1',
    make: 'Hyundai',
    model: 'Creta',
    sort: 'price_asc',
  });
  assert.equal(parsed.minPrice, 600_000);
  assert.equal(parsed.maxPrice, 1_000_000);
  assert.equal(parsed.body, 'suv');
  assert.equal(parsed.owners, '1');
  assert.equal(parsed.sort, 'price_asc');
  assert.equal(countActiveBrowseFilters(parsed), 5);

  const href = buildBrowseHref(parsed);
  assert.equal(
    href,
    '/cars?budget=6-10&body=suv&make=Hyundai&model=Creta&owners=1&sort=price_asc'
  );
});

test('dealer lot OG title, WhatsApp catalogue share, filtering/sorting, and collage tiles work cleanly', () => {
  assert.equal(
    buildDealerLotOgTitle('Sahyadri Motors', 12, 'Baner'),
    'Sahyadri Motors · 12 cars in Baner'
  );
  assert.equal(
    buildDealerLotOgTitle('Rohan Kulkarni', 1, 'Kothrud'),
    'Rohan Kulkarni · 1 car in Kothrud'
  );

  const shareMsg = buildDealerCatalogueShareMessage({
    dealerName: 'Sahyadri Motors',
    area: 'Baner',
    carCount: 4,
    lotUrl: 'https://punegaadi.in/d/sahyadri-motors',
  });
  assert.equal(
    shareMsg,
    'Sahyadri Motors · 4 cars in Baner, Pune. https://punegaadi.in/d/sahyadri-motors'
  );
  assert.equal(
    buildDealerCatalogueWhatsappUrl({
      dealerName: 'Sahyadri Motors',
      area: 'Baner',
      carCount: 4,
      lotUrl: 'https://punegaadi.in/d/sahyadri-motors',
    }).startsWith('https://wa.me/?text='),
    true
  );

  const sampleCars = [
    { id: 'a', bodyType: 'suv', priceInr: 1_380_000, kmDriven: 34500 },
    { id: 'b', bodyType: 'hatchback', priceInr: 480_000, kmDriven: 42000 },
    { id: 'c', bodyType: 'sedan', priceInr: 920_000, kmDriven: 18500 },
    { id: 'd', bodyType: 'suv', priceInr: 1_050_000, kmDriven: 25000 },
  ];

  const filters = parseDealerLotFilters({
    budget: '10-20',
    body: 'SUV',
    sort: 'price_asc',
  });
  const filtered = filterAndSortDealerLotCars(sampleCars, filters);
  assert.deepEqual(
    filtered.map((c) => c.id),
    ['d', 'a']
  );

  const kmSorted = filterAndSortDealerLotCars(
    sampleCars,
    parseDealerLotFilters({ sort: 'km_asc' })
  );
  assert.deepEqual(
    kmSorted.map((c) => c.id),
    ['c', 'd', 'a', 'b']
  );

  // Collage tile layout for 1..4 photos stays within 1200x630 bounds
  for (const n of [1, 2, 3, 4]) {
    const rects = computeCollageTileLayout(n);
    assert.equal(rects.length, n);
    for (const r of rects) {
      assert.equal(r.width > 0 && r.height > 0, true);
      assert.equal(r.left + r.width <= 1200, true);
      assert.equal(r.top + r.height <= 630, true);
    }
  }
});

test('sliding-window rate limiter enforces maxRequests and resets after windowMs', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 3 });
  const t0 = 1_700_000_000_000;

  assert.equal(limiter.check('ip:1', t0).allowed, true);
  assert.equal(limiter.check('ip:1', t0 + 1_000).allowed, true);
  const third = limiter.check('ip:1', t0 + 2_000);
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const fourth = limiter.check('ip:1', t0 + 3_000);
  assert.equal(fourth.allowed, false);
  assert.equal(fourth.retryAfterSeconds, 57);

  // Separate key is unaffected
  assert.equal(limiter.check('ip:2', t0 + 3_000).allowed, true);

  // Once window passes oldest timestamp, key is allowed again
  assert.equal(limiter.check('ip:1', t0 + 60_001).allowed, true);
});

test('getStaticSiteOrigin strips trailing slash and defaults safely', () => {
  const prevAppUrl = process.env.APP_URL;
  process.env.APP_URL = 'https://punegaadi.in/';
  assert.equal(getStaticSiteOrigin(), 'https://punegaadi.in');
  delete process.env.APP_URL;
  assert.equal(getStaticSiteOrigin(), 'http://localhost:3000');
  if (prevAppUrl !== undefined) {
    process.env.APP_URL = prevAppUrl;
  }
});

test('analytics price bands, bot filtering, source attribution, and ?s=w stripping work accurately', () => {
  assert.equal(resolvePriceBand(250_000), 'under-3');
  assert.equal(resolvePriceBand(300_000), '3-6');
  assert.equal(resolvePriceBand(599_999), '3-6');
  assert.equal(resolvePriceBand(600_000), '6-10');
  assert.equal(resolvePriceBand(1_450_000), '10-20');
  assert.equal(resolvePriceBand(2_500_000), '20-plus');

  // Crawlers / link previewers must be dropped
  assert.equal(isLikelyBotUserAgent('WhatsApp/2.23.20.0 A'), true);
  assert.equal(isLikelyBotUserAgent('facebookexternalhit/1.1'), true);
  assert.equal(isLikelyBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isLikelyBotUserAgent('curl/8.4.0'), true);
  assert.equal(isLikelyBotUserAgent(''), true);
  assert.equal(isLikelyBotUserAgent(null), true);

  // Real mobile/desktop browsers pass
  assert.equal(
    isLikelyBotUserAgent(
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'
    ),
    false
  );

  // Source attribution
  assert.equal(detectEventSource('?s=w', '', 'https://punegaadi.in'), 'wa');
  assert.equal(
    detectEventSource('', 'https://punegaadi.in/cars?body=suv', 'https://punegaadi.in'),
    'site'
  );
  assert.equal(
    detectEventSource('', 'https://punegaadi.in/', 'https://punegaadi.in'),
    'site'
  );
  assert.equal(
    detectEventSource('', 'https://google.com/', 'https://punegaadi.in'),
    'direct'
  );
  assert.equal(detectEventSource('', '', 'https://punegaadi.in'), 'direct');

  // URL tagging & stripping
  assert.equal(
    appendWhatsappSourceParam('https://punegaadi.in/MH12AB1234'),
    'https://punegaadi.in/MH12AB1234?s=w'
  );
  assert.equal(stripWhatsappSourceParam('/MH12AB1234?s=w'), '/MH12AB1234');
  assert.equal(
    stripWhatsappSourceParam('/MH12AB1234?s=w&foo=1'),
    '/MH12AB1234?foo=1'
  );
});

test('analytics rates, deltas, hint badges, stock gaps, and dealer analytics policy enforce rules', () => {
  assert.equal(computeEnquiryRate(3, 1, 20), 20);
  assert.equal(computeEnquiryRate(2, 0, 0), 0);

  assert.equal(computePeriodChange(15, 10).label, '+50%');
  assert.equal(computePeriodChange(5, 10).label, '-50%');
  assert.equal(computePeriodChange(4, 0).label, 'New');
  assert.equal(computePeriodChange(0, 0).label, '0%');

  const hints = computeCarHintBadges([
    { id: 'high-views-low-rate', views: 50, enquiryRate: 2 },
    { id: 'mid-views-good-rate', views: 25, enquiryRate: 16 },
    { id: 'low-views-high-rate', views: 10, enquiryRate: 30 },
    { id: 'unviewed', views: 0, enquiryRate: 0 },
  ]);
  assert.equal(
    hints.get('high-views-low-rate'),
    'Many views, few taps: check price and photos'
  );
  assert.equal(hints.get('mid-views-good-rate'), null);
  assert.equal(hints.get('low-views-high-rate'), null);
  assert.equal(hints.get('unviewed'), 'No views yet');

  // Stock gaps require >= 30 searches
  const tooFew = computeStockGaps(
    Array.from({ length: 29 }, () => ({
      bodyType: 'suv',
      make: null,
      model: null,
      budgetBand: '6-10',
    })),
    []
  );
  assert.equal(tooFew.ready, false);
  assert.equal(tooFew.gaps.length, 0);

  const enough = computeStockGaps(
    [
      ...Array.from({ length: 22 }, () => ({
        bodyType: 'suv',
        make: null,
        model: null,
        budgetBand: '6-10',
      })),
      ...Array.from({ length: 10 }, () => ({
        bodyType: 'hatchback',
        make: null,
        model: null,
        budgetBand: '3-6',
      })),
    ],
    [
      { bodyType: 'hatchback', make: 'Maruti', model: 'Swift', priceInr: 450_000 },
      { bodyType: 'hatchback', make: 'Hyundai', model: 'i20', priceInr: 520_000 },
    ]
  );
  assert.equal(enough.ready, true);
  assert.equal(enough.gaps.length, 1);
  assert.equal(enough.gaps[0]?.summary, 'SUV ₹6–10L: 22 searches, you have 0 cars');

  // Dealer analytics isolation policy
  assert.equal(canReadDealerAnalytics('dealer-a', 'dealer-a'), true);
  assert.equal(canReadDealerAnalytics('dealer-b', 'dealer-a'), false);
  assert.equal(canReadDealerAnalytics('dealer-a', null), false);
});

test('top dealer ranking formula balances total car views and active stock, and most viewed cars sort accurately', () => {
  // 0 active cars always scores 0 so active lots rank ahead
  assert.equal(computeTopDealerScore(250, 0), 0);
  assert.equal(computeTopDealerScore(0, 0), 0);

  // Same views: larger active inventory scores higher
  assert.equal(
    computeTopDealerScore(200, 10) > computeTopDealerScore(200, 2),
    true
  );

  // High views on active stock beat large unviewed stock
  assert.equal(
    computeTopDealerScore(400, 3) > computeTopDealerScore(0, 15),
    true
  );

  const rankedDealers = rankTopDealers([
    { id: 'd1', name: 'Zero Stock', totalViews: 300, activeCarCount: 0 },
    { id: 'd2', name: 'Big Quiet Lot', totalViews: 5, activeCarCount: 12 },
    { id: 'd3', name: 'Hot Lot', totalViews: 500, activeCarCount: 5 },
    { id: 'd4', name: 'Steady Lot', totalViews: 200, activeCarCount: 10 },
    { id: 'd5', name: 'Single Car', totalViews: 200, activeCarCount: 1 },
  ]);
  assert.deepEqual(
    rankedDealers.map((d) => d.id),
    ['d3', 'd4', 'd5', 'd2', 'd1']
  );

  // Cold start (all 0 views) ranks by active car count then name
  const coldStart = rankTopDealers([
    { id: 'b', name: 'Beta Motors', totalViews: 0, activeCarCount: 2 },
    { id: 'a', name: 'Alpha Motors', totalViews: 0, activeCarCount: 2 },
    { id: 'c', name: 'Gamma Motors', totalViews: 0, activeCarCount: 5 },
  ]);
  assert.deepEqual(
    coldStart.map((d) => d.id),
    ['c', 'a', 'b']
  );

  const rankedCars = rankMostViewedCars(
    [
      { id: 'c1', views: 0, createdAt: '2026-11-20T10:00:00.000Z' },
      { id: 'c2', views: 45, createdAt: '2026-11-18T10:00:00.000Z' },
      { id: 'c3', views: 0, createdAt: '2026-11-25T10:00:00.000Z' },
      { id: 'c4', views: 120, createdAt: '2026-11-15T10:00:00.000Z' },
    ],
    3
  );
  assert.deepEqual(
    rankedCars.map((c) => c.id),
    ['c4', 'c2', 'c3']
  );
});

test('dealer profile legal registration, pincode, and map URL validators enforce strict rules', () => {
  assert.equal(validateLegalRegNumber('gstin', '27abcde1234f1z5').valid, true);
  assert.equal(
    validateLegalRegNumber('gstin', '27abcde1234f1z5').normalized,
    '27ABCDE1234F1Z5'
  );
  assert.equal(validateLegalRegNumber('gstin', 'INVALID').valid, false);

  assert.equal(
    validateLegalRegNumber('cin', 'U50100MH2020PTC123456').valid,
    true
  );
  assert.equal(validateLegalRegNumber('cin', '12345').valid, false);

  assert.equal(
    validateLegalRegNumber('udyam', 'udyam-mh-26-0012345').valid,
    true
  );
  assert.equal(validateLegalRegNumber('llpin', 'AAA-1234').valid, true);
  assert.equal(validateLegalRegNumber('pan', 'ABCDE1234F').valid, true);
  assert.equal(
    validateLegalRegNumber('shop_act', 'MH-PUN-2024-8821').valid,
    true
  );

  assert.equal(normalizeIndianPincode('411 045'), '411045');
  assert.equal(normalizeIndianPincode('011045'), null);
  assert.equal(normalizeIndianPincode('4110'), null);

  assert.equal(isSafeMapUrl('https://maps.app.goo.gl/abc123'), true);
  assert.equal(isSafeMapUrl('http://maps.google.com/abc'), false);
  assert.equal(isSafeMapUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMapUrl(null), true);
});

test('buyer session HMAC tokens enforce strict scope isolation from dealer sessions', () => {
  const buyerToken = createBuyerSessionToken({
    phone: '+919822011122',
    name: 'Rohan   Kulkarni',
  });
  const parsed = parseBuyerSessionToken(buyerToken);
  assert.ok(parsed);
  assert.equal(parsed.scope, 'buyer');
  assert.equal(parsed.phone, '+919822011122');
  assert.equal(parsed.name, 'Rohan Kulkarni');

  // Tampered token is rejected
  const tampered = `${buyerToken.slice(0, -2)}xx`;
  assert.equal(parseBuyerSessionToken(tampered), null);

  // Buyer token is never accepted as a dealer session token, and vice versa
  assert.equal(parseSessionToken(buyerToken), null);
  const dealerToken = createSessionToken({
    userId: 'dealer-1',
    channel: 'phone',
    identifier: '+919822012345',
  });
  assert.equal(parseBuyerSessionToken(dealerToken), null);

  assert.equal(formatBuyerPhoneDisplay('+919822011122'), '+91 98220 11122');
  assert.equal(getBuyerInitials('Rohan Kulkarni', '+919822011122'), 'RK');
  assert.equal(getBuyerInitials('', '+919822011122'), '22');
});

test('favorites storage helpers validate plates, toggle cleanly, and deduplicate JSON', () => {
  assert.equal(
    getFavoritesStorageKey('+91 98220 11122'),
    'pg_favorites_v1:+919822011122'
  );

  const sampleCar = {
    regNumber: 'mh-12 ab 1234',
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX',
    bodyType: 'suv',
    year: 2021,
    fuel: 'Petrol',
    kmDriven: 32000,
    ownerCount: 1,
    priceInr: 1_280_000,
    color: 'White',
    dealerName: 'Sahyadri Motors',
    area: 'Baner',
  };

  const added = toggleFavoriteCar([], sampleCar, '2026-11-28T05:00:00.000Z');
  assert.equal(added.saved, true);
  assert.equal(added.next.length, 1);
  assert.equal(added.next[0]?.regNumber, 'MH12AB1234');
  assert.equal(isCarFavorited(added.next, 'mh 12 ab 1234'), true);

  // Adding again with addFavoriteCar does not duplicate
  const deduped = addFavoriteCar(added.next, sampleCar);
  assert.equal(deduped.length, 1);

  // Toggling again removes it
  const removed = toggleFavoriteCar(added.next, sampleCar);
  assert.equal(removed.saved, false);
  assert.equal(removed.next.length, 0);

  // removeFavoriteCar removes by normalized plate
  assert.equal(removeFavoriteCar(added.next, 'MH 12 AB 1234').length, 0);

  // parseFavoritesJson drops invalid records and duplicates
  const parsed = parseFavoritesJson(
    JSON.stringify([
      added.next[0],
      added.next[0],
      { regNumber: 'INVALID', make: 'Bad' },
      null,
    ])
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0]?.regNumber, 'MH12AB1234');
  assert.deepEqual(parseFavoritesJson('not-json'), []);
});

test('dealer inventory portfolio sums active, draft, and sold values and formats Crore/Lakh cleanly', () => {
  const portfolio = computeDealerInventoryPortfolio([
    { status: 'active', priceInr: 1_250_000 },
    { status: 'active', priceInr: 8_950_000 },
    { status: 'draft', priceInr: 550_000 },
    { status: 'sold', priceInr: 620_000 },
    { status: 'draft', priceInr: -100 },
  ]);

  assert.equal(portfolio.activeValueInr, 10_200_000);
  assert.equal(portfolio.draftValueInr, 550_000);
  assert.equal(portfolio.totalInStockValueInr, 10_750_000);
  assert.equal(portfolio.soldValueInr, 620_000);
  assert.equal(portfolio.activeCount, 2);
  assert.equal(portfolio.inStockCount, 4);

  assert.equal(formatPortfolioInr(0), '₹0');
  assert.equal(formatPortfolioInr(85_000), '₹85,000');
  assert.equal(formatPortfolioInr(4_250_000), '₹42.50 Lakh');
  assert.equal(formatPortfolioInr(10_750_000), '₹1.08 Cr');
});

test('car catalog contains all 81 brands in requested order and filters models by manufacturing year', () => {
  assert.equal(CAR_BRANDS.length, 81);
  assert.equal(new Set(CAR_BRANDS.map((b) => b.name)).size, 81);
  assert.equal(CAR_BRANDS[0]?.name, 'Maruti Suzuki');
  assert.equal(CAR_BRANDS[1]?.name, 'Hyundai');
  assert.equal(CAR_BRANDS[CAR_BRANDS.length - 1]?.name, 'Zeekr');
  assert.ok(findBrandByName('Mahindra-Renault'));
  assert.ok(findBrandByName('Mean Metal Motors'));
  assert.ok(findBrandByName('OLA'));
  assert.ok(findBrandByName('Standard'));
  assert.ok(findBrandByName('VinFast'));

  // Brand filtering: popular by default, all 81 when expanded, search matches across all 81
  const popularOnly = filterCarBrands('', false);
  assert.equal(popularOnly.length < 81 && popularOnly.length >= 12, true);
  assert.equal(filterCarBrands('', true).length, 81);
  assert.equal(filterCarBrands('zeekr', false)[0]?.name, 'Zeekr');

  // Manufacturing years descending
  const years = getManufacturingYears(2020, 2025);
  assert.deepEqual(years, [2025, 2024, 2023, 2022, 2021, 2020]);

  // Year-aware model lookup for Hyundai
  const hyundai2012 = getModelsForBrandAndYear('Hyundai', 2012);
  const names2012 = hyundai2012.models.map((m) => m.name);
  assert.equal(names2012.includes('i20'), true);
  assert.equal(names2012.includes('Santro Xing'), true);
  assert.equal(names2012.includes('Creta'), false);
  assert.equal(names2012.includes('Exter'), false);

  const hyundai2021 = getModelsForBrandAndYear('Hyundai', 2021);
  const names2021 = hyundai2021.models.map((m) => m.name);
  assert.equal(names2021.includes('Creta'), true);
  assert.equal(names2021.includes('Venue'), true);
  assert.equal(names2021.includes('Exter'), false);
  assert.equal(names2021.includes('Santro Xing'), false);

  const hyundai2024 = getModelsForBrandAndYear('Hyundai', 2024);
  assert.equal(hyundai2024.models.some((m) => m.name === 'Exter'), true);

  // Variant metadata lookup
  const swiftVariants = getVariantsForModel('Maruti Suzuki', 'Swift');
  assert.equal(swiftVariants.length > 0, true);
  assert.equal(
    swiftVariants.some(
      (v) => v.name === 'VXi AMT' && v.transmission === 'Automatic'
    ),
    true
  );

  // Color options have Tailwind swatch classes
  assert.equal(CAR_COLOR_OPTIONS.length >= 10, true);
  assert.equal(
    CAR_COLOR_OPTIONS.every((c) => c.swatchClass.startsWith('bg-')),
    true
  );
});

test('Pune Day and Pune Night theme helpers parse, toggle, and expose expected labels', () => {
  assert.equal(THEME_STORAGE_KEY, 'pg_theme');
  assert.equal(PUNE_THEME_META.day.name, 'Pune Day');
  assert.equal(PUNE_THEME_META.night.name, 'Pune Night');
  assert.equal(PUNE_THEME_META.day.switchLabel, 'Pune Night');
  assert.equal(PUNE_THEME_META.night.switchLabel, 'Pune Day');

  assert.equal(parsePuneTheme('night'), 'night');
  assert.equal(parsePuneTheme('dark'), 'night');
  assert.equal(parsePuneTheme('day'), 'day');
  assert.equal(parsePuneTheme('light'), 'day');
  assert.equal(parsePuneTheme('unknown'), 'day');
  assert.equal(parsePuneTheme(null), 'day');
  assert.equal(parsePuneTheme(undefined), 'day');

  assert.equal(getNextPuneTheme('day'), 'night');
  assert.equal(getNextPuneTheme('night'), 'day');
});

test('parseCars24VehiclePayload extracts primary RC specs, preserves only masked owner name, and omits missing values for fallback', async () => {
  const skodaPayload = {
    status: '200',
    success: true,
    detail: {
      registeredPlace: 'NASHIK, Maharashtra',
      pucUpTo: '2027-01-21',
      rcStatus: 'ACTIVE',
      hypothecation: true,
      financier: 'ON CASH',
      fuelType: 'Diesel',
      registeredAt: '2010-02-11',
      color: 'SILVER',
      rcNormsDesc: 'Not Available',
      engineNo: 'SECRET_ENGINE',
      chassisNoFull: 'SECRET_CHASSIS',
      insuranceCompany: 'SBI General',
      insuranceUpTo: '2027-11-15',
      rtoNocIssued: 'false',
      manufacturingMonthYr: '01/2010',
      fitnessUpTo: '2030-02-09',
      taxUpTo: '2030-02-09',
      vehicleClassDesc: 'Motor Car(LMV)',
      seatCap: '0',
      insurancePolicyNo: 'POL999',
      brand: { make_display: 'Skoda' },
      model: { bodyType: 'Luxury Sedan', model_display: 'Laura' },
      year: { year: '2010' },
      RTO: { rto_code: 'MH-15' },
      rc_model: 'SKODA LAURA AMBIENTE AT 2.0',
      rc_owner_name: 'PAVAN PAWAR',
      rc_owner_name_masked: 'P*V*N*P*W*R',
      rc_owner_sr: '2',
      ds_details: [
        {
          variant: {
            variant_name: 'AMBIENTE 2.0 TDI CR AT',
            fuel_type: 'Diesel',
            transmission_type: 'AT',
          },
        },
      ],
    },
  };

  const parsedSkoda = parseCars24VehiclePayload(skodaPayload);
  assert.ok(parsedSkoda);
  assert.equal(parsedSkoda.make, 'Skoda');
  assert.equal(parsedSkoda.model, 'Laura');
  assert.equal(parsedSkoda.variant, 'AMBIENTE 2.0 TDI CR AT');
  assert.equal(parsedSkoda.bodyType, 'sedan');
  assert.equal(parsedSkoda.year, 2010);
  assert.equal(parsedSkoda.fuel, 'Diesel');
  assert.equal(parsedSkoda.transmission, 'Automatic');
  assert.equal(parsedSkoda.ownerCount, 2);
  assert.equal(parsedSkoda.color, 'Silver');
  assert.equal(parsedSkoda.rtoCode, 'MH-15');
  assert.equal(parsedSkoda.registeredPlace, 'NASHIK, Maharashtra');
  assert.equal(parsedSkoda.insuranceCompany, 'SBI General');
  assert.equal(parsedSkoda.insuranceValidTill, '2027-11-15');
  assert.equal(parsedSkoda.pucValidTill, '2027-01-21');
  assert.equal(parsedSkoda.taxValidTill, '2030-02-09');
  assert.equal(parsedSkoda.fitnessValidTill, '2030-02-09');
  assert.equal(parsedSkoda.manufacturingMonthYr, '01/2010');
  assert.equal(parsedSkoda.seatCapacity, null); // "0" falls back cleanly
  assert.equal(parsedSkoda.rcNorms, null); // "Not Available" normalized to null
  assert.equal(parsedSkoda.hypothecation, true);
  assert.equal(parsedSkoda.financier, 'On cash');
  assert.equal(parsedSkoda.rtoNocIssued, false);
  assert.equal(parsedSkoda.ownerName, 'PAVAN PAWAR');
  assert.equal(parsedSkoda.ownerNameMasked, 'P*V*N*P*W*R');
  // Sensitive vehicle/owner PII IDs & contacts are strictly omitted
  const serialized = JSON.stringify(parsedSkoda);
  assert.equal(serialized.includes('SECRET_ENGINE'), false);
  assert.equal(serialized.includes('SECRET_CHASSIS'), false);
  assert.equal(serialized.includes('POL999'), false);

  // Verify Mercedes GLE payload parses seatCap=5 and keeps sensitive fields stripped
  const glePayload = {
    status: '200',
    success: true,
    detail: {
      registeredPlace: 'PUNE, MAHARASHTRA',
      pucUpTo: '2027-02-17',
      rcStatus: 'ACTIVE',
      hypothecation: true,
      financier: 'ON CASH',
      fuelType: 'Diesel',
      registeredAt: '2016-10-29',
      color: 'P WHITE',
      insuranceCompany: 'Tata AIG General Insurance Co. Ltd.',
      insuranceUpTo: '2027-12-01',
      rtoNocIssued: 'false',
      manufacturingMonthYr: '08/2016',
      fitnessUpTo: '2031-10-28',
      taxUpTo: '2031-10-28',
      seatCap: '5',
      brand: { make_display: 'Mercedes Benz' },
      model: { bodyType: 'Luxury SUV', model_display: 'GLE' },
      year: { year: '2016' },
      RTO: { rto_code: 'MH-12' },
      rc_owner_name: 'NAMRATA JAGTAP',
      rc_owner_name_masked: 'N*M*A*A*J*G*A*',
      rc_owner_sr: '2',
      ds_details: [
        {
          variant: {
            variant_name: '250 D4 MATIC',
            fuel_type: 'Diesel',
            transmission_type: 'AT',
          },
        },
      ],
    },
  };
  const gle = parseCars24VehiclePayload(glePayload);
  assert.ok(gle);
  assert.equal(gle.make, 'Mercedes Benz');
  assert.equal(gle.model, 'GLE');
  assert.equal(gle.bodyType, 'suv');
  assert.equal(gle.seatCapacity, 5);
  assert.equal(gle.ownerName, 'NAMRATA JAGTAP');
  assert.equal(gle.ownerNameMasked, 'N*M*A*A*J*G*A*');
});

test('verifyOtpChallengeCode accepts temporary 000000 test OTP ONLY when ALLOW_TEST_OTP=true', () => {
  const realCodeHash = hashChallengeSecret('739182');
  const prevAllow = process.env.ALLOW_TEST_OTP;

  // Unset -> production mode (rejects 000000)
  delete process.env.ALLOW_TEST_OTP;
  assert.equal(verifyOtpChallengeCode('739182', realCodeHash), true);
  assert.equal(verifyOtpChallengeCode('000000', realCodeHash), false);

  // Explicit false -> production mode
  process.env.ALLOW_TEST_OTP = 'false';
  assert.equal(verifyOtpChallengeCode('739182', realCodeHash), true);
  assert.equal(verifyOtpChallengeCode('000000', realCodeHash), false);

  // Explicit true -> allows temporary 000000 test OTP
  process.env.ALLOW_TEST_OTP = 'true';
  assert.equal(verifyOtpChallengeCode('739182', realCodeHash), true);
  assert.equal(verifyOtpChallengeCode('000000', realCodeHash), true);
  assert.equal(verifyOtpChallengeCode('123456', realCodeHash), false);

  if (prevAllow !== undefined) {
    process.env.ALLOW_TEST_OTP = prevAllow;
  } else {
    delete process.env.ALLOW_TEST_OTP;
  }
});


