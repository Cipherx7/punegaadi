import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import sharp from 'sharp';
import { databaseRateLimiter } from '../lib/rate-limit-store.ts';
import { createPool } from '../src/db/index.ts';

const base = process.env.APP_URL;
assert.equal(base, 'http://127.0.0.1:3000', 'Run only against the isolated local app');
assert.equal(process.env.SQL_DB_NAME, 'punegaadi_local', 'Run only against the isolated test database');
const pool = new pg.Pool({ host: process.env.SQL_HOST, port: Number(process.env.SQL_PORT), database: process.env.SQL_DB_NAME,
  user: process.env.SQL_ADMIN_USER, password: process.env.SQL_ADMIN_PASSWORD });
const suffix = randomUUID().slice(0, 8);
const dealerIds = [];
const phones = ['+919999100001', '+919999100002', '+919999100003'];
const emails = [`review-${suffix}@example.test`];
const auth = token => ({ authorization: `Bearer ${token}` });
async function api(path, { method = 'GET', body, headers = {}, status = 200 } = {}) {
  const res = await fetch(base + path, { method, headers: { ...headers, ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const data = await res.json();
  assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
  return { data, res };
}
async function login(phone, role) {
  const { data: challenge } = await api('/api/auth/request', { method: 'POST', body: { phone } });
  assert.match(challenge.previewCode, /^\d{6}$/);
  const payload = { challengeId: challenge.challengeId, code: challenge.previewCode, role, name: 'Local Review' };
  const { data } = await api('/api/auth/verify', { method: 'POST', body: payload });
  await api('/api/auth/verify', { method: 'POST', body: payload, status: 400 });
  return data.token;
}
async function upload(token, path, mime = 'image/jpeg') {
  const image = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#246' } }).jpeg().toBuffer();
  const body = new FormData(); body.set('file', new Blob([image], { type: mime }), 'local-review.jpg');
  return (await api(path, { method: 'POST', body, headers: auth(token), status: 201 })).data;
}
try {
  await pool.query("DELETE FROM dealers WHERE user_id = ANY($1::text[]) AND slug LIKE 'local-review-%'", [phones.map(p => `phone:${p}`)]);
  await pool.query('DELETE FROM rate_limit_buckets');
  const first = databaseRateLimiter(`integration-${suffix}`, 60_000, 5);
  const second = databaseRateLimiter(`integration-${suffix}`, 60_000, 5);
  const limits = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? first : second).check('same-client')));
  assert.equal(limits.filter(x => x.allowed).length, 5);
  assert.ok(limits.filter(x => !x.allowed).every(x => x.retryAfterSeconds > 0));
  console.log('PASS shared atomic rate limit across independent callers');

  const dealerToken = await login(phones[0], 'dealer');
  const otherToken = await login(phones[1], 'dealer');
  const buyerToken = await login(phones[2], 'buyer');
  await api('/api/auth/me', { headers: auth(buyerToken) });
  await api('/api/dealer/cars', { status: 401 });
  await api('/api/dealer/cars', { headers: auth(buyerToken), status: 401 });
  for (const [index, token] of [dealerToken, otherToken].entries()) {
    const { data } = await api('/api/dealer/onboarding', { method: 'POST', headers: auth(token), status: 201, body: {
      name: `Local Review ${index}`, slug: `local-review-${suffix}-${index}`, contactName: 'Local Reviewer',
      phone: phones[index], whatsappNumber: phones[index], area: 'Baner', address: 'Local test showroom, Baner, Pune',
      pincode: '411045', mapUrl: 'https://maps.google.com/?q=Baner+Pune', sellerType: 'dealer',
    } });
    dealerIds.push(data.dealer.id);
  }
  console.log('PASS buyer/dealer OTP login, replay rejection, onboarding and role isolation');

  const photo = await upload(dealerToken, '/api/dealer/photos/upload');
  assert.equal((await fetch(base + photo.url)).status, 404);
  assert.equal((await fetch(base + photo.url, { headers: auth(otherToken) })).status, 404);
  assert.equal((await fetch(base + photo.url, { headers: auth(dealerToken) })).status, 200);
  const doc = await upload(dealerToken, '/api/dealer/verification-doc/upload');
  assert.equal((await fetch(base + doc.url)).status, 401);
  assert.equal((await fetch(base + doc.url, { headers: auth(otherToken) })).status, 404);
  await api('/api/dealer/profile', { method: 'PATCH', headers: auth(otherToken), status: 400, body: { section: 'verification', verificationDocUrl: doc.url } });
  await api('/api/dealer/profile', { method: 'PATCH', headers: auth(dealerToken), body: {
    section: 'verification', tradeCertNo: 'LOCAL-REVIEW-TEST', verificationDocUrl: doc.url,
  } });
  const adminChallenge = (await api('/api/admin/auth/request', { method: 'POST', body: { channel: 'phone', phone: '9999900000' } })).data;
  const { res: adminRes } = await api('/api/admin/auth/verify', { method: 'POST', body: { challengeId: adminChallenge.challengeId, code: adminChallenge.previewCode } });
  const adminCookie = adminRes.headers.getSetCookie().map(x => x.split(';')[0]).join('; ');
  assert.ok(adminCookie.includes('pg_admin_session='));
  await api(`/api/admin/dealers/${dealerIds[0]}/verification`, { method: 'POST', headers: { cookie: adminCookie, Origin: base }, body: { decision: 'approve', note: 'Local test only' } });
  console.log('PASS private photo/document access, dealer submission and admin verification');

  const car = { regNumber: 'MH12ZX9001', make: 'Tata', model: 'Nexon', year: 2023, fuel: 'Petrol', transmission: 'Manual',
    kmDriven: 12000, ownerCount: 1, priceInr: 650000, bodyType: 'suv', status: 'draft', plateVisibility: 'hidden',
    photos: [{ url: photo.url, kind: 'front' }] };
  await api('/api/dealer/cars', { method: 'POST', headers: auth(otherToken), body: car, status: 400 });
  await api('/api/dealer/cars', { method: 'POST', headers: { ...auth(dealerToken), Origin: 'https://untrusted.example' }, body: car, status: 403 });
  const draft = (await api('/api/dealer/cars', { method: 'POST', headers: auth(dealerToken), body: { ...car, priceInr: 0, photos: [] }, status: 201 })).data.car;
  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(dealerToken), body: { status: 'active' }, status: 400 });
  await api(`/api/dealer/cars/${draft.id}`, { headers: auth(otherToken), status: 404 });
  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(otherToken), body: { status: 'sold' }, status: 404 });
  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(dealerToken), body: { ...car, fullUpdate: true } });
  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(dealerToken), body: { status: 'active' } });
  const publicPhoto = await fetch(base + photo.url);
  assert.equal(publicPhoto.status, 200);
  assert.match(publicPhoto.headers.get('cache-control'), /no-store/);
  const inventory = (await api('/api/inventory')).data;
  assert.ok(inventory.items.some(x => x.id === draft.id));
  const published = inventory.items.find(x => x.id === draft.id);
  assert.equal(published.regNumber, null);
  assert.equal((await fetch(`${base}/${published.publicSlug}`)).status, 200);
  console.log('PASS draft validation, publication, hidden plate privacy, public inventory and detail page');

  await pool.query("ALTER TABLE car_photos ADD CONSTRAINT integration_photo_failure CHECK (url <> 'https://example.test/rollback.jpg') NOT VALID");
  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(dealerToken), body: {
    ...car, fullUpdate: true, priceInr: 1, photos: [{ url: 'https://example.test/rollback.jpg', kind: 'front' }],
  }, status: 500 });
  const { rows: [unchanged] } = await pool.query('SELECT price_inr, status FROM cars WHERE id = $1', [draft.id]);
  assert.equal(unchanged.price_inr, car.priceInr); assert.equal(unchanged.status, 'active');
  const { rows: photos } = await pool.query('SELECT url FROM car_photos WHERE car_id = $1', [draft.id]);
  assert.equal(photos[0].url, photo.url);
  await api('/api/dealer/cars', { method: 'POST', headers: auth(dealerToken), body: {
    ...car, regNumber: 'MH12ZX9002', photos: [{ url: 'https://example.test/rollback.jpg', kind: 'front' }],
  }, status: 500 });
  assert.equal((await pool.query("SELECT id FROM cars WHERE reg_number = 'MH12ZX9002' AND dealer_id = $1", [dealerIds[0]])).rowCount, 0);
  await pool.query('ALTER TABLE car_photos DROP CONSTRAINT integration_photo_failure');
  console.log('PASS transaction rollback for failed photo replacement and new listing');

  await api(`/api/dealer/cars/${draft.id}`, { method: 'PATCH', headers: auth(dealerToken), body: { status: 'sold' } });
  assert.equal((await fetch(base + photo.url)).status, 404);
  await api(`/api/dealer/cars/${draft.id}`, { method: 'DELETE', headers: auth(dealerToken) });
  console.log('PASS sold photo withdrawal and listing deletion');

  const email = (await api('/api/dealer/auth/request', { method: 'POST', body: { channel: 'email', email: emails[0] } })).data;
  assert.match(email.previewMagicPath, /^\/api\/dealer\/auth\/magic/);
  assert.equal((await fetch(base + email.previewMagicPath, { redirect: 'manual' })).status, 307);
  console.log('PASS local email magic-link login');
  await pool.query('REVOKE SELECT ON cars, rate_limit_buckets FROM punegaadi_app');
  try {
    await api('/api/inventory', { status: 503 });
    await api('/api/auth/request', { method: 'POST', body: { phone: phones[0] }, status: 500 });
  } finally {
    await pool.query('GRANT SELECT ON cars, rate_limit_buckets TO punegaadi_app');
  }
  await api('/api/inventory');
  console.log('PASS unavailable database tables return errors; rate limiting fails closed; inventory recovers');
  console.log('All local integration checks passed. External SMS/email delivery, Maps and vehicle providers need real credentials.');
} finally {
  await pool.query('ALTER TABLE car_photos DROP CONSTRAINT IF EXISTS integration_photo_failure');
  await pool.query('DELETE FROM dealers WHERE id = ANY($1::uuid[])', [dealerIds]);
  await pool.query('DELETE FROM phone_accounts WHERE phone = ANY($1::text[])', [phones]);
  await pool.query('DELETE FROM auth_challenges WHERE identifier = ANY($1::text[])', [[...phones, ...emails, '+919999900000']]);
  await pool.query('DELETE FROM rate_limit_buckets WHERE key LIKE $1', [`integration-${suffix}:%`]);
  await pool.end();
  await createPool().end();
}
