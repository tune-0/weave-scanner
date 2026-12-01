/**
 * Library of known weaves and the matcher that names a draft.
 *
 * To teach the app a new weave, add one line to `buildLibrary` using `add()`.
 * `isWarpUp(x, y)` answers: at end x, pick y, is the warp on top?
 */

const RECOGNISED_AT = 0.8; // minimum agreement to name a weave
const SIZE_PENALTY = 0.0005; // on equal agreement, prefer the smaller repeat

let library = null;

function buildLibrary() {
  const entries = [];
  const add = (name, width, height, isWarpUp) => {
    const tile = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(width);
      for (let x = 0; x < width; x++) row[x] = isWarpUp(x, y) ? 1 : 0;
      tile.push(row);
    }
    entries.push({ name, width, height, tile });
  };
  const mod = (value, n) => ((value % n) + n) % n;
  // Mirrors a position back and forth, so a twill line reverses every `half` threads.
  const fold = (value, half) => (mod(value, 2 * half) < half ? mod(value, 2 * half) : 2 * half - 1 - mod(value, 2 * half));

  add('Plain weave', 2, 2, (x, y) => (x + y) % 2 === 0);

  const twills = [[1, 2], [2, 1], [2, 2], [1, 3], [3, 1], [3, 2], [2, 3], [1, 4], [4, 1], [3, 3], [4, 2], [2, 4], [4, 4], [3, 4], [4, 3]];
  for (const [up, down] of twills) {
    const size = up + down;
    const face = up > down ? ', warp-faced' : up < down ? ', weft-faced' : '';
    add(`${up}/${down} twill (Z${face})`, size, size, (x, y) => (x + y) % size < up);
    add(`${up}/${down} twill (S${face})`, size, size, (x, y) => mod(x - y, size) < up);
  }

  for (const half of [4, 6, 8]) {
    add(`2/2 herringbone twill (reverses every ${half} ends)`, 2 * half, 4, (x, y) => (fold(x, half) + y) % 4 < 2);
    add(`2/2 broken twill (reverses every ${half} picks)`, 4, 2 * half, (x, y) => (x + fold(y, half)) % 4 < 2);
    add(`2/2 diamond twill (${half} threads each way)`, 2 * half, 2 * half, (x, y) => (fold(x, half) + fold(y, half)) % 4 < 2);
  }

  for (const together of [2, 3]) {
    add(`Warp rib (${together} picks together)`, 2, 2 * together, (x, y) => (x + Math.floor(y / together)) % 2 === 0);
    add(`Weft rib (${together} ends together)`, 2 * together, 2, (x, y) => (Math.floor(x / together) + y) % 2 === 0);
  }

  for (const block of [2, 3, 4]) {
    add(`${block}/${block} basket weave`, 2 * block, 2 * block, (x, y) => (Math.floor(x / block) + Math.floor(y / block)) % 2 === 0);
  }

  const satins = [[5, 2], [5, 3], [7, 2], [7, 3], [8, 3], [8, 5]];
  for (const [size, step] of satins) {
    add(`${size}-end satin (step ${step}, warp-faced)`, size, size, (x, y) => mod(x - step * y, size) !== 0);
    add(`${size}-end sateen (step ${step}, weft-faced)`, size, size, (x, y) => mod(x - step * y, size) === 0);
  }

  // Textured weaves. Their face patterns are the same as the Guide's diagrams (a test keeps the two in step).
  add('Honeycomb weave (waffle)', 6, 6, (x, y) => Math.floor(Math.max(Math.abs(x - 2.5), Math.abs(y - 2.5))) % 2 === 0);
  const HUCK = ['10101010', '01010101', '10000001', '01010101', '10101010', '01111110', '10101010', '01010101'];
  add('Huckaback weave', 8, 8, (x, y) => HUCK[y][x] === '1');
  add('Bedford cord weave (lengthwise cords)', 8, 4, (x, y) => (x < 2 ? (x + y) % 2 === 0 : true));
  return entries;
}

/** Every library weave with its tile, for tests and tools. */
export function libraryTiles() {
  library ??= buildLibrary();
  return library;
}

/** Best agreement between the draft and a library tile, over every shift of the tile. */
function bestAgreement(draft, candidate) {
  const picks = draft.length;
  const ends = draft[0].length;
  let best = 0;
  for (let shiftY = 0; shiftY < candidate.height; shiftY++) {
    for (let shiftX = 0; shiftX < candidate.width; shiftX++) {
      let matches = 0;
      for (let y = 0; y < picks; y++) {
        const tileRow = candidate.tile[(y + shiftY) % candidate.height];
        for (let x = 0; x < ends; x++) {
          if (draft[y][x] === tileRow[(x + shiftX) % candidate.width]) matches++;
        }
      }
      best = Math.max(best, matches);
    }
  }
  return best / (picks * ends);
}

/**
 * Name the weave in a draft.
 * @returns {{ name: string, best: string, score: number, recognised: boolean, alternatives: { name: string, score: number }[], types: { name: string, score: number }[] }}
 */
export function identifyWeave(draft) {
  library ??= buildLibrary();

  const ranked = library
    .map((candidate) => {
      const agreement = bestAgreement(draft, candidate);
      return { name: candidate.name, agreement, rank: agreement - SIZE_PENALTY * candidate.width };
    })
    .sort((a, b) => b.rank - a.rank);

  const top = ranked[0];
  const recognised = top.agreement >= RECOGNISED_AT;

  // Best agreement for each kind of weave, so people can see how the guess compares across types.
  const bestByType = new Map();
  for (const { name, agreement } of ranked) {
    const type = weaveType(name);
    if (!bestByType.has(type)) bestByType.set(type, agreement);
  }
  const types = [...bestByType].map(([name, score]) => ({ name, score }));
  return {
    name: recognised ? top.name : 'Complex or unrecognised weave',
    best: top.name, // the closest library weave, even when it is not a firm match
    score: top.agreement,
    recognised,
    alternatives: ranked.slice(1, 4).map(({ name, agreement }) => ({ name, score: agreement })),
    types, // every weave type, best first: [{ name: 'Twill', score }]
  };
}

/** The broad kind of weave a library name belongs to: Plain, Twill, Satin, Rib, Basket, Honeycomb, Huckaback or Bedford cord. */
export function weaveType(name) {
  const lower = name.toLowerCase();
  if (lower.includes('honeycomb')) return 'Honeycomb';
  if (lower.includes('huckaback')) return 'Huckaback';
  if (lower.includes('bedford')) return 'Bedford cord';
  if (lower.includes('basket')) return 'Basket';
  if (lower.includes('rib')) return 'Rib';
  if (lower.includes('satin') || lower.includes('sateen')) return 'Satin';
  if (lower.includes('twill')) return 'Twill';
  return 'Plain';
}

/** "2/2 twill (S)" and "2/2 twill (Z)" are the same family: "2/2 twill". */
export const weaveFamily = (name) => name.replace(/\s*\(.*\)$/, '');

/** Every weave family the matcher can name, for pickers such as the Lab. */
export function listWeaveFamilies() {
  library ??= buildLibrary();
  return [...new Set(library.map((entry) => weaveFamily(entry.name)))];
}
