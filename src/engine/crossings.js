/**
 * Decide, for every thread crossing, whether the warp (vertical) or the weft
 * (horizontal) thread lies on top.
 *
 * A vertical thread on top shows brightness changes mostly across x; a
 * horizontal thread on top shows them mostly across y. For each grid cell we
 * measure that ratio, then split all cells into two groups.
 */

const CELL_INSET = 0.15; // ignore the cell edges, where neighbouring threads blur in
const LOW_CONTRAST = 0.08; // below this the two groups are indistinguishable

/** Split values into a low and a high group (1-D 2-means). */
function splitTwoGroups(values) {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  for (let pass = 0; pass < 30; pass++) {
    let lowSum = 0;
    let lowCount = 0;
    let highSum = 0;
    let highCount = 0;
    for (const value of values) {
      if (Math.abs(value - low) <= Math.abs(value - high)) {
        lowSum += value;
        lowCount++;
      } else {
        highSum += value;
        highCount++;
      }
    }
    if (lowCount) low = lowSum / lowCount;
    if (highCount) high = highSum / highCount;
  }
  return { low, high, threshold: (low + high) / 2 };
}

/**
 * @param {import('./image.js').GrayImage} image straightened, lightly blurred image
 * @param {{ originX: number, originY: number, pitchX: number, pitchY: number, cols: number, rows: number }} grid
 * @returns {{ warpOnTop: Uint8Array[], contrast: number }} rows of 1 (warp on top) / 0 (weft on top)
 */
export function readCrossings(image, grid) {
  const { data, width, height } = image;
  const { originX, originY, pitchX, pitchY, cols, rows } = grid;
  const ratios = new Float32Array(cols * rows);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const xStart = Math.max(1, Math.ceil(originX + (col + CELL_INSET) * pitchX));
      const xEnd = Math.min(width - 2, Math.floor(originX + (col + 1 - CELL_INSET) * pitchX));
      const yStart = Math.max(1, Math.ceil(originY + (row + CELL_INSET) * pitchY));
      const yEnd = Math.min(height - 2, Math.floor(originY + (row + 1 - CELL_INSET) * pitchY));

      let acrossX = 0;
      let acrossY = 0;
      for (let y = yStart; y <= yEnd; y++) {
        for (let x = xStart; x <= xEnd; x++) {
          const gx = data[y * width + x + 1] - data[y * width + x - 1];
          const gy = data[(y + 1) * width + x] - data[(y - 1) * width + x];
          acrossX += gx * gx;
          acrossY += gy * gy;
        }
      }
      ratios[row * cols + col] = acrossX / (acrossX + acrossY + 1e-6);
    }
  }

  const { low, high, threshold } = splitTwoGroups(ratios);
  const contrast = high - low;
  const mean = ratios.reduce((sum, value) => sum + value, 0) / ratios.length;

  const warpOnTop = [];
  for (let row = 0; row < rows; row++) {
    const line = new Uint8Array(cols);
    for (let col = 0; col < cols; col++) {
      const ratio = ratios[row * cols + col];
      line[col] = contrast < LOW_CONTRAST ? Number(mean > 0.5) : Number(ratio > threshold);
    }
    warpOnTop.push(line);
  }
  return { warpOnTop, contrast };
}

export { LOW_CONTRAST };
