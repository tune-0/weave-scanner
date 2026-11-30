import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeFabric, assessLighting, focusScore, makeTile, renderFabric } from '../src/engine/index.js';
import { boxBlur3 } from '../src/engine/image.js';

const twill = makeTile(4, (x, y) => (x + y) % 4 < 2);

function scaled(image, factor) {
  return { ...image, data: image.data.map((value) => value * factor) };
}

test('assessLighting classifies normal, dark, bright and flat images', () => {
  const normal = renderFabric({ tile: twill });
  assert.equal(assessLighting(normal).state, 'ok');
  assert.equal(assessLighting(scaled(normal, 0.2)).state, 'dark');
  assert.equal(assessLighting(scaled(normal, 1.6)).state, 'bright');
  assert.equal(assessLighting({ data: new Float32Array(100).fill(128), width: 10, height: 10 }).state, 'flat');
});

test('focusScore is higher for a sharp frame than for a blurred copy', () => {
  for (const pitch of [6, 10, 16]) {
    const sharp = renderFabric({ tile: twill, pitchX: pitch, pitchY: pitch, width: 200, height: 200 });
    const soft = boxBlur3(boxBlur3(sharp));
    assert.ok(focusScore(sharp) > focusScore(soft) * 1.1, `pitch ${pitch}`);
  }
});

test('a dark photo is still analysed, with a warning', () => {
  const result = analyzeFabric(scaled(renderFabric({ tile: twill }), 0.3));
  assert.ok(result.warnings.some((text) => /dark/i.test(text)));
});

test('a well-lit photo has no warnings', () => {
  assert.deepEqual(analyzeFabric(renderFabric({ tile: twill })).warnings, []);
});
