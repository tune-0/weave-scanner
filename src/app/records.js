/**
 * Pure helpers for saved scans: filtering, totals and formatting. No DOM code,
 * so they are tested in Node (tests/records.test.js).
 */

/** The name the engine gives a weave it could not match. Older saved scans have no `recognised` flag. */
const UNRECOGNISED_NAME = 'Complex or unrecognised weave';

export const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'recognised', label: 'Recognised' },
  { id: 'check', label: 'Needs check' },
];

export const LABEL_MAX = 80;
export const NOTE_MAX = 500;

/** The name the user gave a scan, or the weave the engine named. */
export function displayName(entry) {
  return (typeof entry.label === 'string' && entry.label.trim()) || entry.name;
}

export function isRecognised(entry) {
  return typeof entry.recognised === 'boolean' ? entry.recognised : entry.name !== UNRECOGNISED_NAME;
}

/** Repeat size, from the saved numbers or (for older scans) from the tile itself. */
export function repeatSize(entry) {
  if (Number.isFinite(entry.ends) && Number.isFinite(entry.picks)) return { ends: entry.ends, picks: entry.picks };
  const tile = Array.isArray(entry.tile) ? entry.tile : [];
  return { ends: tile[0]?.length ?? 0, picks: tile.length };
}

/** Match percentage, or null for scans saved before it was recorded. */
export function matchPercent(entry) {
  return Number.isFinite(entry.score) ? Math.round(entry.score * 100) : null;
}

export function formatPerCm(perCm) {
  return `${perCm.toFixed(1)} (${Math.round(perCm * 2.54)} per inch)`;
}

/**
 * @param {object[]} entries newest first
 * @param {{ query?: string, filter?: string }} options
 */
export function filterEntries(entries, { query = '', filter = 'all' } = {}) {
  const needle = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter === 'recognised' && !isRecognised(entry)) return false;
    if (filter === 'check' && isRecognised(entry)) return false;
    if (!needle) return true;
    const { ends, picks } = repeatSize(entry);
    return `${entry.label ?? ''} ${entry.name} ${entry.note ?? ''} ${ends}x${picks} ${entry.date ?? ''}`.toLowerCase().includes(needle);
  });
}

/** Totals for the stat cards. */
export function summarizeEntries(entries) {
  const recognised = entries.filter(isRecognised);
  const counts = new Map();
  for (const entry of recognised) counts.set(entry.name, (counts.get(entry.name) ?? 0) + 1);

  let top = null;
  for (const [name, count] of counts) {
    if (!top || count > top.count) top = { name, count };
  }
  return {
    total: entries.length,
    recognised: recognised.length,
    needsCheck: entries.length - recognised.length,
    top,
    latest: entries[0] ?? null,
  };
}

/** "Plain weave (tabby)" -> "Plain weave". Keeps short tags such as the (Z) or (S) twist of a twill. */
export function shortName(name) {
  return name.replace(/\s*\([^)]{3,}\)\s*$/, '');
}

/** "Mar 4, 2026"; "Mar 4" if `short`; with the time too when it was recorded and `time` is true. */
export function formatWhen(entry, { locale, time = false, short = false } = {}) {
  const when = new Date(entry.savedAt ?? `${entry.date}T00:00:00`);
  if (Number.isNaN(when.getTime())) return entry.date ?? '';
  if (short) return when.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  const day = when.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
  if (!time || !entry.savedAt) return day;
  return `${day}, ${when.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}`;
}
