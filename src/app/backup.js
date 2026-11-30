/**
 * Backup files for saved scans: build one, check one, merge one into the library.
 * No DOM code, so it is tested in Node (tests/backup.test.js).
 *
 * A backup is untrusted input (any file the user picks), so every entry is
 * rebuilt from known fields only and anything malformed is skipped.
 */

export const BACKUP_APP = 'weave-scanner';
export const BACKUP_VERSION = 1;

/** Only these image types may be used as a saved thumbnail. */
const THUMBNAIL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const TILE_ROW = /^[01]+$/;
const MAX_FILE_CHARS = 25_000_000;

/** @param {object[]} entries */
export function buildBackup(entries, now = new Date()) {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), entries });
}

export function backupFilename(now = new Date()) {
  return `weave-scanner-backup-${now.toISOString().slice(0, 10)}.json`;
}

/** Keep a valid entry's known fields, or return null. */
function cleanEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { id, name, label, note, date, savedAt, thumbnail, tile, recognised, score, ends, picks, counts } = raw;
  if (!Number.isFinite(id) || typeof name !== 'string' || !name) return null;
  if (!Array.isArray(tile) || tile.length === 0 || tile.length > 512) return null;
  if (!tile.every((row) => typeof row === 'string' && row.length <= 512 && TILE_ROW.test(row))) return null;
  if (!tile.every((row) => row.length === tile[0].length)) return null;

  const entry = { id, name: name.slice(0, 200), tile };
  if (typeof label === 'string' && label.trim()) entry.label = label.trim().slice(0, 80);
  if (typeof note === 'string' && note.trim()) entry.note = note.trim().slice(0, 500);
  entry.date = typeof date === 'string' ? date.slice(0, 10) : '';
  if (typeof savedAt === 'string' && !Number.isNaN(new Date(savedAt).getTime())) entry.savedAt = savedAt;
  entry.thumbnail = typeof thumbnail === 'string' && THUMBNAIL.test(thumbnail) ? thumbnail : '';
  if (typeof recognised === 'boolean') entry.recognised = recognised;
  if (Number.isFinite(score)) entry.score = Math.min(1, Math.max(0, score));
  if (Number.isFinite(ends)) entry.ends = ends;
  if (Number.isFinite(picks)) entry.picks = picks;
  if (counts && Number.isFinite(counts.ends) && Number.isFinite(counts.picks)) {
    entry.counts = { ends: counts.ends, picks: counts.picks };
  }
  return entry;
}

/**
 * @param {string} text contents of the file
 * @returns {{ entries: object[], skipped: number }}
 * @throws {Error} with a message fit to show the user, if this is not a Weave Scanner backup
 */
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_FILE_CHARS) throw new Error('That file is too large to be a backup.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That is not a Weave Scanner backup file.');
  }
  if (data?.app !== BACKUP_APP || !Array.isArray(data.entries)) throw new Error('That is not a Weave Scanner backup file.');
  if (!(data.version <= BACKUP_VERSION)) throw new Error('This backup was made by a newer version of the app. Reload the app and try again.');

  const entries = data.entries.map(cleanEntry).filter(Boolean);
  return { entries, skipped: data.entries.length - entries.length };
}

function sortKey(entry) {
  const time = Date.parse(entry.savedAt ?? entry.date ?? '');
  return Number.isNaN(time) ? entry.id : time;
}

/**
 * Add imported scans to the library. A scan already there (same id) is kept as it is.
 * Newest first, at most `max` kept.
 *
 * @returns {{ entries: object[], added: number, dropped: number }}
 *   `dropped` counts scans left out because the library is full
 */
export function mergeEntries(existing, incoming, max) {
  const known = new Set(existing.map((entry) => entry.id));
  const fresh = incoming.filter((entry, i) => !known.has(entry.id) && incoming.findIndex((other) => other.id === entry.id) === i);
  const all = [...existing, ...fresh].sort((a, b) => sortKey(b) - sortKey(a));
  const kept = all.slice(0, max);
  const freshKept = fresh.filter((entry) => kept.includes(entry)).length;
  return { entries: kept, added: freshKept, dropped: fresh.length - freshKept };
}
