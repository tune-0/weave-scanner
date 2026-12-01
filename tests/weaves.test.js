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

test('identifyWeave ranks every weave type, best first', async () => {
  const { weaveType } = await import('../src/engine/index.js');
  const twill = identifyWeave(draftOf((x, y) => (x + y) % 4 < 2));
  assert.deepEqual(twill.types.map((type) => type.name).sort(), ['Basket', 'Bedford cord', 'Honeycomb', 'Huckaback', 'Plain', 'Rib', 'Satin', 'Twill']);
  assert.equal(twill.types[0].name, 'Twill');
  assert.ok(twill.types.every((type, i, all) => i === 0 || all[i - 1].score >= type.score));
  assert.equal(weaveType('Weft rib (3 ends together)'), 'Rib');
  assert.equal(weaveType('8-end sateen (step 3, weft-faced)'), 'Satin');
  assert.equal(weaveType('2/2 herringbone twill (reverses every 4 ends)'), 'Twill');
});

test('every library weave is named as itself, and the new textured weaves are recognised', async () => {
  const { libraryTiles } = await import('../src/engine/index.js');
  for (const entry of libraryTiles()) {
    const grid = Array.from({ length: 36 }, (_, y) => Uint8Array.from({ length: 36 }, (_, x) => entry.tile[y % entry.height][x % entry.width]));
    const weave = identifyWeave(grid);
    assert.equal(weave.recognised, true, entry.name);
    assert.equal(weave.score, 1, entry.name);
  }
  for (const [name, type] of [['Honeycomb weave (waffle)', 'Honeycomb'], ['Huckaback weave', 'Huckaback'], ['Bedford cord weave (lengthwise cords)', 'Bedford cord']]) {
    const entry = libraryTiles().find((item) => item.name === name);
    const grid = Array.from({ length: 36 }, (_, y) => Uint8Array.from({ length: 36 }, (_, x) => entry.tile[y % entry.height][x % entry.width]));
    assert.equal(identifyWeave(grid).best, name);
    assert.equal(identifyWeave(grid).types[0].name, type);
  }
});

test('the scanner tiles for honeycomb, huckaback and Bedford match the Guide diagrams', async () => {
  const { libraryTiles } = await import('../src/engine/index.js');
  const { DIAGRAMS } = await import('../src/app/diagrams.js');
  for (const [id, prefix] of [['honeycomb', 'Honeycomb'], ['huckaback', 'Huckaback'], ['bedford', 'Bedford']]) {
    const entry = libraryTiles().find((item) => item.name.startsWith(prefix));
    const { tile } = DIAGRAMS[id];
    assert.equal(entry.width, tile.w, id);
    assert.equal(entry.height, tile.h, id);
    for (let y = 0; y < tile.h; y++) for (let x = 0; x < tile.w; x++) assert.equal(entry.tile[y][x] === 1, tile.on(x, y), `${id} ${x},${y}`);
  }
});
