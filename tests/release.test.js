import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bumpCacheVersion, bumpVersion } from '../tools/release.mjs';

test('bumpVersion raises the right part', () => {
  assert.equal(bumpVersion('1.1.0'), '1.1.1');
  assert.equal(bumpVersion('1.1.9', 'minor'), '1.2.0');
  assert.equal(bumpVersion('1.4.2', 'major'), '2.0.0');
  assert.throws(() => bumpVersion('1.1.0', 'huge'));
  assert.throws(() => bumpVersion('one.two.three'));
});

test('bumpCacheVersion raises the cache number in the real sw.js', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const before = Number(sw.match(/weave-scanner-v(\d+)/)[1]);
  assert.match(bumpCacheVersion(sw), new RegExp(`weave-scanner-v${before + 1}'`));
  assert.throws(() => bumpCacheVersion('no cache here'));
});
