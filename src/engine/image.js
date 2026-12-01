/**
 * Grayscale image helpers. Pure functions, no DOM access.
 *
 * @typedef {{ data: Float32Array, width: number, height: number }} GrayImage
 */

const MIN_CROP_SIZE = 24;

/** Convert RGBA bytes (e.g. canvas ImageData) to a grayscale image. */
export function grayFromRgba(rgba, width, height) {
  const data = new Float32Array(width * height);
  for (let i = 0, p = 0; i < data.length; i++, p += 4) {
    data[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }
  return { data, width, height };
}

/** 3x3 box blur. Softens sensor noise before gradients are measured. */
export function boxBlur3({ data, width, height }) {
  const out = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      let sum = 0;
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) sum += data[yy * width + xx];
      }
      out[y * width + x] = sum / ((y1 - y0 + 1) * (x1 - x0 + 1));
    }
  }
  return { data: out, width, height };
}

/** Average-pool by an integer factor. */
export function downscale(image, factor) {
  if (factor <= 1) return image;
  const width = Math.floor(image.width / factor);
  const height = Math.floor(image.height / factor);
  const data = new Float32Array(width * height);
  const area = factor * factor;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          sum += image.data[(y * factor + dy) * image.width + x * factor + dx];
        }
      }
      data[y * width + x] = sum / area;
    }
  }
  return { data, width, height };
}

/** Bilinear sample with coordinates clamped to the image. */
export function sampleBilinear({ data, width, height }, x, y) {
  const cx = Math.min(Math.max(x, 0), width - 1.001);
  const cy = Math.min(Math.max(y, 0), height - 1.001);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const fx = cx - x0;
  const fy = cy - y0;
  const i = y0 * width + x0;
  return (
    data[i] * (1 - fx) * (1 - fy) +
    data[i + 1] * fx * (1 - fy) +
    data[i + width] * (1 - fx) * fy +
    data[i + width + 1] * fx * fy
  );
}

/** Border (in pixels) that must be cut off after rotating so no empty corners remain. */
export function rotationMargin(width, height, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return Math.ceil((Math.max(width, height) * Math.abs(Math.sin(radians))) / 2) + 2;
}

/**
 * Rotate by `degrees` (same direction as canvas `ctx.rotate`) and crop away the
 * empty border. Returns null if too little image would remain.
 */
export function rotateCrop(image, degrees, margin = rotationMargin(image.width, image.height, degrees)) {
  const width = image.width - 2 * margin;
  const height = image.height - 2 * margin;
  if (width < MIN_CROP_SIZE || height < MIN_CROP_SIZE) return null;

  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const centerX = image.width / 2;
  const centerY = image.height / 2;
  const data = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const dy = y + margin - centerY;
    for (let x = 0; x < width; x++) {
      const dx = x + margin - centerX;
      data[y * width + x] = sampleBilinear(image, centerX + dx * cos + dy * sin, centerY - dx * sin + dy * cos);
    }
  }
  return { data, width, height };
}

/** Copy a rectangle out of an image (coordinates are rounded and clamped to the image). */
export function cropImage(image, x, y, width, height) {
  const left = Math.max(0, Math.round(x));
  const top = Math.max(0, Math.round(y));
  const w = Math.min(image.width - left, Math.round(width));
  const h = Math.min(image.height - top, Math.round(height));
  const data = new Float32Array(Math.max(0, w) * Math.max(0, h));
  for (let row = 0; row < h; row++) {
    const start = (top + row) * image.width + left;
    data.set(image.data.subarray(start, start + w), row * w);
  }
  return { data, width: w, height: h };
}
