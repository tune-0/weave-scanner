/**
 * Weave diagrams for the Guide cards. Pure functions that return SVG text, so they are testable
 * in Node and work offline. Charcoal = warp (lengthwise), bone = weft (crosswise), clay = extra yarn.
 * Diagrams are schematic: they show the idea of each structure, not a loom-ready draft.
 *
 * To add or change a diagram, edit `DIAGRAMS` at the bottom. Two kinds of entry:
 *   { tile }   a repeating grid. tile = { w, h, on(x, y) } where on() is true when the warp is on top.
 *              Optional: warp(x) / weft(y) colours, cell(x, y, top) colour, holes(x, y), dots [[x, y]].
 *   { paint }  a free drawing in a 100 x 100 box, for structures that are not a simple grid.
 * An entry may also have `variants: [{ label, tile | paint }]`, shown as small labelled diagrams.
 */

/** Warp is charcoal, weft is bone, and the one accent (clay) marks extra yarn. */
export const PALETTE = { warp: '#2f3437', warpDark: '#111111', weft: '#e4dfd1', weftDark: '#bfb8a6', accent: '#b5654a' };
const { warp: WARP, warpDark: WARP_DARK, weft: WEFT, weftDark: WEFT_DARK, accent: ACCENT } = PALETTE;
const CELL = 10;
const TARGET_CELLS = 10;

const mod = (value, n) => ((value % n) + n) % n;
const fold = (value, half) => (mod(value, 2 * half) < half ? mod(value, 2 * half) : 2 * half - 1 - mod(value, 2 * half));

/** Build a tile from rows of 0/1 text. */
const rows = (...lines) => ({ w: lines[0].length, h: lines.length, on: (x, y) => lines[y][x] === '1' });

/** How many cells to draw along one side so that whole repeats fill about ten cells. */
const fit = (size) => {
  if (size >= TARGET_CELLS) return size;
  const total = Math.ceil(TARGET_CELLS / size) * size;
  return total <= 14 ? total : size;
};

const mix = (a, b, t) => {
  const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [from, to] = [parse(a), parse(b)];
  return `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * t)).join(',')})`;
};

/** The cells of one tile, repeated to fill the box. Returns SVG elements in a (nx*10) by (ny*10) space. */
function drawTile(tile) {
  const nx = fit(tile.w);
  const ny = fit(tile.h);
  const up = (x, y) => tile.on(mod(x, tile.w), mod(y, tile.h));
  let out = '';

  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const tx = mod(x, tile.w);
      const ty = mod(y, tile.h);
      if (tile.holes?.(tx, ty)) continue;
      const top = up(x, y);
      const color = tile.cell?.(tx, ty, top) ?? (top ? (tile.warp?.(tx) ?? WARP) : (tile.weft?.(ty) ?? WEFT));
      const left = x * CELL;
      const topEdge = y * CELL;

      if (top) {
        out += `<rect x="${left + 0.7}" y="${topEdge}" width="${CELL - 1.4}" height="${CELL}" rx="1" fill="${color}"/>`;
        out += `<rect x="${left + 3.4}" y="${topEdge}" width="2.2" height="${CELL}" fill="#fff" opacity=".2"/>`;
        if (!up(x, y - 1)) out += `<rect x="${left + 0.7}" y="${topEdge}" width="${CELL - 1.4}" height="2" fill="#000" opacity=".3"/>`;
        if (!up(x, y + 1)) out += `<rect x="${left + 0.7}" y="${topEdge + CELL - 2}" width="${CELL - 1.4}" height="2" fill="#000" opacity=".3"/>`;
      } else {
        out += `<rect x="${left}" y="${topEdge + 0.7}" width="${CELL}" height="${CELL - 1.4}" rx="1" fill="${color}"/>`;
        out += `<rect x="${left}" y="${topEdge + 3.4}" width="${CELL}" height="2.2" fill="#fff" opacity=".3"/>`;
        if (up(x - 1, y)) out += `<rect x="${left}" y="${topEdge + 0.7}" width="2" height="${CELL - 1.4}" fill="#000" opacity=".22"/>`;
        if (up(x + 1, y)) out += `<rect x="${left + CELL - 2}" y="${topEdge + 0.7}" width="2" height="${CELL - 1.4}" fill="#000" opacity=".22"/>`;
      }
    }
  }

  for (let repeatY = 0; repeatY * tile.h < ny; repeatY++) {
    for (let repeatX = 0; repeatX * tile.w < nx; repeatX++) {
      for (const [dx, dy] of tile.dots ?? []) {
        const cx = (repeatX * tile.w + dx + 0.5) * CELL;
        const cy = (repeatY * tile.h + dy + 0.5) * CELL;
        out += `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${ACCENT}" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>`;
      }
    }
  }
  // Crop to a square so every thumbnail has the same shape.
  const side = Math.min(nx, ny) * CELL;
  return { markup: out, width: side, height: side };
}

