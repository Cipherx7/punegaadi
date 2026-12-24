import test from 'node:test';
import assert from 'node:assert/strict';
import { NextResponse } from 'next/server';
import { getPublishBlockers, parseCarMutationPayload } from './car-validation';
import { buildBrowseQueryString, parseBrowseFilters } from './browse-filters';
import { clearDealerSessionCookie, DEALER_SESSION_COOKIE, getSessionSecret, isTestOtpBypassAllowed } from './session';

const car = {
  regNumber: 'MH12AB1234', make: 'Tata', model: 'Nexon',
  year: new Date().getFullYear(), fuel: 'Petrol', transmission: 'Manual',
  kmDriven: 12000, priceInr: 500000, status: 'active',
  photos: [{ url: 'https://example.com/car.jpg', kind: 'front' }],
};

test('UI and server reject future manufacturing years without silently changing them', () => {
  const year = new Date().getFullYear() + 2;
  assert.ok(getPublishBlockers({ ...car, year, photosCount: 1 }).includes('Valid manufacturing year'));
  assert.equal(parseCarMutationPayload({ ...car, year }).ok, false);
  const valid = parseCarMutationPayload(car);
  assert.equal(valid.ok, true);
  if (valid.ok) assert.equal(valid.data.year, car.year);
});

test('car payload validation rejects non-object JSON', () => {
  for (const value of [null, [], 'car', 1, true]) {
    assert.equal(parseCarMutationPayload(value).ok, false);
  }
});

test('quick publish validation rejects an incomplete stored draft', () => {
  assert.equal(parseCarMutationPayload({ ...car, priceInr: 0, photos: [] }).ok, false);
});

test('browse navigation preserves explicit price overrides alongside a budget', () => {
  const filters = parseBrowseFilters({ budget: '3-6', minPrice: '400000', maxPrice: '550000' });
  const next = parseBrowseFilters(Object.fromEntries(new URLSearchParams(buildBrowseQueryString(filters))));
  assert.deepEqual(next, filters);
});

test('production never enables test login even if the flag is set', () => {
  const original = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: 'production', ALLOW_TEST_OTP: 'true' });
    assert.equal(isTestOtpBypassAllowed(), false);
    Object.assign(process.env, { NODE_ENV: 'test' });
    assert.equal(isTestOtpBypassAllowed(), true);
  } finally {
    process.env = original;
  }
});

test('production requires a configured session secret', () => {
  const original = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: 'production', SESSION_SECRET: '' });
    assert.throws(() => getSessionSecret(), /SESSION_SECRET/);
    process.env.SESSION_SECRET = 'local-test-secret-at-least-32-characters';
    assert.equal(getSessionSecret(), process.env.SESSION_SECRET);
  } finally {
    process.env = original;
  }
});

test('dealer sign out expires both the HTTP and partitioned session cookies', () => {
  const response = new NextResponse();
  clearDealerSessionCookie(response);
  const cookies = response.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  for (const cookie of cookies) {
    assert.ok(cookie.startsWith(`${DEALER_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly;`));
  }
  assert.match(cookies[0], /SameSite=Lax$/);
  assert.match(cookies[1], /Secure; SameSite=None; Partitioned$/);
});
