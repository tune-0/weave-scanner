/**
 * Saved scans: the History tab, the "Recent scans" card on Scan, and the
 * detail sheet that opens from either. Reads and writes through storage.js.
 */

import { toCsv, toWif } from '../engine/index.js';
import { backupFilename, buildBackup, mergeEntries, parseBackup } from './backup.js';
import { saveFile, saveText, savedMessage, toFilename } from './download.js';
import { el } from './guide.js';
import { icon } from './icons.js';
import {
  FILTERS,
  LABEL_MAX,
  NOTE_MAX,
  displayName,
  filterEntries,
  formatPerCm,
  formatWhen,
  isRecognised,
  matchPercent,
  repeatSize,
  shortName,
  summarizeEntries,
} from './records.js';
import { printSheet, sheetModel } from './printsheet.js';
import { drawDraft } from './render.js';
import { mountWifPreview } from './wifpreview.js';
import { MAX_ENTRIES, clearEntries, loadLibrary, removeEntry, saveLibrary, tileFromStrings, updateEntry } from './storage.js';

const RECENT_COUNT = 3;
const $ = (id) => document.getElementById(id);

/** A button with an optional icon. Icon-only buttons get an accessible name from `text`. */
function makeButton({ text, variant = '', iconName = '', iconOnly = false, onClick }) {
  const button = el('button', `button ${variant}`.trim());
  button.type = 'button';
  if (iconName) button.append(icon(iconName));
  if (iconOnly) button.setAttribute('aria-label', text);
  else button.append(el('span', '', text));
  button.addEventListener('click', onClick);
  return button;
}

function makeFact(label, value) {
  const wrapper = el('div');
  wrapper.append(el('dt', '', label), el('dd', '', value));
  return wrapper;
}

function hasTile(entry) {
  return Array.isArray(entry.tile) && entry.tile.length > 0 && entry.tile[0].length > 0;
}

function describeRepeat(entry) {
  const { ends, picks } = repeatSize(entry);
  return ends && picks ? `${ends} × ${picks}` : 'n/a';
}

/** Ask a yes/no question in the shared confirm dialog. Resolves true only on the confirm button. */
function confirmAction({ title, text, label }) {
  const dialog = $('confirm');
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-ok').textContent = label;
  dialog.returnValue = '';
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    dialog.showModal();
  });
}

function fileBase(entry) {
  if (entry.label?.trim()) return toFilename(entry.label);
  return isRecognised(entry) ? toFilename(entry.name) : 'weave';
}

/** Share or download a saved scan as WIF, CSV or PNG, and say so in a toast. */
async function exportEntry(entry, kind, { notify, draft }) {
  const tile = tileFromStrings(entry.tile);
  const base = fileBase(entry);
  let result;
  if (kind === 'wif') result = await saveText(`${base}.wif`, toWif(tile));
  if (kind === 'csv') result = await saveText(`${base}.csv`, toCsv(tile), 'text/csv');
  if (kind === 'png') {
    const blob = await new Promise((resolve) => draft.toBlob(resolve));
    if (blob) result = await saveFile(`${base}.png`, blob);
  }
  const message = savedMessage(result, kind.toUpperCase(), kind === 'wif' ? '. Opens in weaving software.' : '');
  if (message) notify(message);
}

/**
 * @param {{
 *   onStart: () => void,     // "Start a scan" on the empty state
 *   onSeeAll: () => void,    // "See all" on the Recent scans card
 *   onChange: (count: number) => void,
 *   notify: (text: string) => void,
 * }} hooks
 * @returns {{ refresh: () => void }}
 */
