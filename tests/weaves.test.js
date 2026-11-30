import assert from 'node:assert/strict';
import test from 'node:test';
import { identifyWeave } from '../src/engine/index.js';

const mod = (value, n) => ((value % n) + n) % n;
const fold = (value, half) => (mod(value, 2 * half) < half ? mod(value, 2 * half) : 2 * half - 1 - mod(value, 2 * half));
const draftOf = (warpUp, size = 24) =>
  Array.from({ length: size }, (_, y) => Uint8Array.from({ length: size }, (_, x) => (warpUp(x, y) ? 1 : 0)));

const CASES = [
  ['2/2 herringbone twill', (x, y) => (fold(x, 4) + y) % 4 < 2],
  ['2/2 broken twill', (x, y) => (x + fold(y, 4)) % 4 < 2],
  ['2/2 diamond twill', (x, y) => (fold(x, 4) + fold(y, 4)) % 4 < 2],
  ['Warp rib', (x, y) => (x + Math.floor(y / 2)) % 2 === 0],
  ['Weft rib', (x, y) => (Math.floor(x / 2) + y) % 2 === 0],
  ['2/2 twill (S)', (x, y) => mod(x - y, 4) < 2],
];

for (const [name, warpUp] of CASES) {
  test(`names ${name}`, () => {
    const weave = identifyWeave(draftOf(warpUp));
    assert.ok(weave.recognised);
    assert.ok(weave.name.toLowerCase().includes(name.toLowerCase()), weave.name);
  });
}
