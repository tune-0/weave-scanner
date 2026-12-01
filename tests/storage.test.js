import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { MAX_ENTRIES, addEntry, clearEntries, loadLibrary, removeEntry, tileFromStrings, tileToStrings, willDropOldest } from '../src/app/storage.js';

// A tiny stand-in for the browser's localStorage.
function installStorage({ failWrites = false } = {}) {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error('full');
      data.set(key, value);
    },
    removeItem: (key) => data.delete(key),
  };
}

beforeEach(() => installStorage());

test('entries are saved newest first, and can be removed', () => {
  assert.equal(addEntry({ id: 1, name: 'a' }), true);
  assert.equal(addEntry({ id: 2, name: 'b' }), true);
  assert.deepEqual(loadLibrary().map((entry) => entry.id), [2, 1]);
  removeEntry(2);
  assert.deepEqual(loadLibrary().map((entry) => entry.id), [1]);
});

test('clearEntries empties the library', () => {
  addEntry({ id: 1, name: 'a' });
  assert.equal(clearEntries(), true);
  assert.deepEqual(loadLibrary(), []);
});

test('blocked or full storage is reported, not thrown', () => {
  installStorage({ failWrites: true });
  assert.equal(addEntry({ id: 1, name: 'a' }), false);
  assert.deepEqual(loadLibrary(), []);
});

test('only the newest 40 scans are kept', () => {
  for (let id = 1; id <= 45; id++) addEntry({ id, name: String(id) });
  const entries = loadLibrary();
  assert.equal(entries.length, 40);
  assert.equal(entries[0].id, 45);
});

test('a tile survives a round trip through strings', () => {
  const tile = [Uint8Array.from([1, 0]), Uint8Array.from([0, 1])];
  assert.deepEqual(tileFromStrings(tileToStrings(tile)), tile);
});

test('updateEntry changes one scan and leaves the rest', async () => {
  const { updateEntry } = await import('../src/app/storage.js');
  addEntry({ id: 1, name: 'a' });
  addEntry({ id: 2, name: 'b' });
  assert.equal(updateEntry(1, { label: 'Linen', note: 'hi' }), true);
  const [two, one] = loadLibrary();
  assert.equal(one.label, 'Linen');
  assert.equal(one.name, 'a');
  assert.equal(two.label, undefined);
  assert.equal(updateEntry(99, { label: 'x' }), false);
});

test('willDropOldest is true only when the library is full', () => {
  assert.equal(willDropOldest([]), false);
  assert.equal(willDropOldest(Array.from({ length: MAX_ENTRIES - 1 }, (_, id) => ({ id }))), false);
  assert.equal(willDropOldest(Array.from({ length: MAX_ENTRIES }, (_, id) => ({ id }))), true);
});
