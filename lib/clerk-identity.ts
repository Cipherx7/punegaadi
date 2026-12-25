import type { User } from '@clerk/nextjs/server';
import { normalizeEmail, normalizeIndianPhone } from './dealer-utils';

// Keep existing ownership keys. Never use an editable contact field or an unverified identifier.
export function verifiedIdentifier(user: Pick<User, 'primaryPhoneNumber' | 'primaryEmailAddress'>, channel: 'phone' | 'email') {
  if (channel === 'email') {
    const email = user.primaryEmailAddress;
    return email?.verification?.status === 'verified' ? normalizeEmail(email.emailAddress) : null;
  }
  const phone = user.primaryPhoneNumber;
  return phone?.verification?.status === 'verified' && phone.phoneNumber.startsWith('+91')
    ? normalizeIndianPhone(phone.phoneNumber) : null;
}
