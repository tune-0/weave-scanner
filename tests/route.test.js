import assert from 'node:assert/strict';
import test from 'node:test';
import { tabFromHash } from '../src/app/route.js';

test('tabFromHash finds the tab however the hash is written', () => {
  assert.equal(tabFromHash('#history'), 'history');
  assert.equal(tabFromHash('#HISTORY'), 'history');
  assert.equal(tabFromHash('#guide?x=1'), 'guide');
  assert.equal(tabFromHash('#/identify'), 'identify');
  assert.equal(tabFromHash('#scan'), 'scan');
});

test('tabFromHash opens Scan for anything unknown', () => {
  for (const hash of ['', '#', '#nonsense', '#histor', undefined]) assert.equal(tabFromHash(hash), 'scan');
});
