import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogEntryFor } from '../src/app/catalog.js';
import { confidenceLabel, whyLines } from '../src/app/explain.js';
import { identifyWeave } from '../src/engine/index.js';

test('confidenceLabel grades a match score', () => {
  assert.equal(confidenceLabel(0.92), 'High confidence');
  assert.equal(confidenceLabel(0.7), 'Medium confidence');
  assert.equal(confidenceLabel(0.5), 'Low confidence');
});

test('catalogEntryFor maps scanner names to guide entries', () => {
  assert.equal(catalogEntryFor('2/2 twill (S)').id, 'twill');
  assert.equal(catalogEntryFor('2/2 diamond twill (4 threads each way)').id, 'twill');
  assert.equal(catalogEntryFor('Warp rib (2 picks together)').id, 'rib');
  assert.equal(catalogEntryFor('Weft rib (3 ends together)').id, 'rib');
  assert.equal(catalogEntryFor('3/3 basket weave').id, 'basket');
  assert.equal(catalogEntryFor('Plain weave').id, 'plain');
  assert.equal(catalogEntryFor('5-end satin (step 2, warp-faced)').id, 'satin');
  assert.equal(catalogEntryFor('8-end sateen (step 3, weft-faced)').id, 'sateen');
});

test('an unrecognised weave still reports its closest match', () => {
  const noise = Array.from({ length: 12 }, (_, y) => Uint8Array.from({ length: 12 }, (_, x) => ((x * 7 + y * 13 + x * y) % 5 < 2 ? 1 : 0)));
  const weave = identifyWeave(noise);
  assert.equal(weave.recognised, false);
  assert.equal(weave.name, 'Complex or unrecognised weave');
  assert.ok(catalogEntryFor(weave.best));
});

test('whyLines adds a caution only for a best guess', () => {
  const grid = { cols: 12, rows: 10 };
  const repeat = { ends: 4, picks: 4 };
  const firm = whyLines({ weave: { score: 0.9, best: '2/2 twill (S)', recognised: true }, repeat, grid });
  const guess = whyLines({ weave: { score: 0.6, best: '2/2 twill (S)', recognised: false }, repeat, grid });
  assert.equal(firm.length, 2);
  assert.equal(guess.length, 3);
  assert.match(firm[0], /90% of the 12 × 10 crossings/);
});
