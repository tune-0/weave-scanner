/**
 * Thread density from the grid pitch and the real-world width of the photo.
 *
 * @param {{ pitchX: number, pitchY: number }} grid pitch in analysis pixels
 * @param {number} imageWidthPx width of the analysed image in pixels
 * @param {number} fieldOfViewMm real width the photo covers
 * @param {boolean} warpHorizontal true if the warp runs left-right in the photo
 * @returns {{ ends: number, picks: number } | null} threads per cm, or null if the width is unknown
 */
export function threadsPerCm(grid, imageWidthPx, fieldOfViewMm, warpHorizontal) {
  if (!(fieldOfViewMm > 0) || !(imageWidthPx > 0)) return null;
  const mmPerPixel = fieldOfViewMm / imageWidthPx;
  const verticalThreadsPerCm = 10 / (grid.pitchX * mmPerPixel); // vertical threads sit side by side along x
  const horizontalThreadsPerCm = 10 / (grid.pitchY * mmPerPixel);
  return warpHorizontal
    ? { ends: horizontalThreadsPerCm, picks: verticalThreadsPerCm }
    : { ends: verticalThreadsPerCm, picks: horizontalThreadsPerCm };
}
