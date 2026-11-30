/** File formats for sharing a weave draft. */

export function toCsv(tile) {
  return tile.map((row) => Array.from(row).join(',')).join('\n');
}

/**
 * Reduce a tile to a loom draft: threads with identical lift patterns share a
 * shaft, and picks with identical patterns share a treadle.
 *
 * @returns {{
 *   ends: number, picks: number, shafts: number, treadles: number,
 *   threading: number[],            // shaft for each end
 *   treadling: number[],            // treadle for each pick
 *   tieup: { treadle: number, shafts: number[] }[],
 * }}
 */
export function describeDraft(tile) {
  const picks = tile.length;
  const ends = tile[0].length;

  const shaftBySignature = new Map();
  const threading = [];
  const firstEndOfShaft = [];
  for (let x = 0; x < ends; x++) {
    const signature = tile.map((row) => row[x]).join('');
    if (!shaftBySignature.has(signature)) {
      shaftBySignature.set(signature, shaftBySignature.size + 1);
      firstEndOfShaft[shaftBySignature.size] = x;
    }
    threading[x] = shaftBySignature.get(signature);
  }

  const treadleBySignature = new Map();
  const treadling = [];
  const firstPickOfTreadle = [];
  for (let y = 0; y < picks; y++) {
    const signature = Array.from(tile[y]).join('');
    if (!treadleBySignature.has(signature)) {
      treadleBySignature.set(signature, treadleBySignature.size + 1);
      firstPickOfTreadle[treadleBySignature.size] = y;
    }
    treadling[y] = treadleBySignature.get(signature);
  }

  const shafts = shaftBySignature.size;
  const treadles = treadleBySignature.size;
  const tieup = [];
  for (let treadle = 1; treadle <= treadles; treadle++) {
    const raised = [];
    for (let shaft = 1; shaft <= shafts; shaft++) {
      if (tile[firstPickOfTreadle[treadle]][firstEndOfShaft[shaft]] === 1) raised.push(shaft);
    }
    tieup.push({ treadle, shafts: raised });
  }
  return { ends, picks, shafts, treadles, threading, treadling, tieup };
}

/**
 * Weaving Information File (WIF 1.1), the interchange format used by
 * most weaving software.
 */
export function toWif(tile, programName = 'Weave Scanner') {
  const { ends, picks, shafts, treadles, threading, treadling, tieup } = describeDraft(tile);
  const lines = [
    '[WIF]',
    'Version=1.1',
    `Date=${new Date().toISOString().slice(0, 10)}`,
    'Developers=',
    `Source Program=${programName}`,
    'Source Version=1',
    '',
    '[CONTENTS]',
    'WEAVING=true',
    'WARP=true',
    'WEFT=true',
    'THREADING=true',
    'TREADLING=true',
    'TIEUP=true',
    '',
    '[WEAVING]',
    `Shafts=${shafts}`,
    `Treadles=${treadles}`,
    'Rising Shed=true',
    '',
    '[WARP]',
    `Threads=${ends}`,
    '',
    '[WEFT]',
    `Threads=${picks}`,
    '',
    '[THREADING]',
  ];
  for (let x = 0; x < ends; x++) lines.push(`${x + 1}=${threading[x]}`);

  lines.push('', '[TREADLING]');
  for (let y = 0; y < picks; y++) lines.push(`${y + 1}=${treadling[y]}`);

  lines.push('', '[TIEUP]');
  for (const { treadle, shafts: raised } of tieup) {
    if (raised.length) lines.push(`${treadle}=${raised.join(',')}`);
  }
  return `${lines.join('\n')}\n`;
}
