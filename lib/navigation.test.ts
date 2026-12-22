import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNavItemActive,
  normalizeFallbackHref,
  resolveBackNavigationAction,
} from './navigation';

test('resolveBackNavigationAction uses history_back for in-app soft navigation', () => {
  const res = resolveBackNavigationAction({
    referrer: '',
    currentOrigin: 'https://punegaadi.in',
    currentHref: 'https://punegaadi.in/MH12AB1234',
    internalNavCount: 2,
    hasSoftNavState: true,
    fallbackHref: '/cars',
  });
  assert.deepEqual(res, { mode: 'history_back' });
});

test('resolveBackNavigationAction uses history_back for same-origin cross-page referrer', () => {
  const res = resolveBackNavigationAction({
    referrer: 'https://punegaadi.in/d/shree-automobiles',
    currentOrigin: 'https://punegaadi.in',
    currentHref: 'https://punegaadi.in/MH12AB1234',
    internalNavCount: 1,
    hasSoftNavState: false,
    fallbackHref: '/cars',
  });
  assert.deepEqual(res, { mode: 'history_back' });
});

test('resolveBackNavigationAction falls back to /cars on external referrer or direct open', () => {
  const external = resolveBackNavigationAction({
    referrer: 'https://l.whatsapp.com/',
    currentOrigin: 'https://punegaadi.in',
    currentHref: 'https://punegaadi.in/MH12AB1234',
    internalNavCount: 1,
    hasSoftNavState: false,
    fallbackHref: '/cars',
  });
  assert.deepEqual(external, { mode: 'push', href: '/cars' });

  const direct = resolveBackNavigationAction({
    referrer: '',
    currentOrigin: 'https://punegaadi.in',
    currentHref: 'https://punegaadi.in/MH12AB1234',
    internalNavCount: 1,
    hasSoftNavState: false,
    fallbackHref: '/cars',
  });
  assert.deepEqual(direct, { mode: 'push', href: '/cars' });

  const reloaded = resolveBackNavigationAction({
    referrer: 'https://punegaadi.in/MH12AB1234',
    currentOrigin: 'https://punegaadi.in',
    currentHref: 'https://punegaadi.in/MH12AB1234',
    internalNavCount: 1,
    hasSoftNavState: false,
    fallbackHref: '/cars',
  });
  assert.deepEqual(reloaded, { mode: 'push', href: '/cars' });
});

test('normalizeFallbackHref rejects external or protocol-relative URLs', () => {
  assert.equal(normalizeFallbackHref('//evil.com'), '/cars');
  assert.equal(normalizeFallbackHref('https://evil.com'), '/cars');
  assert.equal(normalizeFallbackHref('/dealers'), '/dealers');
});

test('isNavItemActive matches home, cars, and dealer showroom subroutes cleanly', () => {
  assert.equal(isNavItemActive('/', '/'), true);
  assert.equal(isNavItemActive('/cars', '/'), false);
  assert.equal(isNavItemActive('/cars', '/cars'), true);
  assert.equal(isNavItemActive('/d/shree-automobiles', '/dealers'), true);
  assert.equal(isNavItemActive('/dealers', '/dealers'), true);
  assert.equal(isNavItemActive('/MH12AB1234', '/cars'), false);
});