const svg = (width, height, label, inner) =>
  `<svg class="wd" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}"><rect class="wd__bg" width="${width}" height="${height}"/>${inner}</svg>`;

/** One diagram (tile or painter) as an SVG string. */
export function renderDiagram(spec, label = 'Weave diagram') {
  if (spec.paint) return svg(100, 100, label, spec.paint());
  const { markup, width, height } = drawTile(spec.tile);
  return svg(width, height, label, markup);
}

// ---------- free drawings ----------

const line = (x1, y1, x2, y2, color, width, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;

/** Leno: pairs of warp threads twist around each other between picks. `singles` adds ordinary threads between pairs. */
const leno = (singles) => () => {
  let out = '';
  if (singles) for (let k = 0; k < 4; k++) out += `<rect x="${24 + k * 24}" y="0" width="4" height="100" fill="${WARP_DARK}"/>`;
  for (let r = 0; r < 5; r++) out += `<rect x="3" y="${9 + r * 20}" width="94" height="6" rx="3" fill="${WEFT}"/>`;
  for (let k = 0; k < 4; k++) {
    const cx = singles ? 14 + k * 24 : 13 + k * 24;
    for (let r = 0; r < 5; r++) {
      const y0 = 12 + r * 20 - 10;
      const y1 = y0 + 20;
      const curve = (from, to) => `<path d="M${cx + from} ${y0} C${cx + from} ${y0 + 10} ${cx + to} ${y0 + 10} ${cx + to} ${y1}" fill="none" stroke-width="4" stroke-linecap="round"`;
      const first = r % 2 ? curve(-5, 5) + ` stroke="${WARP}"/>` : curve(5, -5) + ` stroke="${WARP_DARK}"/>`;
      const second = r % 2 ? curve(5, -5) + ` stroke="${WARP_DARK}"/>` : curve(-5, 5) + ` stroke="${WARP}"/>`;
      out += first + second;
    }
  }
  return out;
};

const pileDots = () => {
  let out = '';
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const cx = 8 + x * 14 + (y % 2 ? 7 : 0);
      const cy = 9 + y * 13;
      out += `<circle cx="${cx}" cy="${cy}" r="6" fill="${y % 2 ? WARP : WARP_DARK}"/><circle cx="${cx - 1.5}" cy="${cy - 1.8}" r="2.2" fill="#fff" opacity=".28"/>`;
    }
  }
  return out;
};

const corduroy = () => {
  let out = '';
  for (let r = 0; r < 6; r++) out += `<rect x="3" y="${4 + r * 16}" width="94" height="11" rx="5.5" fill="${WARP}"/><rect x="3" y="${6.5 + r * 16}" width="94" height="3" rx="1.5" fill="#fff" opacity=".28"/>`;
  return out;
};

const triaxial = () => {
  let out = '';
  for (const [angle, color] of [[0, WARP], [60, WEFT], [120, WARP_DARK]]) {
    out += `<g transform="rotate(${angle} 50 50)">`;
    for (let i = -7; i <= 7; i++) out += line(-40, 50 + i * 15, 140, 50 + i * 15, color, 4.5, 'opacity=".95"');
    out += '</g>';
  }
  return out;
};

const biaxial = () => {
  let out = '';
  for (let i = 0; i < 5; i++) out += `<rect x="${8 + i * 20}" y="0" width="7" height="100" fill="${WARP}"/><rect x="0" y="${8 + i * 20}" width="100" height="7" fill="${WEFT}" opacity=".95"/>`;
  for (let i = -5; i <= 5; i++) out += line(-10, 50 + i * 20 - 60, 110, 50 + i * 20 + 60, ACCENT, 2.6, 'opacity=".9"') + line(-10, 50 + i * 20 + 60, 110, 50 + i * 20 - 60, ACCENT, 2.6, 'opacity=".9"');
  return out;
};

const threeD = () => {
  let out = '';
  [[2, 36], [20, 19], [38, 2]].forEach(([dx, dy], layer) => {
    const { markup, width } = drawTile({ w: 2, h: 2, on: (x, y) => (x + y + layer) % 2 === 0 });
    out += `<svg x="${dx}" y="${dy}" width="60" height="60" viewBox="0 0 ${width} ${width}"><rect width="${width}" height="${width}" fill="${WARP_DARK}"/>${markup}</svg>`;
    out += `<rect x="${dx}" y="${dy}" width="60" height="60" fill="none" stroke="${WARP_DARK}" stroke-opacity=".6" stroke-width="1.5"/>`;
  });
  return out;
};

