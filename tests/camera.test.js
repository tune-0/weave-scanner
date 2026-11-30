import assert from 'node:assert/strict';
import test from 'node:test';
import { focusSupported, tapToFramePoint } from '../src/app/camera.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test('a tap in the middle of the viewfinder is the middle of the frame', () => {
  const point = tapToFramePoint({ width: 400, height: 800 }, { x: 200, y: 400 }, { videoWidth: 1920, videoHeight: 1080 });
  near(point.x, 0.5);
  near(point.y, 0.5);
});

test('cover scaling: a tall viewfinder crops the sides of a wide frame', () => {
  // 400x800 viewfinder, 1920x1080 frame: scaled to height 800, shown 1422 wide, 511 px cut off each side.
  const left = tapToFramePoint({ width: 400, height: 800 }, { x: 0, y: 0 }, { videoWidth: 1920, videoHeight: 1080 });
  near(left.y, 0);
  assert.ok(left.x > 0.35 && left.x < 0.37, `x was ${left.x}`);
});

test('digital zoom narrows the area a tap can reach', () => {
  const zoomed = tapToFramePoint({ width: 400, height: 800 }, { x: 0, y: 400 }, { videoWidth: 1920, videoHeight: 1080, digitalZoom: 2 });
  const plain = tapToFramePoint({ width: 400, height: 800 }, { x: 0, y: 400 }, { videoWidth: 1920, videoHeight: 1080 });
  assert.ok(zoomed.x > plain.x);
});

test('points stay inside the frame', () => {
  const point = tapToFramePoint({ width: 100, height: 100 }, { x: -50, y: 500 }, { videoWidth: 100, videoHeight: 100 });
  assert.deepEqual(point, { x: 0, y: 1 });
});

test('focus is offered only when the camera reports a usable focus mode', () => {
  const track = (focusMode) => ({ getCapabilities: () => ({ focusMode }) });
  assert.equal(focusSupported(track(['continuous', 'single-shot'])), true);
  assert.equal(focusSupported(track(['continuous'])), false);
  assert.equal(focusSupported({ getCapabilities: () => ({}) }), false);
  assert.equal(focusSupported({}), false);
});
