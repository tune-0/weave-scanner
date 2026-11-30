import { estimateAngle } from './angle.js';
import { readCrossings, LOW_CONTRAST } from './crossings.js';
import { findRepeat, toDraft } from './draft.js';
import { boxBlur3, rotateCrop } from './image.js';
import { findGridPhase, findPitch } from './period.js';
import { assessLighting } from './quality.js';
import { columnMeans, rowMeans } from './signal.js';
import { identifyWeave } from './weaves.js';

const MAX_GRID_THREADS = 120;
const MIN_GRID_THREADS = 4;
const MIN_THREAD_PIXELS = 6; // thinner threads leave too few pixels to tell crossings apart

/** Below this, the repeat found is a poor fit and some crossings were probably misread. */
export const CLEAN_REPEAT_AGREEMENT = 0.85;

/**
 * @typedef {object} AnalysisOptions
 * @property {number | 'auto'} [angle]   straightening angle in degrees, or 'auto'
 * @property {number} [shiftX]           nudge the grid sideways, as a fraction of one thread (0..1)
 * @property {number} [shiftY]           nudge the grid vertically, as a fraction of one thread (0..1)
 * @property {boolean} [warpHorizontal]  true if the warp runs left-right in the photo
 */

/**
 * Analyse a fabric photo.
 *
 * @param {import('./image.js').GrayImage} image
 * @param {AnalysisOptions} [options]
 * @throws {Error} with a user-readable message when the photo cannot be analysed
 */
export function analyzeFabric(image, options = {}) {
  const { angle: requestedAngle = 'auto', shiftX = 0, shiftY = 0, warpHorizontal = false } = options;

  let angle = requestedAngle === 'auto' ? estimateAngle(image) : Number(requestedAngle);
  let straight = rotateCrop(image, angle);
  if (!straight) {
    angle = 0;
    straight = rotateCrop(image, 0);
  }
  if (!straight) throw new Error('The image is too small to analyse.');

  const smooth = boxBlur3(straight);
  const across = findPitch(columnMeans(smooth));
  const down = findPitch(rowMeans(smooth));
  if (!across || !down) {
    throw new Error('No regular thread pattern found. Try a sharper, closer, evenly lit photo with the threads roughly straight.');
  }

  const wrap = (offset, pitch) => ((offset % pitch) + pitch) % pitch;
  const originX = wrap(findGridPhase(across.detrended, across.pitch) + shiftX * across.pitch, across.pitch);
  const originY = wrap(findGridPhase(down.detrended, down.pitch) + shiftY * down.pitch, down.pitch);

  const grid = {
    originX,
    originY,
    pitchX: across.pitch,
    pitchY: down.pitch,
    cols: Math.min(MAX_GRID_THREADS, Math.floor((straight.width - originX) / across.pitch)),
    rows: Math.min(MAX_GRID_THREADS, Math.floor((straight.height - originY) / down.pitch)),
  };
  if (grid.cols < MIN_GRID_THREADS || grid.rows < MIN_GRID_THREADS) {
    throw new Error('Too few threads in view. Move closer so at least 10 threads fit across the photo.');
  }

  const { warpOnTop, contrast } = readCrossings(smooth, grid);
  const warnings = [];
  const lighting = assessLighting(image).state;
  if (lighting === 'dark') {
    warnings.push('The photo is quite dark. More light makes the crossings easier to read.');
  } else if (lighting === 'bright') {
    warnings.push('The photo is very bright, so glare may hide the threads. Try softer light.');
  }
  const thinnest = Math.min(grid.pitchX, grid.pitchY);
  if (thinnest < MIN_THREAD_PIXELS) {
    warnings.push(`Threads are only about ${thinnest.toFixed(1)} pixels wide, which is too few to read reliably. Move closer or use a higher-resolution scan.`);
  }
  if (contrast < LOW_CONTRAST) {
    warnings.push('Warp and weft crossings look almost identical. Light from one side usually helps.');
  }

  return {
    angle,
    size: { width: straight.width, height: straight.height },
    grid,
    warpOnTop,
    warpHorizontal,
    draft: toDraft(warpOnTop, warpHorizontal),
    contrast,
    warnings,
  };
}

/** Repeat and weave name for a draft. */
export function summarizeDraft(draft) {
  return { repeat: findRepeat(draft), weave: identifyWeave(draft) };
}

/** Return a copy of `result` with one crossing flipped (for manual correction). */
export function flipCrossing(result, col, row) {
  const warpOnTop = result.warpOnTop.map((line, index) => {
    if (index !== row) return line;
    const copy = Uint8Array.from(line);
    copy[col] = 1 - copy[col];
    return copy;
  });
  return { ...result, warpOnTop, draft: toDraft(warpOnTop, result.warpHorizontal) };
}
