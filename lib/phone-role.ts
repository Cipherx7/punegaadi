export type AccountRole = 'buyer' | 'dealer';
export type PhoneLookupRole = AccountRole | 'new';

export interface PhoneRoleDecision {
  role: PhoneLookupRole;
  exists: boolean;
  hasDealerProfile: boolean;
}

/**
 * Pure role-resolution rule for a verified/normalized E.164 phone number.
 * Priority:
 * 1. An existing row in `dealers` bound to `phone:<e164>` is always a dealer with a profile.
 * 2. Otherwise, an existing row in `phone_accounts` returns its stored role ('dealer' or 'buyer').
 * 3. Otherwise, the number is 'new' (unregistered).
 */
export function resolvePhoneRoleDecision(input: {
  hasDealerProfile: boolean;
  storedAccountRole: AccountRole | null;
}): PhoneRoleDecision {
  if (input.hasDealerProfile) {
    return {
      role: 'dealer',
      exists: true,
      hasDealerProfile: true,
    };
  }

  if (input.storedAccountRole === 'dealer') {
    return {
      role: 'dealer',
      exists: true,
      hasDealerProfile: false,
    };
  }

  if (input.storedAccountRole === 'buyer') {
    return {
      role: 'buyer',
      exists: true,
      hasDealerProfile: false,
    };
  }

  return {
    role: 'new',
    exists: false,
    hasDealerProfile: false,
  };
}

export function parseRequestedAccountRole(value: unknown): AccountRole | null {
  if (value === 'buyer' || value === 'dealer') {
    return value;
  }
  return null;
}

/**
 * Determines which role session to issue after verifying a unified phone OTP.
 * - Existing dealers always sign in as 'dealer' (never silently downgraded).
 * - Existing buyers stay 'buyer' unless they explicitly choose 'dealer' to upgrade.
 * - Brand-new numbers use their chosen role, defaulting to 'buyer'.
 */
export function resolveEffectiveVerifyRole(
  detected: PhoneRoleDecision,
  requestedRole: AccountRole | null
): AccountRole {
  if (detected.role === 'dealer') {
    return 'dealer';
  }
  if (detected.role === 'buyer') {
    return requestedRole === 'dealer' ? 'dealer' : 'buyer';
  }
  return requestedRole === 'dealer' ? 'dealer' : 'buyer';
}
