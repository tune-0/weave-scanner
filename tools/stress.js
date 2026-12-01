// Stress test: renders known weaves under awkward conditions and reports how many the engine names correctly.
// Run with: npm run stress    (add --verbose to list every miss)
import { analyzeFabric, makeTile, renderFabric, summarizeDraft } from '../src/engine/index.js';
import { boxBlur3 } from '../src/engine/image.js';

const mod = (v, n) => ((v % n) + n) % n;
const rect = (width, height, warpUp) => Array.from({ length: height }, (_, y) => Uint8Array.from({ length: width }, (_, x) => (warpUp(x, y) ? 1 : 0)));
const WEAVES = [
  ['Plain weave', makeTile(2, (x, y) => (x + y) % 2 === 0)],
  ['2/2 twill (Z)', makeTile(4, (x, y) => (x + y) % 4 < 2)],
  ['3/1 twill (Z, warp-faced)', makeTile(4, (x, y) => (x + y) % 4 < 3)],
  ['5-end satin (step 2, warp-faced)', makeTile(5, (x, y) => mod(x - 2 * y, 5) !== 0)],
  ['5-end sateen (step 2, weft-faced)', makeTile(5, (x, y) => mod(x - 2 * y, 5) === 0)],
  ['2/2 basket weave', makeTile(4, (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0)],
  ['Honeycomb weave (waffle)', rect(6, 6, (x, y) => Math.floor(Math.max(Math.abs(x - 2.5), Math.abs(y - 2.5))) % 2 === 0)],
  ['Huckaback weave', rect(8, 8, (x, y) => ['10101010', '01010101', '10000001', '01010101', '10101010', '01111110', '10101010', '01010101'][y][x] === '1')],
  ['Bedford cord weave (lengthwise cords)', rect(8, 4, (x, y) => (x < 2 ? (x + y) % 2 === 0 : true))],
];

const CONDITIONS = [
  ['clean', {}],
  ['heavy noise', { noise: 70 }],
  ['uneven light', { gradient: 0.7 }],
  ['uneven yarn', { toneJitter: 0.35 }],
  ['two-colour cloth', { warpTone: 0.55 }],
  ['low contrast', { contrast: 0.35, noise: 30 }],
  ['soft focus', { blur: 2 }],
  ['tilted + coarse', { rotation: 4, pitchX: 7.2, pitchY: 7.9 }],
  ['yarn twist', { twist: 0.8 }],
  ['harsh noise', { noise: 130, contrast: 0.5 }],
  ['very soft focus', { blur: 4 }],
  ['very coarse grid', { pitchX: 5, pitchY: 5.4 }],
  ['twist + dark + noisy', { twist: 0.7, gradient: 0.6, noise: 80, warpTone: 0.5, toneJitter: 0.3 }],
  ['everything', { gradient: 0.5, toneJitter: 0.25, warpTone: 0.35, noise: 45, rotation: -3, blur: 1 }],
];

const verbose = process.argv.includes('--verbose');
let total = 0;
let hits = 0;
const rows = [];

for (const [condition, options] of CONDITIONS) {
  let ok = 0;
  for (const [name, tile] of WEAVES) {
    total++;
    const { blur = 0, ...render } = options;
    let image = renderFabric({ tile, seed: 11, ...render });
    for (let i = 0; i < blur; i++) image = { ...image, data: boxBlur3(image).data ?? image.data };
    let outcome;
    try {
      const { weave } = summarizeDraft(analyzeFabric(image).draft);
      outcome = weave.name;
    } catch (error) {
      outcome = `error: ${error.message.slice(0, 40)}`;
    }
    if (outcome === name) {
      ok++;
      hits++;
    } else if (verbose) {
      console.log(`  miss  [${condition}] ${name}  ->  ${outcome}`);
    }
  }
  rows.push(`${condition.padEnd(18)} ${ok}/${WEAVES.length}`);
}
console.log(rows.join('\n'));
console.log(`\nTotal ${hits}/${total} (${Math.round((100 * hits) / total)}%)`);

// CI fails if accuracy under these bad conditions drops well below today's ~98%.
const MINIMUM = 0.9;
if (hits / total < MINIMUM) {
  console.error(`Below the ${MINIMUM * 100}% minimum.`);
  process.exitCode = 1;
}
