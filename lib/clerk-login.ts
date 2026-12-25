'use client';

import { useEffect, useRef } from 'react';
import { useClerk } from '@clerk/nextjs';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { normalizeEmail, normalizeIndianPhone } from './dealer-utils';

function getClerk() {
  const clerk = (window as Window & { Clerk?: ReturnType<typeof useClerk> }).Clerk;
  if (!clerk?.loaded) throw new Error('Sign-in is unavailable. Please try again shortly.');
  return clerk;
}

export function loginError(error: unknown, role: 'buyer' | 'dealer') {
  const message = isClerkAPIResponseError(error)
    ? error.errors[0]?.message
    : error instanceof Error ? error.message : undefined;
  if (message && /unsupported country code\s*\+91\b/i.test(message)) {
    return role === 'dealer'
      ? 'SMS sign-in is currently unavailable in India. Choose Email link to sign in.'
      : 'SMS sign-in is currently unavailable in India. Please try again later.';
  }
  return message || 'Could not sign in. Please try again.';
}

export async function requestLogin(channel: 'phone' | 'email', input: string) {
  const identifier = channel === 'phone' ? normalizeIndianPhone(input) : normalizeEmail(input);
  if (!identifier) throw new Error(channel === 'phone' ? 'Enter a valid mobile number.' : 'Enter a valid email address.');
  const client = getClerk().client;
  let signIn;
  const redirectUrl = new URL('/dealer/login/verify', window.location.origin).href;
  try {
    signIn = await client.signIn.create({ identifier });
  } catch (error) {
    if (!isClerkAPIResponseError(error) || error.errors[0]?.code !== 'form_identifier_not_found') throw error;
    const signUp = await client.signUp.create(channel === 'phone' ? { phoneNumber: identifier } : { emailAddress: identifier });
    if (channel === 'phone') await signUp.preparePhoneNumberVerification({ strategy: 'phone_code' });
    else await signUp.prepareEmailAddressVerification({ strategy: 'email_link', redirectUrl });
    return { identifier, flow: 'signup' as const };
  }

  const factor = signIn.supportedFirstFactors?.find(f =>
    f.strategy === (channel === 'phone' ? 'phone_code' : 'email_link')
  );
  if (factor?.strategy === 'phone_code') {
    await signIn.prepareFirstFactor({ strategy: 'phone_code', phoneNumberId: factor.phoneNumberId });
  } else if (factor?.strategy === 'email_link') {
    await signIn.prepareFirstFactor({ strategy: 'email_link', emailAddressId: factor.emailAddressId, redirectUrl });
  } else {
    throw new Error('This sign-in method is unavailable for your account.');
  }
  return { identifier, flow: 'signin' as const };
}

export async function verifyPhone(flow: 'signup' | 'signin', code: string, phone: string, role: 'buyer' | 'dealer', name?: string) {
  const clerk = getClerk();
  const result = flow === 'signup'
    ? await clerk.client.signUp.attemptPhoneNumberVerification({ code })
    : await clerk.client.signIn.attemptFirstFactor({ strategy: 'phone_code', code });
  if (result.status !== 'complete' || !result.createdSessionId) throw new Error('Additional verification is required.');
  await clerk.setActive({ session: result.createdSessionId, navigate: () => {} });
  return exchangeSession('phone', phone, role, name);
}

async function exchangeSession(channel: 'phone' | 'email', identifier: string, role: 'buyer' | 'dealer', name?: string) {
  const clerk = getClerk();
  const session = clerk.session;
  if (!session) throw new Error('Please sign in again.');
  try {
    const token = await session.getToken();
    if (!token) throw new Error('Please sign in again.');
    const response = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel, identifier, role, name, portal: true }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'Could not sign in.');
    return data;
  } finally {
    // Clerk verifies identity. PuneGaadi keeps separate buyer and dealer sessions.
    await clerk.signOut(() => {}, { sessionId: session.id });
  }
}

export function VerifyDealerEmail() {
  const clerk = useClerk();
  const started = useRef(false);

  useEffect(() => {
    if (!clerk.loaded || started.current) return;
    started.current = true;
    const invalid = '/dealer/login?error=invalid_link';
    clerk.handleEmailLinkVerification({
      redirectUrlComplete: '/dealer',
      redirectUrl: invalid,
      onVerifiedOnOtherDevice: () => window.location.replace(invalid),
    }, async path => {
      const email = clerk.user?.primaryEmailAddress?.emailAddress;
      if (new URL(path, window.location.origin).pathname !== '/dealer' || !email) throw new Error('Invalid link');
      const result = await exchangeSession('email', email.toLowerCase(), 'dealer');
      window.location.replace(result.redirectTo);
    }).catch(() => window.location.replace(invalid));
  }, [clerk, clerk.loaded]);

  return null;
}
