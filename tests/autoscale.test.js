import assert from 'node:assert/strict';
import test from 'node:test';
import { cropRegion } from '../src/app/zoom.js';
import { analyzeAuto, makeTile, renderFabric, summarizeDraft } from '../src/engine/index.js';
import { cropImage, downscale } from '../src/engine/image.js';

const MAX_SIDE = 900; // what source.js does: keep the centre at this zoom, shrink to fit

/** Stand-in for the app's prepareSource: crop the centre of the original, then shrink it to MAX_SIDE. */
function sourceFrom(original) {
  return (zoom) => {
    const crop = cropRegion(original.width, original.height, zoom);
    const centre = cropImage(original, crop.x, crop.y, crop.width, crop.height);
    return { image: downscale(centre, Math.ceil(Math.max(centre.width, centre.height) / MAX_SIDE)) };
  };
}

const twill = makeTile(4, (x, y) => (x + y) % 4 < 2);

test('zooms in on its own when the threads are too thin, and still names the weave', () => {
  // 7 px threads in the original, but the whole 1800 px photo is shrunk to 900 px, leaving 3.5 px threads.
  const original = renderFabric({ tile: twill, pitchX: 7, pitchY: 7.4, width: 1800, height: 1350, noise: 12 });
  const found = analyzeAuto(sourceFrom(original));

  assert.ok(found.zoom >= 2, `zoomed to ${found.zoom}`);
  assert.ok(Math.min(found.result.grid.pitchX, found.result.grid.pitchY) >= 6);
  assert.equal(summarizeDraft(found.result.draft).weave.name, '2/2 twill (Z)');
  assert.ok(found.tried.length >= 2);
});

test('does not zoom when the threads are already wide enough', () => {
  const original = renderFabric({ tile: twill, pitchX: 11.3, pitchY: 12.1 });
  const found = analyzeAuto(sourceFrom(original));
  assert.equal(found.zoom, 1);
  assert.equal(found.tried.length, 1);
});

test('stops zooming when the photo has no more detail, and keeps the best attempt', () => {
  // 3.4 px threads in the original: zooming crops but cannot widen them.
  const original = renderFabric({ tile: twill, pitchX: 3.4, pitchY: 3.6, width: 900, height: 675, noise: 8 });
  const found = analyzeAuto(sourceFrom(original));
  assert.ok(found.tried.length <= 4, 'bounded number of tries');
  assert.ok(found.result, 'still returns a result');
});

test('rethrows the first error when no zoom can be analysed', () => {
  const blank = { data: new Float32Array(300 * 300).fill(128), width: 300, height: 300 };
  assert.throws(() => analyzeAuto(() => ({ image: blank })), /No regular thread pattern/);
});
