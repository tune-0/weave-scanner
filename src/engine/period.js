import { clamp, removeTrend, sampleLinear } from './signal.js';

const MIN_LAG = 3;
const MIN_PEAK_HEIGHT = 0.1;
const FIRST_PEAK_RATIO = 0.7;
const HARMONIC_WINDOW = 0.3;
const MIN_HARMONIC_HEIGHT = 0.05;
const MIN_ENERGY = 1e-6;

/** Normalised autocorrelation for lags 0..maxLag+1. */
function autocorrelate(signal, maxLag) {
  const n = signal.length;
  let energy = 0;
  for (let i = 0; i < n; i++) energy += signal[i] * signal[i];

  const result = new Float32Array(maxLag + 2);
  for (let lag = 0; lag <= maxLag + 1; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < n; i++) sum += signal[i] * signal[i + lag];
    result[lag] = sum / (n - lag) / (energy / n);
  }
  return result;
}

/**
 * Find the thread pitch (pixels per thread) of a brightness profile.
 * Returns null when no regular rhythm is present.
 *
 * @param {Float32Array} profile
 * @returns {{ pitch: number, strength: number, detrended: Float32Array } | null}
 */
export function findPitch(profile) {
  const n = profile.length;
  const detrended = removeTrend(profile, clamp(Math.floor(n / 6), 8, 60));

  let energy = 0;
  for (let i = 0; i < n; i++) energy += detrended[i] * detrended[i];
  if (energy < MIN_ENERGY) return null;

  const maxLag = Math.floor(n / 3);
  const ac = autocorrelate(detrended, maxLag);

  const isPeak = (lag) => lag >= 2 && lag <= maxLag && ac[lag] > ac[lag - 1] && ac[lag] >= ac[lag + 1];
  const refine = (lag) => {
    const curvature = ac[lag - 1] - 2 * ac[lag] + ac[lag + 1];
    return Math.abs(curvature) < 1e-9 ? lag : lag + (0.5 * (ac[lag - 1] - ac[lag + 1])) / curvature;
  };

  const peaks = [];
  let tallest = 0;
  for (let lag = MIN_LAG; lag <= maxLag; lag++) {
    if (isPeak(lag) && ac[lag] > 0) {
      peaks.push({ lag, height: ac[lag] });
      tallest = Math.max(tallest, ac[lag]);
    }
  }
  if (peaks.length === 0 || tallest < MIN_PEAK_HEIGHT) return null;

  // The first strong peak is the thread pitch; taller later peaks are multiples of it.
  const first = peaks.find((peak) => peak.height >= FIRST_PEAK_RATIO * tallest);
  let pitch = refine(first.lag);

  // Refine using later multiples of the pitch to average out pixel quantisation.
  for (let multiple = 2; multiple * pitch < maxLag - 1; multiple++) {
    const expected = multiple * pitch;
    const lo = Math.max(MIN_LAG, Math.floor(expected - HARMONIC_WINDOW * pitch));
    const hi = Math.min(maxLag, Math.ceil(expected + HARMONIC_WINDOW * pitch));
    let bestLag = -1;
    let bestHeight = MIN_HARMONIC_HEIGHT;
    for (let lag = lo; lag <= hi; lag++) {
      if (isPeak(lag) && ac[lag] > bestHeight) {
        bestHeight = ac[lag];
        bestLag = lag;
      }
    }
    if (bestLag < 0) break;
    pitch = refine(bestLag) / multiple;
  }

  return { pitch, strength: tallest, detrended };
}

/**
 * Offset (pixels) where the dark gaps between threads fall, so grid cells
 * line up with thread centres rather than straddling two threads.
 */
export function findGridPhase(detrended, pitch) {
  const steps = Math.max(8, Math.round(pitch * 4));
  let bestOffset = 0;
  let lowest = Infinity;
  for (let step = 0; step < steps; step++) {
    const offset = (pitch * step) / steps;
    let sum = 0;
    let count = 0;
    for (let x = offset; x < detrended.length - 1; x += pitch) {
      sum += sampleLinear(detrended, x);
      count++;
    }
    const average = sum / Math.max(1, count);
    if (average < lowest) {
      lowest = average;
      bestOffset = offset;
    }
  }
  return bestOffset;
}
