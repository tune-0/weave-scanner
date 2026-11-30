/** File formats for sharing a weave draft. */

export function toCsv(tile) {
  return tile.map((row) => Array.from(row).join(',')).join('\n');
}

/**
 * Weaving Information File (WIF 1.1), the interchange format used by
 * most weaving software. Threads with identical lift patterns share a shaft,
 * and picks with identical patterns share a treadle.
 */
export function toWif(tile, programName = 'Weave Scanner') {
  const picks = tile.length;
  const ends = tile[0].length;

  const shaftBySignature = new Map();
  const shaftForEnd = [];
  const firstEndOfShaft = [];
  for (let x = 0; x < ends; x++) {
    const signature = tile.map((row) => row[x]).join('');
    if (!shaftBySignature.has(signature)) {
      shaftBySignature.set(signature, shaftBySignature.size + 1);
      firstEndOfShaft[shaftBySignature.size] = x;
    }
    shaftForEnd[x] = shaftBySignature.get(signature);
  }

  const treadleBySignature = new Map();
  const treadleForPick = [];
  const firstPickOfTreadle = [];
  for (let y = 0; y < picks; y++) {
    const signature = Array.from(tile[y]).join('');
    if (!treadleBySignature.has(signature)) {
      treadleBySignature.set(signature, treadleBySignature.size + 1);
      firstPickOfTreadle[treadleBySignature.size] = y;
    }
    treadleForPick[y] = treadleBySignature.get(signature);
  }

  const shafts = shaftBySignature.size;
  const treadles = treadleBySignature.size;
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
  for (let x = 0; x < ends; x++) lines.push(`${x + 1}=${shaftForEnd[x]}`);

  lines.push('', '[TREADLING]');
  for (let y = 0; y < picks; y++) lines.push(`${y + 1}=${treadleForPick[y]}`);

  lines.push('', '[TIEUP]');
  for (let treadle = 1; treadle <= treadles; treadle++) {
    const raised = [];
    for (let shaft = 1; shaft <= shafts; shaft++) {
      if (tile[firstPickOfTreadle[treadle]][firstEndOfShaft[shaft]] === 1) raised.push(shaft);
    }
    if (raised.length) lines.push(`${treadle}=${raised.join(',')}`);
  }
  return `${lines.join('\n')}\n`;
}
