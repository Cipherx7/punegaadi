import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanAndCorrectScannedPlate,
  isHttpsRequest,
  isJpegMagicBytes,
  parseGeminiPlateResponse,
} from './plate-scan-utils';
import { createRateLimiter } from './rate-limit';

test('cleanAndCorrectScannedPlate normalizes spaces, hyphens, and lowercase', () => {
  assert.equal(cleanAndCorrectScannedPlate('  mh-12 ab 1234 '), 'MH12AB1234');
  assert.equal(cleanAndCorrectScannedPlate('22 bh 1234 aa'), '22BH1234AA');
  assert.equal(cleanAndCorrectScannedPlate('dl 1 c ab 9999'), 'DL1CAB9999');
  assert.equal(cleanAndCorrectScannedPlate('mh1a1234'), 'MH1A1234');
});

test('cleanAndCorrectScannedPlate repairs positional look-alikes O<->0, I<->1, B<->8, S<->5, Z<->2', () => {
  // Digit position errors: O->0, I->1, B->8, S->5, Z->2
  assert.equal(cleanAndCorrectScannedPlate('MHI2AB1234'), 'MH12AB1234');
  assert.equal(cleanAndCorrectScannedPlate('MHO2AB1234'), 'MH02AB1234');
  assert.equal(cleanAndCorrectScannedPlate('MH12ABISZO'), 'MH12AB1520');
  assert.equal(cleanAndCorrectScannedPlate('MH12ABB12O'), 'MH12AB8120');

  // Letter position errors: 0->O, 1->I, 8->B, 5->S, 2->Z
  assert.equal(cleanAndCorrectScannedPlate('MH12A81234'), 'MH12AB1234');
  assert.equal(cleanAndCorrectScannedPlate('MH12011234'), 'MH12OI1234');
  assert.equal(cleanAndCorrectScannedPlate('5H12251234'), 'SH12ZS1234');

  // BH-series positional fixes
  assert.equal(cleanAndCorrectScannedPlate('2Z8H1O34AA'), '22BH1034AA');
  assert.equal(cleanAndCorrectScannedPlate('22BH123408'), '22BH1234OB');
});

test('cleanAndCorrectScannedPlate prefers exact match without over-correcting ambiguous lengths', () => {
  // 10 chars LL D LLL DDDD vs LL DD LL DDDD
  assert.equal(cleanAndCorrectScannedPlate('DL1CAB1234'), 'DL1CAB1234');
  assert.equal(cleanAndCorrectScannedPlate('MH12AB1234'), 'MH12AB1234');
});

test('cleanAndCorrectScannedPlate rejects non-plate strings', () => {
  assert.equal(cleanAndCorrectScannedPlate(null), null);
  assert.equal(cleanAndCorrectScannedPlate(''), null);
  assert.equal(cleanAndCorrectScannedPlate('MH12'), null);
  assert.equal(cleanAndCorrectScannedPlate('PUNEGADI'), null);
  assert.equal(cleanAndCorrectScannedPlate('MH12!AB1234'), null);
  assert.equal(cleanAndCorrectScannedPlate('22XY1234AA'), null);
});

test('parseGeminiPlateResponse parses JSON and markdown-wrapped JSON safely', () => {
  assert.deepEqual(
    parseGeminiPlateResponse('{"plate":"mh 12 ab 1234","confidence":0.94}'),
    { plate: 'MH12AB1234', confidence: 0.94 }
  );

  assert.deepEqual(
    parseGeminiPlateResponse('```json\n{"plate":"MHI2A81234","confidence":1.4}\n```'),
    { plate: 'MH12AB1234', confidence: 1 }
  );

  assert.deepEqual(
    parseGeminiPlateResponse('{"plate":"INVALID","confidence":0.8}'),
    { plate: null, confidence: 0 }
  );

  assert.deepEqual(parseGeminiPlateResponse('not json'), {
    plate: null,
    confidence: 0,
  });
});

test('isJpegMagicBytes validates JPEG FF D8 FF signature only', () => {
  assert.equal(isJpegMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(isJpegMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), false);
  assert.equal(isJpegMagicBytes(new Uint8Array([0x52, 0x49, 0x46, 0x46])), false);
  assert.equal(isJpegMagicBytes(new Uint8Array([0xff, 0xd8])), false);
});

test('isHttpsRequest enforces HTTPS on non-local hosts and allows localhost dev', () => {
  assert.equal(
    isHttpsRequest({ forwardedProto: 'https', host: 'punegaadi.in', urlProtocol: 'http:' }),
    true
  );
  assert.equal(
    isHttpsRequest({ forwardedProto: 'http', host: 'punegaadi.in', urlProtocol: 'http:' }),
    false
  );
  assert.equal(
    isHttpsRequest({ forwardedProto: 'http', host: 'localhost:3000', urlProtocol: 'http:' }),
    true
  );
  assert.equal(
    isHttpsRequest({ forwardedProto: null, host: 'punegaadi.in', urlProtocol: 'http:' }),
    false
  );
  assert.equal(
    isHttpsRequest({ forwardedProto: null, host: 'localhost:3000', urlProtocol: 'http:' }),
    true
  );
});

test('plate scan rate limiter enforces 20 scans per dealer per hour', () => {
  const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 20 });
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < 20; i += 1) {
    assert.equal(limiter.check('dealer-1', t0 + i * 1000).allowed, true);
  }
  const blocked = limiter.check('dealer-1', t0 + 25_000);
  assert.equal(blocked.allowed, false);
  assert.equal(limiter.check('dealer-2', t0 + 25_000).allowed, true);
  assert.equal(limiter.check('dealer-1', t0 + 60 * 60 * 1000 + 1).allowed, true);
});
