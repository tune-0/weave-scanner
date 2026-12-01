/**
 * Saved scans, kept in localStorage.
 * Storage can be blocked or full (private windows, cleared site data),
 * so every access is guarded and failure is reported, not thrown.
 */

const KEY = 'weave-scanner:library:v1';
export const MAX_ENTRIES = 40;

/**
 * @typedef {object} LibraryEntry
 * @property {number} id
 * @property {string} name
 * @property {string} date       ISO date, YYYY-MM-DD
 * @property {string} [savedAt]   ISO date and time (scans saved before v8 have only `date`)
 * @property {string} thumbnail   data URL
 * @property {string[]} tile      one string of 0/1 per pick
 * @property {boolean} [recognised]
 * @property {number} [score]     0 to 1 match with the named weave
 * @property {number} [ends]      repeat width
 * @property {number} [picks]     repeat height
 * @property {{ ends: number, picks: number } | null} [counts]  threads per cm, if the photo width was given
 */

/** @returns {LibraryEntry[]} */
export function loadLibrary() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function writeLibrary(entries) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    return true;
  } catch {
    return false;
  }
}

/** Replace the whole library (used by backup import). @returns {boolean} false if the browser refused to store it */
export function saveLibrary(entries) {
  return writeLibrary(entries);
}

/** Change fields of one saved scan (its name or notes). @returns {boolean} false if it is gone or could not be stored */
export function updateEntry(id, changes) {
  const entries = loadLibrary();
  const index = entries.findIndex((entry) => entry.id === id);
  if (index === -1) return false;
  entries[index] = { ...entries[index], ...changes };
  return writeLibrary(entries);
}

/** True when saving one more scan pushes the oldest out of the library. */
export function willDropOldest(entries) {
  return entries.length >= MAX_ENTRIES;
}

/** @returns {boolean} false if the browser refused to store it */
export function addEntry(entry) {
  return writeLibrary([entry, ...loadLibrary()]);
}

export function removeEntry(id) {
  return writeLibrary(loadLibrary().filter((entry) => entry.id !== id));
}

/** Remove every saved scan. */
export function clearEntries() {
  try {
    localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

export function tileToStrings(tile) {
  return tile.map((row) => Array.from(row).join(''));
}

export function tileFromStrings(strings) {
  return strings.map((line) => Uint8Array.from(line, Number));
}
