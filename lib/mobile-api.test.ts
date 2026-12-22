import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSessionToken,
  extractBearerToken,
  parseSessionToken,
  verifyMutationOrigin,
} from './session';
import {
  createBuyerSessionToken,
  parseBuyerSessionToken,
} from './buyer-session';

function makeRequest(headerRecord: Record<string, string>) {
  return { headers: new Headers(headerRecord) };
}

test('extractBearerToken parses valid Bearer headers and rejects malformed values', () => {
  assert.equal(extractBearerToken('Bearer abc.def'), 'abc.def');
  assert.equal(extractBearerToken('bearer token_123'), 'token_123');
  assert.equal(extractBearerToken('Basic abc123'), null);
  assert.equal(extractBearerToken('Bearer '), null);
  assert.equal(extractBearerToken('Bearer two parts'), null);
  assert.equal(extractBearerToken(null), null);
});

test('verifyMutationOrigin enforces browser CSRF checks while permitting native mobile Bearer and cookieless calls', () => {
  // Same-origin browser request
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        origin: 'https://punegaadi.in',
        host: 'punegaadi.in',
        cookie: 'pg_dealer_session=abc',
      })
    ),
    true
  );

  // Cross-origin browser request (MUST be blocked even if Bearer or X-Requested-With is spoofed)
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        origin: 'https://evil.example',
        host: 'punegaadi.in',
        cookie: 'pg_dealer_session=abc',
      })
    ),
    false
  );

  // Cookie request without Origin and without X-Requested-With / Bearer (CSRF blocked)
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        host: 'punegaadi.in',
        cookie: 'pg_dealer_session=abc',
      })
    ),
    false
  );

  // Cookie request with explicit X-Requested-With: fetch
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        host: 'punegaadi.in',
        cookie: 'pg_dealer_session=abc',
        'x-requested-with': 'fetch',
      })
    ),
    true
  );

  // Native Android request with Authorization: Bearer (no Origin)
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        host: 'punegaadi.in',
        authorization: 'Bearer payload.sig',
      })
    ),
    true
  );

  // Native Android pre-auth request (no Origin, no Cookie)
  assert.equal(
    verifyMutationOrigin(
      makeRequest({
        host: 'punegaadi.in',
      })
    ),
    true
  );
});

test('Bearer session tokens maintain strict isolation between dealer and buyer scopes', () => {
  const dealerToken = createSessionToken({
    userId: 'phone:+919822012345',
    channel: 'phone',
    identifier: '+919822012345',
  });
  const buyerToken = createBuyerSessionToken({
    phone: '+919822012345',
    name: 'Aarav',
  });

  assert.ok(parseSessionToken(dealerToken));
  assert.equal(parseBuyerSessionToken(dealerToken), null);

  assert.ok(parseBuyerSessionToken(buyerToken));
  assert.equal(parseSessionToken(buyerToken), null);
});
