import { normalizeEmail, normalizeIndianPhone } from './dealer-utils';
import {
  normalizeVerificationStatus,
  type DealerVerificationAction,
  type DealerVerificationStatus,
} from './dealer-profile';

export interface AdminAllowlistConfig {
  emails: string[];
  phones: string[];
}

export function parseAdminAllowlist(raw: {
  emails?: string | null;
  phones?: string | null;
}): AdminAllowlistConfig {
  const emailSet = new Set<string>();
  const phoneSet = new Set<string>();

  if (raw.emails) {
    for (const part of raw.emails.split(/[\n,;]+/)) {
      const normalized = normalizeEmail(part);
      if (normalized) emailSet.add(normalized);
    }
  }

  if (raw.phones) {
    for (const part of raw.phones.split(/[\n,;]+/)) {
      const normalized = normalizeIndianPhone(part);
      if (normalized) phoneSet.add(normalized);
    }
  }

  return {
    emails: Array.from(emailSet),
    phones: Array.from(phoneSet),
  };
}

export function getAdminAllowlistFromEnv(): AdminAllowlistConfig {
  return parseAdminAllowlist({
    emails: process.env.ADMIN_EMAILS,
    phones: process.env.ADMIN_PHONES,
  });
}

export function isAdminAuthConfigured(
  config: AdminAllowlistConfig = getAdminAllowlistFromEnv()
): boolean {
  return config.emails.length > 0 || config.phones.length > 0;
}

export function isAllowlistedAdminIdentifier(
  channel: 'phone' | 'email',
  rawIdentifier: string,
  config: AdminAllowlistConfig = getAdminAllowlistFromEnv()
): { allowed: boolean; normalized: string | null } {
  if (channel === 'phone') {
    const normalized = normalizeIndianPhone(rawIdentifier);
    if (!normalized) return { allowed: false, normalized: null };
    return {
      allowed: config.phones.includes(normalized),
      normalized,
    };
  }

  const normalized = normalizeEmail(rawIdentifier);
  if (!normalized) return { allowed: false, normalized: null };
  return {
    allowed: config.emails.includes(normalized),
    normalized,
  };
}

export type AdminVerificationDecision = 'approve' | 'needs_changes' | 'reject';

export type AdminDealerQueueFilter =
  | 'all'
  | 'pending'
  | 'needs_changes'
  | 'rejected'
  | 'verified'
  | 'not_submitted';

export const ADMIN_REASON_PRESETS: Record<
  AdminVerificationDecision,
  readonly string[]
> = {
  approve: ['All verification documents match dealership details.'],
  needs_changes: [
    'Uploaded document is blurry or unreadable. Upload a clear scan.',
    'GSTIN or trade certificate does not match dealership name.',
    'Showroom address or trade certificate number is incomplete.',
  ],
  reject: [
    'Submitted documents could not be verified as a registered car dealership.',
    'Duplicate or invalid business registration credentials.',
    'Showroom details do not meet PuneGaadi dealer eligibility.',
  ],
};

export interface ValidatedAdminDecisionResult {
  ok: true;
  decision: AdminVerificationDecision;
  toStatus: DealerVerificationStatus;
  action: DealerVerificationAction;
  note: string | null;
}

export interface InvalidAdminDecisionResult {
  ok: false;
  error: string;
}

export function validateAdminVerificationDecision(input: {
  decision: unknown;
  note?: unknown;
  currentStatus?: string | null;
}): ValidatedAdminDecisionResult | InvalidAdminDecisionResult {
  const decision = input.decision;
  if (
    decision !== 'approve' &&
    decision !== 'needs_changes' &&
    decision !== 'reject'
  ) {
    return {
      ok: false,
      error: 'Choose a valid action: approve, needs_changes, or reject.',
    };
  }

  const rawNote = typeof input.note === 'string' ? input.note.trim() : '';
  if (rawNote.length > 500) {
    return {
      ok: false,
      error: 'Review note must be 500 characters or fewer.',
    };
  }

  if (
    (decision === 'needs_changes' || decision === 'reject') &&
    rawNote.length < 5
  ) {
    return {
      ok: false,
      error:
        decision === 'reject'
          ? 'Enter a clear rejection reason (at least 5 characters) for the dealer.'
          : 'Enter a clear note (at least 5 characters) explaining what documents need updates.',
    };
  }

  const currentStatus = normalizeVerificationStatus(input.currentStatus);
  if (decision === 'approve' && currentStatus === 'verified' && !rawNote) {
    return {
      ok: false,
      error: 'This dealership is already verified.',
    };
  }

  if (decision === 'approve') {
    return {
      ok: true,
      decision,
      toStatus: 'verified',
      action: 'approved',
      note: rawNote || null,
    };
  }

  if (decision === 'needs_changes') {
    return {
      ok: true,
      decision,
      toStatus: 'needs_changes',
      action: 'needs_changes',
      note: rawNote,
    };
  }

  return {
    ok: true,
    decision,
    toStatus: 'rejected',
    action: 'rejected',
    note: rawNote,
  };
}

export function computeDealerVerificationQueueCounts(
  dealers: { verificationStatus?: string | null }[]
): Record<AdminDealerQueueFilter, number> {
  const counts: Record<AdminDealerQueueFilter, number> = {
    all: dealers.length,
    pending: 0,
    needs_changes: 0,
    rejected: 0,
    verified: 0,
    not_submitted: 0,
  };

  for (const dealer of dealers) {
    const status = normalizeVerificationStatus(dealer.verificationStatus);
    counts[status] += 1;
  }

  return counts;
}

export function normalizeQueueFilter(raw: unknown): AdminDealerQueueFilter {
  if (
    raw === 'pending' ||
    raw === 'needs_changes' ||
    raw === 'rejected' ||
    raw === 'verified' ||
    raw === 'not_submitted' ||
    raw === 'all'
  ) {
    return raw;
  }
  return 'all';
}

export function canDealerAppealOrResubmit(
  status: string | null | undefined
): boolean {
  const normalized = normalizeVerificationStatus(status);
  return (
    normalized === 'not_submitted' ||
    normalized === 'needs_changes' ||
    normalized === 'rejected'
  );
}
