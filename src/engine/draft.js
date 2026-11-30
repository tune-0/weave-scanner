/**
 * A "draft" is the weave as weavers write it:
 *   rows    = picks (weft threads, top to bottom)
 *   columns = ends (warp threads, left to right)
 *   1 = warp on top, 0 = weft on top
 */

/**
 * Convert image-space crossings into a draft.
 * If the warp runs horizontally in the photo, swap axes and invert.
 */
export function toDraft(warpOnTop, warpHorizontal) {
  if (!warpHorizontal) return warpOnTop.map((row) => Uint8Array.from(row));

  const rows = warpOnTop.length;
  const cols = warpOnTop[0].length;
  const draft = [];
  for (let col = 0; col < cols; col++) {
    const line = new Uint8Array(rows);
    for (let row = 0; row < rows; row++) line[row] = 1 - warpOnTop[row][col];
    draft.push(line);
  }
  return draft;
}

const MAX_REPEAT_SIZE = 24;
const SIZE_PENALTY = 0.003; // prefer the smallest repeat that explains the data

/**
 * Find the smallest tile that, repeated, best reproduces the draft.
 * Each tile cell is decided by majority vote, so a few misread crossings are tolerated.
 *
 * @returns {{ ends: number, picks: number, tile: Uint8Array[], agreement: number }}
 */
export function findRepeat(draft) {
  const picks = draft.length;
  const ends = draft[0].length;
  const maxEnds = Math.max(1, Math.min(MAX_REPEAT_SIZE, ends >> 1));
  const maxPicks = Math.max(1, Math.min(MAX_REPEAT_SIZE, picks >> 1));
  let best = null;

  for (let tilePicks = 1; tilePicks <= maxPicks; tilePicks++) {
    for (let tileEnds = 1; tileEnds <= maxEnds; tileEnds++) {
      const ones = new Int32Array(tileEnds * tilePicks);
      const totals = new Int32Array(tileEnds * tilePicks);
      for (let y = 0; y < picks; y++) {
        for (let x = 0; x < ends; x++) {
          const k = (y % tilePicks) * tileEnds + (x % tileEnds);
          totals[k]++;
          ones[k] += draft[y][x];
        }
      }

      const tile = [];
      for (let ty = 0; ty < tilePicks; ty++) {
        const line = new Uint8Array(tileEnds);
        for (let tx = 0; tx < tileEnds; tx++) {
          const k = ty * tileEnds + tx;
          line[tx] = ones[k] * 2 >= totals[k] ? 1 : 0;
        }
        tile.push(line);
      }

      let matches = 0;
      for (let y = 0; y < picks; y++) {
        for (let x = 0; x < ends; x++) {
          if (draft[y][x] === tile[y % tilePicks][x % tileEnds]) matches++;
        }
      }
      const agreement = matches / (ends * picks);
      const score = agreement - SIZE_PENALTY * tileEnds * tilePicks;
      if (!best || score > best.score) best = { ends: tileEnds, picks: tilePicks, tile, agreement, score };
    }
  }

  const { score, ...repeat } = best;
  return repeat;
}
