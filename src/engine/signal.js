/** 1-D signal helpers used to find the thread rhythm. */

/** Average brightness of every column (a profile that varies across the warp threads). */
export function columnMeans({ data, width, height }) {
  const means = new Float32Array(width);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) means[x] += data[row + x];
  }
  for (let x = 0; x < width; x++) means[x] /= height;
  return means;
}

/** Average brightness of every row (a profile that varies across the weft threads). */
export function rowMeans({ data, width, height }) {
  const means = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    let sum = 0;
    const row = y * width;
    for (let x = 0; x < width; x++) sum += data[row + x];
    means[y] = sum / width;
  }
  return means;
}

/** Subtract a moving average so uneven lighting does not hide the thread pattern. */
export function removeTrend(signal, radius) {
  const n = signal.length;
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + signal[i];

  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - radius);
    const hi = Math.min(n - 1, i + radius);
    out[i] = signal[i] - (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
  }
  return out;
}

export function meanSquare(values) {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i] * values[i];
  return sum / values.length;
}

/** Linear interpolation at a fractional index. */
export function sampleLinear(signal, position) {
  const p = Math.min(Math.max(position, 0), signal.length - 1.001);
  const i = Math.floor(p);
  const f = p - i;
  return signal[i] * (1 - f) + signal[i + 1] * f;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
