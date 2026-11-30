import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterEntries,
  formatPerCm,
  formatWhen,
  isRecognised,
  matchPercent,
  repeatSize,
  shortName,
  summarizeEntries,
} from '../src/app/records.js';

const twill = { id: 3, name: '2/2 twill (Z)', date: '2026-03-03', savedAt: '2026-03-03T09:30:00.000Z', tile: ['1100', '0110', '0011', '1001'], recognised: true, score: 0.947, ends: 4, picks: 4 };
const plain = { id: 2, name: 'Plain weave (tabby)', date: '2026-03-02', tile: ['10', '01'], recognised: true, score: 0.99, ends: 2, picks: 2 };
const odd = { id: 1, name: 'Complex or unrecognised weave', date: '2026-03-01', tile: ['101', '010'], recognised: false, score: 0.61 };
const old = { id: 0, name: 'Plain weave (tabby)', date: '2026-02-01', tile: ['10', '01'] }; // saved before v8
const entries = [twill, plain, odd, old];

test('isRecognised reads the flag, or the name for scans saved before v8', () => {
  assert.equal(isRecognised(twill), true);
  assert.equal(isRecognised(odd), false);
  assert.equal(isRecognised(old), true);
  assert.equal(isRecognised({ name: 'Complex or unrecognised weave', tile: [] }), false);
});

test('repeatSize and matchPercent fall back gracefully for older scans', () => {
  assert.deepEqual(repeatSize(twill), { ends: 4, picks: 4 });
  assert.deepEqual(repeatSize(odd), { ends: 3, picks: 2 });
  assert.deepEqual(repeatSize({}), { ends: 0, picks: 0 });
  assert.equal(matchPercent(twill), 95);
  assert.equal(matchPercent(old), null);
});

test('filterEntries filters by status and searches name and repeat size', () => {
  assert.equal(filterEntries(entries).length, 4);
  assert.deepEqual(filterEntries(entries, { filter: 'recognised' }).map((e) => e.id), [3, 2, 0]);
  assert.deepEqual(filterEntries(entries, { filter: 'check' }).map((e) => e.id), [1]);
  assert.deepEqual(filterEntries(entries, { query: '  TWILL ' }).map((e) => e.id), [3]);
  assert.deepEqual(filterEntries(entries, { query: '3x2' }).map((e) => e.id), [1]);
  assert.deepEqual(filterEntries(entries, { query: 'plain', filter: 'check' }), []);
});

test('summarizeEntries counts scans and finds the most common recognised weave', () => {
  const summary = summarizeEntries(entries);
  assert.equal(summary.total, 4);
  assert.equal(summary.recognised, 3);
  assert.equal(summary.needsCheck, 1);
  assert.deepEqual(summary.top, { name: 'Plain weave (tabby)', count: 2 });
  assert.equal(summary.latest, twill);
  assert.deepEqual(summarizeEntries([]), { total: 0, recognised: 0, needsCheck: 0, top: null, latest: null });
});

test('formatWhen shows the date, and the time only when it was recorded', () => {
  assert.equal(formatWhen(plain, { locale: 'en-US' }), 'Mar 2, 2026');
  assert.equal(formatWhen(plain, { locale: 'en-US', time: true }), 'Mar 2, 2026');
  assert.match(formatWhen(twill, { locale: 'en-US', time: true }), /^Mar 3, 2026, \d{1,2}:\d{2}/);
  assert.equal(formatWhen({ date: 'not a date' }), 'not a date');
});

test('formatPerCm shows both units', () => {
  assert.equal(formatPerCm(20), '20.0 (51 per inch)');
});

test('shortName drops long parentheses but keeps the twist letter', () => {
  assert.equal(shortName('Plain weave (tabby)'), 'Plain weave');
  assert.equal(shortName('Basket weave (matt, hopsack)'), 'Basket weave');
  assert.equal(shortName('2/2 twill (Z)'), '2/2 twill (Z)');
  assert.equal(shortName('Satin weave'), 'Satin weave');
});

test('formatWhen can drop the year', () => {
  assert.equal(formatWhen(plain, { locale: 'en-US', short: true }), 'Mar 2');
});

test('a name the user gave replaces the weave name, and search finds names and notes', async () => {
  const { displayName, filterEntries } = await import('../src/app/records.js');
  const plain = { id: 1, name: 'Plain weave (tabby)', tile: ['01', '10'] };
  const named = { id: 2, name: 'Plain weave (tabby)', label: ' Blue linen ', note: 'From the Tanglin market', tile: ['01', '10'] };
  assert.equal(displayName(plain), 'Plain weave (tabby)');
  assert.equal(displayName({ ...plain, label: '   ' }), 'Plain weave (tabby)');
  assert.equal(displayName(named), 'Blue linen');
  assert.deepEqual(filterEntries([plain, named], { query: 'linen' }).map((e) => e.id), [2]);
  assert.deepEqual(filterEntries([plain, named], { query: 'tanglin' }).map((e) => e.id), [2]);
  assert.deepEqual(filterEntries([plain, named], { query: 'tabby' }).map((e) => e.id), [1, 2]);
});
