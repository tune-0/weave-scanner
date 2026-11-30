import { makeTile, renderFabric } from '../engine/index.js';

/** A generated 2/2 twill, slightly tilted, so the app can be tried without any fabric. */
export function createSampleCanvas() {
  const tile = makeTile(4, (end, pick) => (end + pick) % 4 < 2);
  const { data, width, height } = renderFabric({ tile, pitchX: 12.4, pitchY: 13.1, rotation: 3, noise: 24, seed: 5 });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(width, height);

  // Tint the grey values a warm brown so the sample looks like cloth.
  for (let i = 0; i < data.length; i++) {
    pixels.data[i * 4] = data[i];
    pixels.data[i * 4 + 1] = data[i] * 0.82;
    pixels.data[i * 4 + 2] = data[i] * 0.6;
    pixels.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