const spacer = () => {
  let out = '';
  for (let i = 0; i < 9; i++) {
    out += `<rect x="${5 + i * 10.5}" y="8" width="9" height="12" rx="2" fill="${i % 2 ? WEFT : WARP}"/><rect x="${5 + i * 10.5}" y="80" width="9" height="12" rx="2" fill="${i % 2 ? WARP : WEFT}"/>`;
  }
  for (let i = 0; i < 8; i++) out += line(10 + i * 11.5, 20, 16 + i * 11.5, 80, ACCENT, 2.6) + line(16 + i * 11.5, 20, 10 + i * 11.5, 80, ACCENT, 2.6, 'opacity=".6"');
  return out;
};

const spiral = () => {
  let out = '';
  for (let i = 0; i < 6; i++) out += `<ellipse cx="${14 + i * 14}" cy="50" rx="13" ry="38" fill="none" stroke="${i % 2 ? WARP : WEFT}" stroke-width="4.5"/>`;
  for (const y of [22, 50, 78]) out += `<rect x="3" y="${y - 2}" width="94" height="4" rx="2" fill="${WARP_DARK}" opacity=".9"/>`;
  return out;
};

const soumak = () => {
  let out = '';
  for (let i = 0; i < 10; i++) out += `<rect x="${6 + i * 10}" y="0" width="3" height="100" fill="${WARP_DARK}"/>`;
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 9; k++) {
      const x = 4 + k * 11;
      const y = 6 + r * 19;
      out += line(x, y + 12, x + 9, y, r % 2 ? WARP : ACCENT, 6.5) + line(x + 1, y + 10, x + 8, y + 2, '#fff', 1.4, 'opacity=".3"');
    }
  }
  return out;
};

// ---------- tiles ----------

const PLAIN = { w: 2, h: 2, on: (x, y) => (x + y) % 2 === 0 };
const twill = (up, down, direction = 1) => ({ w: up + down, h: up + down, on: (x, y) => mod(x + direction * y, up + down) < up });

const lcg = (() => {
  let seed = 20260;
  return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
})();
const CREPE = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => lcg() > 0.5));

const madrasWarp = [WARP, WARP, WARP, WARP, ACCENT, ACCENT, WEFT, WEFT];
const madrasWeft = [WEFT, WEFT, WEFT, WEFT, ACCENT, ACCENT, WARP_DARK, WARP_DARK];
const diamond = (x, y, center) => Math.abs(x - center) + Math.abs(y - center);

