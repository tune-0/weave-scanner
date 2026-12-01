import { analyzeFabric } from './analyze.js';

/** Zoom levels the app offers, from the whole photo to a quarter of its width. */
export const ZOOM_STEPS = [1, 1.5, 2, 3, 4];

const READABLE_PITCH = 6; // threads at least this many pixels wide are read reliably
const MIN_THREADS = 8; // zooming in further than this leaves too few threads for a repeat
const MIN_DETAIL_GAIN = 1.15; // a zoom that widens threads by less than this found no extra detail
const MAX_ATTEMPTS = 4;

const thinnest = (result) => Math.min(result.grid.pitchX, result.grid.pitchY);
const threadsInView = (result) => Math.min(result.grid.cols, result.grid.rows);

/**
 * Pick the zoom for the next try. With a measured thread width, jump straight to the zoom that should make threads
 * about 1.2x the readable width. With none (no rhythm was found), double the zoom.
 */
function nextZoom(zooms, current, pitch) {
  const wanted = pitch ? current * ((READABLE_PITCH * 1.2) / pitch) : current * 2;
  const bigger = zooms.filter((zoom) => zoom > current);
  return bigger.find((zoom) => zoom >= wanted) ?? bigger.at(-1) ?? null;
}

/**
 * Analyse a photo, zooming in on its centre automatically when the threads are too thin to read.
 *
 * `getSource(zoom)` returns `{ image, ...anything }` for the centre of the photo at that zoom (the app passes the
 * display canvas along too). It is called once per zoom tried. Zooming only helps while the photo still has detail,
 * so the search stops when a zoom no longer widens the threads, or when too few threads would be left in view.
 *
 * @param {(zoom: number) => { image: import('./image.js').GrayImage }} getSource
 * @param {import('./analyze.js').AnalysisOptions} [options]
 * @param {number[]} [zooms]
 * @returns {{ zoom: number, source: object, result: object, tried: { zoom: number, pitch: number | null }[] }}
 * @throws the first error if no zoom could be analysed
 */
export function analyzeAuto(getSource, options = {}, zooms = ZOOM_STEPS) {
  const tried = [];
  let firstError = null;

  const attempt = (zoom) => {
    const source = getSource(zoom);
    try {
      const result = analyzeFabric(source.image, options);
      tried.push({ zoom, pitch: thinnest(result) });
      return { zoom, source, result };
    } catch (error) {
      firstError ??= error;
      tried.push({ zoom, pitch: null });
      return null;
    }
  };

  let current = attempt(zooms[0]);
  let best = current;
  let zoom = zooms[0];

  for (let count = 1; count < MAX_ATTEMPTS; count++) {
    if (current && thinnest(current.result) >= READABLE_PITCH) break;
    const next = nextZoom(zooms, zoom, current ? thinnest(current.result) : null);
    if (next === null) break;

    const candidate = attempt(next);
    zoom = next;
    if (!candidate) {
      if (current) break; // zooming in lost the pattern, so keep what we had
      continue;
    }
    const gained = !current || thinnest(candidate.result) >= thinnest(current.result) * MIN_DETAIL_GAIN;
    if (!gained || threadsInView(candidate.result) < MIN_THREADS) {
      best ??= candidate;
      if (!current) current = candidate;
      break;
    }
    current = candidate;
    best = candidate;
  }

  if (!best) throw firstError;
  return { ...best, tried };
}
