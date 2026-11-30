import assert from 'node:assert/strict';
import test from 'node:test';
import { backupFilename, buildBackup, mergeEntries, parseBackup } from '../src/app/backup.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const entry = (id, extra = {}) => ({ id, name: `Scan ${id}`, date: '2026-03-01', thumbnail: PNG, tile: ['01', '10'], ...extra });

test('a backup round-trips', () => {
  const entries = [entry(1, { recognised: true, score: 0.9, ends: 2, picks: 2, counts: { ends: 20, picks: 18 } }), entry(2)];
  const { entries: back, skipped } = parseBackup(buildBackup(entries));
  assert.equal(skipped, 0);
  assert.deepEqual(back, entries);
});

test('files that are not backups are refused with a readable message', () => {
  assert.throws(() => parseBackup('not json'), /not a Weave Scanner backup/);
  assert.throws(() => parseBackup('{"entries":[]}'), /not a Weave Scanner backup/);
  assert.throws(() => parseBackup('[]'), /not a Weave Scanner backup/);
  const newer = JSON.stringify({ app: 'weave-scanner', version: 99, entries: [] });
  assert.throws(() => parseBackup(newer), /newer version/);
});

test('malformed entries are skipped and unknown fields are dropped', () => {
  const file = JSON.stringify({
    app: 'weave-scanner',
    version: 1,
    entries: [
      entry(1, { evil: '<script>' }),
      { id: 'x', name: 'bad id', tile: ['01'] },
      entry(3, { tile: ['01', '1'] }), // ragged rows
      entry(4, { tile: ['0a'] }),
      entry(5, { thumbnail: 'javascript:alert(1)' }),
      null,
    ],
  });
  const { entries, skipped } = parseBackup(file);
  assert.equal(skipped, 4);
  assert.deepEqual(entries.map((e) => e.id), [1, 5]);
  assert.equal('evil' in entries[0], false);
  assert.equal(entries[1].thumbnail, '', 'a thumbnail that is not an image data URL is dropped');
});

test('merging keeps existing scans, skips duplicates, sorts newest first and respects the cap', () => {
  const existing = [entry(2, { savedAt: '2026-03-02T10:00:00Z' })];
  const incoming = [entry(2, { name: 'changed' }), entry(1, { savedAt: '2026-03-01T10:00:00Z' }), entry(3, { savedAt: '2026-03-03T10:00:00Z' }), entry(3)];
  const merged = mergeEntries(existing, incoming, 10);
  assert.deepEqual(merged.entries.map((e) => e.id), [3, 2, 1]);
  assert.equal(merged.entries.find((e) => e.id === 2).name, 'Scan 2');
  assert.equal(merged.added, 2);

  const capped = mergeEntries(existing, incoming, 2);
  assert.equal(capped.entries.length, 2);
  assert.equal(capped.added + capped.dropped, 2);
});

test('the filename carries the date', () => {
  assert.equal(backupFilename(new Date('2026-11-30T10:00:00Z')), 'weave-scanner-backup-2026-11-30.json');
});

test('a name and notes survive a backup, trimmed and limited in length', () => {
  const entries = [entry(1, { label: '  Blue linen ', note: 'x'.repeat(600) }), entry(2, { label: '   ', note: 5 })];
  const { entries: back } = parseBackup(buildBackup(entries));
  assert.equal(back[0].label, 'Blue linen');
  assert.equal(back[0].note.length, 500);
  assert.equal('label' in back[1], false);
  assert.equal('note' in back[1], false);
});
