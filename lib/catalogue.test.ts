import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildCatalogueIndex,
  formatPriceLakh,
  hasAdas,
  hasSunroof,
  isValidCatalogue,
  matchesTransmission,
  parseCarsQueryParams,
  parseVariantsQueryParams,
  queryModels,
  queryVariants,
  type Catalogue,
} from './catalogue-core';

const cataloguePath = path.join(process.cwd(), 'data', 'catalogue.json');
const rawCatalogue: unknown = JSON.parse(
  fs.readFileSync(cataloguePath, 'utf8'),
);

assert.ok(isValidCatalogue(rawCatalogue), 'data/catalogue.json must be valid');
const index = buildCatalogueIndex(rawCatalogue);

test('loads full VariantWise catalogue and builds accurate indexes', () => {
  assert.equal(index.catalogue.license.name, 'CC BY 4.0');
  assert.equal(index.brands.length, index.catalogue.counts.brands);
  assert.equal(index.modelSummaries.length, index.catalogue.counts.models);
  assert.equal(index.variants.length, index.catalogue.counts.variants);

  const basalt = index.modelsById.get('citroen-basaltx');
  assert.ok(basalt, 'Expected citroen-basaltx model');
  assert.equal(basalt.brand, 'Citroen');
  assert.ok(basalt.engines.length > 0);
  assert.ok(basalt.trims.length > 0);
  assert.ok(basalt.variants.length > 0);

  for (const v of index.variants) {
    assert.ok(v.modelId.length > 0);
    assert.ok(v.variantId.length > 0);
    assert.ok(v.url.startsWith('https://variantwise.com/'));
  }
});

test('queryModels filters by brand, bodyStyle, fuel, q, price range, seats, and sort', () => {
  const citroenAffordable = queryModels(index, {
    brand: 'citroen',
    maxPrice: 12,
    sort: 'price_asc',
  });
  assert.ok(citroenAffordable.total > 0);
  for (const m of citroenAffordable.items) {
    assert.equal(m.brand.toLowerCase(), 'citroen');
    assert.ok(m.priceFromLakh !== undefined && m.priceFromLakh <= 12);
  }
  for (let i = 1; i < citroenAffordable.items.length; i++) {
    const prev = citroenAffordable.items[i - 1].priceFromLakh ?? Infinity;
    const curr = citroenAffordable.items[i].priceFromLakh ?? Infinity;
    assert.ok(prev <= curr);
  }

  const dieselSuvs = queryModels(index, {
    bodyStyle: 'suv',
    fuel: 'diesel',
    limit: 5,
    offset: 0,
  });
  assert.ok(dieselSuvs.total > 0);
  assert.ok(dieselSuvs.items.length <= 5);
  for (const m of dieselSuvs.items) {
    assert.equal(m.bodyStyle, 'suv');
    assert.ok(m.fuels.includes('diesel'));
  }

  const searchQ = queryModels(index, { q: 'basalt' });
  assert.ok(searchQ.items.some((m) => m.id === 'citroen-basaltx'));

  const sevenSeaters = queryModels(index, { seats: 7 });
  assert.ok(sevenSeaters.total > 0);
  for (const m of sevenSeaters.items) {
    assert.equal(m.seats, 7);
  }
});

test('queryVariants filters by adas, sunroof, minAirbags, transmission, and price', () => {
  const adasUnder40 = queryVariants(index, {
    adas: true,
    maxPrice: 40,
    limit: 50,
  });
  assert.ok(adasUnder40.total > 0);
  for (const v of adasUnder40.items) {
    assert.equal(hasAdas(v.trim?.features), true);
    assert.ok(v.price !== undefined && v.price <= 40);
    assert.ok(v.url.startsWith('https://'));
  }

  const noSunroofSixAirbags = queryVariants(index, {
    sunroof: false,
    minAirbags: 6,
    transmission: 'MT',
  });
  assert.ok(noSunroofSixAirbags.total > 0);
  for (const v of noSunroofSixAirbags.items) {
    assert.equal(hasSunroof(v.trim?.features), false);
    assert.ok((v.trim?.features?.airbags ?? 0) >= 6);
    assert.equal(matchesTransmission(v.transmission, 'MT'), true);
  }

  const byModelId = queryVariants(index, { model: 'citroen-basaltx' });
  assert.ok(byModelId.total > 0);
  for (const v of byModelId.items) {
    assert.equal(v.modelId, 'citroen-basaltx');
  }
});

