import assert from 'node:assert/strict';
import test from 'node:test';
import { saveFile, savedMessage } from '../src/app/download.js';

const blob = new Blob(['x'], { type: 'text/plain' });

function fakeNav({ canShare = true, share } = {}) {
  const calls = [];
  return { calls, canShare: () => canShare, share: async (data) => (calls.push(data), share?.()) };
}

test('on a touch device that can share files, the share sheet opens', async () => {
  const nav = fakeNav();
  assert.equal(await saveFile('a.wif', blob, { nav, touch: true }), 'shared');
  assert.equal(nav.calls.length, 1);
  assert.equal(nav.calls[0].files[0].name, 'a.wif');
});

test('closing the share sheet is not an error and does not download', async () => {
  const nav = fakeNav({ share: () => Promise.reject(Object.assign(new Error('closed'), { name: 'AbortError' })) });
  assert.equal(await saveFile('a.wif', blob, { nav, touch: true }), 'cancelled');
});

test('messages: nothing is said after a cancel', () => {
  assert.equal(savedMessage('cancelled', 'WIF'), '');
  assert.equal(savedMessage('shared', 'WIF'), 'WIF shared');
  assert.equal(savedMessage('downloaded', 'PNG'), 'PNG saved');
});
