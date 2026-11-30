/**
 * Renders a fake fabric photo from a known weave. Used by the automated tests
 * and by the "Try a sample image" button, so the app can be demonstrated
 * without any real fabric.
 */

const FABRIC_OFFSET = 400; // keeps fabric coordinates positive so tiling stays simple

/** Small deterministic random generator, so tests are repeatable. */
function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * @param {object} options
 * @param {Uint8Array[]} options.tile  weave repeat, rows = picks, 1 = warp on top
 * @param {number} [options.pitchX]    warp thread spacing in pixels
 * @param {number} [options.pitchY]    weft thread spacing in pixels
 * @param {number} [options.rotation]  degrees the fabric is tilted in the photo
 * @param {number} [options.noise]     random brightness noise, 0..255
 * @param {number} [options.gradient]  lighting falloff across the photo, 0..1 (0 = even light)
 * @param {number} [options.toneJitter] random brightness variation per thread, 0..1 (uneven yarn)
 * @param {number} [options.warpTone]  warp threads this much darker than weft, 0..1 (two-colour cloth)
 * @param {number} [options.twist]    yarn-twist texture strength, 0..1 (fine slanted ridges along each thread)
 * @param {number} [options.contrast]  scales thread-to-gap contrast, 1 = normal, 0.3 = washed out
 * @returns {import('./image.js').GrayImage}
 */
export function renderFabric({ tile, pitchX = 11.3, pitchY = 12.1, width = 640, height = 480, rotation = 0, noise = 20, seed = 7, gradient = 0, toneJitter = 0, warpTone = 0, contrast = 1, twist = 0 }) {
  const random = createRandom(seed);
  const radians = (rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const tileEnds = tile[0].length;
  const tilePicks = tile.length;
  const data = new Float32Array(width * height);
  const warpJitter = new Map();
  const weftJitter = new Map();
  const jitterFor = (map, index) => {
    if (!map.has(index)) map.set(index, 1 + (random() - 0.5) * 2 * toneJitter);
    return map.get(index);
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - width / 2;
      const dy = y - height / 2;
      const u = (dx * cos - dy * sin + FABRIC_OFFSET) / pitchX;
      const v = (dx * sin + dy * cos + FABRIC_OFFSET) / pitchY;
      const col = Math.floor(u);
      const row = Math.floor(v);
      const acrossThread = Math.sin(Math.PI * (u - col)) ** 0.7; // bright centre, dark edges
      const alongThread = Math.sin(Math.PI * (v - row)) ** 0.7;
      const warpOnTop = tile[((row % tilePicks) + tilePicks) % tilePicks][((col % tileEnds) + tileEnds) % tileEnds] === 1;

      const along = warpOnTop ? dx * sin + dy * cos : dx * cos - dy * sin;
      const ridge = twist * 45 * Math.sin(2 * Math.PI * (along / 3.2 + (warpOnTop ? u - col : v - row) * 1.3));
      const shade = warpOnTop ? jitterFor(warpJitter, col) * (1 - warpTone) : jitterFor(weftJitter, row);
      const base = warpOnTop
        ? 80 + 120 * contrast * acrossThread * (0.8 + 0.2 * alongThread)
        : 80 + 120 * contrast * alongThread * (0.8 + 0.2 * acrossThread);
      const light = 1 - gradient * (0.5 * (x / width) + 0.5 * (y / height) - 0.25) * 2;
      data[y * width + x] = Math.min(255, Math.max(0, ((80 + (base - 80) * shade) + ridge) * light + (random() - 0.5) * noise));
    }
  }
  return { data, width, height };
}

/** Build a tile from a rule `isWarpUp(end, pick)`. */
export function makeTile(size, isWarpUp) {
  return Array.from({ length: size }, (_, y) => Uint8Array.from({ length: size }, (_, x) => (isWarpUp(x, y) ? 1 : 0)));
}