export function mountHistory({ onStart, onSeeAll, onChange, notify }) {
  const ui = {
    subtitle: $('history-sub'),
    clear: $('history-clear'),
    backup: $('history-export'),
    restore: $('history-import'),
    restoreFile: $('history-import-file'),
    stats: $('history-stats'),
    toolbar: $('history-toolbar'),
    search: $('history-search'),
    filters: $('history-filters'),
    list: $('history-list'),
    none: $('history-none'),
    empty: $('history-empty'),
    recent: $('recent'),
    recentList: $('recent-list'),
  };
  const detail = {
    dialog: $('detail'),
    title: $('detail-title'),
    badge: $('detail-badge'),
    when: $('detail-when'),
    draft: $('detail-draft'),
    photo: $('detail-photo'),
    readouts: $('detail-readouts'),
    label: $('detail-label'),
    note: $('detail-note'),
  };

  let entries = [];
  let openId = null;
  const view = { query: '', filter: 'all' };

  /* ---------- Rendering ---------- */

  function refresh() {
    entries = loadLibrary();
    ui.subtitle.textContent =
      entries.length === 0
        ? 'Nothing saved yet'
        : `${entries.length} saved ${entries.length === 1 ? 'scan' : 'scans'}`;
    renderStats();
    renderFilters();
    renderList();
    renderRecent();
    onChange(entries.length);
  }

  function renderStats() {
    const { total, recognised, top, latest } = summarizeEntries(entries);
    const stat = (label, value, sub) => {
      const card = el('div', 'card stat');
      card.append(el('p', 'stat__label', label), el('p', 'stat__value', value), el('p', 'stat__sub', sub));
      return card;
    };
    ui.stats.replaceChildren(
      stat('Saved scans', String(total), `${recognised} recognised`),
      stat('Most common', top ? shortName(top.name) : 'None yet', top ? `${top.count} ${top.count === 1 ? 'scan' : 'scans'}` : 'No weave yet'),
      stat('Last scan', latest ? formatWhen(latest, { short: true }) : 'None yet', latest ? shortName(latest.name) : ''),
    );
  }

  function renderFilters() {
    ui.filters.replaceChildren(
      ...FILTERS.map(({ id, label }) => {
        const chip = el('button', 'chip');
        chip.type = 'button';
        chip.setAttribute('aria-pressed', String(view.filter === id));
        chip.append(el('span', '', label), el('span', 'chip__count', String(filterEntries(entries, { filter: id }).length)));
        chip.addEventListener('click', () => {
          view.filter = id;
          renderFilters();
          renderList();
        });
        return chip;
      }),
    );
  }

  function renderList() {
    const hasAny = entries.length > 0;
    const shown = filterEntries(entries, view);
    ui.empty.hidden = hasAny;
    ui.clear.hidden = !hasAny;
    ui.backup.hidden = !hasAny;
    ui.stats.hidden = ui.toolbar.hidden = ui.list.hidden = !hasAny;
    ui.none.hidden = !hasAny || shown.length > 0;
    ui.list.replaceChildren(...shown.map(createCard));
  }

  function renderRecent() {
    ui.recent.hidden = entries.length === 0;
    ui.recentList.replaceChildren(...entries.slice(0, RECENT_COUNT).map(createRecentItem));
  }

  /** One saved scan as a card: header, photo with its draft, key facts, actions. */
  function createCard(entry) {
    const recognised = isRecognised(entry);
    const percent = matchPercent(entry);
    const card = el('li', 'card card--flush card--interactive hcard');

    const head = el('header', 'card__head');
    head.append(
      el('h3', 'card__title', displayName(entry)),
      el('span', recognised ? 'badge badge--small' : 'badge badge--small is-low', recognised ? 'Recognised' : 'Check'),
    );

    const media = el('button', 'hcard__media');
    media.type = 'button';
    media.setAttribute('aria-label', `Open ${displayName(entry)}`);
    const thumb = el('img', 'hcard__thumb');
    thumb.src = entry.thumbnail ?? '';
    thumb.alt = '';
    thumb.loading = 'lazy';
    media.append(thumb);
    if (hasTile(entry)) {
      const draft = el('canvas', 'hcard__draft');
      drawDraft(draft, tileFromStrings(entry.tile));
      const box = el('span', 'hcard__draftbox');
      box.append(draft, el('span', 'hcard__caption', 'Draft'));
      media.append(box);
    }
    media.addEventListener('click', () => openDetail(entry.id));

    const facts = el('p', 'hcard__facts');
    facts.append(
      ...(entry.label?.trim() ? [el('span', '', shortName(entry.name))] : []),
      el('span', '', `Repeat ${describeRepeat(entry)}`),
      ...(percent === null ? [] : [el('span', '', `Match ${percent}%`)]),
      el('span', '', formatWhen(entry)),
    );

    const body = el('div', 'card__body');
    body.append(media, facts);
    if (entry.note?.trim()) body.append(el('p', 'hcard__note muted', entry.note.trim()));

    const foot = el('footer', 'card__foot');
    foot.append(
      makeButton({ text: 'View', variant: 'button--accent button--sm hcard__view', iconName: 'layers', onClick: () => openDetail(entry.id) }),
      makeButton({
        text: 'WIF',
        variant: 'button--outline button--sm',
        iconName: 'download',
        onClick: () => exportEntry(entry, 'wif', { notify, draft: detail.draft }),
      }),
      makeButton({ text: `Delete ${displayName(entry)}`, variant: 'button--ghost button--danger-text button--sm button--icon', iconName: 'trash', iconOnly: true, onClick: () => deleteEntry(entry) }),
    );

    card.append(head, body, foot);
    return card;
  }

  function createRecentItem(entry) {
    const item = el('li');
    const button = el('button', 'recent__item');
    button.type = 'button';
    const thumb = el('img', 'recent__thumb');
    thumb.src = entry.thumbnail ?? '';
    thumb.alt = '';
    const text = el('span', 'recent__text');
    text.append(el('span', 'recent__name', displayName(entry)), el('span', 'recent__meta', `${formatWhen(entry)} · ${describeRepeat(entry)}`));
    button.append(thumb, text, icon('chevron'));
    button.addEventListener('click', () => openDetail(entry.id));
    item.append(button);
    return item;
  }

  /* ---------- Detail sheet ---------- */

  function openDetail(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) return;
    openId = id;
    wifPreview.close();
    const recognised = isRecognised(entry);
    const percent = matchPercent(entry);

    detail.title.textContent = displayName(entry);
    detail.label.value = entry.label ?? '';
    detail.note.value = entry.note ?? '';
    detail.badge.textContent = recognised ? 'Recognised' : 'Check marks';
    detail.badge.classList.toggle('is-low', !recognised);
    detail.when.textContent = `Saved ${formatWhen(entry, { time: true })}`;
    detail.photo.src = entry.thumbnail ?? '';
    if (hasTile(entry)) drawDraft(detail.draft, tileFromStrings(entry.tile));

    const facts = entry.label?.trim() ? [makeFact('Weave', entry.name)] : [];
    facts.push(makeFact('Repeat (ends × picks)', describeRepeat(entry)));
    if (percent !== null) facts.push(makeFact('Match', `${percent}%`));
    if (entry.counts) {
      facts.push(makeFact('Ends per cm', formatPerCm(entry.counts.ends)), makeFact('Picks per cm', formatPerCm(entry.counts.picks)));
    }
    detail.readouts.replaceChildren(...facts);
    detail.dialog.showModal();
  }

  function closeDetail() {
    if (detail.dialog.open) detail.dialog.close();
    openId = null;
  }

  async function deleteEntry(entry) {
    const confirmed = await confirmAction({
      title: 'Delete this scan?',
      text: `${displayName(entry)}, saved ${formatWhen(entry)}. This cannot be undone.`,
      label: 'Delete',
    });
    if (!confirmed) return;
    removeEntry(entry.id);
    if (openId === entry.id) closeDetail();
    refresh();
    notify('Deleted');
  }

  async function clearAll() {
    const confirmed = await confirmAction({
      title: 'Clear all history?',
      text: `This removes all ${entries.length} saved ${entries.length === 1 ? 'scan' : 'scans'} from this device. It cannot be undone.`,
      label: 'Clear all',
    });
    if (!confirmed) return;
    clearEntries();
    refresh();
    notify('History cleared');
  }

  /** Save every scan to one JSON file the user keeps (the photos and drafts included). */
  async function backUp() {
    const result = await saveText(backupFilename(), buildBackup(entries), 'application/json');
    if (result === 'shared') notify('Backup shared');
    if (result === 'downloaded') notify('Backup saved to your downloads');
  }

  /** Add the scans from a backup file. Scans already here are kept as they are. */
  async function restore(file) {
    if (!file) return;
    try {
      const { entries: incoming, skipped } = parseBackup(await file.text());
      if (incoming.length === 0) {
        notify(skipped ? 'No readable scans in that backup' : 'That backup has no scans');
        return;
      }
      const merged = mergeEntries(loadLibrary(), incoming, MAX_ENTRIES);
      if (merged.added === 0 && merged.dropped === 0) {
        notify('Those scans are already saved');
        return;
      }
      if (!saveLibrary(merged.entries)) {
        notify('Not enough space on this device to restore');
        return;
      }
      refresh();
      const parts = [`Restored ${merged.added} ${merged.added === 1 ? 'scan' : 'scans'}`];
      if (merged.dropped) parts.push(`${merged.dropped} left out (limit ${MAX_ENTRIES})`);
      notify(parts.join('. '));
    } catch (error) {
      notify(error.message || 'Could not read that file');
    }
  }

  /* ---------- Wiring ---------- */

  const current = () => entries.find((item) => item.id === openId);

  ui.search.addEventListener('input', () => {
    view.query = ui.search.value;
    renderList();
  });
  ui.clear.addEventListener('click', clearAll);
  ui.backup.addEventListener('click', backUp);
  const chooseBackup = () => ui.restoreFile.click();
  ui.restore.addEventListener('click', chooseBackup);
  $('history-restore-link').addEventListener('click', chooseBackup);
  ui.restoreFile.addEventListener('change', () => {
    restore(ui.restoreFile.files[0]);
    ui.restoreFile.value = ''; // so choosing the same file again still fires
  });
  $('history-start').addEventListener('click', onStart);
  $('recent-all').addEventListener('click', onSeeAll);

  $('detail-close').addEventListener('click', closeDetail);
  // A click on the dimmed backdrop lands on the dialog element itself.
  for (const dialog of [detail.dialog, $('confirm')]) {
    dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
  }
  detail.dialog.addEventListener('close', () => {
    openId = null;
  });

  const wifPreview = mountWifPreview($('detail-wif-preview'), $('detail-wif-body'), () => (current() && hasTile(current()) ? tileFromStrings(current().tile) : null));
  const exportCurrent = (kind) => current() && exportEntry(current(), kind, { notify, draft: detail.draft });
  $('detail-wif').addEventListener('click', () => exportCurrent('wif'));
  $('detail-csv').addEventListener('click', () => exportCurrent('csv'));
  $('detail-png').addEventListener('click', () => exportCurrent('png'));
  $('detail-pdf').addEventListener('click', () => {
    const entry = current();
    if (!entry || !hasTile(entry)) return;
    const recognised = isRecognised(entry);
    printSheet(
      sheetModel({
        title: displayName(entry),
        whenText: `Saved ${formatWhen(entry, { time: true })}`,
        status: recognised ? 'Recognised' : 'Needs check',
        weaveName: entry.name,
        matchPercent: matchPercent(entry),
        repeat: repeatSize(entry),
        counts: entry.counts,
        note: entry.note,
        tile: tileFromStrings(entry.tile),
        photoSrc: entry.thumbnail,
        draftSrc: detail.draft.toDataURL('image/png'),
      }),
    );
  });

  /** Keep a typed name or note as soon as the field loses focus. */
  function saveField(field, limit, input) {
    const entry = current();
    if (!entry) return;
    const value = input.value.trim().slice(0, limit);
    if ((entry[field] ?? '') === value) return;
    if (!updateEntry(entry.id, { [field]: value || undefined })) {
      notify('Could not save that');
      return;
    }
    refresh();
    detail.title.textContent = displayName(current() ?? entry);
  }
  detail.label.addEventListener('change', () => saveField('label', LABEL_MAX, detail.label));
  detail.note.addEventListener('change', () => saveField('note', NOTE_MAX, detail.note));
  $('detail-delete').addEventListener('click', () => current() && deleteEntry(current()));

  refresh();
  return { refresh };
}
