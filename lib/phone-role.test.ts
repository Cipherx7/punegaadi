import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRequestedAccountRole,
  resolveEffectiveVerifyRole,
  resolvePhoneRoleDecision,
} from './phone-role';

test('resolvePhoneRoleDecision prioritizes dealer profile, then phone_accounts role, then new', () => {
  assert.deepEqual(
    resolvePhoneRoleDecision({
      hasDealerProfile: true,
      storedAccountRole: null,
    }),
    { role: 'dealer', exists: true, hasDealerProfile: true }
  );

  assert.deepEqual(
    resolvePhoneRoleDecision({
      hasDealerProfile: true,
      storedAccountRole: 'buyer',
    }),
    { role: 'dealer', exists: true, hasDealerProfile: true }
  );

  assert.deepEqual(
    resolvePhoneRoleDecision({
      hasDealerProfile: false,
      storedAccountRole: 'dealer',
    }),
    { role: 'dealer', exists: true, hasDealerProfile: false }
  );

  assert.deepEqual(
    resolvePhoneRoleDecision({
      hasDealerProfile: false,
      storedAccountRole: 'buyer',
    }),
    { role: 'buyer', exists: true, hasDealerProfile: false }
  );

  assert.deepEqual(
    resolvePhoneRoleDecision({
      hasDealerProfile: false,
      storedAccountRole: null,
    }),
    { role: 'new', exists: false, hasDealerProfile: false }
  );
});

test('resolveEffectiveVerifyRole preserves dealers, allows buyer upgrade, and defaults new users safely', () => {
  const dealerWithProfile = resolvePhoneRoleDecision({
    hasDealerProfile: true,
    storedAccountRole: 'dealer',
  });
  assert.equal(resolveEffectiveVerifyRole(dealerWithProfile, null), 'dealer');
  assert.equal(resolveEffectiveVerifyRole(dealerWithProfile, 'buyer'), 'dealer');

  const existingBuyer = resolvePhoneRoleDecision({
    hasDealerProfile: false,
    storedAccountRole: 'buyer',
  });
  assert.equal(resolveEffectiveVerifyRole(existingBuyer, null), 'buyer');
  assert.equal(resolveEffectiveVerifyRole(existingBuyer, 'buyer'), 'buyer');
  assert.equal(resolveEffectiveVerifyRole(existingBuyer, 'dealer'), 'dealer');

  const newUser = resolvePhoneRoleDecision({
    hasDealerProfile: false,
    storedAccountRole: null,
  });
  assert.equal(resolveEffectiveVerifyRole(newUser, null), 'buyer');
  assert.equal(resolveEffectiveVerifyRole(newUser, 'buyer'), 'buyer');
  assert.equal(resolveEffectiveVerifyRole(newUser, 'dealer'), 'dealer');
});

test('parseRequestedAccountRole strictly accepts only buyer or dealer', () => {
  assert.equal(parseRequestedAccountRole('buyer'), 'buyer');
  assert.equal(parseRequestedAccountRole('dealer'), 'dealer');
  assert.equal(parseRequestedAccountRole('admin'), null);
  assert.equal(parseRequestedAccountRole(''), null);
  assert.equal(parseRequestedAccountRole(undefined), null);
});
