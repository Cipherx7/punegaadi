import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canDealerAppealOrResubmit,
  computeDealerVerificationQueueCounts,
  isAdminAuthConfigured,
  isAllowlistedAdminIdentifier,
  normalizeQueueFilter,
  parseAdminAllowlist,
  validateAdminVerificationDecision,
} from './admin-verification';

test('parseAdminAllowlist normalizes emails, Indian phones, and deduplicates entries', () => {
  const parsed = parseAdminAllowlist({
    emails: ' Admin@PuneGaadi.in ; ops@punegaadi.in,\nadmin@punegaadi.in ',
    phones: '9822012345, +91 99999 00000\n9822012345; invalid',
  });

  assert.deepEqual(parsed.emails, ['admin@punegaadi.in', 'ops@punegaadi.in']);
  assert.deepEqual(parsed.phones, ['+919822012345', '+919999900000']);
  assert.equal(isAdminAuthConfigured(parsed), true);
  assert.equal(isAdminAuthConfigured({ emails: [], phones: [] }), false);
});

test('isAllowlistedAdminIdentifier checks email and normalized phone against allowlist', () => {
  const config = parseAdminAllowlist({
    emails: 'reviewer@punegaadi.in',
    phones: '9999900000',
  });

  assert.deepEqual(
    isAllowlistedAdminIdentifier('phone', '+91 99999 00000', config),
    { allowed: true, normalized: '+919999900000' }
  );
  assert.deepEqual(isAllowlistedAdminIdentifier('phone', '9876543210', config), {
    allowed: false,
    normalized: '+919876543210',
  });
  assert.deepEqual(
    isAllowlistedAdminIdentifier('email', 'REVIEWER@PuneGaadi.in', config),
    { allowed: true, normalized: 'reviewer@punegaadi.in' }
  );
  assert.deepEqual(
    isAllowlistedAdminIdentifier('email', 'other@punegaadi.in', config),
    { allowed: false, normalized: 'other@punegaadi.in' }
  );
});

test('validateAdminVerificationDecision enforces required notes for reject and needs_changes', () => {
  const missingRejectNote = validateAdminVerificationDecision({
    decision: 'reject',
    note: 'no',
    currentStatus: 'pending',
  });
  assert.equal(missingRejectNote.ok, false);

  const missingChangesNote = validateAdminVerificationDecision({
    decision: 'needs_changes',
    note: '   ',
    currentStatus: 'pending',
  });
  assert.equal(missingChangesNote.ok, false);

  const validApprove = validateAdminVerificationDecision({
    decision: 'approve',
    note: '',
    currentStatus: 'pending',
  });
  assert.equal(validApprove.ok, true);
  if (validApprove.ok) {
    assert.equal(validApprove.toStatus, 'verified');
    assert.equal(validApprove.action, 'approved');
    assert.equal(validApprove.note, null);
  }

  const validReject = validateAdminVerificationDecision({
    decision: 'reject',
    note: 'Invalid trade certificate number submitted.',
    currentStatus: 'pending',
  });
  assert.equal(validReject.ok, true);
  if (validReject.ok) {
    assert.equal(validReject.toStatus, 'rejected');
    assert.equal(validReject.action, 'rejected');
  }
});

test('queue counts, queue filter normalization, and appeal eligibility handle rejected dealers cleanly', () => {
  const counts = computeDealerVerificationQueueCounts([
    { verificationStatus: 'pending' },
    { verificationStatus: 'pending' },
    { verificationStatus: 'rejected' },
    { verificationStatus: 'needs_changes' },
    { verificationStatus: 'verified' },
    { verificationStatus: 'not_submitted' },
    { verificationStatus: null },
  ]);

  assert.equal(counts.all, 7);
  assert.equal(counts.pending, 2);
  assert.equal(counts.rejected, 1);
  assert.equal(counts.needs_changes, 1);
  assert.equal(counts.verified, 1);
  assert.equal(counts.not_submitted, 2);

  assert.equal(normalizeQueueFilter('rejected'), 'rejected');
  assert.equal(normalizeQueueFilter('unknown'), 'all');

  assert.equal(canDealerAppealOrResubmit('rejected'), true);
  assert.equal(canDealerAppealOrResubmit('needs_changes'), true);
  assert.equal(canDealerAppealOrResubmit('verified'), false);
  assert.equal(canDealerAppealOrResubmit('pending'), false);
});
