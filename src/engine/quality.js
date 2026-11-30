/**
 * Quick photo-quality measurements. Used for live camera hints and for
 * warnings after a photo is analysed.
 */

const DARK_BELOW = 50; // mean brightness (0..255)
const BRIGHT_ABOVE = 215;
const FLAT_BELOW = 10; // brightness spread; less means there is no visible texture

/**
 * @param {import('./image.js').GrayImage} image
 * @returns {{ mean: number, spread: number, state: 'dark' | 'bright' | 'flat' | 'ok' }}
 */
export function assessLighting({ data }) {
  let sum = 0;
  for (let i = 0; i < data.length; i++) sum += data[i];
  const mean = sum / data.length;

  let squares = 0;
  for (let i = 0; i < data.length; i++) squares += (data[i] - mean) ** 2;
  const spread = Math.sqrt(squares / data.length);

  let state = 'ok';
  if (mean < DARK_BELOW) state = 'dark';
  else if (mean > BRIGHT_ABOVE) state = 'bright';
  else if (spread < FLAT_BELOW) state = 'flat';
  return { mean, spread, state };
}

/**
 * Focus score: average edge strength. Only meaningful for comparing frames of
 * the same scene (a sharper frame scores higher), not as an absolute number.
 */
export function focusScore({ data, width, height }) {
  let total = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      total += Math.abs(data[i + 1] - data[i - 1]) + Math.abs(data[i + width] - data[i - width]);
    }
  }
  return total / ((width - 2) * (height - 2));
}
