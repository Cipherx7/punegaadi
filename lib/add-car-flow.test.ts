import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnswerChips,
  computeFlowProgressPercent,
  findCatalogModel,
  formatIndianDigits,
  getNextStepAfter,
  getPreviousStep,
  needsManualBodyType,
  resolveBodyTypeForModel,
  resolveFirstUnansweredStep,
  sanitizeNumericString,
  type AddCarFlowState,
} from './add-car-flow';

function createBaseFlowState(
  overrides: Partial<AddCarFlowState> = {}
): AddCarFlowState {
  return {
    carId: '11111111-1111-1111-1111-111111111111',
    regNumber: 'MH12AB1234',
    plateVisibility: 'shown',
    publicId: null,
    previewPublicId: 'a1b2c3d4',
    make: 'Hyundai',
    model: 'Creta',
    variant: 'SX(O)',
    bodyType: 'suv',
    bodyTypeConfirmed: true,
    year: '2022',
    fuel: 'Petrol',
    transmission: 'Automatic',
    ownerCount: 1,
    kmDriven: '24000',
    priceInr: '1450000',
    keysCount: 2,
    serviceHistory: 'full',
    serviceHistoryConfirmed: true,
    accidentFree: true,
    accidentsAnswered: true,
    pendingWork: '',
    pendingWorkIncludedInPrice: null,
    pendingWorkAnswered: true,
    locationSameAsDealer: true,
    locationArea: '',
    locationAddress: '',
    locationMapUrl: '',
    locationAnswered: true,
    color: 'White',
    ownerName: '',
    status: 'draft',
    ...overrides,
  };
}

test('catalog model lookup determines whether manual body type is needed', () => {
  const creta = findCatalogModel('hyundai', 'Creta');
  assert.ok(creta);
  assert.equal(creta?.bodyType, 'suv');
  assert.equal(needsManualBodyType('Hyundai', 'Creta'), false);
  assert.equal(resolveBodyTypeForModel('Hyundai', 'Creta', 'other'), 'suv');

  // Custom model not in catalog requires body type question
  assert.equal(findCatalogModel('Hyundai', 'Custom Prototype'), null);
  assert.equal(needsManualBodyType('Hyundai', 'Custom Prototype'), true);
  assert.equal(
    resolveBodyTypeForModel('Hyundai', 'Custom Prototype', 'sedan'),
    'sedan'
  );
});

test('Indian number formatting and numeric sanitization work cleanly', () => {
  assert.equal(formatIndianDigits('125000'), '1,25,000');
  assert.equal(formatIndianDigits('1850000'), '18,50,000');
  assert.equal(formatIndianDigits('0045000'), '45,000');
  assert.equal(formatIndianDigits(''), '');

  assert.equal(sanitizeNumericString('1,25,000 km'), '125000');
  assert.equal(sanitizeNumericString('00042'), '42');
  assert.equal(sanitizeNumericString('0'), '0');
});

