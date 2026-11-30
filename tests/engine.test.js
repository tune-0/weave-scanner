import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeFabric, findRepeat, makeTile, renderFabric, summarizeDraft, toCsv, toDraft, toWif } from '../src/engine/index.js';

const WEAVES = [
  { name: 'Plain weave', tile: makeTile(2, (x, y) => (x + y) % 2 === 0), tilt: 0 },
  { name: '2/2 twill (Z)', tile: makeTile(4, (x, y) => (x + y) % 4 < 2), tilt: 3.5 },
  { name: '3/1 twill (Z, warp-faced)', tile: makeTile(4, (x, y) => (x + y) % 4 < 3), tilt: -4 },
  { name: '5-end satin (step 2, warp-faced)', tile: makeTile(5, (x, y) => (((x - 2 * y) % 5) + 5) % 5 !== 0), tilt: 2 },
  { name: '2/2 basket weave', tile: makeTile(4, (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0), tilt: -2 },
];

for (const { name, tile, tilt } of WEAVES) {
  test(`identifies ${name} from a tilted, noisy image`, () => {
    const image = renderFabric({ tile, rotation: tilt });
    const result = analyzeFabric(image);
    const { weave, repeat } = summarizeDraft(result.draft);

    assert.equal(weave.name, name);
    assert.equal(repeat.ends, tile[0].length);
    assert.equal(repeat.picks, tile.length);
    assert.ok(Math.abs(result.angle - tilt) <= 0.6, `estimated tilt ${result.angle}, expected about ${tilt}`);
  });
}

test('measures thread pitch within 3%', () => {
  const { grid } = analyzeFabric(renderFabric({ tile: WEAVES[1].tile, pitchX: 11.3, pitchY: 12.1 }));
  assert.ok(Math.abs(grid.pitchX - 11.3) / 11.3 < 0.03, `pitchX ${grid.pitchX}`);
  assert.ok(Math.abs(grid.pitchY - 12.1) / 12.1 < 0.03, `pitchY ${grid.pitchY}`);
});

test('reports an error for an image with no thread pattern', () => {
  const blank = { data: new Float32Array(300 * 300).fill(128), width: 300, height: 300 };
  assert.throws(() => analyzeFabric(blank), /No regular thread pattern/);
});

test('findRepeat recovers the tile even when a few crossings are wrong', () => {
  const tile = WEAVES[1].tile;
  const draft = Array.from({ length: 20 }, (_, y) => Uint8Array.from({ length: 24 }, (_, x) => tile[y % 4][x % 4]));
  draft[3][5] = 1 - draft[3][5];
  draft[11][17] = 1 - draft[11][17];

  const repeat = findRepeat(draft);
  assert.deepEqual([repeat.ends, repeat.picks], [4, 4]);
  assert.deepEqual(repeat.tile.map((row) => Array.from(row)), tile.map((row) => Array.from(row)));
});

test('toDraft swaps axes and inverts when the warp runs horizontally', () => {
  const crossings = [Uint8Array.of(1, 0, 0), Uint8Array.of(0, 1, 1)];
  const draft = toDraft(crossings, true).map((row) => Array.from(row));
  assert.deepEqual(draft, [[0, 1], [1, 0], [1, 0]]);
});

test('toWif writes a consistent weaving draft', () => {
  const wif = toWif(WEAVES[1].tile);
  assert.match(wif, /^\[WIF\]\nVersion=1\.1/);
  assert.match(wif, /Shafts=4\nTreadles=4/);
  assert.match(wif, /\[THREADING\]\n1=1\n2=2\n3=3\n4=4\n/);
});

test('toCsv writes one line per pick', () => {
  assert.equal(toCsv(WEAVES[0].tile), '1,0\n0,1');
});

test('warns when threads are too thin to read reliably', () => {
  const coarse = analyzeFabric(renderFabric({ tile: WEAVES[0].tile, pitchX: 5, pitchY: 5.4 }));
  assert.ok(coarse.warnings.some((message) => /pixels wide/.test(message)));
  const fine = analyzeFabric(renderFabric({ tile: WEAVES[0].tile }));
  assert.ok(!fine.warnings.some((message) => /pixels wide/.test(message)));
});

test('describeDraft and toWif agree, and the WIF text is stable', async () => {
  const { describeDraft } = await import('../src/engine/index.js');
  const tile = [[1, 0, 1, 1, 0, 0], [0, 1, 0, 1, 1, 0], [1, 0, 0, 0, 1, 1], [0, 1, 1, 0, 0, 1]].map((row) => Uint8Array.from(row));
  const draft = describeDraft(tile);
  assert.equal(draft.threading.length, 6);
  assert.equal(draft.treadling.length, 4);
  const wif = toWif(tile);
  assert.match(wif, new RegExp(`Shafts=${draft.shafts}\\n`));
  assert.match(wif, new RegExp(`Treadles=${draft.treadles}\\n`));
  for (const { treadle, shafts } of draft.tieup) {
    if (shafts.length) assert.ok(wif.includes(`${treadle}=${shafts.join(',')}`));
  }
});
