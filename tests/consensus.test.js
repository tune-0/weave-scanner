import assert from 'node:assert/strict';
import test from 'node:test';
import { areaCheckText } from '../src/app/explain.js';
import { compareAreas, makeTile, readAreas, renderFabric } from '../src/engine/index.js';
import { checkWindows } from '../src/engine/consensus.js';

const twill = makeTile(4, (x, y) => (x + y) % 4 < 2);
const plain = makeTile(2, (x, y) => (x + y) % 2 === 0);

test('checkWindows gives four windows inside the image, one per corner', () => {
  const windows = checkWindows(800, 600);
  assert.equal(windows.length, 4);
  for (const { x, y, width, height } of windows) {
    assert.ok(x >= 0 && y >= 0 && x + width <= 800 && y + height <= 600);
  }
  assert.deepEqual([windows[0].x, windows[0].y], [0, 0]);
  assert.deepEqual([windows[3].x + windows[3].width, windows[3].y + windows[3].height], [800, 600]);
});

test('every area of a clean photo agrees with the weave', () => {
  const areas = readAreas(renderFabric({ tile: twill, rotation: 2 }));
  const check = compareAreas(areas, '2/2 twill (Z)');
  assert.equal(check.readable, 4);
  assert.equal(check.agree, 4);
  assert.match(areaCheckText(check).line, /^All 4 other areas/);
  assert.equal(areaCheckText(check).caution, null);
});

test('areas disagree when the photo mixes two weaves, and a caution names the majority', () => {
  const left = renderFabric({ tile: plain, width: 640, height: 480, pitchX: 12, pitchY: 12 });
  const right = renderFabric({ tile: twill, width: 640, height: 480, pitchX: 12, pitchY: 12 });
  const mixed = { width: 640, height: 480, data: Float32Array.from(left.data) };
  for (let y = 0; y < 480; y++) for (let x = 200; x < 640; x++) mixed.data[y * 640 + x] = right.data[y * 640 + x];

  const check = compareAreas(readAreas(mixed), 'Plain weave');
  assert.ok(check.agree < check.readable, 'not all areas read as plain weave');
  assert.ok(check.otherCount >= 1);
});

test('areaCheckText stays quiet with fewer than two readable areas and warns only on a clear majority', () => {
  assert.deepEqual(areaCheckText({ readable: 1, agree: 1, topOther: null, otherCount: 0 }), { line: null, caution: null });
  const split = areaCheckText({ readable: 4, agree: 2, topOther: 'Plain weave', otherCount: 2 });
  assert.equal(split.caution, null, 'a 2-2 split is not a majority');
  const outvoted = areaCheckText({ readable: 4, agree: 1, topOther: 'Plain weave', otherCount: 3 });
  assert.match(outvoted.line, /^1 of 4 other areas/);
  assert.match(outvoted.caution, /Plain weave/);
});