test('step transitions follow RC confirm, manual body skip, and chip jump-back rules', () => {
  const catalogState = createBaseFlowState({ make: 'Hyundai', model: 'Creta' });

  // Plate -> RC confirm or Manual brand
  assert.deepEqual(getNextStepAfter('plate', catalogState, { rcFound: true }), {
    nextStep: 'rc_confirm',
    nextReturnToStep: null,
  });
  assert.deepEqual(getNextStepAfter('plate', catalogState, { rcFound: false }), {
    nextStep: 'manual_brand',
    nextReturnToStep: null,
  });

  // RC confirm -> km when transmission exists, otherwise manual_gearbox
  assert.deepEqual(getNextStepAfter('rc_confirm', catalogState), {
    nextStep: 'km',
    nextReturnToStep: null,
  });
  assert.deepEqual(
    getNextStepAfter('rc_confirm', { ...catalogState, transmission: '' }),
    { nextStep: 'manual_gearbox', nextReturnToStep: null }
  );

  // Manual model skips manual_body for catalog models, asks for custom models
  assert.deepEqual(getNextStepAfter('manual_model', catalogState), {
    nextStep: 'manual_year',
    nextReturnToStep: null,
  });
  const customState = createBaseFlowState({ make: 'CustomBrand', model: 'CustomModel' });
  assert.deepEqual(getNextStepAfter('manual_model', customState), {
    nextStep: 'manual_body',
    nextReturnToStep: null,
  });

  // Chip jump-back: editing fuel from 'price' returns directly to 'price'
  assert.deepEqual(
    getNextStepAfter('manual_fuel', catalogState, { returnToStep: 'price' }),
    { nextStep: 'price', nextReturnToStep: null }
  );

  // Chip jump-back: changing brand from 'km' advances to 'manual_model' while preserving returnToStep='km'
  assert.deepEqual(
    getNextStepAfter('manual_brand', customState, {
      manualAction: 'brand_changed',
      returnToStep: 'km',
    }),
    { nextStep: 'manual_model', nextReturnToStep: 'km' }
  );

  // Back button respects RC vs manual paths
  assert.equal(getPreviousStep('km', catalogState, { rcVerified: true }), 'rc_confirm');
  assert.equal(getPreviousStep('km', catalogState, { rcVerified: false }), 'manual_owner');
  assert.equal(getPreviousStep('manual_year', catalogState), 'manual_model');
  assert.equal(getPreviousStep('manual_year', customState), 'manual_body');

  // Pending work -> location -> photos transitions
  assert.deepEqual(getNextStepAfter('pending_work', catalogState), {
    nextStep: 'location',
    nextReturnToStep: null,
  });
  assert.deepEqual(getNextStepAfter('location', catalogState), {
    nextStep: 'photos',
    nextReturnToStep: null,
  });
  assert.equal(getPreviousStep('location', catalogState), 'pending_work');
  assert.equal(getPreviousStep('photos', catalogState), 'location');
});

test('resolveFirstUnansweredStep resumes drafts at the first missing step', () => {
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({ regNumber: '' }),
      0
    ),
    'plate'
  );
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({ make: 'Pending', model: 'Draft', year: '' }),
      0
    ),
    'manual_brand'
  );
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({ make: 'Hyundai', model: 'Draft', year: '' }),
      0
    ),
    'manual_model'
  );
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({ make: 'Hyundai', model: 'Creta', priceInr: '0' }),
      0
    ),
    'price'
  );
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({ keysCount: null }),
      0
    ),
    'keys'
  );
  assert.equal(
    resolveFirstUnansweredStep(
      createBaseFlowState({
        locationSameAsDealer: false,
        locationArea: 'Baner',
        locationAddress: '',
      }),
      0
    ),
    'location'
  );
  assert.equal(
    resolveFirstUnansweredStep(createBaseFlowState(), 0),
    'photos'
  );
  assert.equal(
    resolveFirstUnansweredStep(createBaseFlowState(), 1),
    'review'
  );
});

test('buildAnswerChips omits strip on plate/review/done and keeps plate read-only', () => {
  const state = createBaseFlowState();

  assert.deepEqual(buildAnswerChips('plate', state, 2), []);
  assert.deepEqual(buildAnswerChips('review', state, 2), []);
  assert.deepEqual(buildAnswerChips('done', state, 2), []);

  const kmChips = buildAnswerChips('km', state, 1);
  assert.equal(kmChips[0]?.id, 'plate');
  assert.equal(kmChips[0]?.value, 'MH 12 AB 1234');
  assert.equal(kmChips[0]?.readOnly, true);
  assert.ok(kmChips.some((c) => c.id === 'make' && c.targetStep === 'manual_brand'));
  assert.ok(!kmChips.some((c) => c.id === 'kmDriven'));

  const photosChips = buildAnswerChips(
    'photos',
    createBaseFlowState({
      locationSameAsDealer: false,
      locationArea: 'Wakad',
      locationAnswered: true,
    }),
    0
  );
  assert.ok(
    photosChips.some(
      (c) => c.id === 'location' && c.value === 'Wakad' && c.targetStep === 'location'
    )
  );

  assert.ok(computeFlowProgressPercent('plate') < computeFlowProgressPercent('review'));
  assert.equal(computeFlowProgressPercent('done'), 100);
});
