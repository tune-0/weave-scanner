/**
 * "Preview the WIF file": shows what a WIF export contains, so a draft can be
 * checked on a phone that has no weaving software. Filled in when opened.
 */

import { describeDraft, toWif } from '../engine/index.js';
import { el } from './guide.js';

const SPACED = (numbers) => numbers.join(' ');

/** Plain-language lines for a draft. No DOM code, so it is tested in Node. */
export function describeForPreview(tile) {
  const draft = describeDraft(tile);
  return {
    summary: `${draft.shafts} ${draft.shafts === 1 ? 'shaft' : 'shafts'}, ${draft.treadles} ${draft.treadles === 1 ? 'treadle' : 'treadles'}`,
    threading: SPACED(draft.threading),
    treadling: SPACED(draft.treadling),
    tieup: draft.tieup.map(({ treadle, shafts }) => `Treadle ${treadle}: ${shafts.length ? `shafts ${shafts.join(', ')}` : 'none'}`),
  };
}

function row(label, value) {
  const wrapper = el('div', 'wif__row');
  wrapper.append(el('h4', 'label', label), el('p', 'mono', value));
  return wrapper;
}

/** @param {HTMLElement} container  @param {Uint8Array[]} tile */
export function renderWifPreview(container, tile) {
  const lines = describeForPreview(tile);
  const text = toWif(tile);

  const copy = el('button', 'button button--outline button--sm', 'Copy WIF text');
  copy.type = 'button';
  copy.hidden = !navigator.clipboard?.writeText;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Could not copy';
    }
    setTimeout(() => (copy.textContent = 'Copy WIF text'), 1800);
  });

  const raw = el('pre', 'wif__text', text);
  raw.tabIndex = 0;
  raw.setAttribute('aria-label', 'WIF file contents');

  container.replaceChildren(
    el('p', 'muted', 'WIF files open in weaving software on a computer. To look at the draft on your phone, use PNG.'),
    row('Loom', lines.summary),
    row('Threading (shaft for each end)', lines.threading),
    row('Treadling (treadle for each pick)', lines.treadling),
    row('Tie-up', lines.tieup.join('\n')),
    raw,
    copy,
  );
}

/** Fill `body` from `getTile()` each time `details` is opened. Call `refresh()` after the tile changes. */
export function mountWifPreview(details, body, getTile) {
  const refresh = () => {
    const tile = details.open ? getTile() : null;
    if (tile) renderWifPreview(body, tile);
  };
  details.addEventListener('toggle', refresh);
  return { refresh, close: () => (details.open = false) };
}
