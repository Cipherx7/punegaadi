import assert from 'node:assert/strict';
import test from 'node:test';
import { readPhoto, savePhoto } from './photo-storage';

test('private photos use authenticated reads and failed metadata writes remove the uploaded object', async t => {
  const env = process.env;
  process.env = { ...env, SUPABASE_URL: 'https://example.test', SUPABASE_SECRET_KEY: 'test' };
  t.after(() => { process.env = env; });
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    requests.push(options.method + ' ' + new URL(url).pathname);
    assert.equal(new Headers(options.headers).get('apikey'), 'test');
    return new Response('image');
  });
  const bytes = Buffer.from('image');
  assert.deepEqual(await readPhoto('old', bytes.toString('base64')), bytes);
  await assert.rejects(savePhoto('new', bytes, 'image/jpeg', async data => {
    assert.equal(data, null);
    throw new Error('DB failed');
  }), /DB failed/);
  assert.deepEqual(await readPhoto('new', null), bytes);
  assert.deepEqual(requests, [
    'POST /storage/v1/object/punegaadi-photos/new',
    'DELETE /storage/v1/object/punegaadi-photos/new',
    'GET /storage/v1/object/authenticated/punegaadi-photos/new',
  ]);
});
