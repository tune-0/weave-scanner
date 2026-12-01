/**
 * "PDF": a clean one-page sheet of a scan (photo, draft, repeat, thread counts, loom draft) that is
 * printed with the browser's own print dialog, where "Save as PDF" is built in. It works offline and
 * needs no library. The sheet is only visible while printing.
 */

import { el } from './guide.js';
import { formatPerCm } from './records.js';
import { describeForPreview } from './wifpreview.js';

/**
 * The words on the sheet, as plain data. No DOM code, so it is tested in Node.
 * @param {{ title: string, whenText?: string, status: string, weaveName: string, matchPercent: number | null,
 *   repeat: { ends: number, picks: number }, counts?: { ends: number, picks: number } | null,
 *   note?: string, tile: Uint8Array[], photoSrc?: string, draftSrc?: string }} scan
 */
export function sheetModel(scan) {
  const facts = [['Weave', scan.weaveName], ['Status', scan.status]];
  if (scan.matchPercent !== null && scan.matchPercent !== undefined) facts.push(['Match', `${scan.matchPercent}%`]);
  facts.push(['Repeat', `${scan.repeat.ends} ends \u00d7 ${scan.repeat.picks} picks`]);
  if (scan.counts) {
    facts.push(['Ends per cm', formatPerCm(scan.counts.ends)], ['Picks per cm', formatPerCm(scan.counts.picks)]);
  }

  const draft = describeForPreview(scan.tile);
  const loom = [['Size', draft.summary], ['Threading', draft.threading], ['Treadling', draft.treadling]];
  draft.tieup.forEach((line, index) => loom.push([index === 0 ? 'Tie-up' : '', line]));

  return {
    title: scan.title,
    subtitle: scan.whenText ?? '',
    facts,
    loom,
    note: scan.note?.trim() ?? '',
    photoSrc: scan.photoSrc ?? '',
    draftSrc: scan.draftSrc ?? '',
  };
}

function list(rows) {
  const dl = el('dl', 'print-sheet__list');
  for (const [label, value] of rows) dl.append(el('dt', '', label), el('dd', '', value));
  return dl;
}

function figure(src, alt, caption) {
  const item = el('figure', 'print-sheet__figure');
  const image = el('img');
  image.src = src;
  image.alt = alt;
  item.append(image, el('figcaption', '', caption));
  return item;
}

/** Build the sheet, open the print dialog, then tidy up. */
export function printSheet(model) {
  document.getElementById('print-sheet')?.remove();
  const sheet = el('section', 'print-sheet');
  sheet.id = 'print-sheet';

  const figures = el('div', 'print-sheet__figures');
  if (model.photoSrc) figures.append(figure(model.photoSrc, 'Fabric photo with detected crossings', 'Fabric'));
  if (model.draftSrc) figures.append(figure(model.draftSrc, 'Weave draft, one repeat', 'One repeat. Dark cell: warp on top.'));

  sheet.append(el('h1', 'print-sheet__title', model.title));
  if (model.subtitle) sheet.append(el('p', 'print-sheet__sub', model.subtitle));
  sheet.append(figures, list(model.facts), el('h2', '', 'Loom draft'), list(model.loom));
  if (model.note) sheet.append(el('h2', '', 'Notes'), el('p', '', model.note));
  sheet.append(el('p', 'print-sheet__foot', 'Made with Weave Scanner. Photos and scans stay on your device.'));

  document.body.append(sheet);
  document.body.classList.add('is-printing');
  const done = () => {
    document.body.classList.remove('is-printing');
    sheet.remove();
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  // Print only once the images have loaded, or they come out blank.
  Promise.all([...sheet.querySelectorAll('img')].map((image) => image.decode?.().catch(() => {}))).then(() => window.print());
}
