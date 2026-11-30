import assert from 'node:assert/strict';
import test from 'node:test';
import { cropRegion, formatZoom, zoomRange } from '../src/app/zoom.js';

test('cropRegion keeps the centre and shrinks with zoom', () => {
  assert.deepEqual(cropRegion(800, 600, 1), { x: 0, y: 0, width: 800, height: 600 });
  assert.deepEqual(cropRegion(800, 600, 2), { x: 200, y: 150, width: 400, height: 300 });
  assert.deepEqual(cropRegion(800, 600, 0.5), { x: 0, y: 0, width: 800, height: 600 }, 'never zooms out');
});

test('formatZoom shows one decimal and a times sign', () => {
  assert.equal(formatZoom(1), '1.0\u00d7');
  assert.equal(formatZoom('2'), '2.0\u00d7');
});

test('zoomRange prefers the camera zoom and caps it, else falls back to digital', () => {
  assert.deepEqual(zoomRange({ zoom: { min: 1, max: 10, step: 0.5 } }), { min: 1, max: 8, step: 0.5, hardware: true });
  assert.deepEqual(zoomRange({ zoom: { min: 1, max: 1 } }), { min: 1, max: 4, step: 0.1, hardware: false });
  assert.deepEqual(zoomRange(undefined), { min: 1, max: 4, step: 0.1, hardware: false });
});
