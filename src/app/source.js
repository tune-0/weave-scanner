import { grayFromRgba } from '../engine/index.js';
import { cropRegion } from './zoom.js';

/** Longest side analysed. Larger photos are shrunk: faster, and thread detail survives. */
const MAX_SIDE = 900;

/** The full-size copy kept so zooming can re-read the fabric at full detail. */
const MAX_ORIGINAL_SIDE = 3600;

/** Copy a decoded image onto a canvas (shrunk if huge), so it outlives a closed ImageBitmap. */
export function keepOriginal(drawable) {
  const scale = Math.min(1, MAX_ORIGINAL_SIDE / Math.max(drawable.width, drawable.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(drawable.width * scale);
  canvas.height = Math.round(drawable.height * scale);
  canvas.getContext('2d').drawImage(drawable, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Turn a decoded image (ImageBitmap or canvas) into the working source:
 * a display canvas plus the grayscale data the engine reads.
 * `zoom` keeps only the centre of the image (2 = the middle half), at full detail.
 */
export function prepareSource(drawable, zoom = 1) {
  const crop = cropRegion(drawable.width, drawable.height, zoom);
  const scale = Math.min(1, MAX_SIDE / Math.max(crop.width, crop.height));
  const width = Math.round(crop.width * scale);
  const height = Math.round(crop.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(drawable, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);

  const { data } = ctx.getImageData(0, 0, width, height);
  return { canvas, image: grayFromRgba(data, width, height) };
}