test('matchesTransmission handles exact codes and MT/AT groups accurately', () => {
  assert.equal(matchesTransmission('5MT', 'MT'), true);
  assert.equal(matchesTransmission('6MT', 'MT'), true);
  assert.equal(matchesTransmission('5AMT', 'MT'), false);
  assert.equal(matchesTransmission('6iMT', 'MT'), false);
  assert.equal(matchesTransmission('6iMT', '6iMT'), true);
  assert.equal(matchesTransmission('6AT', 'AT'), true);
  assert.equal(matchesTransmission('CVT', 'AT'), true);
  assert.equal(matchesTransmission('7DCA', 'AT'), true);
  assert.equal(matchesTransmission('5MT', 'AT'), false);
});

test('query param parsers validate bad values and clamp limit to 100', () => {
  const clamped = parseCarsQueryParams(new URLSearchParams('limit=999&offset=5'));
  assert.equal(clamped.ok, true);
  if (clamped.ok) {
    assert.equal(clamped.value.limit, 100);
    assert.equal(clamped.value.offset, 5);
  }

  const badPrice = parseCarsQueryParams(new URLSearchParams('minPrice=abc'));
  assert.equal(badPrice.ok, false);

  const invertedPrice = parseCarsQueryParams(
    new URLSearchParams('minPrice=20&maxPrice=10'),
  );
  assert.equal(invertedPrice.ok, false);

  const badSort = parseCarsQueryParams(new URLSearchParams('sort=random'));
  assert.equal(badSort.ok, false);

  const badAdas = parseVariantsQueryParams(new URLSearchParams('adas=yes'));
  assert.equal(badAdas.ok, false);

  const badLimit = parseVariantsQueryParams(new URLSearchParams('limit=0'));
  assert.equal(badLimit.ok, false);

  const badOffset = parseVariantsQueryParams(new URLSearchParams('offset=-1'));
  assert.equal(badOffset.ok, false);
});

test('absent prices remain undefined and never coerce to zero', () => {
  const synthetic: Catalogue = {
    ...rawCatalogue,
    models: [
      {
        id: 'test-unpriced',
        market: 'IN',
        brand: 'TestBrand',
        name: 'Concept',
        bodyStyle: 'suv',
        engines: [{ id: 'e1', name: 'Electric', fuel: 'electric' }],
        trims: [{ id: 't1', name: 'Base' }],
        variants: [
          {
            id: 'v1',
            trimId: 't1',
            engineId: 'e1',
            transmission: '1EV',
            url: 'https://variantwise.com/in/cars/test/concept/variants/v1',
          },
        ],
      },
    ],
  };

  const syntheticIndex = buildCatalogueIndex(synthetic);
  assert.equal(syntheticIndex.modelSummaries[0].priceFromLakh, undefined);
  assert.equal(syntheticIndex.modelSummaries[0].priceToLakh, undefined);
  assert.equal(syntheticIndex.variants[0].price, undefined);
  assert.equal(
    queryModels(syntheticIndex, { maxPrice: 5 }).total,
    0,
    'Unpriced model must not match maxPrice <= 5',
  );
  assert.equal(formatPriceLakh(undefined), null);
  assert.equal(formatPriceLakh(23.33), 'Rs 23.33 lakh');
  assert.equal(formatPriceLakh(12), 'Rs 12 lakh');
});