export const DIAGRAMS = {
  plain: { tile: PLAIN },
  rib: {
    tile: { w: 2, h: 4, on: (x, y) => (x + Math.floor(y / 2)) % 2 === 0 },
    variants: [
      { label: 'Warp rib', tile: { w: 2, h: 6, on: (x, y) => (x + Math.floor(y / 3)) % 2 === 0 } },
      { label: 'Weft rib', tile: { w: 6, h: 2, on: (x, y) => (Math.floor(x / 3) + y) % 2 === 0 } },
    ],
  },
  basket: { tile: { w: 4, h: 4, on: (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 } },
  twill: {
    tile: twill(2, 2),
    variants: [
      { label: 'Right-hand', tile: twill(2, 2) },
      { label: 'Left-hand', tile: twill(2, 2, -1) },
      { label: 'Herringbone', tile: { w: 8, h: 4, on: (x, y) => (fold(x, 4) + y) % 4 < 2 } },
      { label: 'Diamond', tile: { w: 8, h: 8, on: (x, y) => (fold(x, 4) + fold(y, 4)) % 4 < 2 } },
      { label: 'Houndstooth', tile: { ...twill(2, 2), w: 8, h: 8, on: (x, y) => (x + y) % 4 < 2, warp: (x) => (mod(x, 8) < 4 ? WARP_DARK : WEFT), weft: (y) => (mod(y, 8) < 4 ? WARP_DARK : WEFT) } },
    ],
  },
  satin: { tile: { w: 5, h: 5, on: (x, y) => mod(x - 2 * y, 5) !== 0 } },
  sateen: { tile: { w: 5, h: 5, on: (x, y) => mod(x - 2 * y, 5) === 0 } },
  leno: { paint: leno(false) },
  'mock-leno': { tile: { w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, holes: (x, y) => x % 4 === 3 && (y % 4 === 1 || y % 4 === 2) } },
  'doup-leno': { paint: leno(true) },
  pile: { paint: pileDots, variants: [{ label: 'Cut pile', paint: pileDots }, { label: 'Corduroy', paint: corduroy }] },
  honeycomb: { tile: { w: 6, h: 6, on: (x, y) => Math.floor(Math.max(Math.abs(x - 2.5), Math.abs(y - 2.5))) % 2 === 0 } },
  huckaback: { tile: rows('10101010', '01010101', '10000001', '01010101', '10101010', '01111110', '10101010', '01010101') },
  crepe: { tile: { w: 8, h: 8, on: (x, y) => CREPE[y][x] } },
  bedford: { tile: { w: 8, h: 4, on: (x, y) => (x < 2 ? (x + y) % 2 === 0 : true) } },
  pique: { tile: { w: 8, h: 8, on: (x, y) => { const d = diamond(x, y, 3.5); return d >= 2.5 && d <= 4.5 ? true : (x + y) % 2 === 0; } } },
  'dotted-swiss': { tile: { ...PLAIN, w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, dots: [[3, 3]] } },
  seersucker: { tile: { w: 8, h: 2, on: (x, y) => (x + y) % 2 === 0, warp: (x) => (x < 4 ? WARP : WEFT_DARK), weft: () => WEFT } },
  madras: { tile: { w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, warp: (x) => madrasWarp[x], weft: (y) => madrasWeft[y] } },
  jacquard: { tile: { w: 12, h: 12, on: (x, y) => (diamond(x, y, 5.5) < 5 ? mod(x - 2 * y, 5) === 0 : mod(x - 2 * y, 5) !== 0) } },
  dobby: { tile: { w: 8, h: 8, on: (x, y) => (diamond(x, y, 3.5) <= 2.5 ? true : (x + y) % 2 === 0) } },
  'double-cloth': { tile: { w: 8, h: 8, on: (x, y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0 } },
  swivel: { tile: { w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, dots: [[1, 1], [5, 1], [3, 5], [7, 5]] } },
  lappet: { tile: { w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, dots: [[3, 0], [4, 1], [4, 2], [3, 3], [3, 4], [4, 5], [4, 6], [3, 7]] } },
  'swivel-lappet': { tile: { w: 8, h: 8, on: (x, y) => (x + y) % 2 === 0, dots: [[1, 1], [5, 1], [3, 5], [7, 5], [3, 3], [4, 4]] } },
  overshot: {
    tile: {
      w: 8,
      h: 8,
      on: (x, y) => (y % 2 ? (x + (y >> 1)) % 2 === 0 : mod(x - (y >> 1) * 2, 8) >= 4 && x % 2 === 0),
      weft: (y) => (y % 2 ? WEFT : ACCENT),
    },
  },
  'summer-winter': {
    tile: { w: 8, h: 8, on: (x, y) => (y % 2 ? (x + (y >> 1)) % 2 === 0 : x % 4 === (y >> 1) % 4), weft: (y) => (y % 2 ? WEFT : ACCENT) },
  },
  soumak: { paint: soumak },
  kilim: {
    tile: {
      w: 10,
      h: 10,
      on: () => false,
      cell: (x, y) => {
        const d = diamond(x, y, 4.5);
        return d < 2 ? ACCENT : d < 4 ? WEFT : d < 6 ? WARP : WEFT_DARK;
      },
    },
  },
  ikat: {
    tile: {
      w: 10,
      h: 10,
      on: (x, y) => (x + y) % 2 === 0,
      cell: (x, y, top) => (top ? mix(WARP, ACCENT, Math.min(1, Math.max(0, (x - (4 + Math.sin(y * 1.7) * 1.6)) / 2 + 0.5))) : WEFT),
    },
  },
  inkle: {
    tile: { w: 8, h: 8, on: () => true, cell: (x, y) => (x === 0 || x === 7 ? WARP_DARK : diamond(x, y, 3.5) <= 2.5 ? ACCENT : WARP) },
  },
  philippine: {
    tile: {
      w: 8,
      h: 8,
      on: (x, y) => (y === 3 ? x % 4 === 0 : y === 5 ? x % 4 === 2 : (x + y) % 2 === 0),
      cell: (x, y, top) => (!top && (y === 3 || y === 5) ? ACCENT : undefined),
    },
  },
  triaxial: { paint: triaxial },
  '3d': { paint: threeD },
  biaxial: { paint: biaxial },
  spacer: { paint: spacer },
  spiral: { paint: spiral },
};

/** SVG for a weave's main diagram, or an empty string if it has none. */
export function weaveDiagram(id, label) {
  const entry = DIAGRAMS[id];
  return entry ? renderDiagram(entry, label) : '';
}

/** Small labelled variants for a weave: [{ label, svg }]. */
export function weaveVariants(id) {
  return (DIAGRAMS[id]?.variants ?? []).map((variant) => ({ label: variant.label, svg: renderDiagram(variant, variant.label) }));
}
