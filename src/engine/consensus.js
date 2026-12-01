import { analyzeFabric, summarizeDraft } from './analyze.js';
import { cropImage } from './image.js';

/** Each check window covers this share of the photo's width and height. */
export const WINDOW_SHARE = 0.65;

/** Four overlapping windows, one anchored in each corner of the image. */
export function checkWindows(width, height, share = WINDOW_SHARE) {
  const w = Math.round(width * share);
  const h = Math.round(height * share);
  return [
    { x: 0, y: 0, width: w, height: h },
    { x: width - w, y: 0, width: w, height: h },
    { x: 0, y: height - h, width: w, height: h },
    { x: width - w, y: height - h, width: w, height: h },
  ];
}

/**
 * Read the weave again from four separate areas of the photo. Each area gets its own tilt, thread spacing and
 * grid position, so one area's mistakes (a crease, a shadow, a lens edge) do not carry over to the others.
 *
 * @returns {{ name: string, score: number } | null}[] one entry per window, null where nothing could be read
 */
export function readAreas(image, { warpHorizontal = false } = {}) {
  return checkWindows(image.width, image.height).map(({ x, y, width, height }) => {
    try {
      const result = analyzeFabric(cropImage(image, x, y, width, height), { warpHorizontal });
      const { weave } = summarizeDraft(result.draft);
      return { name: weave.best, score: weave.score };
    } catch {
      return null;
    }
  });
}

/**
 * Compare the areas with the weave the app named.
 *
 * @returns {{ readable: number, agree: number, topOther: string | null, otherCount: number }}
 */
export function compareAreas(areas, name) {
  const readable = areas.filter(Boolean);
  const others = new Map();
  let agree = 0;
  for (const area of readable) {
    if (area.name === name) agree++;
    else others.set(area.name, (others.get(area.name) ?? 0) + 1);
  }
  const [topOther = null, otherCount = 0] = [...others.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  return { readable: readable.length, agree, topOther, otherCount };
}
