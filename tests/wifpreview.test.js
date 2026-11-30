import assert from 'node:assert/strict';
import test from 'node:test';
import { describeForPreview } from '../src/app/wifpreview.js';

test('plain weave previews as 2 shafts and 2 treadles', () => {
  const tile = [Uint8Array.from([1, 0]), Uint8Array.from([0, 1])];
  const lines = describeForPreview(tile);
  assert.equal(lines.summary, '2 shafts, 2 treadles');
  assert.equal(lines.threading, '1 2');
  assert.equal(lines.treadling, '1 2');
  assert.deepEqual(lines.tieup, ['Treadle 1: shafts 1', 'Treadle 2: shafts 2']);
});
