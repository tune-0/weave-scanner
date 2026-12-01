import assert from 'node:assert/strict';
import test from 'node:test';
import { sheetModel } from '../src/app/printsheet.js';

const twill = Array.from({ length: 4 }, (_, y) => Uint8Array.from({ length: 4 }, (_, x) => ((x + y) % 4 < 2 ? 1 : 0)));
const scan = { title: '2/2 twill', status: 'Recognised', weaveName: '2/2 twill (Z)', matchPercent: 96, repeat: { ends: 4, picks: 4 }, tile: twill };

test('sheetModel lists the facts and the loom draft', () => {
  const model = sheetModel({ ...scan, counts: { ends: 24, picks: 20 }, note: ' Blue linen ' });
  const facts = Object.fromEntries(model.facts);
  assert.equal(facts.Weave, '2/2 twill (Z)');
  assert.equal(facts.Match, '96%');
  assert.equal(facts.Repeat, '4 ends \u00d7 4 picks');
  assert.ok(facts['Ends per cm'] && facts['Picks per cm']);
  assert.equal(model.note, 'Blue linen');
  const loom = Object.fromEntries(model.loom.filter(([label]) => label));
  assert.equal(loom.Size, '4 shafts, 4 treadles');
  assert.equal(loom.Threading, '1 2 3 4');
  assert.equal(model.loom.filter(([label]) => label === '' || label === 'Tie-up').length, 4, 'one tie-up line per treadle');
});

test('sheetModel leaves out thread counts and match when they are not known', () => {
  const labels = sheetModel({ ...scan, matchPercent: null }).facts.map(([label]) => label);
  assert.ok(!labels.includes('Match'));
  assert.ok(!labels.includes('Ends per cm'));
});
