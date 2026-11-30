import { downscale, rotateCrop, rotationMargin } from './image.js';
import { columnMeans, meanSquare, removeTrend, rowMeans } from './signal.js';

const MAX_TILT_DEGREES = 12;
const COARSE_STEP = 0.5;
const FINE_STEP = 0.1;
const SEARCH_WIDTH_PX = 320;
const TREND_RADIUS = 12;

/**
 * Find the rotation (degrees) that makes threads run exactly vertical and horizontal.
 * When the threads are straight, brightness varies most sharply along both axes,
 * so we pick the angle that maximises that variation.
 */
export function estimateAngle(image) {
  const small = downscale(image, Math.max(1, Math.round(image.width / SEARCH_WIDTH_PX)));
  const margin = rotationMargin(small.width, small.height, MAX_TILT_DEGREES);

  const sharpness = (degrees) => {
    const rotated = rotateCrop(small, degrees, margin);
    if (!rotated) return -1;
    const columns = removeTrend(columnMeans(rotated), TREND_RADIUS);
    const rows = removeTrend(rowMeans(rotated), TREND_RADIUS);
    return meanSquare(columns) + meanSquare(rows);
  };

  let bestAngle = 0;
  let bestScore = -1;
  const search = (from, to, step) => {
    for (let angle = from; angle <= to + 1e-9; angle += step) {
      const score = sharpness(angle);
      if (score > bestScore) {
        bestScore = score;
        bestAngle = angle;
      }
    }
  };

  search(-MAX_TILT_DEGREES, MAX_TILT_DEGREES, COARSE_STEP);
  const coarseBest = bestAngle;
  search(coarseBest - COARSE_STEP, coarseBest + COARSE_STEP, FINE_STEP);

  return Math.round(bestAngle * 10) / 10;
}
