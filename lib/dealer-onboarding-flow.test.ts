import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOnboardingAnswerChips,
  computeOnboardingProgressPercent,
  getNextOnboardingStep,
  getPrevOnboardingStep,
  isOnboardingStepValid,
  isOnboardingDraft,
  type OnboardingFlowValidationInput,
} from './dealer-onboarding-flow';
import { evaluateDealerProfileCompleteness } from './dealer-profile';

function createValidOnboardingInput(
  overrides: Partial<OnboardingFlowValidationInput> = {}
): OnboardingFlowValidationInput {
  return {
    name: 'Sahyadri Motors',
    slug: 'sahyadri-motors',
    slugAvailable: true,
    contactName: 'Rajesh Kulkarni',
    phone: '9822012345',
    sameAsPhone: true,
    whatsappNumber: '9822012345',
    area: 'Baner',
    address: 'Plot 14, Baner Pashan Link Road, Pune',
    pincode: '411045',
    landmark: 'Near Balewadi High Street',
    mapUrl: 'https://maps.google.com/?q=18.559,73.786',
    legalRegType: 'gstin',
    legalRegNumber: '',
    ...overrides,
  };
}

test('onboarding steps progress sequentially and support returnToStep jumps', () => {
  assert.deepEqual(getNextOnboardingStep('name'), {
    nextStep: 'slug',
    nextReturnToStep: null,
  });
  assert.deepEqual(getNextOnboardingStep('slug'), {
    nextStep: 'contact_name',
    nextReturnToStep: null,
  });
  assert.deepEqual(getNextOnboardingStep('contact_name'), {
    nextStep: 'phone',
    nextReturnToStep: null,
  });
  assert.deepEqual(getNextOnboardingStep('logo_legal'), {
    nextStep: 'review',
    nextReturnToStep: null,
  });

  // Editing from review jumps right back to review
  assert.deepEqual(getNextOnboardingStep('contact_name', 'review'), {
    nextStep: 'review',
    nextReturnToStep: null,
  });
  assert.deepEqual(getPrevOnboardingStep('area', 'review'), {
    prevStep: 'review',
    nextReturnToStep: null,
  });

  assert.equal(computeOnboardingProgressPercent('name'), 11);
  assert.equal(computeOnboardingProgressPercent('review'), 100);
});

test('onboarding validation enforces compulsory fields and results in 100% profile completeness', () => {
  const valid = createValidOnboardingInput();
  assert.equal(isOnboardingStepValid('review', valid), true);

  assert.equal(
    isOnboardingStepValid('contact_name', createValidOnboardingInput({ contactName: '' })),
    false
  );
  assert.equal(
    isOnboardingStepValid('address', createValidOnboardingInput({ address: 'abc' })),
    false
  );
  assert.equal(
    isOnboardingStepValid('slug', createValidOnboardingInput({ slugAvailable: false })),
    false
  );
  assert.equal(
    isOnboardingStepValid('map', createValidOnboardingInput({ mapUrl: '' })),
    false
  );

  // Completing onboarding yields 100% completeness in profile evaluator
  const completeness = evaluateDealerProfileCompleteness({
    name: valid.name,
    slug: valid.slug,
    contactName: valid.contactName,
    phone: valid.phone,
    whatsappNumber: valid.whatsappNumber,
    address: valid.address,
    area: valid.area,
  });
  assert.equal(completeness.percent, 100);
  assert.equal(completeness.canPublishCars, true);
});

test('buildOnboardingAnswerChips builds chips for answered prior steps and hides on name/review', () => {
  const state = createValidOnboardingInput();
  assert.deepEqual(buildOnboardingAnswerChips('name', state), []);
  assert.deepEqual(buildOnboardingAnswerChips('review', state), []);

  const areaChips = buildOnboardingAnswerChips('area', state);
  assert.deepEqual(
    areaChips.map((c) => c.id),
    ['name', 'slug', 'contact_name', 'phone', 'address', 'map']
  );
});

test('drafts allow unfinished answers but require a known step and safe logo', () => {
  const { slugAvailable: _, ...answers } = createValidOnboardingInput();
  const draft = { ...answers, phone: '98', step: 'phone', returnToStep: 'review',
    slugEditedManually: true, logoDataUrl: null };
  assert.ok(isOnboardingDraft(draft));
  assert.ok(!isOnboardingDraft({ ...draft, step: 'unknown' }));
  assert.ok(!isOnboardingDraft({ ...draft, logoDataUrl: 'data:text/html;base64,AAAA' }));
  assert.ok(!isOnboardingDraft({ ...draft, phone: 98 }));
});
