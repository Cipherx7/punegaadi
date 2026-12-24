import test from 'node:test';
import assert from 'node:assert/strict';
import { getClientIp } from './rate-limit';
import { postMagicLinkEmail } from './sms-webhook';

test('untrusted forwarded addresses cannot select another rate-limit bucket', () => {
  const original = process.env.TRUSTED_CLIENT_IP_HEADER;
  try {
    delete process.env.TRUSTED_CLIENT_IP_HEADER;
    const request = { headers: new Headers({ 'x-forwarded-for': '203.0.113.1', 'x-real-ip': '203.0.113.2' }) };
    assert.equal(getClientIp(request), 'unknown');
    process.env.TRUSTED_CLIENT_IP_HEADER = 'x-real-ip';
    assert.equal(getClientIp(request), '203.0.113.2');
    request.headers.set('x-real-ip', '203.0.113.2, 203.0.113.3');
    assert.equal(getClientIp(request), 'unknown');
  } finally {
    if (original === undefined) delete process.env.TRUSTED_CLIENT_IP_HEADER;
    else process.env.TRUSTED_CLIENT_IP_HEADER = original;
  }
});

test('email delivery requires canonical origin, checks status and rejects redirects', async () => {
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  try {
    Object.assign(process.env, { APP_URL: 'https://punegaadi.example', EMAIL_WEBHOOK_URL: 'https://mail.example/send' });
    let status = 200;
    globalThis.fetch = async (_url, options) => {
      assert.equal(options?.redirect, 'error');
      const payload = JSON.parse(String(options?.body));
      assert.equal(payload.link, 'https://punegaadi.example/api/dealer/auth/magic?id=test');
      assert.equal(payload.event, 'dealer.magic_link');
      return new Response('', { status });
    };
    const input = { role: 'dealer' as const, email: 'demo@example.com', magicPath: '/api/dealer/auth/magic?id=test', expiresInSeconds: 600 };
    assert.deepEqual(await postMagicLinkEmail(input), { configured: true, ok: true });
    status = 500;
    assert.deepEqual(await postMagicLinkEmail(input), { configured: true, ok: false });
    delete process.env.APP_URL;
    assert.deepEqual(await postMagicLinkEmail(input), { configured: true, ok: false });
    delete process.env.EMAIL_WEBHOOK_URL;
    assert.deepEqual(await postMagicLinkEmail(input), { configured: false, ok: false });
  } finally {
    globalThis.fetch = originalFetch;
    process.env = env;
  }
});
